import * as anchor from "@coral-xyz/anchor"
import * as spl from "@solana/spl-token"
import * as tbtc from "../tests/helpers/tbtc"
import {
  expectIxFail,
  expectIxSuccess,
  getOrCreateAta,
} from "../tests/helpers/utils"

describe("NTT mint authority migration", () => {
  const provider = anchor.AnchorProvider.env()
  anchor.setProvider(provider)
  const authority = (provider.wallet as anchor.Wallet).payer
  const guardian = anchor.web3.Keypair.generate()
  const secondGuardian = anchor.web3.Keypair.generate()
  const nttAuthority = anchor.web3.Keypair.generate()
  const mint = tbtc.getMintPDA()
  const minterAccounts = {
    authority: authority.publicKey,
    minter: authority.publicKey,
  }
  const transferAccounts = {
    authority: authority.publicKey,
    guardian: guardian.publicKey,
    newAuthority: nttAuthority.publicKey,
  }

  before(async () => {
    await expectIxSuccess(
      [await tbtc.initializeIx({ authority: authority.publicKey })],
      [authority]
    )
    await expectIxSuccess(
      [
        await tbtc.addGuardianIx({
          authority: authority.publicKey,
          guardian: guardian.publicKey,
        }),
        await tbtc.addMinterIx(minterAccounts),
      ],
      [authority]
    )
    const recipientToken = await getOrCreateAta(
      authority,
      mint,
      authority.publicKey
    )
    await expectIxSuccess(
      [
        await tbtc.mintIx(
          { minter: authority.publicKey, recipientToken },
          new anchor.BN(1)
        ),
        await tbtc.removeMinterIx(minterAccounts),
      ],
      [authority]
    )
  })

  it("requires a paused mint and the current authority", async () => {
    const transfer = await tbtc.transferMintAuthorityIx(transferAccounts)
    await expectIxFail([transfer], [authority, guardian], "IsNotPaused")
    await expectIxSuccess(
      [await tbtc.pauseIx({ guardian: guardian.publicKey })],
      [authority, guardian]
    )

    const imposter = anchor.web3.Keypair.generate()
    const wrongAuthority = await tbtc.transferMintAuthorityIx({
      ...transferAccounts,
      authority: imposter.publicKey,
    })
    await expectIxFail(
      [wrongAuthority],
      [authority, imposter, guardian],
      "IsNotAuthority"
    )
  })

  it("requires all minters removed and zero supply", async () => {
    await expectIxSuccess(
      [
        await tbtc.addGuardianIx({
          authority: authority.publicKey,
          guardian: secondGuardian.publicKey,
        }),
        await tbtc.addMinterIx(minterAccounts),
      ],
      [authority]
    )
    const transfer = await tbtc.transferMintAuthorityIx(transferAccounts)
    await expectIxFail(
      [transfer],
      [authority, guardian],
      "MintersStillConfigured"
    )
    await expectIxSuccess(
      [await tbtc.removeMinterIx(minterAccounts)],
      [authority]
    )
    await expectIxFail([transfer], [authority, guardian], "MintSupplyNotZero")

    await expectIxSuccess(
      [
        spl.createBurnInstruction(
          spl.getAssociatedTokenAddressSync(mint, authority.publicKey),
          mint,
          authority.publicKey,
          BigInt(1)
        ),
      ],
      [authority]
    )
  })

  it("rejects a sole registered guardian when every other prerequisite is met", async () => {
    const accounts = {
      authority: authority.publicKey,
      guardian: secondGuardian.publicKey,
    }
    await expectIxSuccess([await tbtc.removeGuardianIx(accounts)], [authority])
    await expectIxFail(
      [await tbtc.transferMintAuthorityIx(transferAccounts)],
      [authority, guardian],
      "InsufficientGuardiansForMintAuthorityTransfer"
    )
    await expectIxSuccess([await tbtc.addGuardianIx(accounts)], [authority])
  })

  it("requires a non-default authority and hands off the drained mint", async () => {
    const defaultAuthority = await tbtc.transferMintAuthorityIx({
      ...transferAccounts,
      newAuthority: anchor.web3.PublicKey.default,
    })
    await expectIxFail(
      [defaultAuthority],
      [authority, guardian],
      "NewMintAuthorityCannotBeDefault"
    )
    await expectIxSuccess(
      [await tbtc.transferMintAuthorityIx(transferAccounts)],
      [authority, guardian]
    )
    await tbtc.checkConfig({
      authority: authority.publicKey,
      numMinters: 0,
      numGuardians: 2,
      supply: BigInt(0),
      paused: true,
      pendingAuthority: null,
      mintAuthority: nttAuthority.publicKey,
    })
  })
})
