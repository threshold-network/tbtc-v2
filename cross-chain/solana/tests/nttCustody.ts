import { strict as assert } from "assert"
import { BN, BorshAccountsCoder } from "@coral-xyz/anchor"
import { AccountLayout, MintLayout, TOKEN_PROGRAM_ID } from "@solana/spl-token"
import { Keypair, PublicKey } from "@solana/web3.js"
const gatewayIdl = require("../target/idl/wormhole_gateway.json")
const { checkCustody } = require("../scripts/check-ntt-custody")

describe("NTT custody preflight", () => {
  const tbtc = Keypair.generate().publicKey
  const gateway = Keypair.generate().publicKey
  const wrappedMint = Keypair.generate().publicKey
  const pda = (seed: string, program: PublicKey) =>
    PublicKey.findProgramAddressSync([Buffer.from(seed)], program)[0]
  const mint = pda("tbtc-mint", tbtc)
  const custody = pda("wrapped-token", gateway)
  const custodian = pda("redeemer", gateway)

  function snapshot(wrappedAmount: bigint) {
    return {
      async getMultipleAccountsInfoAndContext(keys, options) {
        assert.deepEqual(keys, [custodian, custody, mint])
        assert.equal(options.commitment, "finalized")
        const gatewayData = await new BorshAccountsCoder(gatewayIdl).encode(
          "Custodian",
          {
            bump: 0,
            authority: gateway,
            pendingAuthority: null,
            tbtcMint: mint,
            wrappedTbtcMint: wrappedMint,
            wrappedTbtcToken: custody,
            tokenBridgeSender: gateway,
            tokenBridgeSenderBump: 0,
            mintingLimit: new BN(0),
            mintedAmount: new BN(0),
          }
        )
        const token = Buffer.alloc(AccountLayout.span)
        AccountLayout.encode(
          {
            mint: wrappedMint,
            owner: custodian,
            amount: wrappedAmount,
            delegateOption: 0,
            delegate: PublicKey.default,
            state: 1,
            isNativeOption: 0,
            isNative: BigInt(0),
            delegatedAmount: BigInt(0),
            closeAuthorityOption: 0,
            closeAuthority: PublicKey.default,
          },
          token
        )
        const mintData = Buffer.alloc(MintLayout.span)
        MintLayout.encode(
          {
            mintAuthorityOption: 1,
            mintAuthority: pda("config", tbtc),
            supply: BigInt(0),
            decimals: 8,
            isInitialized: true,
            freezeAuthorityOption: 0,
            freezeAuthority: PublicKey.default,
          },
          mintData
        )
        return {
          context: { slot: 20 },
          value: [
            { owner: gateway, data: gatewayData },
            { owner: TOKEN_PROGRAM_ID, data: token },
            { owner: TOKEN_PROGRAM_ID, data: mintData },
          ],
        }
      },
    }
  }

  it("reports residual wrapped custody even after mint supply reaches zero", async () => {
    await assert.rejects(
      checkCustody(snapshot(BigInt(1)), tbtc, gateway),
      /"wrappedCustody":"1"/
    )
  })

  it("records the finalized slot when both the gateway and mint have drained", async () => {
    const result = await checkCustody(snapshot(BigInt(0)), tbtc, gateway)
    assert.equal(result.slot, 20)
    assert.equal(result.wrappedCustody, "0")
  })
})
