# NTT Utilities

This module provides helpers for fixed-destination NTT (Native Token Transfer) direct depositors.

Each L1 NTT depositor instance has a single configured destination chain. The deposit extra data is the full destination recipient in `bytes32` format; it does not pack a chain ID into the high bytes.

## Functions

### `normalizeNttRecipient(recipient)`

Normalizes a recipient into the 32-byte format expected by Wormhole NTT.

**Parameters:**

- `recipient` (`Hex | string`): 20-byte EVM address or 32-byte Wormhole recipient.

**Returns:** `Hex` - The recipient as a 32-byte hex string.

**Example:**

```typescript
import { normalizeNttRecipient } from "@keep-network/tbtc-v2.ts"

const recipient = normalizeNttRecipient(
  "0x1234567890123456789012345678901234567890"
)

// "0x0000000000000000000000001234567890123456789012345678901234567890"
console.log(recipient.toPrefixedString())
```

### `isValidNttRecipient(recipient)`

Validates that a recipient can be normalized to a 32-byte NTT recipient.

**Parameters:**

- `recipient` (`Hex | string`): Recipient data to validate.

**Returns:** `boolean` - True for 20-byte or 32-byte hex recipients.

## Before funding a fixed-destination deposit

Read `destinationChainId()` and `destinationChainLocked()` on the deployed L1 depositor. Verify that the Wormhole chain ID identifies the intended destination and that the route is confirmed. Do this before paying the Bitcoin address because the funding script commits to the extra data.

`isValidNttRecipient` checks only the hex encoding and length. Select the recipient for the destination before using either helper. For EVM routes, use a nonzero 20-byte EVM address or its 32-byte representation with 12 leading zero bytes. A Solana public key requires its original 32 bytes. Sui is transitioning to exit-only operation with a zero mint limit.

## Legacy packed receipts

A fixed-destination receipt stores the full recipient in its extra data. A legacy receipt stores its Wormhole chain ID in the first two bytes and its recipient in the remaining 30 bytes. Identify the format using the depositor contract and version that created the receipt.

The SDK retains five deprecated helpers for legacy integrations. `encodeDestinationReceiver` packs the destination and recipient. `decodeDestinationReceiver`, `getChainIdFromEncodedReceiver`, and `getRecipientFromEncodedReceiver` read those fields. `isValidEncodedReceiver` checks the packed format. For new fixed-destination deposits use `normalizeNttRecipient` with the recipient only. Existing funded receipts must keep their original extra data.

## Error Handling

The helpers reject:

- Non-hex input
- Recipient values that are not 20 bytes or 32 bytes
