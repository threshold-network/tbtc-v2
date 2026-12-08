const assert = require("node:assert/strict")
const { createRequire } = require("node:module")
const { resolve } = require("node:path")
const { test } = require("node:test")

// Keep the expected value independent of the SDK's own address table.
// https://docs.threshold.network/contract-addresses/tbtc#starknet
const mainnetTbtc =
  "0x04daa17763b286d1e59b97c283c0b8c949994c361e426a28f743c67bdfe9a32f"
const mainnetChainId = "0x534e5f4d41494e"

test("the packed SDK selects the registered Starknet mainnet tBTC token", async () => {
  const consumerRequire = createRequire(
    resolve(process.argv[2] || ".", "package.json")
  )
  const { loadStarkNetCrossChainInterfaces } = consumerRequire(
    "@keep-network/tbtc-v2.ts/starknet"
  )
  const { destinationChainTbtcToken } = await loadStarkNetCrossChainInterfaces(
    "0x1",
    { getChainId: async () => mainnetChainId },
    mainnetChainId
  )
  const { tokenContract } = destinationChainTbtcToken.getConfig()
  assert.equal(
    BigInt(tokenContract),
    BigInt(mainnetTbtc),
    `Packed SDK uses ${tokenContract} for Starknet mainnet tBTC, expected ${mainnetTbtc}`
  )
})
