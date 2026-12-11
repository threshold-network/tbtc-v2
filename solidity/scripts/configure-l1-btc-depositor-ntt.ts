/* eslint-disable no-console */
import { ethers, network } from "hardhat"

/**
 * L1BTCDepositorNtt Configuration Script
 *
 * Reads the fixed-destination depositor and its hub NTT manager. Compares
 * the configured destination, Bridge and peer to the expected route before
 * the owner confirms it. This script never sends a transaction.
 *
 * Usage:
 *   NTT_DESTINATION=base \
 *   L1_BTC_DEPOSITOR_NTT_ADDRESS=0x... \
 *   NTT_SPOKE_MANAGER_ADDRESS=0x... \
 *   npx hardhat run scripts/configure-l1-btc-depositor-ntt.ts --network mainnet
 *
 * Set NTT_DEPOSITOR_VARIANT=executor for L1BTCDepositorNttWithExecutor.
 * NTT_SPOKE_MANAGER_ADDRESS is the verified EVM manager address on the
 * destination chain. It is required when no deployment is recorded below.
 * NTT_MANAGER_ADDRESS optionally pins the expected hub manager address.
 */

interface DestinationConfig {
  chainId: number
  name: string
  peerAddress?: string
  peerDecimals: number
  inboundLimitAmount: string
  outboundLimitAmount: string
}

export interface NetworkConfiguration {
  networkName: string
  destinations: Record<string, DestinationConfig>
}

const ZERO_PEER_ADDRESS =
  "0x0000000000000000000000000000000000000000000000000000000000000000"

const WORMHOLE_CHAIN_IDS = {
  arbitrum: {
    mainnet: 23,
    sepolia: 10003,
  },
  optimism: {
    mainnet: 24,
    sepolia: 10005,
  },
  base: {
    mainnet: 30,
    sepolia: 10004,
  },
} as const

function tbtcAmount(amount: string): string {
  return ethers.parseEther(amount).toString()
}

function evmPeerAddress(address: string): string {
  return ethers.zeroPadValue(address, 32)
}

function destination(
  chainId: number,
  name: string,
  inboundLimitAmount: string,
  outboundLimitAmount: string,
  peerAddress = ZERO_PEER_ADDRESS
): DestinationConfig {
  return {
    chainId,
    name,
    peerAddress,
    peerDecimals: 18,
    inboundLimitAmount: tbtcAmount(inboundLimitAmount),
    outboundLimitAmount: tbtcAmount(outboundLimitAmount),
  }
}

const NETWORK_CONFIGURATIONS: Record<string, NetworkConfiguration> = {
  sepolia: {
    networkName: "Ethereum Sepolia",
    destinations: {
      arbitrum: destination(
        WORMHOLE_CHAIN_IDS.arbitrum.sepolia,
        "Arbitrum Sepolia",
        "1000",
        "1000"
      ),
      base: destination(
        WORMHOLE_CHAIN_IDS.base.sepolia,
        "Base Sepolia",
        "1000",
        "1000",
        evmPeerAddress("0x8b9E328bE1b1Bc7501B413d04EBF7479B110775c")
      ),
      optimism: destination(
        WORMHOLE_CHAIN_IDS.optimism.sepolia,
        "Optimism Sepolia",
        "1000",
        "1000"
      ),
    },
  },
  mainnet: {
    networkName: "Ethereum Mainnet",
    destinations: {
      arbitrum: destination(
        WORMHOLE_CHAIN_IDS.arbitrum.mainnet,
        "Arbitrum One",
        "100000",
        "100000"
      ),
      base: destination(
        WORMHOLE_CHAIN_IDS.base.mainnet,
        "Base Mainnet",
        "100000",
        "100000"
      ),
      optimism: destination(
        WORMHOLE_CHAIN_IDS.optimism.mainnet,
        "Optimism Mainnet",
        "100000",
        "100000"
      ),
    },
  },
}

export function selectDestination(
  config: NetworkConfiguration,
  destinationKey?: string
): [string, DestinationConfig] {
  if (!destinationKey) {
    throw new Error(
      `Set NTT_DESTINATION to one of: ${Object.keys(config.destinations).join(
        ", "
      )}`
    )
  }

  const key = destinationKey.toLowerCase()

  if (key === "sui") {
    throw new Error(
      "Sui is exit-only with a gateway mint-limit target of zero."
    )
  }

  if (key === "solana") {
    throw new Error(
      `NTT destination "${key}" is blocked until spoke-side NTT ` +
        "deployment plus token-authority and legacy lockbox migration are complete."
    )
  }

  const destinationConfig = config.destinations[key]
  if (!destinationConfig) {
    throw new Error(
      `Unsupported NTT_DESTINATION "${key}" for ${
        config.networkName
      }. Supported values: ${Object.keys(config.destinations).join(", ")}`
    )
  }

  return [key, destinationConfig]
}

export function validateHubPeer(
  config: DestinationConfig,
  peer: { peerAddress: string; tokenDecimals: number | bigint },
  spokeManagerAddress?: string
): void {
  const recorded = config.peerAddress
  const expected = spokeManagerAddress
    ? evmPeerAddress(ethers.getAddress(spokeManagerAddress))
    : recorded
  if (!expected || expected === ZERO_PEER_ADDRESS) {
    throw new Error(
      `Set NTT_SPOKE_MANAGER_ADDRESS to the verified ${config.name} manager address.`
    )
  }
  if (
    recorded &&
    recorded !== ZERO_PEER_ADDRESS &&
    expected.toLowerCase() !== recorded.toLowerCase()
  ) {
    throw new Error(
      "NTT_SPOKE_MANAGER_ADDRESS differs from the recorded deployment."
    )
  }
  if (peer.peerAddress === ZERO_PEER_ADDRESS) {
    throw new Error(
      `Missing hub peer for ${config.name}. After verifying the spoke deployment, ` +
        `the manager owner must configure setPeer(${config.chainId}, "${expected}", ` +
        `${config.peerDecimals}, "${config.inboundLimitAmount}").`
    )
  }
  if (
    peer.peerAddress.toLowerCase() !== expected.toLowerCase() ||
    Number(peer.tokenDecimals) !== config.peerDecimals
  ) {
    throw new Error(
      `Hub peer mismatch for ${config.name}: expected ${expected} with ` +
        `${config.peerDecimals} decimals, got ${peer.peerAddress} with ${peer.tokenDecimals}.`
    )
  }
}

async function main() {
  const networkName = network.name

  console.log(`\nConfiguring L1BTCDepositorNtt on ${networkName}...`)

  const config = NETWORK_CONFIGURATIONS[networkName]
  if (!config) {
    throw new Error(
      `No L1 NTT depositor configuration found for network: ${networkName}. ` +
        "This script only configures Ethereum hub deployments."
    )
  }

  const [destinationKey, destinationConfig] = selectDestination(
    config,
    process.env.NTT_DESTINATION
  )

  const contractAddress = process.env.L1_BTC_DEPOSITOR_NTT_ADDRESS
  if (!contractAddress) {
    throw new Error(
      "Contract address not provided. Set L1_BTC_DEPOSITOR_NTT_ADDRESS."
    )
  }

  console.log(`Contract Address: ${contractAddress}`)
  console.log(
    `Destination: ${destinationConfig.name} (${destinationConfig.chainId})`
  )

  const variant = process.env.NTT_DEPOSITOR_VARIANT || "standard"
  if (variant !== "standard" && variant !== "executor") {
    throw new Error("NTT_DEPOSITOR_VARIANT must be standard or executor.")
  }
  const managerGetter =
    variant === "executor" ? "underlyingNttManager" : "nttManager"
  const depositor = new ethers.Contract(
    contractAddress,
    [
      `function ${managerGetter}() view returns (address)`,
      "function destinationChainId() view returns (uint16)",
      "function destinationChainLocked() view returns (bool)",
      "function tbtcVault() view returns (address)",
      "function bridge() view returns (address)",
    ],
    ethers.provider
  )

  const configuredDestinationChainId = await depositor.destinationChainId()
  const configuredDestinationChainIdNumber = Number(
    configuredDestinationChainId
  )
  if (configuredDestinationChainIdNumber !== destinationConfig.chainId) {
    throw new Error(
      `Contract destinationChainId is ${configuredDestinationChainId.toString()}, ` +
        `but ${destinationKey} expects ${destinationConfig.chainId}.`
    )
  }

  const nttManagerAddress = await depositor[managerGetter]()
  if (
    process.env.NTT_MANAGER_ADDRESS &&
    process.env.NTT_MANAGER_ADDRESS.toLowerCase() !==
      nttManagerAddress.toLowerCase()
  ) {
    throw new Error(
      `Contract NTT Manager is ${nttManagerAddress}, ` +
        `but NTT_MANAGER_ADDRESS is ${process.env.NTT_MANAGER_ADDRESS}.`
    )
  }

  const bridge = await depositor.bridge()
  const vault = new ethers.Contract(
    await depositor.tbtcVault(),
    ["function bridge() view returns (address)"],
    ethers.provider
  )
  if (
    (await vault.bridge()) !== bridge ||
    (await ethers.provider.getCode(bridge)) === "0x"
  ) {
    throw new Error(
      "The depositor must point to the deployed Bridge used by its TBTCVault."
    )
  }

  const manager = new ethers.Contract(
    nttManagerAddress,
    [
      "function getPeer(uint16) view returns (tuple(bytes32 peerAddress, uint8 tokenDecimals))",
    ],
    ethers.provider
  )
  const peer = await manager.getPeer(destinationConfig.chainId)
  validateHubPeer(
    destinationConfig,
    peer,
    process.env.NTT_SPOKE_MANAGER_ADDRESS
  )
  console.log(
    `Verified hub manager ${nttManagerAddress} and peer ${peer.peerAddress}.`
  )
  console.log(
    `Review the manager-wide outbound limit (suggested ${destinationConfig.outboundLimitAmount}) ` +
      "and the reciprocal spoke configuration before enabling deposits."
  )
  if (!(await depositor.destinationChainLocked())) {
    throw new Error(
      "Destination is unconfirmed. After checking the route and migrating any legacy proxy, " +
        `the depositor owner must call confirmDestinationChain(${destinationConfig.chainId}).`
    )
  }
  console.log(`Hub configuration validated for ${destinationConfig.name}.`)
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Configuration failed:", error)
      process.exit(1)
    })
}
