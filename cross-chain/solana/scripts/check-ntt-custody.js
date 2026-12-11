const { BorshAccountsCoder } = require("@coral-xyz/anchor")
const { unpackMint, unpackAccount } = require("@solana/spl-token")
const { Connection, PublicKey } = require("@solana/web3.js")
const gatewayIdl = require("../target/idl/wormhole_gateway.json")

const pda = (seed, program) =>
  PublicKey.findProgramAddressSync([Buffer.from(seed)], program)[0]

async function checkCustody(connection, tbtcProgram, gatewayProgram) {
  const mint = pda("tbtc-mint", tbtcProgram)
  const custodian = pda("redeemer", gatewayProgram)
  const custody = pda("wrapped-token", gatewayProgram)
  const { context, value } = await connection.getMultipleAccountsInfoAndContext(
    [custodian, custody, mint],
    { commitment: "finalized" }
  )
  const [custodianInfo, custodyInfo, mintInfo] = value
  if (!custodianInfo || !custodianInfo.owner.equals(gatewayProgram)) {
    throw new Error("Missing gateway custodian or incorrect account owner")
  }
  const gateway = new BorshAccountsCoder(gatewayIdl).decode(
    "Custodian",
    custodianInfo.data
  )
  const wrapped = unpackAccount(custody, custodyInfo)
  const canonical = unpackMint(mint, mintInfo)
  if (
    !gateway.tbtcMint.equals(mint) ||
    !gateway.wrappedTbtcToken.equals(custody) ||
    !wrapped.mint.equals(gateway.wrappedTbtcMint) ||
    !wrapped.owner.equals(custodian)
  ) {
    throw new Error("Custody or mint does not match the gateway custodian")
  }
  const balances = {
    mintingLimit: gateway.mintingLimit.toString(),
    mintedAmount: gateway.mintedAmount.toString(),
    wrappedCustody: wrapped.amount.toString(),
    canonicalSupply: canonical.supply.toString(),
  }
  const snapshot = {
    slot: context.slot,
    mint: mint.toBase58(),
    custody: custody.toBase58(),
    ...balances,
  }
  if (Object.values(balances).some((amount) => amount !== "0")) {
    throw new Error(
      "Legacy gateway has not drained: " + JSON.stringify(snapshot)
    )
  }
  return snapshot
}

if (require.main === module) {
  const [tbtcProgram, gatewayProgram] = process.argv.slice(2)
  if (!process.env.SOLANA_RPC_URL || !tbtcProgram || !gatewayProgram) {
    throw new Error(
      "Set SOLANA_RPC_URL and supply the tBTC and gateway program IDs"
    )
  }
  checkCustody(
    new Connection(process.env.SOLANA_RPC_URL),
    new PublicKey(tbtcProgram),
    new PublicKey(gatewayProgram)
  )
    .then((snapshot) => console.log(JSON.stringify(snapshot)))
    .catch((error) => {
      console.error(error.message)
      process.exitCode = 1
    })
}

module.exports = { checkCustody }
