import { expect } from "chai"
import {
  selectDestination,
  validateHubPeer,
  NetworkConfiguration,
} from "../../scripts/configure-l1-btc-depositor-ntt"

describe("selectDestination", () => {
  const sepoliaConfig: NetworkConfiguration = {
    networkName: "Ethereum Sepolia",
    destinations: {
      arbitrum: {
        chainId: 10003,
        name: "Arbitrum Sepolia",
        peerAddress:
          "0x0000000000000000000000000000000000000000000000000000000000000000",
        peerDecimals: 0,
        inboundLimitAmount: "1000",
        outboundLimitAmount: "1000",
      },
      base: {
        chainId: 10004,
        name: "Base Sepolia",
        peerAddress: "0x8b9E328bE1b1Bc7501B413d04EBF7479B110775c",
        peerDecimals: 6,
        inboundLimitAmount: "1000",
        outboundLimitAmount: "1000",
      },
      optimism: {
        chainId: 10005,
        name: "Optimism Sepolia",
        peerAddress:
          "0x0000000000000000000000000000000000000000000000000000000000000000",
        peerDecimals: 0,
        inboundLimitAmount: "1000",
        outboundLimitAmount: "1000",
      },
    },
  }

  it("should resolve case-insensitive destination keys", () => {
    // Test mixed case
    const [key, config] = selectDestination(sepoliaConfig, "Base")
    expect(key).to.equal("base")
    expect(config.name).to.equal("Base Sepolia")

    // Test upper case
    const [key2, config2] = selectDestination(sepoliaConfig, "OPTIMISM")
    expect(key2).to.equal("optimism")
    expect(config2.name).to.equal("Optimism Sepolia")
  })

  it("should throw for blocked destinations (solana, sui)", () => {
    expect(() => selectDestination(sepoliaConfig, "solana")).to.throw(
      /NTT destination "solana" is blocked/
    )
    expect(() => selectDestination(sepoliaConfig, "SOLANA")).to.throw(
      /NTT destination "solana" is blocked/
    )
    expect(() => selectDestination(sepoliaConfig, "sui")).to.throw(
      /Sui is exit-only/
    )
    expect(() => selectDestination(sepoliaConfig, "SUI")).to.throw(
      /Sui is exit-only/
    )
  })

  it("should throw for unsupported destination", () => {
    expect(() => selectDestination(sepoliaConfig, "polygon")).to.throw(
      /Unsupported NTT_DESTINATION "polygon" for Ethereum Sepolia. Supported values: arbitrum, base, optimism/
    )
    expect(() => selectDestination(sepoliaConfig, "")).to.throw(
      /Set NTT_DESTINATION to one of: arbitrum, base, optimism/
    )
  })
})

describe("validateHubPeer", () => {
  const spokeAddress = "0x0000000000000000000000000000000000000001"
  const peerAddress = `0x${"00".repeat(31)}01`
  const config = {
    chainId: 30,
    name: "Base",
    peerDecimals: 18,
    inboundLimitAmount: "1000",
    outboundLimitAmount: "1000",
  }
  const registered = { peerAddress, tokenDecimals: 18 }

  it("matches both the on-chain peer and token decimals to the intended deployment", () => {
    validateHubPeer(config, registered, spokeAddress)
    validateHubPeer({ ...config, peerAddress }, registered)
    expect(() =>
      validateHubPeer(config, { ...registered, tokenDecimals: 8 }, spokeAddress)
    ).to.throw("Hub peer mismatch")
    expect(() =>
      validateHubPeer(
        config,
        { ...registered, peerAddress: `0x${"11".repeat(32)}` },
        spokeAddress
      )
    ).to.throw("Hub peer mismatch")
  })

  it("requires a known peer and reports pending governance configuration", () => {
    expect(() => validateHubPeer(config, registered)).to.throw(
      "Set NTT_SPOKE_MANAGER_ADDRESS"
    )
    expect(() =>
      validateHubPeer(
        config,
        { peerAddress: `0x${"00".repeat(32)}`, tokenDecimals: 0 },
        spokeAddress
      )
    ).to.throw("Missing hub peer")
    expect(() =>
      validateHubPeer(
        { ...config, peerAddress },
        registered,
        "0x0000000000000000000000000000000000000002"
      )
    ).to.throw("differs from the recorded deployment")
  })
})
