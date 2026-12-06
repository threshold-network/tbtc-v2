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

Solana and Sui take a 20-byte or 32-byte recipient. Every other destination is an EVM chain, which takes a 20-byte address, or a 32-byte value whose high 12 bytes are zero.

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

## Usage In NTT Bridges

Build the deposit extra data for a fixed-destination NTT depositor with `normalizeNttRecipient` and the Wormhole chain ID of that depositor's destination chain. Do it before funding the Bitcoin deposit: the funding output's script commits to the extra data, and the L1 depositor rejects a recipient only when the deposit is initialized, after which the deposit can only be refunded on Bitcoin.

The helpers check the recipient's encoding for the destination chain. The L1 depositor also rejects a zero recipient on every destination, which the helpers accept, so check that the recipient is not zero before funding as well.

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

Only a Solana or Sui destination takes a full-width 32-byte recipient:

```typescript
const solanaExtraData = normalizeNttRecipient(
  "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd",
  WORMHOLE_CHAIN_IDS[Chains.Solana.Solana]
)
```

Do not encode a destination chain ID into the recipient. Chain selection is part of the deployed depositor configuration.

## Error Handling

The helpers reject:

- A destination chain ID that is not an integer from 1 to 65535
- Non-hex input
- Recipient values that are not 20 bytes or 32 bytes
- For an EVM destination, a 32-byte recipient with a nonzero byte in its high 12 bytes

They accept a zero recipient, which the L1 depositor rejects on every destination.
