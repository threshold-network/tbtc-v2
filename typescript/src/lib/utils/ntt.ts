import { Hex } from "./hex"

/**
 * Utility functions for fixed-destination NTT (Native Token Transfer) bridges.
 *
 * The L1 NTT depositor uses one configured destination chain per contract
 * instance. Deposit extra data is therefore the full recipient bytes32 and
 * must not pack a chain ID into the high bytes.
 */

/**
 * Normalizes an NTT recipient into the bytes32 format expected by Wormhole NTT.
 * This helper checks hex and length. Before funding, verify the intended
 * recipient for the destination and the depositor's confirmed route on L1.
 *
 * @param recipient - EVM address (20 bytes) or full Wormhole recipient (32 bytes).
 * @returns Recipient as a 32-byte hex string. EVM addresses are left-padded.
 *
 * @example
 * ```typescript
 * const recipient = normalizeNttRecipient("0x1234567890123456789012345678901234567890")
 * // Returns: "0x0000000000000000000000001234567890123456789012345678901234567890"
 * ```
 */
export function normalizeNttRecipient(recipient: Hex | string): Hex {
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

  return Hex.from(`0x${cleanHex.padStart(64, "0")}`)
}

/**
 * Validates whether an NTT recipient can be normalized to bytes32.
 *
 * @param recipient - Recipient data to validate.
 * @returns True if the recipient is a 20-byte address or 32-byte Wormhole recipient.
 */
export function isValidNttRecipient(recipient: Hex | string): boolean {
  try {
    normalizeNttRecipient(recipient)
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
