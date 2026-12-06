import { Chains } from "../contracts"
import { Hex } from "./hex"
import { WORMHOLE_CHAIN_IDS } from "./wormhole"

/**
 * Utility functions for fixed-destination NTT (Native Token Transfer) bridges.
 *
 * The L1 NTT depositor uses one configured destination chain per contract
 * instance. Deposit extra data is therefore the full recipient bytes32 and
 * must not pack a chain ID into the high bytes.
 */

/**
 * Wormhole chain IDs of the non-EVM NTT destinations, whose spokes take any
 * 32-byte recipient. The L1 NTT depositor treats every other destination as
 * an EVM chain.
 */
const NON_EVM_NTT_DESTINATION_CHAIN_IDS: ReadonlySet<number> = new Set([
  WORMHOLE_CHAIN_IDS[Chains.Solana.Solana],
  WORMHOLE_CHAIN_IDS[Chains.Sui.Mainnet],
])

/**
 * Normalizes an NTT recipient into the bytes32 deposit extra data for a
 * destination chain and checks that the recipient's encoding suits that
 * chain.
 *
 * Solana and Sui take a 20-byte or 32-byte recipient. Every other
 * destination is an EVM chain, which takes a 20-byte address, or a 32-byte
 * value whose high 12 bytes are zero.
 *
 * Validate the recipient before funding the Bitcoin deposit. The funding
 * output's script commits to the extra data, and the L1 NTT depositor
 * rejects a recipient only when the deposit is initialized, after which the
 * deposit can only be refunded on Bitcoin. Besides the encoding checked
 * here, the L1 NTT depositor rejects a zero recipient on every destination,
 * so also check that the recipient is not zero.
 *
 * @param recipient - 20-byte address or 32-byte Wormhole recipient.
 * @param destinationChainId - Wormhole chain ID of the depositor's
 *        destination chain, for example from `WORMHOLE_CHAIN_IDS`.
 * @returns Recipient as a 32-byte hex string. 20-byte addresses are left-padded.
 * @throws Error if the chain ID is not an integer from 1 to 65535, if the
 *         recipient is not 20 or 32 bytes of hex, or if an EVM destination's
 *         32-byte recipient has a nonzero byte in its high 12 bytes.
 *
 * @example
 * ```typescript
 * const recipient = normalizeNttRecipient(
 *   "0x1234567890123456789012345678901234567890",
 *   WORMHOLE_CHAIN_IDS[Chains.Base.Base]
 * )
 * // Returns: "0x0000000000000000000000001234567890123456789012345678901234567890"
 * ```
 */
export function normalizeNttRecipient(
  recipient: Hex | string,
  destinationChainId: number
): Hex {
  if (
    !Number.isInteger(destinationChainId) ||
    destinationChainId < 1 ||
    destinationChainId > 65535
  ) {
    throw new Error(
      `Invalid Wormhole destination chain ID: ${destinationChainId}. Expected an integer from 1 to 65535.`
    )
  }

  const recipientHex =
    typeof recipient === "string" ? recipient : recipient.toPrefixedString()

  const cleanHex = recipientHex.replace(/^0x/, "")

  if (!cleanHex.match(/^[a-fA-F0-9]+$/)) {
    throw new Error(`Invalid recipient hex: ${recipientHex}`)
  }

  if (cleanHex.length !== 40 && cleanHex.length !== 64) {
    throw new Error(
      `Invalid recipient length: ${cleanHex.length}. Expected 40 or 64 hex characters.`
    )
  }

  const paddedHex = cleanHex.padStart(64, "0")

  if (
    !NON_EVM_NTT_DESTINATION_CHAIN_IDS.has(destinationChainId) &&
    !paddedHex.startsWith("0".repeat(24))
  ) {
    throw new Error(
      `Invalid recipient for EVM destination chain ${destinationChainId}: ${recipientHex}. ` +
        "A 32-byte recipient must have zeros in its high 12 bytes."
    )
  }

  return Hex.from(`0x${paddedHex}`)
}

/**
 * Checks whether an NTT recipient's encoding suits a destination chain.
 *
 * Like `normalizeNttRecipient`, it accepts a zero recipient, which the L1 NTT
 * depositor rejects on every destination.
 *
 * @param recipient - Recipient data to validate.
 * @param destinationChainId - Wormhole chain ID of the depositor's
 *        destination chain.
 * @returns True if `normalizeNttRecipient` accepts the recipient for the
 *          destination chain.
 */
export function isValidNttRecipient(
  recipient: Hex | string,
  destinationChainId: number
): boolean {
  try {
    normalizeNttRecipient(recipient, destinationChainId)
    return true
  } catch {
    return false
  }
}
