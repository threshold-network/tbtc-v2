# tBTC v2 SDK

[![build](https://img.shields.io/github/actions/workflow/status/keep-network/tbtc-v2/typescript.yml?branch=main&event=push&label=build)](https://github.com/keep-network/tbtc-v2/actions/workflows/typescript.yml)
[![npm](https://img.shields.io/npm/v/%40keep-network%2Ftbtc-v2.ts)](https://www.npmjs.com/package/@keep-network/tbtc-v2.ts)
[![documentation](https://badgen.net/static/GitBook/Documentation/yellow)](https://docs.threshold.network/app-development/tbtc-v2/tbtc-sdk)

tBTC SDK is a TypeScript library that provides effortless access to the
fundamental features of the tBTC Bitcoin bridge. The SDK allows developers
to integrate tBTC into their own applications and offer the power of
trustless tokenized Bitcoin to their users.

**Table of contents:**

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
receipts reconstructed without a proxy. This includes relayed L1 deposits and
other metadata-bearing integrations while the pause is active.

Ordinary Ethereum deposits and Ethereum redemptions remain available. Custom
proxies without `extraData` that do not use a built-in cross-chain adapter cannot
be classified by this guard and remain available; their integrators must control
their availability independently. Existing deposit receipts,
funding detection, status reads and Bitcoin refund helpers remain available. Do
not send new BTC to previously generated cross-chain addresses. Keep
funded-but-unrevealed receipts for later recovery; the SDK will not reveal
them while this pause is active.

The pause does not move the Bridge's reveal deadline. While the Bridge's
`depositRevealAheadPeriod` (see the contract's `depositParameters()`) is
positive, the Bridge rejects a reveal once the deposit's refund locktime is
less than that period away; after that deadline the deposit can no longer be
minted, and its BTC can only be refunded once the refund locktime has passed.
SDK receipts set the refund locktime 270 days after they are created. Under
the current mainnet settings, where the period is 150 days, a mainnet receipt
must be revealed within 120 days of its creation. The Bridge reads the period
when it processes the reveal, not when the deposit is funded, so a governance
change after funding moves the deadline: an increase brings it forward. While
you hold a funded receipt and the live `depositRevealAheadPeriod` returned by
`depositParameters()` is positive, recalculate its deadline as its decoded
refund locktime minus that period and track it: if it comes before the pause
ends, the deposit can be minted only by a reveal made outside the SDK at or
before the deadline. The receipt's `refundLocktime` is a 4-byte little-endian
Unix timestamp, which `BitcoinLocktimeUtils.locktimeToNumber` decodes from its
hex string. When the period is zero, the Bridge enforces no reveal deadline. A
reveal and an unspent funding output are prerequisites for a sweep, not a
guarantee of one. The tBTC wallets apply a rule of their own, separate from the
Bridge's reveal check and independent of the period: starting 24 hours before a
deposit's refund locktime, they do not accept a deposit sweep proposal that
includes it. A reveal made after that point, including one the Bridge accepts
after the refund locktime, does not reopen the standard sweep path, so the
deposit will not be swept or minted. If the funding output is still unspent,
recover the BTC with a refund transaction once the refund locktime has passed.

A successful destination-chain (L2) `initializeDeposit` transaction only emits
an event for the relayer and does not reveal the deposit by itself. The Bridge
reveal happens when the relayer's L1 transaction lands, so a delayed relayer
can still miss the deadline. Confirm that the L1 Bridge emitted
`DepositRevealed` for the deposit's funding outpoint (funding transaction hash
and output index). The Bridge emits it only for a reveal that passed every check
in force when it executed, including any reveal deadline, so the event alone
confirms the reveal and a later change to the period does not undo it; checking
the event against a deadline computed from the current period can make a
successful reveal look late. A raw
`DepositRevealed` log carries `fundingTxHash` in Bitcoin's internal byte order:
reverse all 32 bytes before comparing it with the txid that a Bitcoin wallet or
explorer displays, or a successful reveal will look missing. The SDK's
`tbtcContracts.bridge.getDepositRevealedEvents` already returns `fundingTxHash`
in display order; `fundingOutputIndex` is the funding output's index either way.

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
