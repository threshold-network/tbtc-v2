# tBTC v2 SDK

[![build](https://img.shields.io/github/actions/workflow/status/keep-network/tbtc-v2/typescript.yml?branch=main&event=push&label=build)](https://github.com/keep-network/tbtc-v2/actions/workflows/typescript.yml)
[![npm](https://img.shields.io/npm/v/%40keep-network%2Ftbtc-v2.ts)](https://www.npmjs.com/package/@keep-network/tbtc-v2.ts)
[![documentation](https://badgen.net/static/GitBook/Documentation/yellow)](https://docs.threshold.network/app-development/tbtc-v2/tbtc-sdk)

tBTC SDK is a TypeScript library that provides effortless access to the
fundamental features of the tBTC Bitcoin bridge. The SDK allows developers
to integrate tBTC into their own applications and offer the power of
trustless tokenized Bitcoin to their users.

**Table of contents:**

- [Temporary cross-chain pause](#temporary-cross-chain-pause)
- [Quickstart](#quickstart)
  - [Installation](#installation)
  - [Usage](#usage)
- [Contributing](#contributing)
  - [Prerequisites](#prerequisites)
  - [Install dependencies](#install-dependencies)
  - [Build](#build)
  - [Test](#test)
  - [Format](#format)
  - [Auto-generated API reference](#auto-generated-api-reference)
- [Documentation](#documentation)

## Temporary cross-chain pause

New cross-chain deposits, mint reveals and redemption requests are temporarily
unavailable. This applies to
the cross-chain service methods, built-in depositor proxies, reconstructed
cross-chain deposits, redemption relays and direct calls to the SDK's
cross-chain depositor/redeemer contract adapters. Both L1 and destination-chain
cross-chain reveal modes reject before submitting a transaction. There is no
configuration or environment override.

Stored receipts cannot reliably identify whether their depositor depends on a
relayer. The SDK therefore also refuses new receipts, Bitcoin funding and mint
reveals for any deposit carrying `extraData`, including custom proxies and
receipts reconstructed without a proxy. This includes relayed L1 deposits.
For `AbstractBTCDepositor` integrations using `extraData`, the pause applies
to SDK paths such as `initiateDepositWithProxy`, `DepositFunding` and
`Deposit.initiateMinting`.

Ordinary Ethereum deposits and Ethereum redemptions remain available. Custom
proxies without `extraData` that do not use a built-in cross-chain adapter cannot
be classified by this guard and remain available; their integrators must control
their availability independently. Existing deposit receipts,
funding detection, status reads and Bitcoin refund helpers remain available. Do
not send new BTC to previously generated cross-chain addresses. Keep
funded-but-unrevealed receipts for later recovery; the SDK will not reveal
them while this pause is active.

The Bridge enforces its reveal deadline during the pause. Decode the receipt's
4-byte little-endian refund locktime with
`BitcoinLocktimeUtils.locktimeToNumber(receipt.refundLocktime.toString())`.
Read `depositRevealAheadPeriod` from the Bridge's `depositParameters()`.
For a positive period, the L1 reveal must land at or before the decoded
locktime minus that period. SDK receipts set the locktime 270 days after
creation, giving holders 120 days to reveal under the current 150-day mainnet
period. Keep tracking the live period while the funding output is unspent and
the receipt is unrevealed. The Bridge checks the period when the reveal executes.
A governance increase can bring the deadline forward, and a decrease can reopen
the window for a receipt that missed the previous deadline. A zero period
disables the Bridge's reveal deadline. If the deadline falls during the pause,
minting under those settings requires a timely reveal outside this SDK.

A standard sweep requires an unspent funding output. When the wallet validates
a sweep proposal, the reveal must be **more than 2 hours old** and the refund
locktime must be **more than 24 hours away**. The reveal must therefore land
**more than 26 hours before the locktime** for a standard sweep to be possible.
Allow time for the wallet to propose the sweep. A later reveal can pass the
Bridge's check even when the standard sweep window has closed.

To refund an unspent output, wait until Bitcoin's median time past (the median
timestamp of the last 11 blocks) exceeds the decoded refund locktime. This
typically occurs about an hour after the wall clock reaches that timestamp.
Broadcast the refund, check that it entered the mempool or a block, and track it
until confirmed. The SDK can return a txid even if nodes rejected the broadcast.

A successful destination-chain (L2) `initializeDeposit` transaction only emits
an event for the relayer and does not reveal the deposit by itself. The Bridge
reveal happens when the relayer's L1 transaction lands, so a delayed relayer
can still miss the deadline. Monitor the L1 Bridge until a finalized block
contains `DepositRevealed` for the deposit's funding outpoint (funding
transaction hash and output index). A reorganization can remove an event seen
at the chain tip. The finalized event confirms that the reveal passed the checks
in force when it executed, even if governance later changes the period. A raw
`DepositRevealed` log carries `fundingTxHash` in Bitcoin's internal byte order.
Reverse all 32 bytes before comparing it with the txid displayed by a wallet or
explorer.
The SDK's `tbtcContracts.bridge.getDepositRevealedEvents` already returns
`fundingTxHash` in display order. In both cases, also match `fundingOutputIndex`.

If you submitted an L2 redemption before the pause, keep the original L2
transaction hash and, if available, the signed Wormhole message (VAA). Check
whether that request reached L1. If it is still pending, give your integrator
or relayer the original transaction hash so they can trace it. The SDK pauses
`relayRedemptionRequestToL1`. A later relay requires a VAA that the L1
contracts can still verify.

This change requires a new SDK release and adoption by consumers. It cannot
stop older installed versions or direct contract calls. The `3.1.0-beta.0`
package also exposed gasless cross-chain deposit APIs that are absent from this
branch; its consumers need a compatible patched release or migration, alongside
the backend gasless-submission pause. SDK availability checks do not change
backend or contract availability.

## Quickstart

Here you can find instructions explaining how to use the SDK in your own
project.

### Installation

To install the tBTC SDK in your project using `yarn`, run:

```bash
yarn add @keep-network/tbtc-v2.ts
```

If you prefer to use `npm`, do:

```bash
npm i @keep-network/tbtc-v2.ts
```

Please note that you will also need to install the
[ethers v5](https://docs.ethers.org/v5) library to initialize
a signer or provider. To do so using `yarn`, invoke:

```bash
yarn add ethers@legacy-v5
```

To do the same using `npm`, run:

```bash
npm i ethers@legacy-v5
```

> The SDK depends on ethers v5. Proper support for newer ethers versions
> is not guaranteed right now.

### Usage

Here is a short example demonstrating SDK usage:

```typescript
// Import SDK entrypoint component.
import { TBTC } from "@keep-network/tbtc-v2.ts"

// Create an instance of ethers signer.
const signer = (...)

// Initialize the SDK.
const sdk = await TBTC.initializeMainnet(signer)

// Access SDK features.
sdk.deposits.(...)
sdk.redemptions.(...)

// Access tBTC smart contracts directly.
sdk.tbtcContracts.(...)

// Access Bitcoin client directly.
sdk.bitcoinClient.(...)
```

## Contributing

Contributions are always welcome! Feel free to open any issue or send a pull request.
Please refer the repository-level
[CONTRIBUTING.adoc](https://github.com/keep-network/tbtc-v2/blob/main/CONTRIBUTING.adoc)
document for general contribution guidelines. Below, you can find how to set up
the SDK module for development.

### Prerequisites

Please make sure you have the following prerequisites installed on your machine:

- [node.js](https://nodejs.org) >=16
- [yarn](https://classic.yarnpkg.com) >=1.22 or [npm](https://github.com/npm/cli) >=8.11

> Although the below commands use `yarn` you can easily use `npm` instead.

### Install dependencies

To install dependencies, run:

```bash
yarn install
```

### Build

To build the library, invoke:

```bash
yarn build
```

A `dist` directory containing the resulting artifacts will be created.

### Test

To run unit tests, do:

```bash
yarn test
```

### Format

To format code automatically, invoke:

```bash
yarn format:fix
```

### Auto-generated API reference

There is an auto-generated API reference documentation that must be
re-generated in case of modifications in the source code. This can be
done automatically using a pre-commit hook or manually using:

```bash
yarn docs
```

Generated API reference in form of Markdown files is saved
to the [`api-reference`](./api-reference) directory.

## NTT Utilities

The SDK includes utility functions for NTT (Native Token Transfer) bridges:

```typescript
import {
  encodeDestinationReceiver,
  decodeDestinationReceiver,
} from "@keep-network/tbtc-v2"

// Encode destination chain and recipient
const encoded = encodeDestinationReceiver(
  10002,
  "0x1234567890123456789012345678901234567890"
)

// Decode back to original values
const { chainId, recipient } = decodeDestinationReceiver(encoded)
```

These utilities were removed from on-chain contracts to reduce bytecode size but are available off-chain for encoding and decoding destination chain and recipient data.

For more details, see the [NTT Utilities documentation](./src/lib/utils/README.md).

## Documentation

This README provides just a basic guidance. Comprehensive documentation for
this SDK can be found on the
[Threshold Network Docs website](https://docs.threshold.network/app-development/tbtc-v2/tbtc-sdk).
