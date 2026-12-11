import { assert } from "chai"
import {
  isValidNttRecipient,
  normalizeNttRecipient,
} from "../../src/lib/utils/ntt"
import {
  WORMHOLE_CHAIN_IDS,
  WORMHOLE_NTT_CHAIN_IDS,
} from "../../src/lib/utils/wormhole"
import { Chains } from "../../src/lib/contracts"
import {
  decodeDestinationReceiver,
  encodeDestinationReceiver,
  getChainIdFromEncodedReceiver,
  getRecipientFromEncodedReceiver,
  Hex,
  isValidEncodedReceiver,
} from "../../src/lib/utils"

describe("NTT Utilities", () => {
  const baseChainId = WORMHOLE_CHAIN_IDS[Chains.Base.Base]
  const solanaChainId = WORMHOLE_CHAIN_IDS[Chains.Solana.Solana]
  const suiChainId = WORMHOLE_CHAIN_IDS[Chains.Sui.Mainnet]
  // Not in WORMHOLE_CHAIN_IDS; the depositor treats any chain other than
  // Solana and Sui as an EVM destination.
  const unlistedChainId = 6

  const evmAddress = "0x1234567890123456789012345678901234567890"
  const paddedEvmAddress =
    "0x0000000000000000000000001234567890123456789012345678901234567890"
  const fullWidthRecipient =
    "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd"
  // A 20-byte address with bit 160 set, the lowest bit an EVM destination
  // cannot take.
  const bit160Recipient = `0x${"00".repeat(11)}01${"ab".repeat(20)}`

  describe("normalizeNttRecipient", () => {
    it("should left-pad EVM addresses to bytes32", () => {
      const normalized = normalizeNttRecipient(evmAddress, baseChainId)

      assert.equal(normalized.toPrefixedString(), paddedEvmAddress)
    })

    it("should accept a padded EVM address for an EVM destination", () => {
      const normalized = normalizeNttRecipient(paddedEvmAddress, baseChainId)

      assert.equal(normalized.toPrefixedString(), paddedEvmAddress)
    })

    it("should preserve full 32-byte recipients for Solana", () => {
      const normalized = normalizeNttRecipient(
        fullWidthRecipient,
        solanaChainId
      )

      assert.equal(normalized.toPrefixedString(), fullWidthRecipient)
    })

    it("should preserve full 32-byte recipients for Sui", () => {
      const normalized = normalizeNttRecipient(fullWidthRecipient, suiChainId)

      assert.equal(normalized.toPrefixedString(), fullWidthRecipient)
    })

    it("should left-pad 20-byte recipients for Solana and Sui", () => {
      assert.equal(
        normalizeNttRecipient(evmAddress, solanaChainId).toPrefixedString(),
        paddedEvmAddress
      )
      assert.equal(
        normalizeNttRecipient(evmAddress, suiChainId).toPrefixedString(),
        paddedEvmAddress
      )
    })

    it("should accept Hex input", () => {
      const recipient = Hex.from(evmAddress)

      const normalized = normalizeNttRecipient(recipient, baseChainId)

      assert.equal(normalized.toString().length, 64)
    })

    it("should reject a full 32-byte recipient for an EVM destination", () => {
      assert.throws(
        () => normalizeNttRecipient(fullWidthRecipient, baseChainId),
        Error,
        `Invalid recipient for EVM destination chain ${baseChainId}`
      )
    })

    it("should reject a recipient with bit 160 set for an EVM destination", () => {
      assert.throws(
        () => normalizeNttRecipient(bit160Recipient, baseChainId),
        Error,
        "must have zeros in its high 12 bytes"
      )
    })

    it("should treat a chain other than Solana and Sui as EVM", () => {
      assert.throws(
        () => normalizeNttRecipient(fullWidthRecipient, unlistedChainId),
        Error,
        `Invalid recipient for EVM destination chain ${unlistedChainId}`
      )
    })

    it("should reject a chain ID outside the Wormhole range", () => {
      for (const chainId of [0, -1, 65536]) {
        assert.throws(
          () => normalizeNttRecipient(evmAddress, chainId),
          Error,
          `Invalid Wormhole destination chain ID: ${chainId}`
        )
      }
    })

    it("should reject a chain ID that is not an integer", () => {
      for (const chainId of [1.5, NaN, Infinity]) {
        assert.throws(
          () => normalizeNttRecipient(evmAddress, chainId),
          Error,
          "Expected an integer from 1 to 65535"
        )
      }
    })

    it("should throw for invalid recipient hex", () => {
      assert.throws(
        () => normalizeNttRecipient("invalid-address", baseChainId),
        Error,
        "Invalid recipient hex"
      )
    })

    it("should throw for unsupported recipient length", () => {
      assert.throws(
        () => normalizeNttRecipient("0x123", baseChainId),
        Error,
        "Invalid recipient length"
      )
    })
  })

  describe("isValidNttRecipient", () => {
    it("should return true for recipients encoded for the destination", () => {
      assert.isTrue(isValidNttRecipient(evmAddress, baseChainId))
      assert.isTrue(isValidNttRecipient(paddedEvmAddress, baseChainId))
      assert.isTrue(isValidNttRecipient(fullWidthRecipient, solanaChainId))
      assert.isTrue(isValidNttRecipient(fullWidthRecipient, suiChainId))
    })

    it("should return false for a full 32-byte recipient on an EVM destination", () => {
      assert.isFalse(isValidNttRecipient(fullWidthRecipient, baseChainId))
      assert.isFalse(isValidNttRecipient(bit160Recipient, baseChainId))
    })

    it("should return false for an invalid destination chain ID", () => {
      assert.isFalse(isValidNttRecipient(evmAddress, 0))
      assert.isFalse(isValidNttRecipient(evmAddress, 65536))
    })

    it("should return false for invalid recipients", () => {
      assert.isFalse(isValidNttRecipient("invalid", baseChainId))
      assert.isFalse(isValidNttRecipient("0x123", baseChainId))
      assert.isFalse(isValidNttRecipient("0x" + "g".repeat(64), baseChainId))
    })

    // The helpers check only the encoding. Callers must check that the
    // recipient is not zero, which the L1 depositor rejects on every
    // destination.
    it("should accept a zero recipient, which only the depositor rejects", () => {
      assert.isTrue(isValidNttRecipient(`0x${"00".repeat(20)}`, baseChainId))
      assert.isTrue(isValidNttRecipient(`0x${"00".repeat(32)}`, suiChainId))
    })
  })

  describe("Wormhole chain ID constants", () => {
    it("should expose generic Wormhole chain IDs", () => {
      assert.equal(WORMHOLE_CHAIN_IDS[Chains.Arbitrum.Arbitrum], 23)
      assert.equal(WORMHOLE_CHAIN_IDS[Chains.Base.Base], 30)
      assert.equal(WORMHOLE_CHAIN_IDS[Chains.Optimism.Optimism], 24)
      assert.equal(WORMHOLE_CHAIN_IDS[Chains.Sui.Mainnet], 21)
      assert.equal(WORMHOLE_CHAIN_IDS[Chains.Solana.Solana], 1)
    })

    it("should expose NTT migration chain IDs for EVM destinations only", () => {
      assert.equal(
        WORMHOLE_NTT_CHAIN_IDS.Arbitrum.Arbitrum,
        WORMHOLE_CHAIN_IDS[Chains.Arbitrum.Arbitrum]
      )
      assert.equal(
        WORMHOLE_NTT_CHAIN_IDS.Base.Base,
        WORMHOLE_CHAIN_IDS[Chains.Base.Base]
      )
      assert.equal(
        WORMHOLE_NTT_CHAIN_IDS.Optimism.Optimism,
        WORMHOLE_CHAIN_IDS[Chains.Optimism.Optimism]
      )
      assert.isFalse("Sui" in WORMHOLE_NTT_CHAIN_IDS)
      assert.isFalse("Solana" in WORMHOLE_NTT_CHAIN_IDS)
    })
  })

  describe("legacy packed receivers", () => {
    const evmAddress = "0x1234567890123456789012345678901234567890"
    const paddedEvmAddress = `0x${"00".repeat(12)}${evmAddress.slice(2)}`

    it("preserves the existing wire format and all five public helpers", () => {
      const packed = encodeDestinationReceiver(10002, evmAddress)
      assert.equal(
        packed.toPrefixedString(),
        `0x2712${"00".repeat(10)}${evmAddress.slice(2)}`
      )

      for (const input of [
        packed,
        packed.toString(),
        packed.toPrefixedString(),
      ]) {
        assert.isTrue(isValidEncodedReceiver(input))
        assert.deepEqual(decodeDestinationReceiver(input), {
          chainId: 10002,
          recipient: evmAddress,
        })
        assert.equal(getChainIdFromEncodedReceiver(input), 10002)
        assert.equal(getRecipientFromEncodedReceiver(input), evmAddress)
      }
    })

    it("retains all 30 recipient bytes when reading legacy data", () => {
      const recipient = "ab".repeat(30)
      assert.deepEqual(decodeDestinationReceiver(`0xffff${recipient}`), {
        chainId: 65535,
        recipient: `0x${recipient}`,
      })
      assert.equal(
        getChainIdFromEncodedReceiver(encodeDestinationReceiver(0, evmAddress)),
        0
      )
    })

    it("rejects invalid legacy inputs", () => {
      assert.throws(
        () => encodeDestinationReceiver(65536, evmAddress),
        "Chain ID"
      )
      assert.throws(
        () => encodeDestinationReceiver(1, paddedEvmAddress),
        "Invalid recipient"
      )
      assert.throws(
        () => decodeDestinationReceiver("ff"),
        "Invalid encoded receiver length"
      )
      assert.isFalse(isValidEncodedReceiver("0x" + "g".repeat(64)))
    })
  })
})
