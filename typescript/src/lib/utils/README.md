# NTT Utilities

This module provides helpers for fixed-destination NTT (Native Token Transfer) direct depositors.

Each L1 NTT depositor instance has a single configured destination chain. The deposit extra data is the full destination recipient in `bytes32` format; it does not pack a chain ID into the high bytes.

## Functions

### `normalizeNttRecipient(recipient, destinationChainId)`

Normalizes a recipient into the 32-byte deposit extra data for a destination chain and checks that the recipient's encoding suits that chain.

**Parameters:**

- `recipient` (`Hex | string`): 20-byte address or 32-byte Wormhole recipient.
- `destinationChainId` (`number`): Wormhole chain ID of the depositor's destination chain, an integer from 1 to 65535. Take it from `WORMHOLE_CHAIN_IDS`.

**Returns:** `Hex` - The recipient as a 32-byte hex string. 20-byte addresses are left-padded with zeros.

For Solana and Sui, the helper accepts 20-byte or 32-byte inputs. Every other destination is an EVM chain, which takes a 20-byte address, or a 32-byte value whose high 12 bytes are zero.

**Example:**

```typescript
import {
  Chains,
  WORMHOLE_CHAIN_IDS,
  normalizeNttRecipient,
} from "@keep-network/tbtc-v2.ts"

const recipient = normalizeNttRecipient(
  "0x1234567890123456789012345678901234567890",
  WORMHOLE_CHAIN_IDS[Chains.Base.Base]
)

// "0x0000000000000000000000001234567890123456789012345678901234567890"
console.log(recipient.toPrefixedString())
```

### `isValidNttRecipient(recipient, destinationChainId)`

Validates that `normalizeNttRecipient` accepts a recipient for a destination chain.

**Parameters:**

- `recipient` (`Hex | string`): Recipient data to validate.
- `destinationChainId` (`number`): Wormhole chain ID of the depositor's destination chain.

**Returns:** `boolean` - True if `normalizeNttRecipient` accepts the recipient for the destination chain.

## Before funding a fixed-destination deposit

Read `destinationChainId()` and `destinationChainLocked()` from the L1 depositor. Verify that the Wormhole chain ID identifies the intended destination and that the route is confirmed. Pass that chain ID to `normalizeNttRecipient` when constructing the deposit extra data. The Bitcoin funding script commits to this recipient. The depositor checks it during initialization, after funding, so an invalid recipient can leave the user waiting for a Bitcoin refund.

The helpers check the encoding for the destination. Verify that the address is controlled by the intended recipient and is nonzero. The L1 depositor rejects zero on every destination.

For an EVM destination, pass the recipient's 20-byte address:

```typescript
import {
  Chains,
  WORMHOLE_CHAIN_IDS,
  normalizeNttRecipient,
} from "@keep-network/tbtc-v2.ts"

const evmExtraData = normalizeNttRecipient(
  "0x1234567890123456789012345678901234567890",
  WORMHOLE_CHAIN_IDS[Chains.Arbitrum.Arbitrum]
)
```

For a Solana destination, supply the intended recipient's original 32-byte public key. The helper also accepts a 20-byte input and pads it, so validate the original public key before calling it.

```typescript
const solanaExtraData = normalizeNttRecipient(
  "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd",
  WORMHOLE_CHAIN_IDS[Chains.Solana.Solana]
)
```

Sui is transitioning to exit-only operation with a zero mint limit.

## Legacy packed receipts

A fixed-destination receipt stores the full recipient in its extra data. A legacy receipt stores its Wormhole chain ID in the first two bytes and its recipient in the remaining 30 bytes. Identify the format using the depositor contract and version that created the receipt.

The SDK retains five deprecated helpers for legacy integrations. `encodeDestinationReceiver` packs the destination and recipient. `decodeDestinationReceiver`, `getChainIdFromEncodedReceiver`, and `getRecipientFromEncodedReceiver` read those fields. `isValidEncodedReceiver` checks the packed format. For new fixed-destination deposits use `normalizeNttRecipient` with the recipient and the confirmed destination chain ID. Existing funded receipts must keep their original extra data.

## Error Handling

The helpers reject:

- A destination chain ID that is not an integer from 1 to 65535
- Non-hex input
- Recipient values that are not 20 bytes or 32 bytes
- For an EVM destination, a 32-byte recipient with a nonzero byte in its high 12 bytes

They accept a zero recipient, which the L1 depositor rejects on every destination.
