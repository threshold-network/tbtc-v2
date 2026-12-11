# @keep-network/tbtc-v2.ts

## Table of contents

### Namespaces

- [BitcoinNetwork](modules/BitcoinNetwork.md)
- [Chains](modules/Chains.md)
- [GetChainEvents](modules/GetChainEvents.md)
- [WalletState](modules/WalletState.md)

### Enumerations

- [ApiUrl](enums/ApiUrl.md)
- [BitcoinNetwork](enums/BitcoinNetwork-1.md)
- [DepositState](enums/DepositState.md)
- [StarkNetRelayerDepositStatus](enums/StarkNetRelayerDepositStatus.md)
- [WalletState](enums/WalletState-1.md)
- [endpointUrl](enums/endpointUrl.md)

### Classes

- [ArbitrumBitcoinDepositor](classes/ArbitrumBitcoinDepositor.md)
- [ArbitrumExtraDataEncoder](classes/ArbitrumExtraDataEncoder.md)
- [ArbitrumTBTCToken](classes/ArbitrumTBTCToken.md)
- [BaseBitcoinDepositor](classes/BaseBitcoinDepositor.md)
- [BaseTBTCToken](classes/BaseTBTCToken.md)
- [BitcoinClientWithNetworkOverride](classes/BitcoinClientWithNetworkOverride.md)
- [BitcoinTxHash](classes/BitcoinTxHash.md)
- [CrossChainDepositor](classes/CrossChainDepositor.md)
- [Deposit](classes/Deposit.md)
- [DepositFunding](classes/DepositFunding.md)
- [DepositRefund](classes/DepositRefund.md)
- [DepositScript](classes/DepositScript.md)
- [DepositsService](classes/DepositsService.md)
- [ElectrumClient](classes/ElectrumClient.md)
- [EthereumAddress](classes/EthereumAddress.md)
- [EthereumBridge](classes/EthereumBridge.md)
- [EthereumDepositorProxy](classes/EthereumDepositorProxy.md)
- [EthereumExtraDataEncoder](classes/EthereumExtraDataEncoder.md)
- [EthereumL1BitcoinDepositor](classes/EthereumL1BitcoinDepositor.md)
- [EthereumL1BitcoinRedeemer](classes/EthereumL1BitcoinRedeemer.md)
- [EthereumTBTCToken](classes/EthereumTBTCToken.md)
- [EthereumTBTCVault](classes/EthereumTBTCVault.md)
- [EthereumWalletRegistry](classes/EthereumWalletRegistry.md)
- [Hex](classes/Hex.md)
- [MaintenanceService](classes/MaintenanceService.md)
- [OptimisticMinting](classes/OptimisticMinting.md)
- [RedemptionsService](classes/RedemptionsService.md)
- [SolanaAddress](classes/SolanaAddress.md)
- [SolanaDepositorInterface](classes/SolanaDepositorInterface.md)
- [SolanaExtraDataEncoder](classes/SolanaExtraDataEncoder.md)
- [SolanaRelayerDepositConflictError](classes/SolanaRelayerDepositConflictError.md)
- [SolanaRelayerTimeoutError](classes/SolanaRelayerTimeoutError.md)
- [SolanaTBTCToken](classes/SolanaTBTCToken.md)
- [Spv](classes/Spv.md)
- [StarkNetAddress](classes/StarkNetAddress.md)
- [StarkNetBitcoinDepositor](classes/StarkNetBitcoinDepositor.md)
- [StarkNetExtraDataEncoder](classes/StarkNetExtraDataEncoder.md)
- [StarkNetRelayerAbortedError](classes/StarkNetRelayerAbortedError.md)
- [StarkNetRelayerDepositConflictError](classes/StarkNetRelayerDepositConflictError.md)
- [StarkNetTBTCToken](classes/StarkNetTBTCToken.md)
- [TBTC](classes/TBTC.md)
- [TBTCCore](classes/TBTCCore.md)
- [WalletTx](classes/WalletTx.md)

### Interfaces

- [BitcoinClient](interfaces/BitcoinClient.md)
- [BitcoinDepositor](interfaces/BitcoinDepositor.md)
- [BitcoinHeader](interfaces/BitcoinHeader.md)
- [BitcoinRawTx](interfaces/BitcoinRawTx.md)
- [BitcoinRawTxVectors](interfaces/BitcoinRawTxVectors.md)
- [BitcoinSpvProof](interfaces/BitcoinSpvProof.md)
- [BitcoinTx](interfaces/BitcoinTx.md)
- [BitcoinTxMerkleBranch](interfaces/BitcoinTxMerkleBranch.md)
- [BitcoinTxOutpoint](interfaces/BitcoinTxOutpoint.md)
- [BitcoinTxOutput](interfaces/BitcoinTxOutput.md)
- [Bridge](interfaces/Bridge.md)
- [ChainEvent](interfaces/ChainEvent.md)
- [ChainIdentifier](interfaces/ChainIdentifier.md)
- [CrossChainContractsLoader](interfaces/CrossChainContractsLoader.md)
- [DepositReceipt](interfaces/DepositReceipt.md)
- [DepositRequest](interfaces/DepositRequest.md)
- [DepositorProxy](interfaces/DepositorProxy.md)
- [DestinationChainTBTCToken](interfaces/DestinationChainTBTCToken.md)
- [ElectrumCredentials](interfaces/ElectrumCredentials.md)
- [EthereumContractConfig](interfaces/EthereumContractConfig.md)
- [ExtraDataEncoder](interfaces/ExtraDataEncoder.md)
- [GaslessDepositResult](interfaces/GaslessDepositResult.md)
- [GaslessRevealPayload](interfaces/GaslessRevealPayload.md)
- [L1BitcoinRedeemer](interfaces/L1BitcoinRedeemer.md)
- [L2BitcoinRedeemer](interfaces/L2BitcoinRedeemer.md)
- [RedeemerProxy](interfaces/RedeemerProxy.md)
- [RedemptionRequest](interfaces/RedemptionRequest.md)
- [RedemptionWallet](interfaces/RedemptionWallet.md)
- [SerializableWallet](interfaces/SerializableWallet.md)
- [StarkNetBitcoinDepositorConfig](interfaces/StarkNetBitcoinDepositorConfig.md)
- [StarkNetTBTCTokenConfig](interfaces/StarkNetTBTCTokenConfig.md)
- [TBTCToken](interfaces/TBTCToken.md)
- [TBTCVault](interfaces/TBTCVault.md)
- [ValidRedemptionWallet](interfaces/ValidRedemptionWallet.md)
- [Wallet](interfaces/Wallet.md)
- [WalletRegistry](interfaces/WalletRegistry.md)

### Type Aliases

- [BitcoinTxInput](README.md#bitcointxinput)
- [BitcoinUtxo](README.md#bitcoinutxo)
- [ChainMapping](README.md#chainmapping)
- [CrossChainContracts](README.md#crosschaincontracts)
- [CrossChainDepositorMode](README.md#crosschaindepositormode)
- [CrossChainExtraDataEncoder](README.md#crosschainextradataencoder)
- [CrossChainInterfaces](README.md#crosschaininterfaces)
- [DepositRevealedEvent](README.md#depositrevealedevent)
- [DestinationChainInterfaces](README.md#destinationchaininterfaces)
- [DestinationChainName](README.md#destinationchainname)
- [DkgResultApprovedEvent](README.md#dkgresultapprovedevent)
- [DkgResultChallengedEvent](README.md#dkgresultchallengedevent)
- [DkgResultSubmittedEvent](README.md#dkgresultsubmittedevent)
- [ElectrumClientOptions](README.md#electrumclientoptions)
- [ErrorMatcherFn](README.md#errormatcherfn)
- [EthereumSigner](README.md#ethereumsigner)
- [ExecutionLoggerFn](README.md#executionloggerfn)
- [GaslessDestination](README.md#gaslessdestination)
- [L1BitcoinDepositor](README.md#l1bitcoindepositor)
- [L1CrossChainContracts](README.md#l1crosschaincontracts)
- [L2BitcoinDepositor](README.md#l2bitcoindepositor)
- [L2Chain](README.md#l2chain)
- [L2CrossChainContracts](README.md#l2crosschaincontracts)
- [L2TBTCToken](README.md#l2tbtctoken)
- [NewWalletRegisteredEvent](README.md#newwalletregisteredevent)
- [OptimisticMintingCancelledEvent](README.md#optimisticmintingcancelledevent)
- [OptimisticMintingFinalizedEvent](README.md#optimisticmintingfinalizedevent)
- [OptimisticMintingRequest](README.md#optimisticmintingrequest)
- [OptimisticMintingRequestedEvent](README.md#optimisticmintingrequestedevent)
- [RedemptionRequestedEvent](README.md#redemptionrequestedevent)
- [RedemptionTimedOutEvent](README.md#redemptiontimedoutevent)
- [RedemptionsCompletedEvent](README.md#redemptionscompletedevent)
- [RelayerAbortedError](README.md#relayerabortederror)
- [RetrierFn](README.md#retrierfn)
- [StarkNetDepositorConfig](README.md#starknetdepositorconfig)
- [StarkNetProvider](README.md#starknetprovider)
- [TBTCContracts](README.md#tbtccontracts)

### Variables

- [ArbitrumCrossChainExtraDataEncoder](README.md#arbitrumcrosschainextradataencoder)
- [ArbitrumL2BitcoinDepositor](README.md#arbitruml2bitcoindepositor)
- [ArbitrumL2TBTCToken](README.md#arbitruml2tbtctoken)
- [BaseL2BitcoinDepositor](README.md#basel2bitcoindepositor)
- [BaseL2TBTCToken](README.md#basel2tbtctoken)
- [BitcoinAddressConverter](README.md#bitcoinaddressconverter)
- [BitcoinCompactSizeUint](README.md#bitcoincompactsizeuint)
- [BitcoinHashUtils](README.md#bitcoinhashutils)
- [BitcoinHeaderSerializer](README.md#bitcoinheaderserializer)
- [BitcoinLocktimeUtils](README.md#bitcoinlocktimeutils)
- [BitcoinPrivateKeyUtils](README.md#bitcoinprivatekeyutils)
- [BitcoinPublicKeyUtils](README.md#bitcoinpublickeyutils)
- [BitcoinScriptUtils](README.md#bitcoinscriptutils)
- [BitcoinTargetConverter](README.md#bitcointargetconverter)
- [ChainMappings](README.md#chainmappings)
- [DEPOSIT\_REFUND\_LOCKTIME\_DURATION\_SECONDS](README.md#deposit_refund_locktime_duration_seconds)
- [EthereumCrossChainExtraDataEncoder](README.md#ethereumcrosschainextradataencoder)
- [RelayerAbortedError](README.md#relayerabortederror-1)
- [SUPPORTED\_GASLESS\_CHAINS](README.md#supported_gasless_chains)
- [SolanaCrossChainExtraDataEncoder](README.md#solanacrosschainextradataencoder)
- [StarkNetCrossChainExtraDataEncoder](README.md#starknetcrosschainextradataencoder)
- [StarkNetDepositor](README.md#starknetdepositor)
- [WORMHOLE\_CHAIN\_IDS](README.md#wormhole_chain_ids)
- [WORMHOLE\_NTT\_CHAIN\_IDS](README.md#wormhole_ntt_chain_ids)
- [tbtcABI](README.md#tbtcabi)

### Functions

- [amountToSatoshi](README.md#amounttosatoshi)
- [assembleBitcoinSpvProof](README.md#assemblebitcoinspvproof)
- [backoffRetrier](README.md#backoffretrier)
- [chainIdFromSigner](README.md#chainidfromsigner)
- [computeElectrumScriptHash](README.md#computeelectrumscripthash)
- [decodeDestinationReceiver](README.md#decodedestinationreceiver)
- [encodeDestinationReceiver](README.md#encodedestinationreceiver)
- [ethereumAddressFromSigner](README.md#ethereumaddressfromsigner)
- [ethereumCrossChainContractsLoader](README.md#ethereumcrosschaincontractsloader)
- [extractBitcoinRawTxVectors](README.md#extractbitcoinrawtxvectors)
- [getChainIdFromEncodedReceiver](README.md#getchainidfromencodedreceiver)
- [getRecipientFromEncodedReceiver](README.md#getrecipientfromencodedreceiver)
- [isValidEncodedReceiver](README.md#isvalidencodedreceiver)
- [isValidNttRecipient](README.md#isvalidnttrecipient)
- [loadArbitrumCrossChainContracts](README.md#loadarbitrumcrosschaincontracts)
- [loadArbitrumCrossChainInterfaces](README.md#loadarbitrumcrosschaininterfaces)
- [loadBaseCrossChainContracts](README.md#loadbasecrosschaincontracts)
- [loadBaseCrossChainInterfaces](README.md#loadbasecrosschaininterfaces)
- [loadEthereumCoreContracts](README.md#loadethereumcorecontracts)
- [loadSolanaCrossChainInterfaces](README.md#loadsolanacrosschaininterfaces)
- [loadStarkNetCrossChainContracts](README.md#loadstarknetcrosschaincontracts)
- [loadStarkNetCrossChainInterfaces](README.md#loadstarknetcrosschaininterfaces)
- [normalizeNttRecipient](README.md#normalizenttrecipient)
- [packRevealDepositParameters](README.md#packrevealdepositparameters)
- [resolveProviderChainId](README.md#resolveproviderchainid)
- [retryAll](README.md#retryall)
- [skipRetryWhenMatched](README.md#skipretrywhenmatched)
- [toBitcoinJsLibNetwork](README.md#tobitcoinjslibnetwork)
- [validateBitcoinHeadersChain](README.md#validatebitcoinheaderschain)
- [validateBitcoinSpvProof](README.md#validatebitcoinspvproof)
- [validateDepositReceipt](README.md#validatedepositreceipt)
- [validateProviderChain](README.md#validateproviderchain)

## Type Aliases

### BitcoinTxInput

Ƭ **BitcoinTxInput**: [`BitcoinTxOutpoint`](interfaces/BitcoinTxOutpoint.md) & \{ `scriptSig`: [`Hex`](classes/Hex.md)  }

Data about a Bitcoin transaction input.

#### Defined in

[src/lib/bitcoin/tx.ts:63](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/tx.ts#L63)

___

### BitcoinUtxo

Ƭ **BitcoinUtxo**: [`BitcoinTxOutpoint`](interfaces/BitcoinTxOutpoint.md) & \{ `value`: `BigNumber`  }

Data about a Bitcoin unspent transaction output.

#### Defined in

[src/lib/bitcoin/tx.ts:93](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/tx.ts#L93)

___

### ChainMapping

Ƭ **ChainMapping**: `Object`

Type representing a mapping between specific L1 and L2 chains.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `arbitrum?` | [`Arbitrum`](enums/Chains.Arbitrum.md) | Identifier of the Arbitrum L2 chain. |
| `base?` | [`Base`](enums/Chains.Base.md) | Identifier of the Base L2 chain. |
| `ethereum?` | [`Ethereum`](enums/Chains.Ethereum.md) | Identifier of the Ethereum L1 chain. |
| `optimism?` | [`Optimism`](enums/Chains.Optimism.md) | Identifier of the Optimism L2 chain. |
| `solana?` | [`Solana`](enums/Chains.Solana.md) | Identifier of the Solana chain. |
| `starknet?` | [`StarkNet`](enums/Chains.StarkNet.md) | Identifier of the StarkNet L2 chain. |
| `sui?` | [`Sui`](enums/Chains.Sui.md) | Identifier of the SUI L2 chain. |

#### Defined in

[src/lib/contracts/chain.ts:87](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L87)

___

### CrossChainContracts

Ƭ **CrossChainContracts**: [`CrossChainInterfaces`](README.md#crosschaininterfaces)

**`Deprecated`**

Use CrossChainInterfaces instead

#### Defined in

[src/lib/contracts/cross-chain.ts:253](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L253)

___

### CrossChainDepositorMode

Ƭ **CrossChainDepositorMode**: ``"L2Transaction"`` \| ``"L1Transaction"``

Mode of operation for the cross-chain depositor proxy:
- [L2Transaction]: The proxy will reveal the deposit using a transaction on
  the L2 chain. The tBTC system is responsible for relaying the deposit to
  the tBTC L1 chain.
- [L1Transaction]: The proxy will directly reveal the deposit using a
  transaction on the tBTC L1 chain.

#### Defined in

[src/services/deposits/cross-chain.ts:21](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/cross-chain.ts#L21)

___

### CrossChainExtraDataEncoder

Ƭ **CrossChainExtraDataEncoder**: [`ExtraDataEncoder`](interfaces/ExtraDataEncoder.md)

**`Deprecated`**

Use ExtraDataEncoder instead

#### Defined in

[src/lib/contracts/cross-chain.ts:273](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L273)

___

### CrossChainInterfaces

Ƭ **CrossChainInterfaces**: [`DestinationChainInterfaces`](README.md#destinationchaininterfaces) & [`L1CrossChainContracts`](README.md#l1crosschaincontracts)

Convenience type aggregating TBTC cross-chain contracts forming a connector
between TBTC L1 ledger chain and a specific supported destination chain.

#### Defined in

[src/lib/contracts/cross-chain.ts:14](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L14)

___

### DepositRevealedEvent

Ƭ **DepositRevealedEvent**: [`DepositReceipt`](interfaces/DepositReceipt.md) & `Pick`\<[`DepositRequest`](interfaces/DepositRequest.md), ``"amount"`` \| ``"vault"``\> & \{ `fundingOutputIndex`: `number` ; `fundingTxHash`: [`BitcoinTxHash`](classes/BitcoinTxHash.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted on deposit reveal to the on-chain bridge.

#### Defined in

[src/lib/contracts/bridge.ts:346](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L346)

___

### DestinationChainInterfaces

Ƭ **DestinationChainInterfaces**: `Object`

Aggregates destination chain-specific TBTC cross-chain contracts.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `destinationChainBitcoinDepositor` | [`BitcoinDepositor`](interfaces/BitcoinDepositor.md) |
| `destinationChainTbtcToken` | [`DestinationChainTBTCToken`](interfaces/DestinationChainTBTCToken.md) |
| `l2BitcoinRedeemer?` | [`L2BitcoinRedeemer`](interfaces/L2BitcoinRedeemer.md) |

#### Defined in

[src/lib/contracts/cross-chain.ts:20](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L20)

___

### DestinationChainName

Ƭ **DestinationChainName**: `Exclude`\<keyof typeof [`Chains`](modules/Chains.md), ``"Ethereum"`` \| ``"Optimism"``\>

Destination chains supported by tBTC v2 contracts.

Excluded:
- Ethereum: The L1 hub, never a destination.
- Optimism: Chain-ID mapping exists for NTT config purposes only; no SDK
  contract-loader artifact exists yet, so it cannot be a valid runtime
  destination.

#### Defined in

[src/lib/contracts/chain.ts:74](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L74)

___

### DkgResultApprovedEvent

Ƭ **DkgResultApprovedEvent**: \{ `approver`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `resultHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is approved on the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:73](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L73)

___

### DkgResultChallengedEvent

Ƭ **DkgResultChallengedEvent**: \{ `challenger`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `reason`: `string` ; `resultHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is challenged on the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:88](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L88)

___

### DkgResultSubmittedEvent

Ƭ **DkgResultSubmittedEvent**: \{ `result`: `DkgResult` ; `resultHash`: [`Hex`](classes/Hex.md) ; `seed`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is submitted to the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:54](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L54)

___

### ElectrumClientOptions

Ƭ **ElectrumClientOptions**: `object`

Additional options used by the Electrum server.

#### Defined in

[src/lib/electrum/client.ts:54](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/electrum/client.ts#L54)

___

### ErrorMatcherFn

Ƭ **ErrorMatcherFn**: (`err`: `unknown`) => `boolean`

#### Type declaration

▸ (`err`): `boolean`

##### Parameters

| Name | Type |
| :------ | :------ |
| `err` | `unknown` |

##### Returns

`boolean`

#### Defined in

[src/lib/utils/backoff.ts:42](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L42)

___

### EthereumSigner

Ƭ **EthereumSigner**: `Signer` \| `Provider`

Represents an ethers v5 signer or provider. Signers (from @ethersproject/abstract-signer)
can submit transactions; providers (from @ethersproject/abstract-provider) provide read-only access.

#### Defined in

[src/lib/ethereum/index.ts:26](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/index.ts#L26)

___

### ExecutionLoggerFn

Ƭ **ExecutionLoggerFn**: (`msg`: `string`) => `void`

A function that is called with execution status messages.

#### Type declaration

▸ (`msg`): `void`

##### Parameters

| Name | Type |
| :------ | :------ |
| `msg` | `string` |

##### Returns

`void`

#### Defined in

[src/lib/utils/backoff.ts:56](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L56)

___

### GaslessDestination

Ƭ **GaslessDestination**: typeof [`SUPPORTED_GASLESS_CHAINS`](README.md#supported_gasless_chains)[`number`]

Destination chain name accepted by `initiateGaslessDeposit` and
`buildGaslessRelayPayload`. Derived from `SUPPORTED_GASLESS_CHAINS`.

#### Defined in

[src/services/deposits/deposits-service.ts:47](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposits-service.ts#L47)

___

### L1BitcoinDepositor

Ƭ **L1BitcoinDepositor**: [`BitcoinDepositor`](interfaces/BitcoinDepositor.md) & \{ `extraDataEncoder`: () => [`ExtraDataEncoder`](interfaces/ExtraDataEncoder.md) ; `getChainIdentifier`: () => [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `getDepositState`: (`depositId`: `string`) => `Promise`\<[`DepositState`](enums/DepositState.md)\> ; `initializeDeposit`: (`depositTx`: [`BitcoinRawTxVectors`](interfaces/BitcoinRawTxVectors.md), `depositOutputIndex`: `number`, `deposit`: [`DepositReceipt`](interfaces/DepositReceipt.md), `vault?`: [`ChainIdentifier`](interfaces/ChainIdentifier.md)) => `Promise`\<`any`\>  }

Interface for communication with the L1BitcoinDepositor on-chain contract
specific to the given L2 chain, deployed on the L1 chain.

#### Defined in

[src/lib/contracts/cross-chain.ts:164](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L164)

___

### L1CrossChainContracts

Ƭ **L1CrossChainContracts**: `Object`

Aggregates L1-specific TBTC cross-chain contracts.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `l1BitcoinDepositor` | [`L1BitcoinDepositor`](README.md#l1bitcoindepositor) |
| `l1BitcoinRedeemer` | [`L1BitcoinRedeemer`](interfaces/L1BitcoinRedeemer.md) \| ``null`` |

#### Defined in

[src/lib/contracts/cross-chain.ts:29](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L29)

___

### L2BitcoinDepositor

Ƭ **L2BitcoinDepositor**: [`BitcoinDepositor`](interfaces/BitcoinDepositor.md)

**`Deprecated`**

Use BitcoinDepositor instead

#### Defined in

[src/lib/contracts/cross-chain.ts:268](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L268)

___

### L2Chain

Ƭ **L2Chain**: [`DestinationChainName`](README.md#destinationchainname)

**`Deprecated`**

Use DestinationChainName instead

#### Defined in

[src/lib/contracts/chain.ts:82](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L82)

___

### L2CrossChainContracts

Ƭ **L2CrossChainContracts**: [`DestinationChainInterfaces`](README.md#destinationchaininterfaces)

**`Deprecated`**

Use DestinationChainInterfaces instead

#### Defined in

[src/lib/contracts/cross-chain.ts:258](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L258)

___

### L2TBTCToken

Ƭ **L2TBTCToken**: [`DestinationChainTBTCToken`](interfaces/DestinationChainTBTCToken.md)

**`Deprecated`**

Use DestinationChainTBTCToken instead

#### Defined in

[src/lib/contracts/cross-chain.ts:263](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/cross-chain.ts#L263)

___

### NewWalletRegisteredEvent

Ƭ **NewWalletRegisteredEvent**: \{ `ecdsaWalletID`: [`Hex`](classes/Hex.md) ; `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when new wallet is registered on the on-chain bridge.

#### Defined in

[src/lib/contracts/bridge.ts:535](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L535)

___

### OptimisticMintingCancelledEvent

Ƭ **OptimisticMintingCancelledEvent**: \{ `depositKey`: [`Hex`](classes/Hex.md) ; `guardian`: [`ChainIdentifier`](interfaces/ChainIdentifier.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event that is emitted when an optimistic minting request
is cancelled on chain.

#### Defined in

[src/lib/contracts/tbtc-vault.ts:170](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/tbtc-vault.ts#L170)

___

### OptimisticMintingFinalizedEvent

Ƭ **OptimisticMintingFinalizedEvent**: \{ `depositKey`: [`Hex`](classes/Hex.md) ; `depositor`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `minter`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `optimisticMintingDebt`: `BigNumber`  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event that is emitted when an optimistic minting request
is finalized on chain.

#### Defined in

[src/lib/contracts/tbtc-vault.ts:186](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/tbtc-vault.ts#L186)

___

### OptimisticMintingRequest

Ƭ **OptimisticMintingRequest**: `Object`

Represents optimistic minting request for the given deposit revealed to the
Bridge.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `finalizedAt` | `number` | UNIX timestamp at which the optimistic minting was finalized. 0 if not yet finalized. |
| `requestedAt` | `number` | UNIX timestamp at which the optimistic minting was requested. |

#### Defined in

[src/lib/contracts/tbtc-vault.ts:120](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/tbtc-vault.ts#L120)

___

### OptimisticMintingRequestedEvent

Ƭ **OptimisticMintingRequestedEvent**: \{ `amount`: `BigNumber` ; `depositKey`: [`Hex`](classes/Hex.md) ; `depositor`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `fundingOutputIndex`: `number` ; `fundingTxHash`: [`BitcoinTxHash`](classes/BitcoinTxHash.md) ; `minter`: [`ChainIdentifier`](interfaces/ChainIdentifier.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event that is emitted when a new optimistic minting is requested
on chain.

#### Defined in

[src/lib/contracts/tbtc-vault.ts:136](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/tbtc-vault.ts#L136)

___

### RedemptionRequestedEvent

Ƭ **RedemptionRequestedEvent**: `Omit`\<[`RedemptionRequest`](interfaces/RedemptionRequest.md), ``"requestedAt"``\> & \{ `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted on redemption request.

#### Defined in

[src/lib/contracts/bridge.ts:397](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L397)

___

### RedemptionTimedOutEvent

Ƭ **RedemptionTimedOutEvent**: [`ChainEvent`](interfaces/ChainEvent.md) & \{ `redeemerOutputScript`: [`Hex`](classes/Hex.md) ; `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  }

Represents an event emitted when a redemption request's timeout is
reported and processed on-chain. Expiration of the redemption timeout
alone does not emit this event; it fires only once the timeout report is
accepted. `redeemerOutputScript` is reported without its CompactSize
length prefix.

#### Defined in

[src/lib/contracts/bridge.ts:426](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L426)

___

### RedemptionsCompletedEvent

Ƭ **RedemptionsCompletedEvent**: [`ChainEvent`](interfaces/ChainEvent.md) & \{ `redemptionTxHash`: [`BitcoinTxHash`](classes/BitcoinTxHash.md) ; `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  }

Represents an event emitted when a redemption transaction's SPV proof is
accepted on-chain. `redemptionTxHash` is reported in explorer/display byte
order, i.e. reversed relative to the transaction's internal Bitcoin byte
order.

#### Defined in

[src/lib/contracts/bridge.ts:413](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L413)

___

### RelayerAbortedError

Ƭ **RelayerAbortedError**: [`StarkNetRelayerAbortedError`](classes/StarkNetRelayerAbortedError.md)

#### Defined in

[src/lib/starknet/starknet-depositor.ts:176](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L176)

[src/lib/starknet/starknet-depositor.ts:177](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L177)

___

### RetrierFn

Ƭ **RetrierFn**\<`T`\>: (`fn`: () => `Promise`\<`T`\>) => `Promise`\<`T`\>

#### Type parameters

| Name |
| :------ |
| `T` |

#### Type declaration

▸ (`fn`): `Promise`\<`T`\>

##### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `fn` | () => `Promise`\<`T`\> | The function to be retried. |

##### Returns

`Promise`\<`T`\>

#### Defined in

[src/lib/utils/backoff.ts:51](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L51)

___

### StarkNetDepositorConfig

Ƭ **StarkNetDepositorConfig**: [`StarkNetBitcoinDepositorConfig`](interfaces/StarkNetBitcoinDepositorConfig.md)

**`Deprecated`**

Use StarkNetBitcoinDepositorConfig instead

#### Defined in

[src/lib/starknet/starknet-depositor.ts:199](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L199)

___

### StarkNetProvider

Ƭ **StarkNetProvider**: `Provider` \| `Account`

Represents a StarkNet provider that can be either a Provider or Account instance.
This follows the pattern similar to Solana's Connection type.

- Provider: For read-only operations (e.g., balance queries)
- Account: For write operations (e.g., transactions)

#### Defined in

[src/lib/starknet/types.ts:10](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/types.ts#L10)

___

### TBTCContracts

Ƭ **TBTCContracts**: `Object`

Convenience type aggregating all TBTC core contracts.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridge` | [`Bridge`](interfaces/Bridge.md) |
| `tbtcToken` | [`TBTCToken`](interfaces/TBTCToken.md) |
| `tbtcVault` | [`TBTCVault`](interfaces/TBTCVault.md) |
| `walletRegistry` | [`WalletRegistry`](interfaces/WalletRegistry.md) |

#### Defined in

[src/lib/contracts/index.ts:19](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/index.ts#L19)

## Variables

### ArbitrumCrossChainExtraDataEncoder

• `Const` **ArbitrumCrossChainExtraDataEncoder**: typeof [`ArbitrumExtraDataEncoder`](classes/ArbitrumExtraDataEncoder.md) = `ArbitrumExtraDataEncoder`

**`Deprecated`**

Use ArbitrumExtraDataEncoder instead

#### Defined in

[src/lib/arbitrum/l2-bitcoin-depositor.ts:159](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/l2-bitcoin-depositor.ts#L159)

___

### ArbitrumL2BitcoinDepositor

• `Const` **ArbitrumL2BitcoinDepositor**: typeof [`ArbitrumBitcoinDepositor`](classes/ArbitrumBitcoinDepositor.md) = `ArbitrumBitcoinDepositor`

**`Deprecated`**

Use ArbitrumBitcoinDepositor instead

#### Defined in

[src/lib/arbitrum/l2-bitcoin-depositor.ts:154](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/l2-bitcoin-depositor.ts#L154)

___

### ArbitrumL2TBTCToken

• `Const` **ArbitrumL2TBTCToken**: typeof [`ArbitrumTBTCToken`](classes/ArbitrumTBTCToken.md) = `ArbitrumTBTCToken`

**`Deprecated`**

Use ArbitrumTBTCToken instead

#### Defined in

[src/lib/arbitrum/l2-tbtc-token.ts:63](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/l2-tbtc-token.ts#L63)

___

### BaseL2BitcoinDepositor

• `Const` **BaseL2BitcoinDepositor**: typeof [`BaseBitcoinDepositor`](classes/BaseBitcoinDepositor.md) = `BaseBitcoinDepositor`

**`Deprecated`**

Use BaseBitcoinDepositor instead

#### Defined in

[src/lib/base/l2-bitcoin-depositor.ts:124](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/base/l2-bitcoin-depositor.ts#L124)

___

### BaseL2TBTCToken

• `Const` **BaseL2TBTCToken**: typeof [`BaseTBTCToken`](classes/BaseTBTCToken.md) = `BaseTBTCToken`

**`Deprecated`**

Use BaseTBTCToken instead

#### Defined in

[src/lib/base/l2-tbtc-token.ts:64](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/base/l2-tbtc-token.ts#L64)

___

### BitcoinAddressConverter

• `Const` **BitcoinAddressConverter**: `Object`

Utility functions allowing to perform Bitcoin address conversions.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `addressToOutputScript` | (`address`: `string`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => [`Hex`](classes/Hex.md) |
| `addressToPublicKeyHash` | (`address`: `string`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => [`Hex`](classes/Hex.md) |
| `outputScriptToAddress` | (`script`: [`Hex`](classes/Hex.md), `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `string` |
| `publicKeyHashToAddress` | (`publicKeyHash`: [`Hex`](classes/Hex.md), `witness`: `boolean`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `string` |
| `publicKeyToAddress` | (`publicKey`: [`Hex`](classes/Hex.md), `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md), `witness`: `boolean`) => `string` |

#### Defined in

[src/lib/bitcoin/address.ts:112](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/address.ts#L112)

___

### BitcoinCompactSizeUint

• `Const` **BitcoinCompactSizeUint**: `Object`

Utility functions allowing to deal with Bitcoin compact size uints.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `read` | (`varLenData`: [`Hex`](classes/Hex.md)) => \{ `byteLength`: `number` ; `value`: `number`  } |

#### Defined in

[src/lib/bitcoin/csuint.ts:50](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/csuint.ts#L50)

___

### BitcoinHashUtils

• `Const` **BitcoinHashUtils**: `Object`

Utility functions allowing to deal with Bitcoin hashes.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `computeHash160` | (`text`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |
| `computeHash256` | (`text`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |
| `computeSha256` | (`text`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |
| `hashLEToBigNumber` | (`hash`: [`Hex`](classes/Hex.md)) => `BigNumber` |

#### Defined in

[src/lib/bitcoin/hash.ts:53](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/hash.ts#L53)

___

### BitcoinHeaderSerializer

• `Const` **BitcoinHeaderSerializer**: `Object`

Utility functions allowing to serialize and deserialize Bitcoin block headers.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `deserializeHeader` | (`rawHeader`: [`Hex`](classes/Hex.md)) => [`BitcoinHeader`](interfaces/BitcoinHeader.md) |
| `deserializeHeadersChain` | (`rawHeadersChain`: [`Hex`](classes/Hex.md)) => [`BitcoinHeader`](interfaces/BitcoinHeader.md)[] |
| `serializeHeader` | (`header`: [`BitcoinHeader`](interfaces/BitcoinHeader.md)) => [`Hex`](classes/Hex.md) |

#### Defined in

[src/lib/bitcoin/header.ts:109](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/header.ts#L109)

___

### BitcoinLocktimeUtils

• `Const` **BitcoinLocktimeUtils**: `Object`

Utility functions allowing to deal with Bitcoin locktime.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `calculateLocktime` | (`locktimeStartedAt`: `number`, `locktimeDuration`: `number`) => [`Hex`](classes/Hex.md) |
| `locktimeToNumber` | (`locktimeLE`: `string` \| `Buffer`\<`ArrayBufferLike`\>) => `number` |

#### Defined in

[src/lib/bitcoin/tx.ts:234](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/tx.ts#L234)

___

### BitcoinPrivateKeyUtils

• `Const` **BitcoinPrivateKeyUtils**: `Object`

Utility functions allowing to perform operations on Bitcoin ECDSA private keys.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `createKeyPair` | (`privateKey`: `string`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `ECPairInterface` |

#### Defined in

[src/lib/bitcoin/ecdsa-key.ts:77](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/ecdsa-key.ts#L77)

___

### BitcoinPublicKeyUtils

• `Const` **BitcoinPublicKeyUtils**: `Object`

Utility functions allowing to perform operations on Bitcoin ECDSA public keys.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `compressPublicKey` | (`publicKey`: [`Hex`](classes/Hex.md)) => `string` |
| `isCompressedPublicKey` | (`publicKey`: [`Hex`](classes/Hex.md)) => `boolean` |

#### Defined in

[src/lib/bitcoin/ecdsa-key.ts:51](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/ecdsa-key.ts#L51)

___

### BitcoinScriptUtils

• `Const` **BitcoinScriptUtils**: `Object`

Utility functions allowing to deal with Bitcoin scripts.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `isP2PKHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2SHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2WPKHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2WSHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |

#### Defined in

[src/lib/bitcoin/script.ts:63](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/script.ts#L63)

___

### BitcoinTargetConverter

• `Const` **BitcoinTargetConverter**: `Object`

Utility functions allowing to perform Bitcoin target conversions.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitsToTarget` | (`bits`: `number`) => `BigNumber` |
| `targetToDifficulty` | (`target`: `BigNumber`) => `BigNumber` |

#### Defined in

[src/lib/bitcoin/header.ts:268](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/header.ts#L268)

___

### ChainMappings

• `Const` **ChainMappings**: [`ChainMapping`](README.md#chainmapping)[]

List of chain mappings supported by tBTC v2 contracts.

#### Defined in

[src/lib/contracts/chain.ts:124](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L124)

___

### DEPOSIT\_REFUND\_LOCKTIME\_DURATION\_SECONDS

• `Const` **DEPOSIT\_REFUND\_LOCKTIME\_DURATION\_SECONDS**: ``15552000``

Deposit refund locktime duration in seconds.
This is 180 days (6 months assuming 1 month = 30 days).

#### Defined in

[src/services/deposits/deposits-service.ts:186](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposits-service.ts#L186)

___

### EthereumCrossChainExtraDataEncoder

• `Const` **EthereumCrossChainExtraDataEncoder**: typeof [`EthereumExtraDataEncoder`](classes/EthereumExtraDataEncoder.md) = `EthereumExtraDataEncoder`

**`Deprecated`**

Use EthereumExtraDataEncoder instead

#### Defined in

[src/lib/ethereum/l1-bitcoin-depositor.ts:215](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/l1-bitcoin-depositor.ts#L215)

___

### RelayerAbortedError

• `Const` **RelayerAbortedError**: typeof [`StarkNetRelayerAbortedError`](classes/StarkNetRelayerAbortedError.md) = `StarkNetRelayerAbortedError`

**`Deprecated`**

Use StarkNetRelayerAbortedError instead

#### Defined in

[src/lib/starknet/starknet-depositor.ts:176](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L176)

[src/lib/starknet/starknet-depositor.ts:177](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L177)

___

### SUPPORTED\_GASLESS\_CHAINS

• `Const` **SUPPORTED\_GASLESS\_CHAINS**: readonly [``"L1"``, ``"Arbitrum"``, ``"Base"``]

Canonical list of destination chains supported by the gasless deposit flow.
Literal source of truth; `GaslessDestination` is derived from it so the
type and runtime list cannot drift.

StarkNet and Sui are deliberately excluded: `initiateL2GaslessDeposit`'s
owner-match check always parses the caller-supplied `depositOwner` as an
`EthereumAddress` (20-byte identifier) and compares it against the
resolved deposit owner, which for StarkNet/Sui is a StarkNetAddress/
SuiAddress (32-byte native identifier) - the two can never be equal, so
every gasless deposit call for those chains would throw unconditionally.
Re-adding either name here requires first making that comparison
chain-aware (see the resolved deposit owner's own identifier type,
not a forced EthereumAddress parse).

#### Defined in

[src/services/deposits/deposits-service.ts:41](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposits-service.ts#L41)

___

### SolanaCrossChainExtraDataEncoder

• `Const` **SolanaCrossChainExtraDataEncoder**: typeof [`SolanaExtraDataEncoder`](classes/SolanaExtraDataEncoder.md) = `SolanaExtraDataEncoder`

**`Deprecated`**

Use SolanaExtraDataEncoder instead

#### Defined in

[src/lib/solana/extra-data-encoder.ts:61](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/solana/extra-data-encoder.ts#L61)

___

### StarkNetCrossChainExtraDataEncoder

• `Const` **StarkNetCrossChainExtraDataEncoder**: typeof [`StarkNetExtraDataEncoder`](classes/StarkNetExtraDataEncoder.md) = `StarkNetExtraDataEncoder`

**`Deprecated`**

Use StarkNetExtraDataEncoder instead

#### Defined in

[src/lib/starknet/extra-data-encoder.ts:67](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/extra-data-encoder.ts#L67)

___

### StarkNetDepositor

• `Const` **StarkNetDepositor**: typeof [`StarkNetBitcoinDepositor`](classes/StarkNetBitcoinDepositor.md) = `StarkNetBitcoinDepositor`

**`Deprecated`**

Use StarkNetBitcoinDepositor instead

#### Defined in

[src/lib/starknet/starknet-depositor.ts:1127](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L1127)

___

### WORMHOLE\_CHAIN\_IDS

• `Const` **WORMHOLE\_CHAIN\_IDS**: `Object`

Mapping of chain identifiers to their corresponding Wormhole chain IDs.
Use these constants instead of hardcoded chain IDs when configuring Wormhole
routes and Native Token Transfer (NTT) peers.

**`Example`**

```typescript
import { WORMHOLE_CHAIN_IDS, Chains } from "@keep-network/tbtc-v2.ts"

const baseWormholeChain = WORMHOLE_CHAIN_IDS[Chains.Base.BaseSepolia]
```

#### Type declaration

| Name | Type |
| :------ | :------ |
| `1` | ``2`` |
| `10` | ``24`` |
| `11155111` | ``10002`` |
| `11155420` | ``10005`` |
| `42161` | ``23`` |
| `421614` | ``10003`` |
| `5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d` | ``1`` |
| `8453` | ``30`` |
| `84532` | ``10004`` |
| `EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG` | ``1`` |
| `sui:devnet` | ``21`` |
| `sui:mainnet` | ``21`` |
| `sui:testnet` | ``21`` |

#### Defined in

[src/lib/utils/wormhole.ts:15](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/wormhole.ts#L15)

___

### WORMHOLE\_NTT\_CHAIN\_IDS

• `Const` **WORMHOLE\_NTT\_CHAIN\_IDS**: `Object`

EVM-only subset of WORMHOLE_CHAIN_IDS scoped to NTT migration destinations.

Non-EVM chains (Solana, Sui) are intentionally omitted because NTT
fixed-destination depositors are only used for EVM destination chains in
the current migration.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `Arbitrum` | \{ `Arbitrum`: ``23`` ; `ArbitrumSepolia`: ``10003``  } |
| `Arbitrum.Arbitrum` | ``23`` |
| `Arbitrum.ArbitrumSepolia` | ``10003`` |
| `Base` | \{ `Base`: ``30`` ; `BaseSepolia`: ``10004``  } |
| `Base.Base` | ``30`` |
| `Base.BaseSepolia` | ``10004`` |
| `Ethereum` | \{ `Mainnet`: ``2`` ; `Sepolia`: ``10002``  } |
| `Ethereum.Mainnet` | ``2`` |
| `Ethereum.Sepolia` | ``10002`` |
| `Optimism` | \{ `Optimism`: ``24`` ; `OptimismSepolia`: ``10005``  } |
| `Optimism.Optimism` | ``24`` |
| `Optimism.OptimismSepolia` | ``10005`` |

#### Defined in

[src/lib/utils/wormhole.ts:38](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/wormhole.ts#L38)

___

### tbtcABI

• `Const` **tbtcABI**: `StarkNetABIEntry`[]

tBTC token ABI for StarkNet
Includes standard ERC20 functions needed for tBTC operations

#### Defined in

[src/lib/starknet/abi.ts:26](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/abi.ts#L26)

## Functions

### amountToSatoshi

▸ **amountToSatoshi**(`value`): `BigNumber`

Converts the amount to Satoshi precision.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `value` | `BigNumber` | The amount to be converted. |

#### Returns

`BigNumber`

The amount in Satoshi precision.

#### Defined in

[src/lib/utils/bitcoin.ts:8](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/bitcoin.ts#L8)

___

### assembleBitcoinSpvProof

▸ **assembleBitcoinSpvProof**(`transactionHash`, `requiredConfirmations`, `bitcoinClient`): `Promise`\<[`BitcoinTx`](interfaces/BitcoinTx.md) & [`BitcoinSpvProof`](interfaces/BitcoinSpvProof.md)\>

Assembles a proof that a given transaction was included in the blockchain and
has accumulated the required number of confirmations.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `transactionHash` | [`BitcoinTxHash`](classes/BitcoinTxHash.md) | Hash of the transaction being proven. |
| `requiredConfirmations` | `number` | Required number of confirmations. |
| `bitcoinClient` | [`BitcoinClient`](interfaces/BitcoinClient.md) | Bitcoin client used to interact with the network. |

#### Returns

`Promise`\<[`BitcoinTx`](interfaces/BitcoinTx.md) & [`BitcoinSpvProof`](interfaces/BitcoinSpvProof.md)\>

Bitcoin transaction along with the inclusion proof.

#### Defined in

[src/lib/bitcoin/spv.ts:75](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/spv.ts#L75)

___

### backoffRetrier

▸ **backoffRetrier**\<`T`\>(`retries`, `backoffStepMs?`, `logger?`, `errorMatcher?`): [`RetrierFn`](README.md#retrierfn)\<`T`\>

Returns a retrier that can be passed a function to be retried `retries`
number of times, with exponential backoff. The result will return the
function's return value if no exceptions are thrown. It will only retry if
the function throws an exception matched by `matcher`; {@see retryAll} can
be used to retry no matter the exception, though this is not necessarily
recommended in production.

Example usage:

     await url.get("https://example.com/") // may transiently fail
     // Retries 3 times with exponential backoff, no matter what error is
     // reported by `url.get`.
     backoffRetrier(3)(async () => url.get("https://example.com"))
     // Retries 3 times with exponential backoff, but only if the error
     // message includes "server unavailable".
     backoffRetrier(3, (_) => _.message.includes('server unavailable'))(
       async () => url.get("https://example.com"))
     )

#### Type parameters

| Name |
| :------ |
| `T` |

#### Parameters

| Name | Type | Default value | Description |
| :------ | :------ | :------ | :------ |
| `retries` | `number` | `undefined` | The number of retries to perform before bubbling the failure out. |
| `backoffStepMs` | `number` | `1000` | Initial backoff step in milliseconds that will be increased exponentially for subsequent retry attempts. (default = 1000 ms) |
| `logger` | [`ExecutionLoggerFn`](README.md#executionloggerfn) | `console.debug` | A logger function to pass execution messages. |
| `errorMatcher?` | [`ErrorMatcherFn`](README.md#errormatcherfn) | `retryAll` | A matcher function that receives the error when an exception is thrown, and returns true if the error should lead to a retry. A false return will rethrow the error and terminate the retry loop. |

#### Returns

[`RetrierFn`](README.md#retrierfn)\<`T`\>

A function that can retry any function.

#### Defined in

[src/lib/utils/backoff.ts:89](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L89)

___

### chainIdFromSigner

▸ **chainIdFromSigner**(`signer`): `Promise`\<`string`\>

Resolves the chain ID from the given signer.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | The signer whose chain ID should be resolved. |

#### Returns

`Promise`\<`string`\>

Chain ID as a string.

#### Defined in

[src/lib/ethereum/index.ts:33](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/index.ts#L33)

___

### computeElectrumScriptHash

▸ **computeElectrumScriptHash**(`script`): `string`

Converts a Bitcoin script to an Electrum script hash. See
[Electrum protocol][https://electrumx.readthedocs.io/en/stable/protocol-basics.html#script-hashes](https://electrumx.readthedocs.io/en/stable/protocol-basics.html#script-hashes)

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `script` | [`Hex`](classes/Hex.md) | Bitcoin script as hex string |

#### Returns

`string`

Electrum script hash as a hex string.

#### Defined in

[src/lib/electrum/client.ts:784](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/electrum/client.ts#L784)

___

### decodeDestinationReceiver

▸ **decodeDestinationReceiver**(`encodedReceiver`): `Object`

Reads the chain ID and recipient from a legacy packed receiver.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The 32-byte packed deposit extra data. |

#### Returns

`Object`

The encoded Wormhole chain ID and hex recipient.

| Name | Type |
| :------ | :------ |
| `chainId` | `number` |
| `recipient` | `string` |

**`Deprecated`**

Fixed-destination depositors store the chain ID in their
configuration and the full recipient in the extra data.

#### Defined in

[src/lib/utils/ntt.ts:154](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L154)

___

### encodeDestinationReceiver

▸ **encodeDestinationReceiver**(`chainId`, `recipient`): [`Hex`](classes/Hex.md)

Packs the Wormhole chain ID and a 20-byte recipient for legacy depositors.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `chainId` | `number` | The legacy depositor's uint16 Wormhole chain ID. |
| `recipient` | `string` | A 20-byte address prefixed with 0x. |

#### Returns

[`Hex`](classes/Hex.md)

The legacy 32-byte packed receiver.

**`Deprecated`**

Use `normalizeNttRecipient` for fixed-destination deposits.

#### Defined in

[src/lib/utils/ntt.ts:132](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L132)

___

### ethereumAddressFromSigner

▸ **ethereumAddressFromSigner**(`signer`): `Promise`\<[`EthereumAddress`](classes/EthereumAddress.md) \| `undefined`\>

Resolves the Ethereum address tied to the given signer. The address
cannot be resolved for signers that works in the read-only mode

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | The signer whose address should be resolved. |

#### Returns

`Promise`\<[`EthereumAddress`](classes/EthereumAddress.md) \| `undefined`\>

Ethereum address or undefined for read-only signers.

**`Throws`**

Throws an error if the address of the signer is not a proper
        Ethereum address.

#### Defined in

[src/lib/ethereum/index.ts:55](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/index.ts#L55)

___

### ethereumCrossChainContractsLoader

▸ **ethereumCrossChainContractsLoader**(`signer`, `chainId`): `Promise`\<[`CrossChainContractsLoader`](interfaces/CrossChainContractsLoader.md)\>

Creates the Ethereum implementation of tBTC cross-chain contracts loader.
The provided signer is attached to loaded L1 contracts. The given
Ethereum chain ID is used to load the L1 contracts and resolve the chain
mapping that provides corresponding L2 chains IDs.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | Ethereum L1 signer. |
| `chainId` | [`Ethereum`](enums/Chains.Ethereum.md) | Ethereum L1 chain ID. |

#### Returns

`Promise`\<[`CrossChainContractsLoader`](interfaces/CrossChainContractsLoader.md)\>

Loader for tBTC cross-chain contracts.

**`Throws`**

Throws an error if the signer's Ethereum chain ID is other than
        the one used to construct the loader.

#### Defined in

[src/lib/ethereum/cross-chain.ts:29](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/cross-chain.ts#L29)

___

### extractBitcoinRawTxVectors

▸ **extractBitcoinRawTxVectors**(`rawTransaction`): [`BitcoinRawTxVectors`](interfaces/BitcoinRawTxVectors.md)

Decomposes a transaction in the raw representation into version, vector of
inputs, vector of outputs and locktime.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | Transaction in the raw format. |

#### Returns

[`BitcoinRawTxVectors`](interfaces/BitcoinRawTxVectors.md)

Transaction data with fields represented as un-prefixed hex strings.

#### Defined in

[src/lib/bitcoin/tx.ts:133](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/tx.ts#L133)

___

### getChainIdFromEncodedReceiver

▸ **getChainIdFromEncodedReceiver**(`encodedReceiver`): `number`

Reads the chain ID from a legacy packed receiver.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The 32-byte packed deposit extra data. |

#### Returns

`number`

The Wormhole chain ID in the first two bytes.

**`Deprecated`**

Read the fixed-destination depositor's configured chain ID.

#### Defined in

[src/lib/utils/ntt.ts:199](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L199)

___

### getRecipientFromEncodedReceiver

▸ **getRecipientFromEncodedReceiver**(`encodedReceiver`): `string`

Reads the recipient from a legacy packed receiver.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The 32-byte packed deposit extra data. |

#### Returns

`string`

The hex recipient from the low 30 bytes.

**`Deprecated`**

Fixed-destination deposits carry the full recipient as extra data.

#### Defined in

[src/lib/utils/ntt.ts:211](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L211)

___

### isValidEncodedReceiver

▸ **isValidEncodedReceiver**(`encodedReceiver`): `boolean`

Checks the encoding of a legacy packed receiver.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The packed deposit extra data to check. |

#### Returns

`boolean`

True if the input encodes 32 bytes of hex.

**`Deprecated`**

Use `isValidNttRecipient` for fixed-destination deposits.

#### Defined in

[src/lib/utils/ntt.ts:181](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L181)

___

### isValidNttRecipient

▸ **isValidNttRecipient**(`recipient`, `destinationChainId`): `boolean`

Checks whether an NTT recipient's encoding suits a destination chain.

Like `normalizeNttRecipient`, it accepts a zero recipient, which the L1 NTT
depositor rejects on every destination.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `recipient` | `string` \| [`Hex`](classes/Hex.md) | Recipient data to validate. |
| `destinationChainId` | `number` | Wormhole chain ID of the depositor's destination chain. |

#### Returns

`boolean`

True if `normalizeNttRecipient` accepts the recipient for the
         destination chain.

#### Defined in

[src/lib/utils/ntt.ts:113](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L113)

___

### loadArbitrumCrossChainContracts

▸ **loadArbitrumCrossChainContracts**(`signer`, `chainId`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) |
| `chainId` | [`Arbitrum`](enums/Chains.Arbitrum.md) |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

**`Deprecated`**

Use loadArbitrumCrossChainInterfaces instead

#### Defined in

[src/lib/arbitrum/index.ts:62](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/index.ts#L62)

___

### loadArbitrumCrossChainInterfaces

▸ **loadArbitrumCrossChainInterfaces**(`signer`, `chainId`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads Arbitrum implementation of tBTC cross-chain interfaces for the given Arbitrum
chain ID and attaches the given signer there.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | Signer that should be attached to the contracts. |
| `chainId` | [`Arbitrum`](enums/Chains.Arbitrum.md) | Arbitrum chain ID. |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the contracts.

**`Throws`**

Throws an error if the signer's Arbitrum chain ID is other than
        the one used to load contracts.

#### Defined in

[src/lib/arbitrum/index.ts:23](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/index.ts#L23)

___

### loadBaseCrossChainContracts

▸ **loadBaseCrossChainContracts**(`signer`, `chainId`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) |
| `chainId` | [`Base`](enums/Chains.Base.md) |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

**`Deprecated`**

Use loadBaseCrossChainInterfaces instead

#### Defined in

[src/lib/base/index.ts:63](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/base/index.ts#L63)

___

### loadBaseCrossChainInterfaces

▸ **loadBaseCrossChainInterfaces**(`signer`, `chainId`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads Base implementation of tBTC cross-chain contracts for the given Base
chain ID and attaches the given signer there.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | Signer that should be attached to the contracts. |
| `chainId` | [`Base`](enums/Chains.Base.md) | Base chain ID. |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the contracts.

**`Throws`**

Throws an error if the signer's Base chain ID is other than
        the one used to load contracts.

#### Defined in

[src/lib/base/index.ts:23](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/base/index.ts#L23)

___

### loadEthereumCoreContracts

▸ **loadEthereumCoreContracts**(`signer`, `chainId`): `Promise`\<[`TBTCContracts`](README.md#tbtccontracts)\>

Loads Ethereum implementation of tBTC core contracts for the given Ethereum
chain ID and attaches the given signer there.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | Signer that should be attached to tBTC contracts. |
| `chainId` | [`Ethereum`](enums/Chains.Ethereum.md) | Ethereum chain ID. |

#### Returns

`Promise`\<[`TBTCContracts`](README.md#tbtccontracts)\>

Handle to tBTC core contracts.

**`Throws`**

Throws an error if the signer's Ethereum chain ID is other than
        the one used to load tBTC contracts.

#### Defined in

[src/lib/ethereum/index.ts:74](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/index.ts#L74)

___

### loadSolanaCrossChainInterfaces

▸ **loadSolanaCrossChainInterfaces**(`solanaProvider`, `genesisHash`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads Solana implementation of tBTC cross-chain interfaces using
an AnchorProvider (which includes the connection and the wallet).

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `solanaProvider` | `AnchorProvider` | Anchor provider for Solana. Must include both `connection` and `wallet`. |
| `genesisHash` | [`Solana`](enums/Chains.Solana.md) | The expected Solana genesis hash (from `Chains.Solana.*`). |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the cross-chain interfaces for the TBTC interface on Solana.

**`Throws`**

If the connection's genesis hash does not match the expected `genesisHash`.

#### Defined in

[src/lib/solana/index.ts:22](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/solana/index.ts#L22)

___

### loadStarkNetCrossChainContracts

▸ **loadStarkNetCrossChainContracts**(`walletAddress`, `provider`, `chainId?`, `relayerStatusUrl?`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

#### Parameters

| Name | Type | Default value |
| :------ | :------ | :------ |
| `walletAddress` | `string` | `undefined` |
| `provider` | [`StarkNetProvider`](README.md#starknetprovider) | `undefined` |
| `chainId` | `string` | `Chains.StarkNet.Sepolia` |
| `relayerStatusUrl?` | `string` | `undefined` |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

**`Deprecated`**

Use loadStarkNetCrossChainInterfaces instead

#### Defined in

[src/lib/starknet/index.ts:127](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L127)

___

### loadStarkNetCrossChainInterfaces

▸ **loadStarkNetCrossChainInterfaces**(`walletAddress`, `provider`, `chainId?`, `relayerStatusUrl?`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads StarkNet implementation of tBTC cross-chain contracts.
Now supports balance queries with deployed tBTC contracts and enhanced configuration.

#### Parameters

| Name | Type | Default value | Description |
| :------ | :------ | :------ | :------ |
| `walletAddress` | `string` | `undefined` | The StarkNet wallet address to use as deposit owner |
| `provider` | [`StarkNetProvider`](README.md#starknetprovider) | `undefined` | StarkNet provider for blockchain interactions |
| `chainId` | `string` | `Chains.StarkNet.Sepolia` | Optional chain ID (defaults to Sepolia) |
| `relayerStatusUrl?` | `string` | `undefined` | Optional override for the relayer's deposit-status endpoint, used to verify 409 conflicts. Falls back to `STARKNET_RELAYER_STATUS_URL` when not supplied. |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the contracts

**`Throws`**

Error if the chain ID is unrecognized and no URL overrides are provided.

#### Defined in

[src/lib/starknet/index.ts:57](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L57)

___

### normalizeNttRecipient

▸ **normalizeNttRecipient**(`recipient`, `destinationChainId`): [`Hex`](classes/Hex.md)

Normalizes an NTT recipient into the bytes32 deposit extra data for a
destination chain and checks that the recipient's encoding suits that
chain.

Solana and Sui take a 20-byte or 32-byte recipient. Every other
destination is an EVM chain, which takes a 20-byte address, or a 32-byte
value whose high 12 bytes are zero.

Before funding, verify that the L1 depositor has confirmed the intended
destination chain and validate the recipient for that chain. The funding
output's script commits to the extra data, and the L1 NTT depositor
rejects a recipient only when the deposit is initialized, after which the
deposit can only be refunded on Bitcoin. Besides the encoding checked
here, the L1 NTT depositor rejects a zero recipient on every destination,
so also check that the recipient is not zero.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `recipient` | `string` \| [`Hex`](classes/Hex.md) | 20-byte address or 32-byte Wormhole recipient. |
| `destinationChainId` | `number` | Wormhole chain ID of the depositor's destination chain, for example from `WORMHOLE_CHAIN_IDS`. |

#### Returns

[`Hex`](classes/Hex.md)

Recipient as a 32-byte hex string. 20-byte addresses are left-padded.

**`Throws`**

Error if the chain ID is not an integer from 1 to 65535, if the
        recipient is not 20 or 32 bytes of hex, or if an EVM destination's
        32-byte recipient has a nonzero byte in its high 12 bytes.

**`Example`**

```typescript
const recipient = normalizeNttRecipient(
  "0x1234567890123456789012345678901234567890",
  WORMHOLE_CHAIN_IDS[Chains.Base.Base]
)
// Returns: "0x0000000000000000000000001234567890123456789012345678901234567890"
```

#### Defined in

[src/lib/utils/ntt.ts:57](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L57)

___

### packRevealDepositParameters

▸ **packRevealDepositParameters**(`depositTx`, `depositOutputIndex`, `deposit`, `vault?`): `Object`

Packs deposit parameters to match the ABI of the revealDeposit and
revealDepositWithExtraData functions of the Ethereum Bridge contract.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `depositTx` | [`BitcoinRawTxVectors`](interfaces/BitcoinRawTxVectors.md) | Deposit transaction data |
| `depositOutputIndex` | `number` | Index of the deposit transaction output that funds the revealed deposit |
| `deposit` | [`DepositReceipt`](interfaces/DepositReceipt.md) | Data of the revealed deposit |
| `vault?` | [`ChainIdentifier`](interfaces/ChainIdentifier.md) | Optional parameter denoting the vault the given deposit should be routed to |

#### Returns

`Object`

Packed parameters.

| Name | Type |
| :------ | :------ |
| `extraData` | `undefined` \| `string` |
| `fundingTx` | \{ `inputVector`: `string` ; `locktime`: `string` ; `outputVector`: `string` ; `version`: `string`  } |
| `fundingTx.inputVector` | `string` |
| `fundingTx.locktime` | `string` |
| `fundingTx.outputVector` | `string` |
| `fundingTx.version` | `string` |
| `reveal` | \{ `blindingFactor`: `string` ; `fundingOutputIndex`: `number` = depositOutputIndex; `refundLocktime`: `string` ; `refundPubKeyHash`: `string` ; `vault`: `string` ; `walletPubKeyHash`: `string`  } |
| `reveal.blindingFactor` | `string` |
| `reveal.fundingOutputIndex` | `number` |
| `reveal.refundLocktime` | `string` |
| `reveal.refundPubKeyHash` | `string` |
| `reveal.vault` | `string` |
| `reveal.walletPubKeyHash` | `string` |

#### Defined in

[src/lib/ethereum/bridge.ts:864](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/bridge.ts#L864)

___

### resolveProviderChainId

▸ **resolveProviderChainId**(`provider`): `Promise`\<`string`\>

Resolves the chain ID a StarkNet provider is currently connected to.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `provider` | [`StarkNetProvider`](README.md#starknetprovider) | The StarkNet provider (`Provider` or `Account`). |

#### Returns

`Promise`\<`string`\>

The provider's normalized chain ID.

**`Throws`**

Error if the provider does not expose `getChainId`.

#### Defined in

[src/lib/starknet/index.ts:156](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L156)

___

### retryAll

▸ **retryAll**(`error`): ``true``

A convenience matcher for withBackoffRetries that retries irrespective of
the error.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `error` | `any` | The error to match against. Not necessarily an Error instance, since the retriable function may throw a non-Error. |

#### Returns

``true``

Always returns true.

#### Defined in

[src/lib/utils/backoff.ts:9](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L9)

___

### skipRetryWhenMatched

▸ **skipRetryWhenMatched**(`matchers`): [`ErrorMatcherFn`](README.md#errormatcherfn)

A matcher to specify list of error messages that should abort the retry loop
and throw immediately.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `matchers` | (`string` \| `RegExp`)[] | List of patterns for error matching. |

#### Returns

[`ErrorMatcherFn`](README.md#errormatcherfn)

Matcher function that returns false if error matches one of the patterns.
         True is returned if no matches are found and retry loop should continue

#### Defined in

[src/lib/utils/backoff.ts:20](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/backoff.ts#L20)

___

### toBitcoinJsLibNetwork

▸ **toBitcoinJsLibNetwork**(`bitcoinNetwork`): `networks.Network`

Converts the provided [BitcoinNetwork](enums/BitcoinNetwork-1.md) enumeration to a format expected
by the `bitcoinjs-lib` library.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `bitcoinNetwork` | [`BitcoinNetwork`](enums/BitcoinNetwork-1.md) | Specified Bitcoin network. |

#### Returns

`networks.Network`

Network representation compatible with the `bitcoinjs-lib` library.

**`Throws`**

An error if the network is not supported by `bitcoinjs-lib`.

#### Defined in

[src/lib/bitcoin/network.ts:62](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/network.ts#L62)

___

### validateBitcoinHeadersChain

▸ **validateBitcoinHeadersChain**(`headers`, `previousEpochDifficulty`, `currentEpochDifficulty`): `void`

Validates a chain of consecutive block headers by checking each header's
difficulty, hash, and continuity with the previous header. This function can
be used to validate a series of Bitcoin block headers for their validity.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `headers` | [`BitcoinHeader`](interfaces/BitcoinHeader.md)[] | An array of block headers that form the chain to be validated. |
| `previousEpochDifficulty` | `BigNumber` | The difficulty of the previous Bitcoin epoch. |
| `currentEpochDifficulty` | `BigNumber` | The difficulty of the current Bitcoin epoch. |

#### Returns

`void`

An empty return value.

**`Dev`**

The block headers must come from Bitcoin epochs with difficulties marked
     by the previous and current difficulties. If a Bitcoin difficulty relay
     is used to provide these values and the relay is up-to-date, only the
     recent block headers will pass validation. Block headers older than the
     current and previous Bitcoin epochs will fail.

**`Throws`**

If any of the block headers are invalid, or if the block
        header chain is not continuous.

#### Defined in

[src/lib/bitcoin/header.ts:132](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/header.ts#L132)

___

### validateBitcoinSpvProof

▸ **validateBitcoinSpvProof**(`transactionHash`, `requiredConfirmations`, `previousDifficulty`, `currentDifficulty`, `bitcoinClient`): `Promise`\<`void`\>

Proves that a transaction with the given hash is included in the Bitcoin
blockchain by validating the transaction's inclusion in the Merkle tree and
verifying that the block containing the transaction has enough confirmations.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `transactionHash` | [`BitcoinTxHash`](classes/BitcoinTxHash.md) | The hash of the transaction to be validated. |
| `requiredConfirmations` | `number` | The number of confirmations required for the transaction to be considered valid. The transaction has 1 confirmation when it is in the block at the current blockchain tip. Every subsequent block added to the blockchain is one additional confirmation. |
| `previousDifficulty` | `BigNumber` | The difficulty of the previous Bitcoin epoch. |
| `currentDifficulty` | `BigNumber` | The difficulty of the current Bitcoin epoch. |
| `bitcoinClient` | [`BitcoinClient`](interfaces/BitcoinClient.md) | The client for interacting with the Bitcoin blockchain. |

#### Returns

`Promise`\<`void`\>

An empty return value.

**`Throws`**

If the transaction is not included in the Bitcoin blockchain
       or if the block containing the transaction does not have enough
       confirmations.

**`Dev`**

The function should be used within a try-catch block.

#### Defined in

[src/lib/bitcoin/spv.ts:180](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/spv.ts#L180)

___

### validateDepositReceipt

▸ **validateDepositReceipt**(`receipt`): `void`

Validates the given deposit receipt. Throws in case of a validation error.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `receipt` | [`DepositReceipt`](interfaces/DepositReceipt.md) | The validated deposit receipt. |

#### Returns

`void`

**`Dev`**

This function does not validate the depositor's identifier as its
     validity is chain-specific. This parameter must be validated outside.

#### Defined in

[src/lib/contracts/bridge.ts:286](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L286)

___

### validateProviderChain

▸ **validateProviderChain**(`provider`, `expectedChainId`): `Promise`\<`void`\>

Validates that the connected StarkNet provider's own chain ID matches the
expected chain ID for this depositor, so a caller cannot silently connect
a wallet on the wrong network.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `provider` | [`StarkNetProvider`](README.md#starknetprovider) | The StarkNet provider to validate. |
| `expectedChainId` | `string` | The chain ID the provider is expected to be on. |

#### Returns

`Promise`\<`void`\>

Resolves when the provider's chain ID matches; never resolves a value.

**`Throws`**

Error if the provider's chain ID does not match.

#### Defined in

[src/lib/starknet/index.ts:138](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L138)
