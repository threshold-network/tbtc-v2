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
 * Before funding, verify that the L1 depositor has confirmed the intended
 * destination chain and validate the recipient for that chain. The funding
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

/**
 * Packs the Wormhole chain ID and a 20-byte recipient for legacy depositors.
 * @param chainId - The legacy depositor's uint16 Wormhole chain ID.
 * @param recipient - A 20-byte address prefixed with 0x.
 * @returns The legacy 32-byte packed receiver.
 * @deprecated Use `normalizeNttRecipient` for fixed-destination deposits.
 */
export function encodeDestinationReceiver(
  chainId: number,
  recipient: string
): Hex {
  if (chainId < 0 || chainId > 65535) {
    throw new Error(`Chain ID must be between 0 and 65535, got ${chainId}`)
  }
  if (!recipient.match(/^0x[a-fA-F0-9]{40}$/)) {
    throw new Error(`Invalid recipient address format: ${recipient}`)
  }

  const packed = (BigInt(chainId) << BigInt(240)) | BigInt(recipient)
  return Hex.from(packed.toString(16).padStart(64, "0"))
}

/**
 * Reads the chain ID and recipient from a legacy packed receiver.
 * @param encodedReceiver - The 32-byte packed deposit extra data.
 * @returns The encoded Wormhole chain ID and hex recipient.
 * @deprecated Fixed-destination depositors store the chain ID in their
 * configuration and the full recipient in the extra data.
 */
export function decodeDestinationReceiver(encodedReceiver: Hex | string): {
  chainId: number
  recipient: string
} {
  const encodedHex =
    typeof encodedReceiver === "string"
      ? encodedReceiver
      : encodedReceiver.toPrefixedString()
  const cleanHex = encodedHex.replace(/^0x/, "")
  if (cleanHex.length !== 64) {
    throw new Error(
      `Invalid encoded receiver length: ${cleanHex.length}. Expected 64 hex characters (32 bytes).`
    )
  }

  const packed = BigInt(`0x${cleanHex}`)
  // The legacy decoder retains all 30 low bytes and displays at least 20.
  const recipient = BigInt.asUintN(240, packed).toString(16).padStart(40, "0")
  return { chainId: Number(packed >> BigInt(240)), recipient: `0x${recipient}` }
}

/**
 * Checks the encoding of a legacy packed receiver.
 * @param encodedReceiver - The packed deposit extra data to check.
 * @returns True if the input encodes 32 bytes of hex.
 * @deprecated Use `isValidNttRecipient` for fixed-destination deposits.
 */
export function isValidEncodedReceiver(encodedReceiver: Hex | string): boolean {
  try {
    const encodedHex =
      typeof encodedReceiver === "string"
        ? encodedReceiver
        : encodedReceiver.toPrefixedString()
    return /^(?:0x)?[a-fA-F0-9]{64}$/.test(encodedHex)
  } catch {
    return false
  }
}

/**
 * Reads the chain ID from a legacy packed receiver.
 * @param encodedReceiver - The 32-byte packed deposit extra data.
 * @returns The Wormhole chain ID in the first two bytes.
 * @deprecated Read the fixed-destination depositor's configured chain ID.
 */
export function getChainIdFromEncodedReceiver(
  encodedReceiver: Hex | string
): number {
  return decodeDestinationReceiver(encodedReceiver).chainId
}

/**
 * Reads the recipient from a legacy packed receiver.
 * @param encodedReceiver - The 32-byte packed deposit extra data.
 * @returns The hex recipient from the low 30 bytes.
 * @deprecated Fixed-destination deposits carry the full recipient as extra data.
 */
export function getRecipientFromEncodedReceiver(
  encodedReceiver: Hex | string
): string {
  return decodeDestinationReceiver(encodedReceiver).recipient
}
