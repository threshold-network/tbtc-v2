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
- [P2TRSignatureFraudBridgeChallengeSubmitter](classes/P2TRSignatureFraudBridgeChallengeSubmitter.md)
- [P2TRSignatureFraudWatchtower](classes/P2TRSignatureFraudWatchtower.md)
- [P2TRSignatureFraudWatchtowerRunner](classes/P2TRSignatureFraudWatchtowerRunner.md)
- [P2TRWatchtowerSerializedChallengeStore](classes/P2TRWatchtowerSerializedChallengeStore.md)
- [P2TRWitnessSignatureError](classes/P2TRWitnessSignatureError.md)
- [RedemptionsService](classes/RedemptionsService.md)
- [SeiAddress](classes/SeiAddress.md)
- [SeiBitcoinDepositor](classes/SeiBitcoinDepositor.md)
- [SeiExtraDataEncoder](classes/SeiExtraDataEncoder.md)
- [SeiTBTCToken](classes/SeiTBTCToken.md)
- [SolanaAddress](classes/SolanaAddress.md)
- [SolanaExtraDataEncoder](classes/SolanaExtraDataEncoder.md)
- [Spv](classes/Spv.md)
- [StarkNetAddress](classes/StarkNetAddress.md)
- [StarkNetBitcoinDepositor](classes/StarkNetBitcoinDepositor.md)
- [StarkNetExtraDataEncoder](classes/StarkNetExtraDataEncoder.md)
- [StarkNetTBTCToken](classes/StarkNetTBTCToken.md)
- [TBTC](classes/TBTC.md)
- [TBTCCore](classes/TBTCCore.md)
- [WalletTx](classes/WalletTx.md)

### Interfaces

- [ActiveWalletIdentity](interfaces/ActiveWalletIdentity.md)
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
- [EthereumActiveWalletIdentityQuorum](interfaces/EthereumActiveWalletIdentityQuorum.md)
- [EthereumBridgeConfig](interfaces/EthereumBridgeConfig.md)
- [EthereumCanonicalActiveWalletIdentityProvider](interfaces/EthereumCanonicalActiveWalletIdentityProvider.md)
- [EthereumContractConfig](interfaces/EthereumContractConfig.md)
- [ExtraDataEncoder](interfaces/ExtraDataEncoder.md)
- [L1BitcoinRedeemer](interfaces/L1BitcoinRedeemer.md)
- [L2BitcoinRedeemer](interfaces/L2BitcoinRedeemer.md)
- [P2TRSignatureFraudBridgeChallengeContract](interfaces/P2TRSignatureFraudBridgeChallengeContract.md)
- [P2TRSignatureFraudChallengeBroadcastReconciler](interfaces/P2TRSignatureFraudChallengeBroadcastReconciler.md)
- [P2TRSignatureFraudChallengeSubmissionOptions](interfaces/P2TRSignatureFraudChallengeSubmissionOptions.md)
- [P2TRSignatureFraudChallengeSubmitter](interfaces/P2TRSignatureFraudChallengeSubmitter.md)
- [P2TRSignatureFraudChallengeTransactionPreparer](interfaces/P2TRSignatureFraudChallengeTransactionPreparer.md)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleEventSource](interfaces/P2TRSignatureFraudWatchtowerBridgeLifecycleEventSource.md)
- [P2TRSignatureFraudWatchtowerTransactionSource](interfaces/P2TRSignatureFraudWatchtowerTransactionSource.md)
- [P2TRWatchtowerChallengeRecordPersistence](interfaces/P2TRWatchtowerChallengeRecordPersistence.md)
- [P2TRWatchtowerChallengeRecordSource](interfaces/P2TRWatchtowerChallengeRecordSource.md)
- [P2TRWatchtowerChallengeReplayStore](interfaces/P2TRWatchtowerChallengeReplayStore.md)
- [P2TRWatchtowerChallengeStore](interfaces/P2TRWatchtowerChallengeStore.md)
- [RedeemerProxy](interfaces/RedeemerProxy.md)
- [RedemptionRequest](interfaces/RedemptionRequest.md)
- [RedemptionWallet](interfaces/RedemptionWallet.md)
- [SeiBitcoinDepositorConfig](interfaces/SeiBitcoinDepositorConfig.md)
- [SerializableWallet](interfaces/SerializableWallet.md)
- [StarkNetBitcoinDepositorConfig](interfaces/StarkNetBitcoinDepositorConfig.md)
- [StarkNetTBTCTokenConfig](interfaces/StarkNetTBTCTokenConfig.md)
- [TBTCToken](interfaces/TBTCToken.md)
- [TBTCVault](interfaces/TBTCVault.md)
- [TaprootDepositorCapability](interfaces/TaprootDepositorCapability.md)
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
- [DepositScriptOptions](README.md#depositscriptoptions)
- [DepositScriptType](README.md#depositscripttype)
- [DestinationChainInterfaces](README.md#destinationchaininterfaces)
- [DestinationChainName](README.md#destinationchainname)
- [DkgResultApprovedEvent](README.md#dkgresultapprovedevent)
- [DkgResultChallengedEvent](README.md#dkgresultchallengedevent)
- [DkgResultSubmittedEvent](README.md#dkgresultsubmittedevent)
- [ElectrumClientOptions](README.md#electrumclientoptions)
- [ErrorMatcherFn](README.md#errormatcherfn)
- [EthereumSigner](README.md#ethereumsigner)
- [ExecutionLoggerFn](README.md#executionloggerfn)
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
- [P2TRCompleteV2ChallengeEvidenceCanonicalContext](README.md#p2trcompletev2challengeevidencecanonicalcontext)
- [P2TRCompleteV2SignatureFraudChallengeEvidence](README.md#p2trcompletev2signaturefraudchallengeevidence)
- [P2TRCompleteV2SignatureFraudChallengeIdentity](README.md#p2trcompletev2signaturefraudchallengeidentity)
- [P2TRKeyPathInputWitnessSignature](README.md#p2trkeypathinputwitnesssignature)
- [P2TRKeyPathWitnessSignature](README.md#p2trkeypathwitnesssignature)
- [P2TRSignatureFraudBoundNonceReservation](README.md#p2trsignaturefraudboundnoncereservation)
- [P2TRSignatureFraudBridgeChallengeDomain](README.md#p2trsignaturefraudbridgechallengedomain)
- [P2TRSignatureFraudBridgeChallengeIdentity](README.md#p2trsignaturefraudbridgechallengeidentity)
- [P2TRSignatureFraudBridgeChallengeKey](README.md#p2trsignaturefraudbridgechallengekey)
- [P2TRSignatureFraudBridgeChallengePayload](README.md#p2trsignaturefraudbridgechallengepayload)
- [P2TRSignatureFraudBridgeChallengePayloadInput](README.md#p2trsignaturefraudbridgechallengepayloadinput)
- [P2TRSignatureFraudBridgeChallengePayloadOutput](README.md#p2trsignaturefraudbridgechallengepayloadoutput)
- [P2TRSignatureFraudBridgeChallengePayloadPrevout](README.md#p2trsignaturefraudbridgechallengepayloadprevout)
- [P2TRSignatureFraudBridgeChallengeSubmitterOptions](README.md#p2trsignaturefraudbridgechallengesubmitteroptions)
- [P2TRSignatureFraudBridgeFraudParameters](README.md#p2trsignaturefraudbridgefraudparameters)
- [P2TRSignatureFraudBridgeTransaction](README.md#p2trsignaturefraudbridgetransaction)
- [P2TRSignatureFraudBridgeTransactionReceipt](README.md#p2trsignaturefraudbridgetransactionreceipt)
- [P2TRSignatureFraudChallengeBroadcastReconciliationContext](README.md#p2trsignaturefraudchallengebroadcastreconciliationcontext)
- [P2TRSignatureFraudChallengeBroadcastResolution](README.md#p2trsignaturefraudchallengebroadcastresolution)
- [P2TRSignatureFraudChallengeSubmissionPolicy](README.md#p2trsignaturefraudchallengesubmissionpolicy)
- [P2TRSignatureFraudChallengeTransactionFeePolicy](README.md#p2trsignaturefraudchallengetransactionfeepolicy)
- [P2TRSignatureFraudDraftChallenge](README.md#p2trsignaturefrauddraftchallenge)
- [P2TRSignatureFraudNonceBurnEnvelope](README.md#p2trsignaturefraudnonceburnenvelope)
- [P2TRSignatureFraudNonceReleaseAcknowledgement](README.md#p2trsignaturefraudnoncereleaseacknowledgement)
- [P2TRSignatureFraudPayloadBounds](README.md#p2trsignaturefraudpayloadbounds)
- [P2TRSignatureFraudPreparedChallengeTransaction](README.md#p2trsignaturefraudpreparedchallengetransaction)
- [P2TRSignatureFraudPreparedChallengeTransactionResponse](README.md#p2trsignaturefraudpreparedchallengetransactionresponse)
- [P2TRSignatureFraudPreparedNonceBurnTransaction](README.md#p2trsignaturefraudpreparednonceburntransaction)
- [P2TRSignatureFraudPreparedTransactionEnvelope](README.md#p2trsignaturefraudpreparedtransactionenvelope)
- [P2TRSignatureFraudSignedTransactionEnvelope](README.md#p2trsignaturefraudsignedtransactionenvelope)
- [P2TRSignatureFraudSignerInvocationRequest](README.md#p2trsignaturefraudsignerinvocationrequest)
- [P2TRSignatureFraudSignerInvocationTombstone](README.md#p2trsignaturefraudsignerinvocationtombstone)
- [P2TRSignatureFraudSignerLaneIdentity](README.md#p2trsignaturefraudsignerlaneidentity)
- [P2TRSignatureFraudSigningRequestStage](README.md#p2trsignaturefraudsigningrequeststage)
- [P2TRSignatureFraudSpendType](README.md#p2trsignaturefraudspendtype)
- [P2TRSignatureFraudSpendTypeClassifier](README.md#p2trsignaturefraudspendtypeclassifier)
- [P2TRSignatureFraudSpendTypeClassifierContext](README.md#p2trsignaturefraudspendtypeclassifiercontext)
- [P2TRSignatureFraudSpendTypeClassifierRule](README.md#p2trsignaturefraudspendtypeclassifierrule)
- [P2TRSignatureFraudSubmissionIntent](README.md#p2trsignaturefraudsubmissionintent)
- [P2TRSignatureFraudSubmissionIntentOptions](README.md#p2trsignaturefraudsubmissionintentoptions)
- [P2TRSignatureFraudWatchtowerBatchResult](README.md#p2trsignaturefraudwatchtowerbatchresult)
- [P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleBatchResult](README.md#p2trsignaturefraudwatchtowerbridgelifecyclebatchresult)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleCycleResult](README.md#p2trsignaturefraudwatchtowerbridgelifecyclecycleresult)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleEvent](README.md#p2trsignaturefraudwatchtowerbridgelifecycleevent)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleEventTarget](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventtarget)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleFailure](README.md#p2trsignaturefraudwatchtowerbridgelifecyclefailure)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleIgnored](README.md#p2trsignaturefraudwatchtowerbridgelifecycleignored)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleResult](README.md#p2trsignaturefraudwatchtowerbridgelifecycleresult)
- [P2TRSignatureFraudWatchtowerBridgeLifecycleSourceFailure](README.md#p2trsignaturefraudwatchtowerbridgelifecyclesourcefailure)
- [P2TRSignatureFraudWatchtowerBridgeProofLifecycleEventTarget](README.md#p2trsignaturefraudwatchtowerbridgeprooflifecycleeventtarget)
- [P2TRSignatureFraudWatchtowerCycleResult](README.md#p2trsignaturefraudwatchtowercycleresult)
- [P2TRSignatureFraudWatchtowerIntegratedCycleResult](README.md#p2trsignaturefraudwatchtowerintegratedcycleresult)
- [P2TRSignatureFraudWatchtowerIntegratedSourceFailure](README.md#p2trsignaturefraudwatchtowerintegratedsourcefailure)
- [P2TRSignatureFraudWatchtowerObservationResult](README.md#p2trsignaturefraudwatchtowerobservationresult)
- [P2TRSignatureFraudWatchtowerProcessingFailure](README.md#p2trsignaturefraudwatchtowerprocessingfailure)
- [P2TRSignatureFraudWatchtowerRunnerOptions](README.md#p2trsignaturefraudwatchtowerrunneroptions)
- [P2TRSignatureFraudWatchtowerSourceFailure](README.md#p2trsignaturefraudwatchtowersourcefailure)
- [P2TRSignatureFraudWatchtowerSubmissionResult](README.md#p2trsignaturefraudwatchtowersubmissionresult)
- [P2TRSignatureFraudWatchtowerTransactionSourceName](README.md#p2trsignaturefraudwatchtowertransactionsourcename)
- [P2TRSignatureFraudWitnessObservation](README.md#p2trsignaturefraudwitnessobservation)
- [P2TRSignatureFraudWitnessObservationConsistencyContext](README.md#p2trsignaturefraudwitnessobservationconsistencycontext)
- [P2TRSignatureFraudWitnessObservationJSON](README.md#p2trsignaturefraudwitnessobservationjson)
- [P2TRSupportedSighashType](README.md#p2trsupportedsighashtype)
- [P2TRWalletInputKeyBinding](README.md#p2trwalletinputkeybinding)
- [P2TRWalletInputObservationPrevout](README.md#p2trwalletinputobservationprevout)
- [P2TRWalletInputObservationPrevoutJSON](README.md#p2trwalletinputobservationprevoutjson)
- [P2TRWalletInputPrevout](README.md#p2trwalletinputprevout)
- [P2TRWalletInputWitnessCandidate](README.md#p2trwalletinputwitnesscandidate)
- [P2TRWalletInputWitnessObservation](README.md#p2trwalletinputwitnessobservation)
- [P2TRWatchtowerBitcoinProofAlias](README.md#p2trwatchtowerbitcoinproofalias)
- [P2TRWatchtowerBitcoinProofAliasJSON](README.md#p2trwatchtowerbitcoinproofaliasjson)
- [P2TRWatchtowerBitcoinStatus](README.md#p2trwatchtowerbitcoinstatus)
- [P2TRWatchtowerCanonicalBitcoinCandidateIdentity](README.md#p2trwatchtowercanonicalbitcoincandidateidentity)
- [P2TRWatchtowerChallengeEvent](README.md#p2trwatchtowerchallengeevent)
- [P2TRWatchtowerChallengeRecord](README.md#p2trwatchtowerchallengerecord)
- [P2TRWatchtowerChallengeRecordJSON](README.md#p2trwatchtowerchallengerecordjson)
- [P2TRWatchtowerChallengeRecordSummary](README.md#p2trwatchtowerchallengerecordsummary)
- [P2TRWatchtowerChallengeStatus](README.md#p2trwatchtowerchallengestatus)
- [P2TRWatchtowerConfirmedTransaction](README.md#p2trwatchtowerconfirmedtransaction)
- [P2TRWatchtowerConfirmedTransactionSourceResult](README.md#p2trwatchtowerconfirmedtransactionsourceresult)
- [P2TRWatchtowerMempoolTransaction](README.md#p2trwatchtowermempooltransaction)
- [P2TRWatchtowerOperatorAlert](README.md#p2trwatchtoweroperatoralert)
- [P2TRWatchtowerOperatorAlertStatus](README.md#p2trwatchtoweroperatoralertstatus)
- [P2TRWitnessSignatureErrorCode](README.md#p2trwitnesssignatureerrorcode)
- [RedemptionRequestedEvent](README.md#redemptionrequestedevent)
- [RetrierFn](README.md#retrierfn)
- [SeiProvider](README.md#seiprovider)
- [SeiSigner](README.md#seisigner)
- [StarkNetDepositorConfig](README.md#starknetdepositorconfig)
- [StarkNetProvider](README.md#starknetprovider)
- [TBTCContracts](README.md#tbtccontracts)
- [TaprootDepositReceipt](README.md#taprootdepositreceipt)
- [TaprootDepositRevealedEvent](README.md#taprootdepositrevealedevent)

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
- [BitcoinTaprootUtils](README.md#bitcointaprootutils)
- [BitcoinTargetConverter](README.md#bitcointargetconverter)
- [ChainMappings](README.md#chainmappings)
- [DepositScriptType](README.md#depositscripttype-1)
- [EthereumCrossChainExtraDataEncoder](README.md#ethereumcrosschainextradataencoder)
- [P2TR\_SIGHASH\_ALL](README.md#p2tr_sighash_all)
- [P2TR\_SIGHASH\_ANYONECANPAY\_ALL](README.md#p2tr_sighash_anyonecanpay_all)
- [P2TR\_SIGHASH\_ANYONECANPAY\_FLAG](README.md#p2tr_sighash_anyonecanpay_flag)
- [P2TR\_SIGHASH\_ANYONECANPAY\_NONE](README.md#p2tr_sighash_anyonecanpay_none)
- [P2TR\_SIGHASH\_ANYONECANPAY\_SINGLE](README.md#p2tr_sighash_anyonecanpay_single)
- [P2TR\_SIGHASH\_DEFAULT](README.md#p2tr_sighash_default)
- [P2TR\_SIGHASH\_NONE](README.md#p2tr_sighash_none)
- [P2TR\_SIGHASH\_SINGLE](README.md#p2tr_sighash_single)
- [P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_ACTION\_SUBMIT](README.md#p2tr_signature_fraud_bridge_action_submit)
- [P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_ID\_DOMAIN](README.md#p2tr_signature_fraud_bridge_challenge_id_domain)
- [P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_KEY\_DOMAIN](README.md#p2tr_signature_fraud_bridge_challenge_key_domain)
- [P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_PAYLOAD\_ABI\_TYPE](README.md#p2tr_signature_fraud_bridge_challenge_payload_abi_type)
- [P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_EVIDENCE\_ABI\_TYPE](README.md#p2tr_signature_fraud_complete_v2_challenge_evidence_abi_type)
- [P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_ID\_DOMAIN](README.md#p2tr_signature_fraud_complete_v2_challenge_id_domain)
- [P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL](README.md#p2tr_signature_fraud_complete_v2_protocol)
- [P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL\_ID](README.md#p2tr_signature_fraud_complete_v2_protocol_id)
- [P2TR\_SIGNATURE\_FRAUD\_DRAFT\_CHALLENGE\_ID\_DOMAIN](README.md#p2tr_signature_fraud_draft_challenge_id_domain)
- [P2TR\_SIGNATURE\_FRAUD\_NONCE\_BURN\_GAS\_LIMIT](README.md#p2tr_signature_fraud_nonce_burn_gas_limit)
- [P2TR\_SIGNATURE\_FRAUD\_NONCE\_RESERVATION\_DOMAIN](README.md#p2tr_signature_fraud_nonce_reservation_domain)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_DEPOSIT\_SWEEP](README.md#p2tr_signature_fraud_spend_type_deposit_sweep)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_HEARTBEAT](README.md#p2tr_signature_fraud_spend_type_heartbeat)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVED\_FUNDS\_SWEEP](README.md#p2tr_signature_fraud_spend_type_moved_funds_sweep)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVING\_FUNDS](README.md#p2tr_signature_fraud_spend_type_moving_funds)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_REDEMPTION](README.md#p2tr_signature_fraud_spend_type_redemption)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_UNCLASSIFIED](README.md#p2tr_signature_fraud_spend_type_unclassified)
- [P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_WALLET\_CLOSING](README.md#p2tr_signature_fraud_spend_type_wallet_closing)
- [P2TR\_SIGNATURE\_FRAUD\_SUBMISSION\_INTENT\_ID\_DOMAIN](README.md#p2tr_signature_fraud_submission_intent_id_domain)
- [P2TR\_WATCHTOWER\_OBSERVATION\_ID\_DOMAIN](README.md#p2tr_watchtower_observation_id_domain)
- [SeiL2TBTCToken](README.md#seil2tbtctoken)
- [SolanaCrossChainExtraDataEncoder](README.md#solanacrosschainextradataencoder)
- [StarkNetCrossChainExtraDataEncoder](README.md#starknetcrosschainextradataencoder)
- [StarkNetDepositor](README.md#starknetdepositor)
- [WORMHOLE\_CHAIN\_IDS](README.md#wormhole_chain_ids)
- [tbtcABI](README.md#tbtcabi)

### Functions

- [amountToSatoshi](README.md#amounttosatoshi)
- [applyP2TRWatchtowerChallengeEvent](README.md#applyp2trwatchtowerchallengeevent)
- [assembleBitcoinSpvProof](README.md#assemblebitcoinspvproof)
- [assertTaprootDepositSupported](README.md#asserttaprootdepositsupported)
- [backoffRetrier](README.md#backoffretrier)
- [buildP2TRCompleteV2SignatureFraudChallengeEvidence](README.md#buildp2trcompletev2signaturefraudchallengeevidence)
- [buildP2TRSignatureFraudBridgeChallengePayload](README.md#buildp2trsignaturefraudbridgechallengepayload)
- [buildP2TRSignatureFraudSubmissionIntent](README.md#buildp2trsignaturefraudsubmissionintent)
- [chainIdFromSigner](README.md#chainidfromsigner)
- [computeElectrumScriptHash](README.md#computeelectrumscripthash)
- [computeP2TRCompleteV2SignatureFraudChallengeIdentity](README.md#computep2trcompletev2signaturefraudchallengeidentity)
- [computeP2TRKeyPathSighash](README.md#computep2trkeypathsighash)
- [computeP2TRSignatureFraudBoundNonceReservationID](README.md#computep2trsignaturefraudboundnoncereservationid)
- [computeP2TRSignatureFraudBridgeChallengeIdentity](README.md#computep2trsignaturefraudbridgechallengeidentity)
- [computeP2TRSignatureFraudBridgeChallengeKey](README.md#computep2trsignaturefraudbridgechallengekey)
- [computeP2TRSignatureFraudDraftChallengeIdentity](README.md#computep2trsignaturefrauddraftchallengeidentity)
- [computeP2TRSignatureFraudSignerResponseBindingDigest](README.md#computep2trsignaturefraudsignerresponsebindingdigest)
- [computeP2TRSignatureFraudSigningRequestDigest](README.md#computep2trsignaturefraudsigningrequestdigest)
- [computeP2TRSignatureFraudSubmissionIntentID](README.md#computep2trsignaturefraudsubmissionintentid)
- [computeP2TRWalletInputWitnessObservationID](README.md#computep2trwalletinputwitnessobservationid)
- [createP2TRSignatureFraudSpendTypeClassifier](README.md#createp2trsignaturefraudspendtypeclassifier)
- [createP2TRWatchtowerChallengeRecord](README.md#createp2trwatchtowerchallengerecord)
- [decodeDestinationReceiver](README.md#decodedestinationreceiver)
- [deserializeP2TRSignatureFraudWitnessObservation](README.md#deserializep2trsignaturefraudwitnessobservation)
- [deserializeP2TRWatchtowerChallengeRecord](README.md#deserializep2trwatchtowerchallengerecord)
- [encodeDestinationReceiver](README.md#encodedestinationreceiver)
- [encodeP2TRCompleteV2SignatureFraudChallengePayload](README.md#encodep2trcompletev2signaturefraudchallengepayload)
- [encodeP2TRCompleteV2SignatureFraudRouterSubmitCalldata](README.md#encodep2trcompletev2signaturefraudroutersubmitcalldata)
- [encodeP2TRSignatureFraudBridgeChallengePayload](README.md#encodep2trsignaturefraudbridgechallengepayload)
- [encodeP2TRSignatureFraudRouterSubmitCalldata](README.md#encodep2trsignaturefraudroutersubmitcalldata)
- [ethereumAddressFromSigner](README.md#ethereumaddressfromsigner)
- [ethereumCrossChainContractsLoader](README.md#ethereumcrosschaincontractsloader)
- [extractBitcoinRawTxVectors](README.md#extractbitcoinrawtxvectors)
- [extractP2TRKeyPathInputWitnessSignature](README.md#extractp2trkeypathinputwitnesssignature)
- [extractP2TRSignatureFraudWitnessObservations](README.md#extractp2trsignaturefraudwitnessobservations)
- [extractP2TRWalletIDFromScriptPubKey](README.md#extractp2trwalletidfromscriptpubkey)
- [extractP2TRWalletInputWitnessCandidates](README.md#extractp2trwalletinputwitnesscandidates)
- [getChainIdFromEncodedReceiver](README.md#getchainidfromencodedreceiver)
- [getP2TRSignatureFraudPreparedTransactionType](README.md#getp2trsignaturefraudpreparedtransactiontype)
- [getRecipientFromEncodedReceiver](README.md#getrecipientfromencodedreceiver)
- [inspectP2TRSignatureFraudPreparedTransactionEnvelope](README.md#inspectp2trsignaturefraudpreparedtransactionenvelope)
- [isValidEncodedReceiver](README.md#isvalidencodedreceiver)
- [listP2TRWatchtowerUnresolvedOperatorAlerts](README.md#listp2trwatchtowerunresolvedoperatoralerts)
- [loadArbitrumCrossChainContracts](README.md#loadarbitrumcrosschaincontracts)
- [loadArbitrumCrossChainInterfaces](README.md#loadarbitrumcrosschaininterfaces)
- [loadBaseCrossChainContracts](README.md#loadbasecrosschaincontracts)
- [loadBaseCrossChainInterfaces](README.md#loadbasecrosschaininterfaces)
- [loadEthereumCoreContracts](README.md#loadethereumcorecontracts)
- [loadSolanaCrossChainInterfaces](README.md#loadsolanacrosschaininterfaces)
- [loadStarkNetCrossChainContracts](README.md#loadstarknetcrosschaincontracts)
- [loadStarkNetCrossChainInterfaces](README.md#loadstarknetcrosschaininterfaces)
- [packRevealDepositParameters](README.md#packrevealdepositparameters)
- [parseP2TRKeyPathWitnessSignature](README.md#parsep2trkeypathwitnesssignature)
- [recordP2TRWatchtowerChallengeEvent](README.md#recordp2trwatchtowerchallengeevent)
- [recordP2TRWatchtowerChallengeEventWithRetry](README.md#recordp2trwatchtowerchallengeeventwithretry)
- [recoverP2TRSignatureFraudPreparedChallengeTransaction](README.md#recoverp2trsignaturefraudpreparedchallengetransaction)
- [recoverP2TRSignatureFraudSignedTransactionEnvelope](README.md#recoverp2trsignaturefraudsignedtransactionenvelope)
- [resolveP2TRInputPrevouts](README.md#resolvep2trinputprevouts)
- [resolveP2TRWatchtowerObservationIDForBitcoinTxHashAndSpendType](README.md#resolvep2trwatchtowerobservationidforbitcointxhashandspendtype)
- [resolveP2TRWatchtowerObservationIDForBridgeChallengeKey](README.md#resolvep2trwatchtowerobservationidforbridgechallengekey)
- [retryAll](README.md#retryall)
- [serializeP2TRSignatureFraudWitnessObservation](README.md#serializep2trsignaturefraudwitnessobservation)
- [serializeP2TRWatchtowerChallengeRecord](README.md#serializep2trwatchtowerchallengerecord)
- [skipRetryWhenMatched](README.md#skipretrywhenmatched)
- [stripWitnessesFromBitcoinRawTransaction](README.md#stripwitnessesfrombitcoinrawtransaction)
- [summarizeP2TRWatchtowerChallengeRecords](README.md#summarizep2trwatchtowerchallengerecords)
- [supportsTaprootDeposits](README.md#supportstaprootdeposits)
- [toBitcoinJsLibNetwork](README.md#tobitcoinjslibnetwork)
- [validateBitcoinHeadersChain](README.md#validatebitcoinheaderschain)
- [validateBitcoinSpvProof](README.md#validatebitcoinspvproof)
- [validateDepositReceipt](README.md#validatedepositreceipt)
- [validateP2TRCompleteV2SignatureFraudSubmissionIntent](README.md#validatep2trcompletev2signaturefraudsubmissionintent)
- [validateP2TRInputPrevouts](README.md#validatep2trinputprevouts)
- [validateP2TRSignatureFraudBoundNonceReservation](README.md#validatep2trsignaturefraudboundnoncereservation)
- [validateP2TRSignatureFraudPayloadBounds](README.md#validatep2trsignaturefraudpayloadbounds)
- [validateP2TRSignatureFraudPreparedChallengeReplacementTransaction](README.md#validatep2trsignaturefraudpreparedchallengereplacementtransaction)
- [validateP2TRSignatureFraudPreparedChallengeTransaction](README.md#validatep2trsignaturefraudpreparedchallengetransaction)
- [validateP2TRSignatureFraudPreparedChallengeTransactionReservation](README.md#validatep2trsignaturefraudpreparedchallengetransactionreservation)
- [validateP2TRSignatureFraudPreparedEIP1559ChallengeTransaction](README.md#validatep2trsignaturefraudpreparedeip1559challengetransaction)
- [validateP2TRSignatureFraudPreparedNonceBurnTransaction](README.md#validatep2trsignaturefraudpreparednonceburntransaction)
- [validateP2TRSignatureFraudSignerResponseBinding](README.md#validatep2trsignaturefraudsignerresponsebinding)
- [validateP2TRSignatureFraudWitnessObservationConsistency](README.md#validatep2trsignaturefraudwitnessobservationconsistency)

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
| `sei?` | [`Sei`](enums/Chains.Sei.md) | Identifier of the Sei L2 chain. |
| `solana?` | [`Solana`](enums/Chains.Solana.md) | Identifier of the Arbitrum L2 chain. |
| `starknet?` | [`StarkNet`](enums/Chains.StarkNet.md) | Identifier of the StarkNet L2 chain. |
| `sui?` | [`Sui`](enums/Chains.Sui.md) | Identifier of the SUI L2 chain. |

#### Defined in

[src/lib/contracts/chain.ts:88](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L88)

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

[src/services/deposits/cross-chain.ts:23](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/cross-chain.ts#L23)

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

[src/lib/contracts/bridge.ts:427](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L427)

___

### DepositScriptOptions

Ƭ **DepositScriptOptions**: `boolean` \| [`DepositScriptType`](README.md#depositscripttype) \| \{ `scriptType?`: [`DepositScriptType`](README.md#depositscripttype)  }

#### Defined in

[src/services/deposits/deposit.ts:33](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposit.ts#L33)

___

### DepositScriptType

Ƭ **DepositScriptType**: typeof [`DepositScriptType`](README.md#depositscripttype-1)[keyof typeof [`DepositScriptType`](README.md#depositscripttype-1)]

#### Defined in

[src/services/deposits/deposit.ts:24](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposit.ts#L24)

[src/services/deposits/deposit.ts:30](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposit.ts#L30)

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

Ƭ **DestinationChainName**: `Exclude`\<keyof typeof [`Chains`](modules/Chains.md), ``"Ethereum"``\>

Destination chains supported by tBTC v2 contracts.
These are chains other than the main Ethereum L1 chain.

#### Defined in

[src/lib/contracts/chain.ts:78](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L78)

___

### DkgResultApprovedEvent

Ƭ **DkgResultApprovedEvent**: \{ `approver`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `resultHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is approved on the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:64](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L64)

___

### DkgResultChallengedEvent

Ƭ **DkgResultChallengedEvent**: \{ `challenger`: [`ChainIdentifier`](interfaces/ChainIdentifier.md) ; `reason`: `string` ; `resultHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is challenged on the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:79](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L79)

___

### DkgResultSubmittedEvent

Ƭ **DkgResultSubmittedEvent**: \{ `result`: `DkgResult` ; `resultHash`: [`Hex`](classes/Hex.md) ; `seed`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when a DKG result is submitted to the on-chain
wallet registry.

#### Defined in

[src/lib/contracts/wallet-registry.ts:45](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/wallet-registry.ts#L45)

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

Ƭ **EthereumSigner**: `Signer` \| `providers.Provider`

Represents an Ethereum signer. This type is a wrapper for Ethers-specific
types and can be either a Signer that can make write transactions
or a Provider that works only in the read-only mode.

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

[src/lib/contracts/chain.ts:83](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/chain.ts#L83)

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

Ƭ **NewWalletRegisteredEvent**: \{ `ecdsaWalletID`: [`Hex`](classes/Hex.md) ; `walletID?`: [`Hex`](classes/Hex.md) ; `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted when new wallet is registered on the on-chain bridge.

#### Defined in

[src/lib/contracts/bridge.ts:617](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L617)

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

### P2TRCompleteV2ChallengeEvidenceCanonicalContext

Ƭ **P2TRCompleteV2ChallengeEvidenceCanonicalContext**: `Pick`\<[`P2TRSignatureFraudWitnessObservationConsistencyContext`](README.md#p2trsignaturefraudwitnessobservationconsistencycontext), ``"registeredWalletIDs"`` \| ``"walletInputKeyBindings"``\>

Canonical registry material required to build COMPLETE_V2 evidence.

These two fields are deliberately NOT derivable from the observation: the
observation is attacker-influenced witness data, while the wallet registry
snapshot and the exact-outpoint deposit bindings are authoritative Bridge
state. Requiring them at the call boundary is what stops the builder from
validating an observation against itself.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:556](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L556)

___

### P2TRCompleteV2SignatureFraudChallengeEvidence

Ƭ **P2TRCompleteV2SignatureFraudChallengeEvidence**: `Object`

A fixed-size COMPLETE_V2 challenge derived for one exact Bitcoin input.

The discriminants deliberately make this structurally incompatible with a
legacy witness observation or BOUNDED_V1 payload. Construction is exposed
only through `buildP2TRCompleteV2SignatureFraudChallengeEvidence`, which
reconstructs every field from the authenticated input occurrence and checks
it against the caller's canonical registry snapshot.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bindingOutputIndex` | `number` |
| `bindingTxHash` | [`Hex`](classes/Hex.md) |
| `bridgeAddress` | `string` |
| `bridgeChallengeIdentity` | [`Hex`](classes/Hex.md) |
| `bridgeChallengeKey` | [`Hex`](classes/Hex.md) |
| `domainChainID` | `number` |
| `evidenceProtocolID` | [`Hex`](classes/Hex.md) |
| `inputIndex` | `number` |
| `nonceX` | [`Hex`](classes/Hex.md) |
| `observationID` | [`Hex`](classes/Hex.md) |
| `protocol` | typeof [`P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL`](README.md#p2tr_signature_fraud_complete_v2_protocol) |
| `sighash` | [`Hex`](classes/Hex.md) |
| `signatureScalar` | [`Hex`](classes/Hex.md) |
| `signingKey` | [`Hex`](classes/Hex.md) |
| `walletID` | [`Hex`](classes/Hex.md) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:570](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L570)

___

### P2TRCompleteV2SignatureFraudChallengeIdentity

Ƭ **P2TRCompleteV2SignatureFraudChallengeIdentity**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeAddress` | `string` |
| `domainChainID` | `BigNumberish` |
| `sighash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `signingKey` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `walletID` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:897](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L897)

___

### P2TRKeyPathInputWitnessSignature

Ƭ **P2TRKeyPathInputWitnessSignature**: [`P2TRKeyPathWitnessSignature`](README.md#p2trkeypathwitnesssignature) & \{ `annex?`: [`Hex`](classes/Hex.md) ; `inputIndex`: `number`  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:74](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L74)

___

### P2TRKeyPathWitnessSignature

Ƭ **P2TRKeyPathWitnessSignature**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `sighashType` | [`P2TRSupportedSighashType`](README.md#p2trsupportedsighashtype) |
| `signature` | [`Hex`](classes/Hex.md) |
| `witnessSignature` | [`Hex`](classes/Hex.md) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:68](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L68)

___

### P2TRSignatureFraudBoundNonceReservation

Ƭ **P2TRSignatureFraudBoundNonceReservation**: `Object`

A signer-authenticated nonce allocation. The EIP-712 signature recovers to
`sender` and binds the nonce to one immutable outbox record and generation.
The outbox must persist this object before invoking either signing method.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `bindingSignature` | `string` | - |
| `generation` | `number` | - |
| `intentID` | [`Hex`](classes/Hex.md) | - |
| `laneID` | `string` | - |
| `nonce` | `number` | - |
| `outboxRecordID` | [`Hex`](classes/Hex.md) | - |
| `reservationEpoch` | `number` | Durable preparation-attempt epoch; retrying one epoch is idempotent. |
| `reservationID` | [`Hex`](classes/Hex.md) | - |
| `sender` | `string` | - |
| `signerIdentity` | `string` | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:739](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L739)

___

### P2TRSignatureFraudBridgeChallengeDomain

Ƭ **P2TRSignatureFraudBridgeChallengeDomain**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeAddress` | `string` |
| `chainID` | `BigNumberish` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:140](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L140)

___

### P2TRSignatureFraudBridgeChallengeIdentity

Ƭ **P2TRSignatureFraudBridgeChallengeIdentity**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeAddress` | `string` |
| `chainID` | `BigNumberish` |
| `sighash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `signingKey` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `walletID` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:128](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L128)

___

### P2TRSignatureFraudBridgeChallengeKey

Ƭ **P2TRSignatureFraudBridgeChallengeKey**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeChallengeIdentity` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:136](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L136)

___

### P2TRSignatureFraudBridgeChallengePayload

Ƭ **P2TRSignatureFraudBridgeChallengePayload**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `annex` | `string` |
| `inputs` | [`P2TRSignatureFraudBridgeChallengePayloadInput`](README.md#p2trsignaturefraudbridgechallengepayloadinput)[] |
| `locktime` | `number` |
| `outputs` | [`P2TRSignatureFraudBridgeChallengePayloadOutput`](README.md#p2trsignaturefraudbridgechallengepayloadoutput)[] |
| `prevouts` | [`P2TRSignatureFraudBridgeChallengePayloadPrevout`](README.md#p2trsignaturefraudbridgechallengepayloadprevout)[] |
| `signedInputIndex` | `number` |
| `version` | `number` |
| `walletID` | `string` |
| `witnessSignature` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2842](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2842)

___

### P2TRSignatureFraudBridgeChallengePayloadInput

Ƭ **P2TRSignatureFraudBridgeChallengePayloadInput**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `sequence` | `number` |
| `txid` | `string` |
| `vout` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2826](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2826)

___

### P2TRSignatureFraudBridgeChallengePayloadOutput

Ƭ **P2TRSignatureFraudBridgeChallengePayloadOutput**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `scriptPubKey` | `string` |
| `valueSats` | `BigNumberish` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2837](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2837)

___

### P2TRSignatureFraudBridgeChallengePayloadPrevout

Ƭ **P2TRSignatureFraudBridgeChallengePayloadPrevout**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `scriptPubKey` | `string` |
| `valueSats` | `BigNumberish` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2832](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2832)

___

### P2TRSignatureFraudBridgeChallengeSubmitterOptions

Ƭ **P2TRSignatureFraudBridgeChallengeSubmitterOptions**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `challengeDepositAmount?` | `BigNumberish` |
| `confirmations?` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2922](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2922)

___

### P2TRSignatureFraudBridgeFraudParameters

Ƭ **P2TRSignatureFraudBridgeFraudParameters**: `Object`

#### Index signature

▪ [index: `number`]: `unknown`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `fraudChallengeDepositAmount?` | `BigNumberish` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2874](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2874)

___

### P2TRSignatureFraudBridgeTransaction

Ƭ **P2TRSignatureFraudBridgeTransaction**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `hash` | `string` |
| `wait?` | (`confirmations?`: `number`) => `Promise`\<[`P2TRSignatureFraudBridgeTransactionReceipt`](README.md#p2trsignaturefraudbridgetransactionreceipt)\> |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2883](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2883)

___

### P2TRSignatureFraudBridgeTransactionReceipt

Ƭ **P2TRSignatureFraudBridgeTransactionReceipt**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `status?` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2879](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2879)

___

### P2TRSignatureFraudChallengeBroadcastReconciliationContext

Ƭ **P2TRSignatureFraudChallengeBroadcastReconciliationContext**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeChallengeKey` | [`Hex`](classes/Hex.md) |
| `broadcastAtUnixMs?` | `number` |
| `challengeTxHash?` | [`Hex`](classes/Hex.md) |
| `observationID` | [`Hex`](classes/Hex.md) |
| `reconciliationAttempts` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:223](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L223)

___

### P2TRSignatureFraudChallengeBroadcastResolution

Ƭ **P2TRSignatureFraudChallengeBroadcastResolution**: \{ `status`: ``"accepted"``  } \| \{ `reason`: `string` ; `status`: ``"absent-after-finality"``  } \| \{ `reason`: `string` ; `status`: ``"unknown"``  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:218](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L218)

___

### P2TRSignatureFraudChallengeSubmissionPolicy

Ƭ **P2TRSignatureFraudChallengeSubmissionPolicy**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `allowedSpendTypes?` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2927](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2927)

___

### P2TRSignatureFraudChallengeTransactionFeePolicy

Ƭ **P2TRSignatureFraudChallengeTransactionFeePolicy**: `Object`

Immutable activation-manifest fee/value envelope for one signer lane.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `activationManifestHash` | [`Hex`](classes/Hex.md) | - |
| `chainID` | `number` | - |
| `challengeValueWei` | `string` | - |
| `laneID` | `string` | - |
| `maxFeePerGas` | `string` | - |
| `maxGasLimit` | `string` | Exact gas budget for challenge calls. The manifest uses a cap-shaped field so it also bounds cost, but preparers must not lower it and create a nonce-consuming transaction that is guaranteed to run out of gas. |
| `maxPriorityFeePerGas` | `string` | - |
| `maxTotalFeeWei` | `string` | - |
| `minimumReplacementFeeBumpBps` | `number` | Minimum transaction-pool replacement bump applied to both fee caps. |
| `policyHash` | [`Hex`](classes/Hex.md) | - |
| `sender` | `string` | - |
| `signerIdentity` | `string` | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:780](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L780)

___

### P2TRSignatureFraudDraftChallenge

Ƭ **P2TRSignatureFraudDraftChallenge**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] |
| `sighash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `sighashType` | [`P2TRSupportedSighashType`](README.md#p2trsupportedsighashtype) |
| `signature` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `signedInputIndex` | `number` |
| `unsignedTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |
| `walletID` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:118](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L118)

___

### P2TRSignatureFraudNonceBurnEnvelope

Ƭ **P2TRSignatureFraudNonceBurnEnvelope**: `Object`

The fully determined envelope of a contested-nonce burn.

A burn exists to make a nonce race terminate: it spends the reserved nonce on
a transaction that does nothing, so whichever transaction confirms, any
signed challenge bytes for that nonce become permanently inert. Every field
is fixed by the caller — there is nothing for a signer to choose.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `chainID` | `number` | - |
| `maxFeePerGas` | `string` | - |
| `maxPriorityFeePerGas` | `string` | - |
| `nonce` | `number` | - |
| `sender` | `string` | The burn pays itself: `to` is the reserved sender. |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:646](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L646)

___

### P2TRSignatureFraudNonceReleaseAcknowledgement

Ƭ **P2TRSignatureFraudNonceReleaseAcknowledgement**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `outcome` | ``"released"`` \| ``"already-released"`` | - |
| `releaseRequestID` | [`Hex`](classes/Hex.md) | - |
| `reservationID` | [`Hex`](classes/Hex.md) | - |
| `responseDigest` | [`Hex`](classes/Hex.md) | Provider-authenticated or otherwise provider-stable response digest. |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:753](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L753)

___

### P2TRSignatureFraudPayloadBounds

Ƭ **P2TRSignatureFraudPayloadBounds**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `maxInputs?` | `number` |
| `maxOutputs?` | `number` |
| `maxRawTransactionBytes?` | `number` |
| `maxScriptPubKeyBytes?` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:145](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L145)

___

### P2TRSignatureFraudPreparedChallengeTransaction

Ƭ **P2TRSignatureFraudPreparedChallengeTransaction**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `calldata?` | `string` | - |
| `chainID?` | `number` | Raw-envelope facts are populated by recovery, never trusted from a signer. |
| `eip1559?` | \{ `gasLimit`: `string` ; `maxFeePerGas`: `string` ; `maxPriorityFeePerGas`: `string` ; `transactionType`: ``2``  } | - |
| `eip1559.gasLimit` | `string` | - |
| `eip1559.maxFeePerGas` | `string` | - |
| `eip1559.maxPriorityFeePerGas` | `string` | - |
| `eip1559.transactionType` | ``2`` | - |
| `intentID` | [`Hex`](classes/Hex.md) | - |
| `invocation?` | [`P2TRSignatureFraudSignerInvocationRequest`](README.md#p2trsignaturefraudsignerinvocationrequest) | The request the signer believed it was serving, echoed back. This is an assertion, not evidence: the digest is a plaintext parameter and a signer can copy it beside bytes it signed for something else. Nothing about the signature is proven by it. What it does catch is a response that does not belong to this request — a crossed transport, a cached reply from an earlier attempt, another tenant's queued job, or a signer that silently ignores parameters it does not understand. Conformance of the transaction itself to the request is enforced separately, field by field, below. |
| `nonce` | `number` | - |
| `rawTransaction` | `string` | - |
| `sender` | `string` | - |
| `to?` | `string` | - |
| `transactionHash` | [`Hex`](classes/Hex.md) | - |
| `value?` | `string` | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:671](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L671)

___

### P2TRSignatureFraudPreparedChallengeTransactionResponse

Ƭ **P2TRSignatureFraudPreparedChallengeTransactionResponse**: [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) & \{ `responseBindingSignature`: `string` ; `signerInvocationID`: [`Hex`](classes/Hex.md) ; `signingRequestDigest`: [`Hex`](classes/Hex.md)  }

Signer response authenticated by the reserved transaction sender. The
response signature binds both the exact request and invocation to the
returned transaction hash, so a delayed response cannot be mistaken for a
later same-intent/same-nonce invocation.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:724](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L724)

___

### P2TRSignatureFraudPreparedNonceBurnTransaction

Ƭ **P2TRSignatureFraudPreparedNonceBurnTransaction**: `Object`

A signed burn. Deliberately NOT a prepared challenge transaction: it has no
submission intent, and inventing one would corrupt the intent identity space
that every challenge validator pins its calldata to.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `gasLimit` | `string` |
| `invocation?` | [`P2TRSignatureFraudSignerInvocationRequest`](README.md#p2trsignaturefraudsignerinvocationrequest) |
| `maxFeePerGas` | `string` |
| `maxPriorityFeePerGas` | `string` |
| `nonce` | `number` |
| `rawTransaction` | `string` |
| `sender` | `string` |
| `transactionHash` | [`Hex`](classes/Hex.md) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:660](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L660)

___

### P2TRSignatureFraudPreparedTransactionEnvelope

Ƭ **P2TRSignatureFraudPreparedTransactionEnvelope**: \{ `transactionType`: ``0`` \| ``1`` \| ``3`` \| ``4``  } \| \{ `gasLimit`: `string` ; `maxFeePerGas`: `string` ; `maxPriorityFeePerGas`: `string` ; `transactionType`: ``2``  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2526](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2526)

___

### P2TRSignatureFraudSignedTransactionEnvelope

Ƭ **P2TRSignatureFraudSignedTransactionEnvelope**: `Object`

Intent-independent facts recovered from any parseable signed Ethereum
transaction. Watchtowers persist this envelope before applying call or fee
policy so an unexpected signer result cannot lose its actual nonce lane.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `calldata` | `string` |
| `chainID` | `number` |
| `nonce` | `number` |
| `rawTransaction` | `string` |
| `sender` | `string` |
| `to?` | `string` |
| `transactionHash` | [`Hex`](classes/Hex.md) |
| `value` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:707](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L707)

___

### P2TRSignatureFraudSignerInvocationRequest

Ƭ **P2TRSignatureFraudSignerInvocationRequest**: `Object`

Names the exact request a signer is being asked to serve.

Deliberately opaque: the caller's boundary binding is an internal record
shape belonging to the watchtower, and the dependency runs watchtower -> SDK,
so the SDK carries only the two identities. `invocationID` is the caller's
durable identity for this invocation; `requestDigest` is the digest of the
request it authorizes.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `invocationID` | [`Hex`](classes/Hex.md) |
| `requestDigest` | [`Hex`](classes/Hex.md) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:630](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L630)

___

### P2TRSignatureFraudSignerInvocationTombstone

Ƭ **P2TRSignatureFraudSignerInvocationTombstone**: `Object`

Durable provider acknowledgement that one deterministic signer invocation
has been tombstoned. A conforming signer MUST atomically reject both queued
and future requests carrying the same invocation ID after issuing this
receipt.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `invocationID` | [`Hex`](classes/Hex.md) |
| `receiptDigest` | [`Hex`](classes/Hex.md) |
| `tombstonedAtUnixMs` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:773](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L773)

___

### P2TRSignatureFraudSignerLaneIdentity

Ƭ **P2TRSignatureFraudSignerLaneIdentity**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `laneID` | `string` |
| `signerIdentity` | `string` |
| `transactionSender` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:761](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L761)

___

### P2TRSignatureFraudSigningRequestStage

Ƭ **P2TRSignatureFraudSigningRequestStage**: ``"prepare"`` \| ``"replacement"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1666](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1666)

___

### P2TRSignatureFraudSpendType

Ƭ **P2TRSignatureFraudSpendType**: typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_UNCLASSIFIED`](README.md#p2tr_signature_fraud_spend_type_unclassified) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_DEPOSIT_SWEEP`](README.md#p2tr_signature_fraud_spend_type_deposit_sweep) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_MOVING_FUNDS`](README.md#p2tr_signature_fraud_spend_type_moving_funds) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_MOVED_FUNDS_SWEEP`](README.md#p2tr_signature_fraud_spend_type_moved_funds_sweep) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_REDEMPTION`](README.md#p2tr_signature_fraud_spend_type_redemption) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_WALLET_CLOSING`](README.md#p2tr_signature_fraud_spend_type_wallet_closing) \| typeof [`P2TR_SIGNATURE_FRAUD_SPEND_TYPE_HEARTBEAT`](README.md#p2tr_signature_fraud_spend_type_heartbeat)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:38](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L38)

___

### P2TRSignatureFraudSpendTypeClassifier

Ƭ **P2TRSignatureFraudSpendTypeClassifier**: (`context`: [`P2TRSignatureFraudSpendTypeClassifierContext`](README.md#p2trsignaturefraudspendtypeclassifiercontext)) => [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype)

#### Type declaration

▸ (`context`): [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype)

##### Parameters

| Name | Type |
| :------ | :------ |
| `context` | [`P2TRSignatureFraudSpendTypeClassifierContext`](README.md#p2trsignaturefraudspendtypeclassifiercontext) |

##### Returns

[`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2939](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2939)

___

### P2TRSignatureFraudSpendTypeClassifierContext

Ƭ **P2TRSignatureFraudSpendTypeClassifierContext**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeIdentifier?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `candidate` | [`P2TRWalletInputWitnessCandidate`](README.md#p2trwalletinputwitnesscandidate) |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |
| `unsignedTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2931](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2931)

___

### P2TRSignatureFraudSpendTypeClassifierRule

Ƭ **P2TRSignatureFraudSpendTypeClassifierRule**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `spendType` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) |
| `matches` | (`context`: [`P2TRSignatureFraudSpendTypeClassifierContext`](README.md#p2trsignaturefraudspendtypeclassifiercontext)) => `boolean` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2943](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2943)

___

### P2TRSignatureFraudSubmissionIntent

Ƭ **P2TRSignatureFraudSubmissionIntent**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `bindingOutputIndex` | `number` | - |
| `bindingTxHash` | [`Hex`](classes/Hex.md) | - |
| `bridgeAddress` | `string` | - |
| `bridgeChallengeIdentity` | [`Hex`](classes/Hex.md) | - |
| `bridgeChallengeKey` | [`Hex`](classes/Hex.md) | - |
| `calldata` | `string` | - |
| `chainID` | `number` | Live Ethereum chain ID used by the signed transaction envelope. |
| `domainChainID` | `number` | Immutable registry/router domain used by authorization identity. |
| `evidenceProtocolID` | [`Hex`](classes/Hex.md) | - |
| `inputIndex` | `number` | - |
| `intentID` | [`Hex`](classes/Hex.md) | - |
| `nonceX` | [`Hex`](classes/Hex.md) | - |
| `observationID` | [`Hex`](classes/Hex.md) | - |
| `protocol` | typeof [`P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL`](README.md#p2tr_signature_fraud_complete_v2_protocol) | - |
| `routerAddress` | `string` | - |
| `sighash` | [`Hex`](classes/Hex.md) | - |
| `signatureScalar` | [`Hex`](classes/Hex.md) | - |
| `signingKey` | [`Hex`](classes/Hex.md) | - |
| `value` | `string` | - |
| `walletID` | [`Hex`](classes/Hex.md) | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:588](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L588)

___

### P2TRSignatureFraudSubmissionIntentOptions

Ƭ **P2TRSignatureFraudSubmissionIntentOptions**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeAddress` | `string` |
| `chainID` | `BigNumberish` |
| `challengeDepositAmount` | `BigNumberish` |
| `domainChainID` | `BigNumberish` |
| `routerAddress` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:613](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L613)

___

### P2TRSignatureFraudWatchtowerBatchResult

Ƭ **P2TRSignatureFraudWatchtowerBatchResult**\<`T`\>: `Object`

#### Type parameters

| Name |
| :------ |
| `T` |

#### Type declaration

| Name | Type |
| :------ | :------ |
| `failures` | [`P2TRSignatureFraudWatchtowerProcessingFailure`](README.md#p2trsignaturefraudwatchtowerprocessingfailure)\<`T`\>[] |
| `submissions` | [`P2TRSignatureFraudWatchtowerSubmissionResult`](README.md#p2trsignaturefraudwatchtowersubmissionresult)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:257](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L257)

___

### P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget

Ƭ **P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget**: \{ `bitcoinTxHash?`: `never` ; `bridgeChallengeKey?`: `never` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `spendType?`: `never`  } \| \{ `bitcoinTxHash?`: `never` ; `bridgeChallengeKey`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observationID?`: `never` ; `spendType?`: `never`  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:323](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L323)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleBatchResult

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleBatchResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `failures` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleFailure`](README.md#p2trsignaturefraudwatchtowerbridgelifecyclefailure)[] |
| `ignored` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleIgnored`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleignored)[] |
| `records` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleResult`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleresult)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:407](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L407)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleCycleResult

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleCycleResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeLifecycle` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleBatchResult`](README.md#p2trsignaturefraudwatchtowerbridgelifecyclebatchresult) |
| `sourceFailures` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleSourceFailure`](README.md#p2trsignaturefraudwatchtowerbridgelifecyclesourcefailure)[] |
| `summary` | [`P2TRWatchtowerChallengeRecordSummary`](README.md#p2trwatchtowerchallengerecordsummary) |
| `unresolvedOperatorAlerts` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:418](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L418)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleEvent

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleEvent**: \{ `defeatTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"defeated"``  } & [`P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget) & [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence) \| \{ `type`: ``"honest-spend-proven"``  } & [`P2TRSignatureFraudWatchtowerBridgeProofLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgeprooflifecycleeventtarget) & [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence) \| \{ `type`: ``"timeout-eligible"``  } & [`P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget) & [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence) \| \{ `slashingTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"slashed"``  } & [`P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget) & [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence) \| \{ `rewardTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"rewarded"``  } & [`P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget) & [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:361](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L361)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeChallengeIdentity?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `sighash?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `walletID?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:355](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L355)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleEventTarget

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleEventTarget**: [`P2TRSignatureFraudWatchtowerBridgeChallengeLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgechallengelifecycleeventtarget) \| [`P2TRSignatureFraudWatchtowerBridgeProofLifecycleEventTarget`](README.md#p2trsignaturefraudwatchtowerbridgeprooflifecycleeventtarget)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:351](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L351)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleFailure

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleFailure**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `error` | `string` |
| `event` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleEvent`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleevent) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:397](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L397)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleIgnored

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleIgnored**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `event` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleEvent`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleevent) |
| `reason` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:402](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L402)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleResult

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `event` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleEvent`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleevent) |
| `record` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:392](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L392)

___

### P2TRSignatureFraudWatchtowerBridgeLifecycleSourceFailure

Ƭ **P2TRSignatureFraudWatchtowerBridgeLifecycleSourceFailure**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `error` | `string` |
| `source` | ``"bridge-lifecycle"`` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:413](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L413)

___

### P2TRSignatureFraudWatchtowerBridgeProofLifecycleEventTarget

Ƭ **P2TRSignatureFraudWatchtowerBridgeProofLifecycleEventTarget**: \{ `bitcoinTxHash?`: `never` ; `bridgeChallengeKey?`: `never` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `spendType?`: `never`  } \| \{ `bitcoinTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `bridgeChallengeKey?`: `never` ; `observationID?`: `never` ; `spendType`: [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype)  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:337](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L337)

___

### P2TRSignatureFraudWatchtowerCycleResult

Ƭ **P2TRSignatureFraudWatchtowerCycleResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `confirmed` | [`P2TRSignatureFraudWatchtowerBatchResult`](README.md#p2trsignaturefraudwatchtowerbatchresult)\<[`P2TRWatchtowerConfirmedTransaction`](README.md#p2trwatchtowerconfirmedtransaction)\> |
| `confirmedSourceComplete` | `boolean` |
| `mempool` | [`P2TRSignatureFraudWatchtowerBatchResult`](README.md#p2trsignaturefraudwatchtowerbatchresult)\<[`P2TRWatchtowerMempoolTransaction`](README.md#p2trwatchtowermempooltransaction)\> |
| `replayed` | [`P2TRSignatureFraudWatchtowerSubmissionResult`](README.md#p2trsignaturefraudwatchtowersubmissionresult)[] |
| `sourceFailures` | [`P2TRSignatureFraudWatchtowerSourceFailure`](README.md#p2trsignaturefraudwatchtowersourcefailure)[] |
| `summary` | [`P2TRWatchtowerChallengeRecordSummary`](README.md#p2trwatchtowerchallengerecordsummary) |
| `unresolvedOperatorAlerts` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:313](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L313)

___

### P2TRSignatureFraudWatchtowerIntegratedCycleResult

Ƭ **P2TRSignatureFraudWatchtowerIntegratedCycleResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeLifecycle` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleBatchResult`](README.md#p2trsignaturefraudwatchtowerbridgelifecyclebatchresult) |
| `confirmed` | [`P2TRSignatureFraudWatchtowerBatchResult`](README.md#p2trsignaturefraudwatchtowerbatchresult)\<[`P2TRWatchtowerConfirmedTransaction`](README.md#p2trwatchtowerconfirmedtransaction)\> |
| `confirmedSourceComplete` | `boolean` |
| `mempool` | [`P2TRSignatureFraudWatchtowerBatchResult`](README.md#p2trsignaturefraudwatchtowerbatchresult)\<[`P2TRWatchtowerMempoolTransaction`](README.md#p2trwatchtowermempooltransaction)\> |
| `replayed` | [`P2TRSignatureFraudWatchtowerSubmissionResult`](README.md#p2trsignaturefraudwatchtowersubmissionresult)[] |
| `sourceFailures` | [`P2TRSignatureFraudWatchtowerIntegratedSourceFailure`](README.md#p2trsignaturefraudwatchtowerintegratedsourcefailure)[] |
| `summary` | [`P2TRWatchtowerChallengeRecordSummary`](README.md#p2trwatchtowerchallengerecordsummary) |
| `unresolvedOperatorAlerts` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)[] |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:429](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L429)

___

### P2TRSignatureFraudWatchtowerIntegratedSourceFailure

Ƭ **P2TRSignatureFraudWatchtowerIntegratedSourceFailure**: [`P2TRSignatureFraudWatchtowerSourceFailure`](README.md#p2trsignaturefraudwatchtowersourcefailure) \| [`P2TRSignatureFraudWatchtowerBridgeLifecycleSourceFailure`](README.md#p2trsignaturefraudwatchtowerbridgelifecyclesourcefailure)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:425](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L425)

___

### P2TRSignatureFraudWatchtowerObservationResult

Ƭ **P2TRSignatureFraudWatchtowerObservationResult**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) |
| `record` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:191](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L191)

___

### P2TRSignatureFraudWatchtowerProcessingFailure

Ƭ **P2TRSignatureFraudWatchtowerProcessingFailure**\<`T`\>: `Object`

#### Type parameters

| Name |
| :------ |
| `T` |

#### Type declaration

| Name | Type |
| :------ | :------ |
| `error` | `string` |
| `transaction` | `T` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:252](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L252)

___

### P2TRSignatureFraudWatchtowerRunnerOptions

Ƭ **P2TRSignatureFraudWatchtowerRunnerOptions**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `maxSubmissionAttempts?` | `number` | - |
| `submissionAttemptLimitAlert?` | [`P2TRWatchtowerOperatorAlert`](README.md#p2trwatchtoweroperatoralert) | - |
| `submissionPolicy?` | [`P2TRSignatureFraudChallengeSubmissionPolicy`](README.md#p2trsignaturefraudchallengesubmissionpolicy) | - |
| `submitChallenges?` | `boolean` | Automatic submission is hard-disabled while the FROST fraud layer is bounded/no-go. Only `false` or `undefined` is accepted; `true` always fails construction pending a separately reviewed `COMPLETE_V2` design. |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:206](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L206)

___

### P2TRSignatureFraudWatchtowerSourceFailure

Ƭ **P2TRSignatureFraudWatchtowerSourceFailure**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `error` | `string` |
| `source` | [`P2TRSignatureFraudWatchtowerTransactionSourceName`](README.md#p2trsignaturefraudwatchtowertransactionsourcename) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:266](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L266)

___

### P2TRSignatureFraudWatchtowerSubmissionResult

Ƭ **P2TRSignatureFraudWatchtowerSubmissionResult**: [`P2TRSignatureFraudWatchtowerObservationResult`](README.md#p2trsignaturefraudwatchtowerobservationresult) & \{ `submissionRecord`: [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:196](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L196)

___

### P2TRSignatureFraudWatchtowerTransactionSourceName

Ƭ **P2TRSignatureFraudWatchtowerTransactionSourceName**: ``"mempool"`` \| ``"confirmed"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:262](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L262)

___

### P2TRSignatureFraudWitnessObservation

Ƭ **P2TRSignatureFraudWitnessObservation**: [`P2TRWalletInputWitnessCandidate`](README.md#p2trwalletinputwitnesscandidate) & \{ `bridgeChallengeIdentity`: [`Hex`](classes/Hex.md) ; `bridgeChallengeKey?`: [`Hex`](classes/Hex.md) ; `draftChallengeIdentity`: [`Hex`](classes/Hex.md) ; `inputPrevouts`: [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] ; `observationID`: [`Hex`](classes/Hex.md) ; `rawTransaction`: [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) ; `sighash`: [`Hex`](classes/Hex.md) ; `spendType`: [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) ; `unsignedTransaction`: [`BitcoinRawTx`](interfaces/BitcoinRawTx.md)  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:152](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L152)

___

### P2TRSignatureFraudWitnessObservationConsistencyContext

Ƭ **P2TRSignatureFraudWitnessObservationConsistencyContext**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `bridgeChallengeDomain?` | [`P2TRSignatureFraudBridgeChallengeDomain`](README.md#p2trsignaturefraudbridgechallengedomain) | - |
| `bridgeIdentifier?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` | - |
| `payloadBounds?` | [`P2TRSignatureFraudPayloadBounds`](README.md#p2trsignaturefraudpayloadbounds) | - |
| `registeredWalletIDs` | ([`Hex`](classes/Hex.md) \| `Buffer` \| `string`)[] | Canonical wallet registry snapshot, never derived from the observation. |
| `spendTypeClassifier?` | [`P2TRSignatureFraudSpendTypeClassifier`](README.md#p2trsignaturefraudspendtypeclassifier) | - |
| `walletInputKeyBindings` | [`P2TRWalletInputKeyBinding`](README.md#p2trwalletinputkeybinding)[] | Canonical exact-outpoint deposit bindings, never derived from the observation. |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2948](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2948)

___

### P2TRSignatureFraudWitnessObservationJSON

Ƭ **P2TRSignatureFraudWitnessObservationJSON**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `annex?` | `string` |
| `bridgeChallengeIdentity?` | `string` |
| `bridgeChallengeKey?` | `string` |
| `draftChallengeIdentity` | `string` |
| `inputIndex` | `number` |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevoutJSON`](README.md#p2trwalletinputobservationprevoutjson)[] |
| `observationID` | `string` |
| `rawTransactionHex` | `string` |
| `scriptPubKey` | `string` |
| `sighash` | `string` |
| `sighashType` | [`P2TRSupportedSighashType`](README.md#p2trsupportedsighashtype) |
| `signature` | `string` |
| `spendType?` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) |
| `unsignedTransactionHex` | `string` |
| `walletID` | `string` |
| `witnessSignature` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:172](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L172)

___

### P2TRSupportedSighashType

Ƭ **P2TRSupportedSighashType**: typeof [`P2TR_SIGHASH_DEFAULT`](README.md#p2tr_sighash_default) \| typeof [`P2TR_SIGHASH_ALL`](README.md#p2tr_sighash_all) \| typeof [`P2TR_SIGHASH_NONE`](README.md#p2tr_sighash_none) \| typeof [`P2TR_SIGHASH_SINGLE`](README.md#p2tr_sighash_single) \| typeof [`P2TR_SIGHASH_ANYONECANPAY_ALL`](README.md#p2tr_sighash_anyonecanpay_all) \| typeof [`P2TR_SIGHASH_ANYONECANPAY_NONE`](README.md#p2tr_sighash_anyonecanpay_none) \| typeof [`P2TR_SIGHASH_ANYONECANPAY_SINGLE`](README.md#p2tr_sighash_anyonecanpay_single)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:20](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L20)

___

### P2TRWalletInputKeyBinding

Ƭ **P2TRWalletInputKeyBinding**: `Object`

Binds a Taproot output key used by a revealed deposit back to the registered
FROST wallet that controls its key path. The funding outpoint is part of the
binding so an output key learned from one deposit cannot authorize an
unrelated input.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `outputKey` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `txid` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `vout` | `number` |
| `walletID` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:96](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L96)

___

### P2TRWalletInputObservationPrevout

Ƭ **P2TRWalletInputObservationPrevout**: [`P2TRWalletInputPrevout`](README.md#p2trwalletinputprevout) & \{ `txid`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `valueSats`: `BigNumberish` ; `vout`: `number`  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:84](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L84)

___

### P2TRWalletInputObservationPrevoutJSON

Ƭ **P2TRWalletInputObservationPrevoutJSON**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `scriptPubKey` | `string` |
| `txid` | `string` |
| `valueSats` | `string` |
| `vout` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:165](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L165)

___

### P2TRWalletInputPrevout

Ƭ **P2TRWalletInputPrevout**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `scriptPubKey` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:80](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L80)

___

### P2TRWalletInputWitnessCandidate

Ƭ **P2TRWalletInputWitnessCandidate**: [`P2TRKeyPathInputWitnessSignature`](README.md#p2trkeypathinputwitnesssignature) & \{ `scriptPubKey`: [`Hex`](classes/Hex.md) ; `walletID`: [`Hex`](classes/Hex.md)  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:103](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L103)

___

### P2TRWalletInputWitnessObservation

Ƭ **P2TRWalletInputWitnessObservation**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bridgeIdentifier?` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `inputIndex` | `number` |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |
| `walletID` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `witnessSignature` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:109](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L109)

___

### P2TRWatchtowerBitcoinProofAlias

Ƭ **P2TRWatchtowerBitcoinProofAlias**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitcoinTxHash` | [`Hex`](classes/Hex.md) |
| `spendType` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2998](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2998)

___

### P2TRWatchtowerBitcoinProofAliasJSON

Ƭ **P2TRWatchtowerBitcoinProofAliasJSON**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitcoinTxHash` | `string` |
| `spendType` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3003](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3003)

___

### P2TRWatchtowerBitcoinStatus

Ƭ **P2TRWatchtowerBitcoinStatus**: ``"mempool"`` \| ``"confirmed"`` \| ``"evicted"`` \| ``"reorged"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2987](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2987)

___

### P2TRWatchtowerCanonicalBitcoinCandidateIdentity

Ƭ **P2TRWatchtowerCanonicalBitcoinCandidateIdentity**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitcoinBlockHash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `bitcoinTxHash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |
| `bitcoinWtxid` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:472](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L472)

___

### P2TRWatchtowerChallengeEvent

Ƭ **P2TRWatchtowerChallengeEvent**: \{ `observation?`: [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"observed"``  } \| \{ `bitcoinTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observation?`: [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"mempool-observed"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"mempool-evicted"``  } \| \{ `bitcoinBlockHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `bitcoinBlockHeight`: `number` ; `bitcoinTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `bitcoinWtxid?`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observation?`: [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"bitcoin-confirmed"``  } \| \{ `expectedCanonicalIdentity?`: [`P2TRWatchtowerCanonicalBitcoinCandidateIdentity`](README.md#p2trwatchtowercanonicalbitcoincandidateidentity) ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"bitcoin-reorged"``  } \| \{ `observation?`: [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"submission-started"``  } \| \{ `broadcastAtUnixMs?`: `number` ; `challengeTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"submission-broadcast"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `reconciledAtUnixMs`: `number` ; `resolution`: [`P2TRSignatureFraudChallengeBroadcastResolution`](README.md#p2trsignaturefraudchallengebroadcastresolution) ; `type`: ``"submission-broadcast-reconciled"``  } \| \{ `challengeTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"submission-accepted"``  } \| \{ `error`: `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"submission-rejected"``  } \| \{ `defeatTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"defeated"``  } \| \{ `bitcoinTxHash?`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"honest-spend-proven"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"timeout-eligible"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `slashingTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"slashed"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `rewardTxHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"rewarded"``  } \| \{ `code`: `string` ; `message`: `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"operator-alert-raised"``  } \| \{ `acknowledgedBy`: `string` ; `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"operator-alert-acknowledged"``  } \| \{ `observationID`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `type`: ``"operator-alert-cleared"``  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3090](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3090)

___

### P2TRWatchtowerChallengeRecord

Ƭ **P2TRWatchtowerChallengeRecord**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitcoinBlockHash?` | [`Hex`](classes/Hex.md) |
| `bitcoinBlockHeight?` | `number` |
| `bitcoinProofAliases?` | [`P2TRWatchtowerBitcoinProofAlias`](README.md#p2trwatchtowerbitcoinproofalias)[] |
| `bitcoinStatus?` | [`P2TRWatchtowerBitcoinStatus`](README.md#p2trwatchtowerbitcoinstatus) |
| `bitcoinTxHash?` | [`Hex`](classes/Hex.md) |
| `bitcoinWtxid?` | [`Hex`](classes/Hex.md) |
| `challengeBroadcastAtUnixMs?` | `number` |
| `challengeBroadcastReconciliationAttempts?` | `number` |
| `challengeTxHash?` | [`Hex`](classes/Hex.md) |
| `defeatTxHash?` | [`Hex`](classes/Hex.md) |
| `lastChallengeBroadcastReconciliationAtUnixMs?` | `number` |
| `lastChallengeBroadcastResolution?` | [`P2TRSignatureFraudChallengeBroadcastResolution`](README.md#p2trsignaturefraudchallengebroadcastresolution)[``"status"``] |
| `lastError?` | `string` |
| `observation?` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) |
| `observationID` | [`Hex`](classes/Hex.md) |
| `operatorAlertAcknowledgedBy?` | `string` |
| `operatorAlertCode?` | `string` |
| `operatorAlertMessage?` | `string` |
| `operatorAlertStatus?` | [`P2TRWatchtowerOperatorAlertStatus`](README.md#p2trwatchtoweroperatoralertstatus) |
| `rewardTxHash?` | [`Hex`](classes/Hex.md) |
| `slashingTxHash?` | [`Hex`](classes/Hex.md) |
| `status` | [`P2TRWatchtowerChallengeStatus`](README.md#p2trwatchtowerchallengestatus) |
| `submissionAttempts` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3008](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3008)

___

### P2TRWatchtowerChallengeRecordJSON

Ƭ **P2TRWatchtowerChallengeRecordJSON**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `bitcoinBlockHash?` | `string` |
| `bitcoinBlockHeight?` | `number` |
| `bitcoinProofAliases?` | [`P2TRWatchtowerBitcoinProofAliasJSON`](README.md#p2trwatchtowerbitcoinproofaliasjson)[] |
| `bitcoinStatus?` | [`P2TRWatchtowerBitcoinStatus`](README.md#p2trwatchtowerbitcoinstatus) |
| `bitcoinTxHash?` | `string` |
| `bitcoinWtxid?` | `string` |
| `challengeBroadcastAtUnixMs?` | `number` |
| `challengeBroadcastReconciliationAttempts?` | `number` |
| `challengeTxHash?` | `string` |
| `defeatTxHash?` | `string` |
| `lastChallengeBroadcastReconciliationAtUnixMs?` | `number` |
| `lastChallengeBroadcastResolution?` | [`P2TRSignatureFraudChallengeBroadcastResolution`](README.md#p2trsignaturefraudchallengebroadcastresolution)[``"status"``] |
| `lastError?` | `string` |
| `observation?` | [`P2TRSignatureFraudWitnessObservationJSON`](README.md#p2trsignaturefraudwitnessobservationjson) |
| `observationID` | `string` |
| `operatorAlertAcknowledgedBy?` | `string` |
| `operatorAlertCode?` | `string` |
| `operatorAlertMessage?` | `string` |
| `operatorAlertStatus?` | [`P2TRWatchtowerOperatorAlertStatus`](README.md#p2trwatchtoweroperatoralertstatus) |
| `rewardTxHash?` | `string` |
| `slashingTxHash?` | `string` |
| `status` | [`P2TRWatchtowerChallengeStatus`](README.md#p2trwatchtowerchallengestatus) |
| `submissionAttempts` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3034](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3034)

___

### P2TRWatchtowerChallengeRecordSummary

Ƭ **P2TRWatchtowerChallengeRecordSummary**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `byBitcoinStatus` | `Record`\<[`P2TRWatchtowerBitcoinStatus`](README.md#p2trwatchtowerbitcoinstatus), `number`\> |
| `byOperatorAlertStatus` | `Record`\<[`P2TRWatchtowerOperatorAlertStatus`](README.md#p2trwatchtoweroperatoralertstatus), `number`\> |
| `byStatus` | `Record`\<[`P2TRWatchtowerChallengeStatus`](README.md#p2trwatchtowerchallengestatus), `number`\> |
| `total` | `number` |
| `unresolvedOperatorAlerts` | `number` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3060](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3060)

___

### P2TRWatchtowerChallengeStatus

Ƭ **P2TRWatchtowerChallengeStatus**: ``"observed"`` \| ``"submitting"`` \| ``"broadcast-pending"`` \| ``"submitted"`` \| ``"rejected"`` \| ``"defeat-eligible"`` \| ``"defeated"`` \| ``"timeout-eligible"`` \| ``"slashed"`` \| ``"rewarded"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2975](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2975)

___

### P2TRWatchtowerConfirmedTransaction

Ƭ **P2TRWatchtowerConfirmedTransaction**: [`P2TRWatchtowerMempoolTransaction`](README.md#p2trwatchtowermempooltransaction) & \{ `bitcoinBlockHash`: [`Hex`](classes/Hex.md) \| `Buffer` \| `string` ; `bitcoinBlockHeight`: `number` ; `canonicalBitcoinCandidateIdentity?`: [`P2TRWatchtowerCanonicalBitcoinCandidateIdentity`](README.md#p2trwatchtowercanonicalbitcoincandidateidentity)  }

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:478](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L478)

___

### P2TRWatchtowerConfirmedTransactionSourceResult

Ƭ **P2TRWatchtowerConfirmedTransactionSourceResult**: `Object`

A bounded confirmed-history batch. `complete` is true only when the source
has proved that every confirmed transaction up to its canonical scan head
has been returned in this or a previously committed batch.

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `complete` | `boolean` | - |
| `orphanedConfirmedTransactions?` | [`P2TRWatchtowerCanonicalBitcoinCandidateIdentity`](README.md#p2trwatchtowercanonicalbitcoincandidateidentity)[] | Previously confirmed candidates orphaned by this canonical scan. |
| `registeredWalletIDs?` | ([`Hex`](classes/Hex.md) \| `Buffer` \| `string`)[] | Canonical, durably indexed wallet registrations applicable to the batch. |
| `transactions` | [`P2TRWatchtowerConfirmedTransaction`](README.md#p2trwatchtowerconfirmedtransaction)[] | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:294](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L294)

___

### P2TRWatchtowerMempoolTransaction

Ƭ **P2TRWatchtowerMempoolTransaction**: `Object`

#### Type declaration

| Name | Type | Description |
| :------ | :------ | :------ |
| `bitcoinTxHash` | [`Hex`](classes/Hex.md) \| `Buffer` \| `string` | - |
| `inputPrevouts?` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] | Optional source-authenticated complete prevout vector. |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | - |
| `walletInputKeyBindings?` | [`P2TRWalletInputKeyBinding`](README.md#p2trwalletinputkeybinding)[] | - |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:464](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L464)

___

### P2TRWatchtowerOperatorAlert

Ƭ **P2TRWatchtowerOperatorAlert**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `code` | `string` |
| `message` | `string` |

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:201](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L201)

___

### P2TRWatchtowerOperatorAlertStatus

Ƭ **P2TRWatchtowerOperatorAlertStatus**: ``"open"`` \| ``"acknowledged"`` \| ``"cleared"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2993](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2993)

___

### P2TRWitnessSignatureErrorCode

Ƭ **P2TRWitnessSignatureErrorCode**: ``"invalid-observation-payload"`` \| ``"invalid-input-index"`` \| ``"invalid-length"`` \| ``"invalid-prevout-map"`` \| ``"invalid-watchtower-state"`` \| ``"missing-witness"`` \| ``"unsupported-sighash"`` \| ``"unsupported-witness-form"`` \| ``"challenge-transaction-reverted"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:47](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L47)

___

### RedemptionRequestedEvent

Ƭ **RedemptionRequestedEvent**: `Omit`\<[`RedemptionRequest`](interfaces/RedemptionRequest.md), ``"requestedAt"``\> & \{ `walletPublicKeyHash`: [`Hex`](classes/Hex.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted on redemption request.

#### Defined in

[src/lib/contracts/bridge.ts:488](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L488)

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

### SeiProvider

Ƭ **SeiProvider**: `ethers.providers.Provider`

Sei provider type - uses standard Ethereum provider since Sei is EVM-compatible

#### Defined in

[src/lib/sei/types.ts:6](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/sei/types.ts#L6)

___

### SeiSigner

Ƭ **SeiSigner**: `ethers.Signer`

Sei signer type - uses standard Ethereum signer

#### Defined in

[src/lib/sei/types.ts:11](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/sei/types.ts#L11)

___

### StarkNetDepositorConfig

Ƭ **StarkNetDepositorConfig**: [`StarkNetBitcoinDepositorConfig`](interfaces/StarkNetBitcoinDepositorConfig.md)

**`Deprecated`**

Use StarkNetBitcoinDepositorConfig instead

#### Defined in

[src/lib/starknet/starknet-depositor.ts:68](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L68)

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

___

### TaprootDepositReceipt

Ƭ **TaprootDepositReceipt**: [`DepositReceipt`](interfaces/DepositReceipt.md) & \{ `refundXOnlyPublicKey`: [`Hex`](classes/Hex.md) ; `walletXOnlyPublicKey`: [`Hex`](classes/Hex.md)  }

Represents a Taproot-native deposit receipt. The receipt holds all
information required to build a unique P2TR deposit address on Bitcoin chain.

#### Defined in

[src/lib/contracts/bridge.ts:333](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L333)

___

### TaprootDepositRevealedEvent

Ƭ **TaprootDepositRevealedEvent**: [`TaprootDepositReceipt`](README.md#taprootdepositreceipt) & `Pick`\<[`DepositRequest`](interfaces/DepositRequest.md), ``"amount"`` \| ``"vault"``\> & \{ `fundingOutputIndex`: `number` ; `fundingTxHash`: [`BitcoinTxHash`](classes/BitcoinTxHash.md)  } & [`ChainEvent`](interfaces/ChainEvent.md)

Represents an event emitted on Taproot-native deposit reveal to the on-chain
bridge.

#### Defined in

[src/lib/contracts/bridge.ts:437](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L437)

## Variables

### ArbitrumCrossChainExtraDataEncoder

• `Const` **ArbitrumCrossChainExtraDataEncoder**: typeof [`ArbitrumExtraDataEncoder`](classes/ArbitrumExtraDataEncoder.md) = `ArbitrumExtraDataEncoder`

**`Deprecated`**

Use ArbitrumExtraDataEncoder instead

#### Defined in

[src/lib/arbitrum/l2-bitcoin-depositor.ts:170](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/l2-bitcoin-depositor.ts#L170)

___

### ArbitrumL2BitcoinDepositor

• `Const` **ArbitrumL2BitcoinDepositor**: typeof [`ArbitrumBitcoinDepositor`](classes/ArbitrumBitcoinDepositor.md) = `ArbitrumBitcoinDepositor`

**`Deprecated`**

Use ArbitrumBitcoinDepositor instead

#### Defined in

[src/lib/arbitrum/l2-bitcoin-depositor.ts:165](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/arbitrum/l2-bitcoin-depositor.ts#L165)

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

[src/lib/base/l2-bitcoin-depositor.ts:135](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/base/l2-bitcoin-depositor.ts#L135)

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
| `addressToTaprootOutputKey` | (`address`: `string`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => [`Hex`](classes/Hex.md) |
| `outputScriptToAddress` | (`script`: [`Hex`](classes/Hex.md), `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `string` |
| `publicKeyHashToAddress` | (`publicKeyHash`: [`Hex`](classes/Hex.md), `witness`: `boolean`, `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `string` |
| `publicKeyToAddress` | (`publicKey`: [`Hex`](classes/Hex.md), `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md), `witness`: `boolean`) => `string` |
| `taprootOutputKeyToAddress` | (`outputKey`: [`Hex`](classes/Hex.md), `bitcoinNetwork`: [`BitcoinNetwork`](enums/BitcoinNetwork-1.md)) => `string` |
| `taprootOutputKeyToWalletPublicKeyHash` | (`outputKey`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |

#### Defined in

[src/lib/bitcoin/address.ts:206](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/address.ts#L206)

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

[src/lib/bitcoin/hash.ts:52](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/hash.ts#L52)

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

[src/lib/bitcoin/ecdsa-key.ts:118](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/ecdsa-key.ts#L118)

___

### BitcoinPublicKeyUtils

• `Const` **BitcoinPublicKeyUtils**: `Object`

Utility functions allowing to perform operations on Bitcoin ECDSA public keys.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `compressPublicKey` | (`publicKey`: [`Hex`](classes/Hex.md)) => `string` |
| `isCompressedPublicKey` | (`publicKey`: [`Hex`](classes/Hex.md)) => `boolean` |
| `walletKeyToPublicKeyHash` | (`walletKey`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |
| `xOnlyToCompressedPublicKey` | (`walletID`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |

#### Defined in

[src/lib/bitcoin/ecdsa-key.ts:90](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/ecdsa-key.ts#L90)

___

### BitcoinScriptUtils

• `Const` **BitcoinScriptUtils**: `Object`

Utility functions allowing to deal with Bitcoin scripts.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `isP2PKHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2SHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2TRScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2WPKHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |
| `isP2WSHScript` | (`script`: [`Hex`](classes/Hex.md)) => `boolean` |

#### Defined in

[src/lib/bitcoin/script.ts:78](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/script.ts#L78)

___

### BitcoinTaprootUtils

• `Const` **BitcoinTaprootUtils**: `Object`

Utility functions for BIP-341 Taproot key and script tree derivation.

#### Type declaration

| Name | Type |
| :------ | :------ |
| `TAPROOT_LEAF_VERSION` | `number` |
| `compactSizeUint` | (`value`: `number`) => `Buffer` |
| `deriveTaprootOutputKey` | (`internalKey`: [`Hex`](classes/Hex.md), `merkleRoot?`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |
| `deriveTaprootOutputKeyWithParity` | (`internalKey`: [`Hex`](classes/Hex.md), `merkleRoot?`: [`Hex`](classes/Hex.md)) => \{ `outputKey`: [`Hex`](classes/Hex.md) ; `parity`: `number`  } |
| `taggedHash` | (`tag`: `string`, `payload`: `Buffer`\<`ArrayBufferLike`\>) => `Buffer` |
| `tapLeafHash` | (`script`: [`Hex`](classes/Hex.md), `leafVersion`: `number`) => [`Hex`](classes/Hex.md) |
| `tapTweak` | (`internalKey`: [`Hex`](classes/Hex.md), `merkleRoot?`: [`Hex`](classes/Hex.md)) => [`Hex`](classes/Hex.md) |

#### Defined in

[src/lib/bitcoin/taproot.ts:140](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/taproot.ts#L140)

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

### DepositScriptType

• `Const` **DepositScriptType**: `Object`

#### Type declaration

| Name | Type |
| :------ | :------ |
| `P2SH` | ``"p2sh"`` |
| `P2TR` | ``"p2tr"`` |
| `P2WSH` | ``"p2wsh"`` |

#### Defined in

[src/services/deposits/deposit.ts:24](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposit.ts#L24)

[src/services/deposits/deposit.ts:30](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/deposits/deposit.ts#L30)

___

### EthereumCrossChainExtraDataEncoder

• `Const` **EthereumCrossChainExtraDataEncoder**: typeof [`EthereumExtraDataEncoder`](classes/EthereumExtraDataEncoder.md) = `EthereumExtraDataEncoder`

**`Deprecated`**

Use EthereumExtraDataEncoder instead

#### Defined in

[src/lib/ethereum/l1-bitcoin-depositor.ts:232](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/l1-bitcoin-depositor.ts#L232)

___

### P2TR\_SIGHASH\_ALL

• `Const` **P2TR\_SIGHASH\_ALL**: ``1``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:8](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L8)

___

### P2TR\_SIGHASH\_ANYONECANPAY\_ALL

• `Const` **P2TR\_SIGHASH\_ANYONECANPAY\_ALL**: ``129``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:12](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L12)

___

### P2TR\_SIGHASH\_ANYONECANPAY\_FLAG

• `Const` **P2TR\_SIGHASH\_ANYONECANPAY\_FLAG**: ``128``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:11](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L11)

___

### P2TR\_SIGHASH\_ANYONECANPAY\_NONE

• `Const` **P2TR\_SIGHASH\_ANYONECANPAY\_NONE**: ``130``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:13](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L13)

___

### P2TR\_SIGHASH\_ANYONECANPAY\_SINGLE

• `Const` **P2TR\_SIGHASH\_ANYONECANPAY\_SINGLE**: ``131``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:14](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L14)

___

### P2TR\_SIGHASH\_DEFAULT

• `Const` **P2TR\_SIGHASH\_DEFAULT**: ``0``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:7](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L7)

___

### P2TR\_SIGHASH\_NONE

• `Const` **P2TR\_SIGHASH\_NONE**: ``2``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:9](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L9)

___

### P2TR\_SIGHASH\_SINGLE

• `Const` **P2TR\_SIGHASH\_SINGLE**: ``3``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:10](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L10)

___

### P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_ACTION\_SUBMIT

• `Const` **P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_ACTION\_SUBMIT**: ``0``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:514](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L514)

___

### P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_ID\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_ID\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-authorization-v3"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2965](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2965)

___

### P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_KEY\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_KEY\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-bridge-key-v0"``

**`Deprecated`**

COMPLETE_V2 uses its v3 challenge identity directly as the key.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2969](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2969)

___

### P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_PAYLOAD\_ABI\_TYPE

• `Const` **P2TR\_SIGNATURE\_FRAUD\_BRIDGE\_CHALLENGE\_PAYLOAD\_ABI\_TYPE**: ``"tuple(bytes32 walletID,uint32 version,uint32 locktime,tuple(bytes32 txid,uint32 vout,uint32 sequence)[] inputs,tuple(uint64 valueSats,bytes scriptPubKey)[] prevouts,tuple(uint64 valueSats,bytes scriptPubKey)[] outputs,uint32 signedInputIndex,bytes witnessSignature,bytes annex)"``

Legacy variable-length challenge payload retained for domainless encoder
compatibility. COMPLETE_V2 submissions use fixed-size evidence instead.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2858](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2858)

___

### P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_EVIDENCE\_ABI\_TYPE

• `Const` **P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_EVIDENCE\_ABI\_TYPE**: ``"tuple(bytes32 walletID,bytes32 signingKey,bytes32 bindingTxHash,uint32 bindingOutputIndex,bytes32 sighash,bytes32 nonceX,bytes32 signatureScalar)"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:544](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L544)

___

### P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_ID\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_CHALLENGE\_ID\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-authorization-v3"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:541](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L541)

___

### P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL

• `Const` **P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL**: ``"COMPLETE_V2"``

Exact on-chain evidence protocol admitted by the production outbox.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:528](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L528)

___

### P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL\_ID

• `Const` **P2TR\_SIGNATURE\_FRAUD\_COMPLETE\_V2\_PROTOCOL\_ID**: `string`

`CompleteP2TRSignatureFraudRouter.evidenceProtocolID()`.

This is a runtime compatibility boundary, not merely a descriptive label.
The durable activation path rejects every other protocol ID, including the
legacy transaction-shaped `BOUNDED_V1` protocol.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:537](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L537)

___

### P2TR\_SIGNATURE\_FRAUD\_DRAFT\_CHALLENGE\_ID\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_DRAFT\_CHALLENGE\_ID\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-challenge-v0"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2962](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2962)

___

### P2TR\_SIGNATURE\_FRAUD\_NONCE\_BURN\_GAS\_LIMIT

• `Const` **P2TR\_SIGNATURE\_FRAUD\_NONCE\_BURN\_GAS\_LIMIT**: ``"21000"``

Exact intrinsic gas of a value-less self-transfer; a burn is nothing else.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:636](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L636)

___

### P2TR\_SIGNATURE\_FRAUD\_NONCE\_RESERVATION\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_NONCE\_RESERVATION\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-nonce-reservation-v1"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:731](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L731)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_DEPOSIT\_SWEEP

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_DEPOSIT\_SWEEP**: ``"deposit-sweep"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:30](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L30)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_HEARTBEAT

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_HEARTBEAT**: ``"heartbeat"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:36](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L36)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVED\_FUNDS\_SWEEP

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVED\_FUNDS\_SWEEP**: ``"moved-funds-sweep"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:32](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L32)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVING\_FUNDS

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_MOVING\_FUNDS**: ``"moving-funds"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:31](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L31)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_REDEMPTION

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_REDEMPTION**: ``"redemption"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:34](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L34)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_UNCLASSIFIED

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_UNCLASSIFIED**: ``"unclassified"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:29](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L29)

___

### P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_WALLET\_CLOSING

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SPEND\_TYPE\_WALLET\_CLOSING**: ``"wallet-closing"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:35](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L35)

___

### P2TR\_SIGNATURE\_FRAUD\_SUBMISSION\_INTENT\_ID\_DOMAIN

• `Const` **P2TR\_SIGNATURE\_FRAUD\_SUBMISSION\_INTENT\_ID\_DOMAIN**: ``"tbtc-p2tr-signature-fraud-submission-intent-complete-v2"``

Domain separator for the durable challenge-submission outbox intent.

An intent identifies the exact Router call independently from the Ethereum
transaction envelope. A transaction may be prepared only for this call and
the outbox must persist the signed raw transaction before making it visible
to a broadcaster.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:524](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L524)

___

### P2TR\_WATCHTOWER\_OBSERVATION\_ID\_DOMAIN

• `Const` **P2TR\_WATCHTOWER\_OBSERVATION\_ID\_DOMAIN**: ``"tbtc-p2tr-watchtower-observation-v0"``

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2959](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2959)

___

### SeiL2TBTCToken

• `Const` **SeiL2TBTCToken**: typeof [`SeiTBTCToken`](classes/SeiTBTCToken.md) = `SeiTBTCToken`

**`Deprecated`**

Use SeiTBTCToken instead

#### Defined in

[src/lib/sei/l2-tbtc-token.ts:64](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/sei/l2-tbtc-token.ts#L64)

___

### SolanaCrossChainExtraDataEncoder

• `Const` **SolanaCrossChainExtraDataEncoder**: typeof [`SolanaExtraDataEncoder`](classes/SolanaExtraDataEncoder.md) = `SolanaExtraDataEncoder`

**`Deprecated`**

Use SolanaExtraDataEncoder instead

#### Defined in

[src/lib/solana/extra-data-encoder.ts:60](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/solana/extra-data-encoder.ts#L60)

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

[src/lib/starknet/starknet-depositor.ts:538](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/starknet-depositor.ts#L538)

___

### WORMHOLE\_CHAIN\_IDS

• `Const` **WORMHOLE\_CHAIN\_IDS**: `Object`

Mapping of chain identifiers to their corresponding Wormhole chain IDs.
Use these constants instead of hardcoded chain IDs when encoding destination
receivers for NTT (Native Token Transfer) bridges.

**`Example`**

```typescript
import { WORMHOLE_CHAIN_IDS, Chains, encodeDestinationReceiver } from "@keep-network/tbtc-v2"

const encoded = encodeDestinationReceiver(
  WORMHOLE_CHAIN_IDS[Chains.Sei.Testnet],
  "0x1234567890123456789012345678901234567890"
)
```

#### Type declaration

| Name | Type |
| :------ | :------ |
| `1` | `number` |
| `11155111` | `number` |
| `1328` | `number` |
| `1329` | `number` |

#### Defined in

[src/lib/utils/wormhole.ts:20](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/wormhole.ts#L20)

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

### applyP2TRWatchtowerChallengeEvent

▸ **applyP2TRWatchtowerChallengeEvent**(`record`, `event`): [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Parameters

| Name | Type |
| :------ | :------ |
| `record` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord) |
| `event` | [`P2TRWatchtowerChallengeEvent`](README.md#p2trwatchtowerchallengeevent) |

#### Returns

[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:4793](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L4793)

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

### assertTaprootDepositSupported

▸ **assertTaprootDepositSupported**(`depositor`, `deposit`): `void`

Rejects a Taproot receipt when the target deposit handler has not explicitly
declared end-to-end Taproot support.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `depositor` | [`TaprootDepositorCapability`](interfaces/TaprootDepositorCapability.md) | Deposit handler whose capability should be checked. |
| `deposit` | [`DepositReceipt`](interfaces/DepositReceipt.md) | Deposit receipt about to be revealed. |

#### Returns

`void`

#### Defined in

[src/lib/contracts/depositor-proxy.ts:38](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/depositor-proxy.ts#L38)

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

### buildP2TRCompleteV2SignatureFraudChallengeEvidence

▸ **buildP2TRCompleteV2SignatureFraudChallengeEvidence**(`observation`, `domain`, `canonical`): [`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence)

Derives the fixed COMPLETE_V2 evidence for one authenticated input.

For a base wallet output, the signer is the wallet key and the binding
outpoint is zero. For a revealed deposit output, the signer is the exact
x-only output key and the binding is the funding outpoint consumed by this
input. The router independently checks that outpoint's immutable reveal
commitment.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) | Authenticated witness observation for the input. |
| `domain` | [`P2TRSignatureFraudBridgeChallengeDomain`](README.md#p2trsignaturefraudbridgechallengedomain) | Bridge challenge domain the observation's challenge key, if present, must have been derived under. |
| `canonical` | [`P2TRCompleteV2ChallengeEvidenceCanonicalContext`](README.md#p2trcompletev2challengeevidencecanonicalcontext) | Canonical context the observation is checked against: registered wallet IDs and per-input wallet key bindings. |

#### Returns

[`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence)

The fixed COMPLETE_V2 evidence record for this input.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:961](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L961)

___

### buildP2TRSignatureFraudBridgeChallengePayload

▸ **buildP2TRSignatureFraudBridgeChallengePayload**(`observation`): [`P2TRSignatureFraudBridgeChallengePayload`](README.md#p2trsignaturefraudbridgechallengepayload)

#### Parameters

| Name | Type |
| :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) |

#### Returns

[`P2TRSignatureFraudBridgeChallengePayload`](README.md#p2trsignaturefraudbridgechallengepayload)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6136](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6136)

___

### buildP2TRSignatureFraudSubmissionIntent

▸ **buildP2TRSignatureFraudSubmissionIntent**(`evidence`, `options`): [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent)

Builds the immutable call intent that must be committed with the evidence
checkpoint before a transaction is signed or broadcast.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `evidence` | [`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence) | Constructed COMPLETE_V2 evidence the intent submits. |
| `options` | [`P2TRSignatureFraudSubmissionIntentOptions`](README.md#p2trsignaturefraudsubmissionintentoptions) | Chain, Bridge, router and deposit parameters that fix the call the intent authorizes. |

#### Returns

[`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent)

The submission intent, with its derived `intentID`.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1948](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1948)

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

[src/lib/electrum/client.ts:756](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/electrum/client.ts#L756)

___

### computeP2TRCompleteV2SignatureFraudChallengeIdentity

▸ **computeP2TRCompleteV2SignatureFraudChallengeIdentity**(`identity`): [`Hex`](classes/Hex.md)

Mirrors `P2TRAuthorization.challengeIdentity` byte-for-byte.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `identity` | [`P2TRCompleteV2SignatureFraudChallengeIdentity`](README.md#p2trcompletev2signaturefraudchallengeidentity) | Chain, Bridge, wallet, signing-key and sighash fields the on-chain identity commits to. |

#### Returns

[`Hex`](classes/Hex.md)

The 32-byte challenge identity the router will recompute.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:912](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L912)

___

### computeP2TRKeyPathSighash

▸ **computeP2TRKeyPathSighash**(`rawTransaction`, `inputIndex`, `inputPrevouts`, `sighashType`, `annex?`): [`Hex`](classes/Hex.md)

Reconstructs a BIP-341 KEY-PATH (ext_flag = 0) sighash for any supported
sighash mode, with or without a witness annex.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | Raw (unsigned) Bitcoin transaction. |
| `inputIndex` | `number` | Zero-based index of the signed input. |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] | Per-input prevout records (script, amount). Length must equal the transaction's input vector length. |
| `sighashType` | [`P2TRSupportedSighashType`](README.md#p2trsupportedsighashtype) | Supported Taproot key-path sighash type: DEFAULT, ALL, NONE, SINGLE, or any of those OR-ed with ANYONECANPAY. |
| `annex?` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Optional witness annex bytes including the mandatory 0x50 prefix. |

#### Returns

[`Hex`](classes/Hex.md)

32-byte BIP-341 key-path sighash.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5651](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5651)

___

### computeP2TRSignatureFraudBoundNonceReservationID

▸ **computeP2TRSignatureFraudBoundNonceReservationID**(`intent`, `outboxRecordID`, `generation`, `reservationEpoch`, `lane`, `nonce`): [`Hex`](classes/Hex.md)

Returns the EIP-712 digest that is also the durable reservation identity.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the reservation is bound to. |
| `outboxRecordID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Outbox record the reservation belongs to. |
| `generation` | `number` | Outbox record generation the reservation was taken under. |
| `reservationEpoch` | `number` | Reservation epoch within that generation. |
| `lane` | [`P2TRSignatureFraudSignerLaneIdentity`](README.md#p2trsignaturefraudsignerlaneidentity) | Signer lane identity that owns the nonce. |
| `nonce` | `number` | Sender nonce being reserved. |

#### Returns

[`Hex`](classes/Hex.md)

The EIP-712 digest that doubles as the reservation identity.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1536](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1536)

___

### computeP2TRSignatureFraudBridgeChallengeIdentity

▸ **computeP2TRSignatureFraudBridgeChallengeIdentity**(`challenge`): [`Hex`](classes/Hex.md)

Computes the canonical Bridge-facing identity of a signed Taproot
authorization for the COMPLETE_V2 router. The identity is bound to the
chain, Bridge, registered wallet, actual Taproot signing key, and BIP-341
sighash. COMPLETE_V2 uses this identity directly as its challenge key.

 Bridge integration identity for the P2TR signature-fraud path.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `challenge` | [`P2TRSignatureFraudBridgeChallengeIdentity`](README.md#p2trsignaturefraudbridgechallengeidentity) | COMPLETE_V2 domain and signed-authorization tuple. |

#### Returns

[`Hex`](classes/Hex.md)

32-byte COMPLETE_V2 Bridge challenge identity.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5967](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5967)

___

### computeP2TRSignatureFraudBridgeChallengeKey

▸ **computeP2TRSignatureFraudBridgeChallengeKey**(`challenge`): [`Hex`](classes/Hex.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `challenge` | [`P2TRSignatureFraudBridgeChallengeKey`](README.md#p2trsignaturefraudbridgechallengekey) |

#### Returns

[`Hex`](classes/Hex.md)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6103](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6103)

___

### computeP2TRSignatureFraudDraftChallengeIdentity

▸ **computeP2TRSignatureFraudDraftChallengeIdentity**(`challenge`): [`Hex`](classes/Hex.md)

Computes the shared draft challenge identity used by the P2TR
signature-fraud vector corpus.

This identity intentionally mirrors the current Node/Rust/Solidity test
harnesses. It is not a final production Bridge challenge key.

 Draft vector-conformance helper for the P2TR signature-fraud
              watchtower path.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `challenge` | [`P2TRSignatureFraudDraftChallenge`](README.md#p2trsignaturefrauddraftchallenge) | Draft challenge payload: wallet input, witness signature, raw transaction, prevout map, optional Bridge/domain identifier. |

#### Returns

[`Hex`](classes/Hex.md)

32-byte draft challenge identity matching the cross-language
         vector corpus.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6063](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6063)

___

### computeP2TRSignatureFraudSignerResponseBindingDigest

▸ **computeP2TRSignatureFraudSignerResponseBindingDigest**(`signingRequestDigest`, `signerInvocationID`, `transactionHash`): [`Hex`](classes/Hex.md)

Computes the digest signed by the reserved sender over one signer response.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signingRequestDigest` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Digest of the exact signer request. |
| `signerInvocationID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Deterministic identifier for the signer call. |
| `transactionHash` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Hash of the transaction returned by the signer. |

#### Returns

[`Hex`](classes/Hex.md)

Digest authenticating the exact signer response.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1839](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1839)

___

### computeP2TRSignatureFraudSigningRequestDigest

▸ **computeP2TRSignatureFraudSigningRequestDigest**(`stage`, `intent`, `reservation`, `feePolicy`, `signerInvocationID`, `previousTransactionHash?`): [`Hex`](classes/Hex.md)

Commits every value supplied to a transaction signer. The intent identity
is recomputed from the exact call, while the remaining fields bind the
authenticated nonce, selected lane/signer, fee policy, invocation, and (for
replacements) the previous signed transaction.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `stage` | [`P2TRSignatureFraudSigningRequestStage`](README.md#p2trsignaturefraudsigningrequeststage) | Signer API stage being invoked. |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Exact fraud-challenge submission intent. |
| `reservation` | [`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation) | Authenticated nonce reservation selected for the call. |
| `feePolicy` | [`P2TRSignatureFraudChallengeTransactionFeePolicy`](README.md#p2trsignaturefraudchallengetransactionfeepolicy) | Manifest-bound fee policy selected for the call. |
| `signerInvocationID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Deterministic identifier for this signer call. |
| `previousTransactionHash?` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Prior signed transaction for a replacement. |

#### Returns

[`Hex`](classes/Hex.md)

Digest committing to the complete signer request.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1682](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1682)

___

### computeP2TRSignatureFraudSubmissionIntentID

▸ **computeP2TRSignatureFraudSubmissionIntentID**(`intent`): [`Hex`](classes/Hex.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `intent` | `Omit`\<[`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent), ``"intentID"``\> |

#### Returns

[`Hex`](classes/Hex.md)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1339](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1339)

___

### computeP2TRWalletInputWitnessObservationID

▸ **computeP2TRWalletInputWitnessObservationID**(`observation`): [`Hex`](classes/Hex.md)

Computes a deterministic raw-evidence observation ID for domainless
watchtower operation.

This ID is intentionally separate from the future production Bridge
challenge key. It commits to the observed wallet input, witness signature,
raw transaction, prevout map, and optional Bridge/domain identifier so
duplicate mempool/confirmed observations can be collapsed before submission.
When a Bridge challenge domain is configured, the watchtower instead uses
the domain-bound Bridge challenge key for record and submission idempotency.

 This is an idempotency primitive for the draft P2TR
              signature-fraud watchtower path. It is not a production
              challenge key.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `observation` | [`P2TRWalletInputWitnessObservation`](README.md#p2trwalletinputwitnessobservation) | Observation tuple (wallet input, witness signature, raw transaction, prevouts, optional domain) being deduplicated. |

#### Returns

[`Hex`](classes/Hex.md)

32-byte deterministic observation ID for off-chain dedup.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5896](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5896)

___

### createP2TRSignatureFraudSpendTypeClassifier

▸ **createP2TRSignatureFraudSpendTypeClassifier**(`rules`): [`P2TRSignatureFraudSpendTypeClassifier`](README.md#p2trsignaturefraudspendtypeclassifier)

#### Parameters

| Name | Type |
| :------ | :------ |
| `rules` | [`P2TRSignatureFraudSpendTypeClassifierRule`](README.md#p2trsignaturefraudspendtypeclassifierrule)[] |

#### Returns

[`P2TRSignatureFraudSpendTypeClassifier`](README.md#p2trsignaturefraudspendtypeclassifier)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3472](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3472)

___

### createP2TRWatchtowerChallengeRecord

▸ **createP2TRWatchtowerChallengeRecord**(`observationID`): [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Parameters

| Name | Type |
| :------ | :------ |
| `observationID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> |

#### Returns

[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3564](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3564)

___

### decodeDestinationReceiver

▸ **decodeDestinationReceiver**(`encodedReceiver`): `Object`

Decodes destination chain ID and recipient address from encoded receiver data.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The encoded receiver data (32 bytes) |

#### Returns

`Object`

Object containing the decoded chain ID and recipient address

| Name | Type |
| :------ | :------ |
| `chainId` | `number` |
| `recipient` | `string` |

**`Example`**

```typescript
const { chainId, recipient } = decodeDestinationReceiver("0x00000000000000000000000000000000000000000000000000000000000000281234567890123456789012345678901234567890")
// Returns: { chainId: 40, recipient: "0x1234567890123456789012345678901234567890" }
```

#### Defined in

[src/lib/utils/ntt.ts:59](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L59)

___

### deserializeP2TRSignatureFraudWitnessObservation

▸ **deserializeP2TRSignatureFraudWitnessObservation**(`observation`): [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation)

#### Parameters

| Name | Type |
| :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservationJSON`](README.md#p2trsignaturefraudwitnessobservationjson) |

#### Returns

[`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3638](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3638)

___

### deserializeP2TRWatchtowerChallengeRecord

▸ **deserializeP2TRWatchtowerChallengeRecord**(`record`): [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Parameters

| Name | Type |
| :------ | :------ |
| `record` | [`P2TRWatchtowerChallengeRecordJSON`](README.md#p2trwatchtowerchallengerecordjson) |

#### Returns

[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3822](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3822)

___

### encodeDestinationReceiver

▸ **encodeDestinationReceiver**(`chainId`, `recipient`): [`Hex`](classes/Hex.md)

Encodes destination chain ID and recipient address into a 32-byte value.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `chainId` | `number` | Wormhole chain ID of the destination chain (uint16) |
| `recipient` | `string` | Recipient address on the destination chain (20 bytes) |

#### Returns

[`Hex`](classes/Hex.md)

The encoded receiver data as a 32-byte hex string

**`Example`**

```typescript
const encoded = encodeDestinationReceiver(40, "0x1234567890123456789012345678901234567890")
// Returns: "0x00000000000000000000000000000000000000000000000000000000000000281234567890123456789012345678901234567890"
```

#### Defined in

[src/lib/utils/ntt.ts:23](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L23)

___

### encodeP2TRCompleteV2SignatureFraudChallengePayload

▸ **encodeP2TRCompleteV2SignatureFraudChallengePayload**(`evidence`): `string`

Encodes exactly seven ABI words (224 bytes), as required by COMPLETE_V2.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `evidence` | [`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence) | Constructed COMPLETE_V2 evidence for a single input. |

#### Returns

`string`

The ABI-encoded challenge payload, rejected unless it is exactly
         224 bytes.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1096](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1096)

___

### encodeP2TRCompleteV2SignatureFraudRouterSubmitCalldata

▸ **encodeP2TRCompleteV2SignatureFraudRouterSubmitCalldata**(`evidence`): `string`

Builds the exact COMPLETE_V2 dispatcher calldata authorized by an intent.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `evidence` | [`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence) | Constructed COMPLETE_V2 evidence for a single input. |

#### Returns

`string`

Calldata for the router's `processP2TRSignatureFraudChallenge`
         submit action.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1130](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1130)

___

### encodeP2TRSignatureFraudBridgeChallengePayload

▸ **encodeP2TRSignatureFraudBridgeChallengePayload**(`observation`): `string`

Encodes fixed-size COMPLETE_V2 evidence for domain-bound observations.
Domainless observations retain the legacy encoding for callers that only
use this helper; the COMPLETE_V2 submitter rejects them before contract
access because they have no on-chain challenge identity.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) | Parsed witness observation to encode. |

#### Returns

`string`

ABI-encoded COMPLETE_V2 evidence or legacy domainless payload.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6239](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6239)

___

### encodeP2TRSignatureFraudRouterSubmitCalldata

▸ **encodeP2TRSignatureFraudRouterSubmitCalldata**(`evidence`): `string`

#### Parameters

| Name | Type |
| :------ | :------ |
| `evidence` | [`P2TRCompleteV2SignatureFraudChallengeEvidence`](README.md#p2trcompletev2signaturefraudchallengeevidence) |

#### Returns

`string`

**`Deprecated`**

Use the protocol-specific COMPLETE_V2 encoder.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1143](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1143)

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

### extractP2TRKeyPathInputWitnessSignature

▸ **extractP2TRKeyPathInputWitnessSignature**(`rawTransaction`, `inputIndex`): [`P2TRKeyPathInputWitnessSignature`](README.md#p2trkeypathinputwitnesssignature)

Extracts and parses a single-input Taproot key-path witness signature from a
raw Bitcoin transaction.

The caller must first identify that the input spends a registered tBTC P2TR
wallet UTXO. This function preserves a valid BIP-341 annex and rejects
script-path or malformed witness forms. It does not classify honest spend
types or submit challenges.

 This is a parser primitive for the draft P2TR signature-fraud
              watchtower path. It is not production challenge submission.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | Raw Bitcoin transaction containing the candidate input. |
| `inputIndex` | `number` | Zero-based index of the input whose key-path witness signature should be parsed. |

#### Returns

[`P2TRKeyPathInputWitnessSignature`](README.md#p2trkeypathinputwitnesssignature)

Parsed witness signature for the input, with sighash type resolved.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5356](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5356)

___

### extractP2TRSignatureFraudWitnessObservations

▸ **extractP2TRSignatureFraudWitnessObservations**(`rawTransaction`, `inputPrevouts`, `registeredWalletIDs`, `bridgeIdentifier?`, `spendTypeClassifier?`, `payloadBounds?`, `bridgeChallengeDomain?`, `walletInputKeyBindings?`, `outOfBandAlerts?`): [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation)[]

#### Parameters

| Name | Type | Default value |
| :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | `undefined` |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] | `undefined` |
| `registeredWalletIDs` | (`string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\>)[] | `undefined` |
| `bridgeIdentifier?` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | `undefined` |
| `spendTypeClassifier?` | [`P2TRSignatureFraudSpendTypeClassifier`](README.md#p2trsignaturefraudspendtypeclassifier) | `undefined` |
| `payloadBounds?` | [`P2TRSignatureFraudPayloadBounds`](README.md#p2trsignaturefraudpayloadbounds) | `undefined` |
| `bridgeChallengeDomain?` | [`P2TRSignatureFraudBridgeChallengeDomain`](README.md#p2trsignaturefraudbridgechallengedomain) | `undefined` |
| `walletInputKeyBindings` | [`P2TRWalletInputKeyBinding`](README.md#p2trwalletinputkeybinding)[] | `[]` |
| `outOfBandAlerts` | [`P2TRWatchtowerOperatorAlert`](README.md#p2trwatchtoweroperatoralert)[] | `[]` |

#### Returns

[`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation)[]

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6408](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6408)

___

### extractP2TRWalletIDFromScriptPubKey

▸ **extractP2TRWalletIDFromScriptPubKey**(`scriptPubKey`): `undefined` \| [`Hex`](classes/Hex.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `scriptPubKey` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> |

#### Returns

`undefined` \| [`Hex`](classes/Hex.md)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5718](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5718)

___

### extractP2TRWalletInputWitnessCandidates

▸ **extractP2TRWalletInputWitnessCandidates**(`rawTransaction`, `inputPrevouts`, `registeredWalletIDs`, `walletInputKeyBindings?`, `outOfBandAlerts?`): [`P2TRWalletInputWitnessCandidate`](README.md#p2trwalletinputwitnesscandidate)[]

Finds registered tBTC P2TR wallet inputs in a raw Bitcoin transaction and
parses their key-path witness signatures.

Unknown P2TR outputs and non-P2TR inputs are ignored. Script-path spends of
exactly bound deposit outputs are refunds and are ignored. Registered wallet
inputs with unsupported witness forms are rejected fail-closed.

 This is a parser primitive for the draft P2TR signature-fraud
              watchtower path. It is not production challenge submission.

#### Parameters

| Name | Type | Default value | Description |
| :------ | :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | `undefined` | Raw Bitcoin transaction whose inputs are being screened for P2TR wallet key-path spends. |
| `inputPrevouts` | [`P2TRWalletInputPrevout`](README.md#p2trwalletinputprevout)[] | `undefined` | Per-input prevout records (script, amount). Length must equal the transaction's input vector length. |
| `registeredWalletIDs` | (`string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\>)[] | `undefined` | Canonical FROST wallet identifiers whose P2TR outputs are considered "registered" for this scan. |
| `walletInputKeyBindings` | [`P2TRWalletInputKeyBinding`](README.md#p2trwalletinputkeybinding)[] | `[]` | Revealed-deposit output keys bound to their registered wallet IDs and exact funding outpoints. |
| `outOfBandAlerts` | [`P2TRWatchtowerOperatorAlert`](README.md#p2trwatchtoweroperatoralert)[] | `[]` | Operator alerts raised outside this parse. Accepted for call-site symmetry; this parser does not read them. |

#### Returns

[`P2TRWalletInputWitnessCandidate`](README.md#p2trwalletinputwitnesscandidate)[]

Candidate witness records for each input whose prevout script
         matches a registered wallet's P2TR output key, directly or through
         an exact revealed-deposit binding.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5758](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5758)

___

### getChainIdFromEncodedReceiver

▸ **getChainIdFromEncodedReceiver**(`encodedReceiver`): `number`

Gets the chain ID from encoded receiver data without full decoding.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The encoded receiver data |

#### Returns

`number`

The chain ID

#### Defined in

[src/lib/utils/ntt.ts:133](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L133)

___

### getP2TRSignatureFraudPreparedTransactionType

▸ **getP2TRSignatureFraudPreparedTransactionType**(`rawTransaction`): ``0`` \| ``1`` \| ``2`` \| ``3`` \| ``4``

Returns the parsed Ethereum envelope type, treating untyped RLP as type 0.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | `string` | Signed Ethereum transaction bytes. |

#### Returns

``0`` \| ``1`` \| ``2`` \| ``3`` \| ``4``

The parsed Ethereum transaction type.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2602](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2602)

___

### getRecipientFromEncodedReceiver

▸ **getRecipientFromEncodedReceiver**(`encodedReceiver`): `string`

Gets the recipient address from encoded receiver data without full decoding.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The encoded receiver data |

#### Returns

`string`

The recipient address

#### Defined in

[src/lib/utils/ntt.ts:159](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L159)

___

### inspectP2TRSignatureFraudPreparedTransactionEnvelope

▸ **inspectP2TRSignatureFraudPreparedTransactionEnvelope**(`rawTransaction`): [`P2TRSignatureFraudPreparedTransactionEnvelope`](README.md#p2trsignaturefraudpreparedtransactionenvelope)

Parses forensic envelope fields without applying the outbox broadcast
policy. This is used only after signature and intent recovery, so policy-
invalid but signed bytes can still be quarantined durably.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | `string` | Signed Ethereum transaction bytes. |

#### Returns

[`P2TRSignatureFraudPreparedTransactionEnvelope`](README.md#p2trsignaturefraudpreparedtransactionenvelope)

The recovered envelope type and EIP-1559 fee fields, when present.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2543](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2543)

___

### isValidEncodedReceiver

▸ **isValidEncodedReceiver**(`encodedReceiver`): `boolean`

Validates that an encoded receiver has the correct format.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `encodedReceiver` | `string` \| [`Hex`](classes/Hex.md) | The encoded receiver data to validate |

#### Returns

`boolean`

True if the format is valid, false otherwise

#### Defined in

[src/lib/utils/ntt.ts:100](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/utils/ntt.ts#L100)

___

### listP2TRWatchtowerUnresolvedOperatorAlerts

▸ **listP2TRWatchtowerUnresolvedOperatorAlerts**(`recordSource`): `Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)[]\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `recordSource` | [`P2TRWatchtowerChallengeRecordSource`](interfaces/P2TRWatchtowerChallengeRecordSource.md) |

#### Returns

`Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)[]\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:4028](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L4028)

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

▸ **loadEthereumCoreContracts**(`signer`, `chainId`, `activeWalletIdentityQuorum?`): `Promise`\<[`TBTCContracts`](README.md#tbtccontracts)\>

Loads Ethereum implementation of tBTC core contracts for the given Ethereum
chain ID and attaches the given signer there.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `signer` | [`EthereumSigner`](README.md#ethereumsigner) | Signer that should be attached to tBTC contracts. |
| `chainId` | [`Ethereum`](enums/Chains.Ethereum.md) | Ethereum chain ID. |
| `activeWalletIdentityQuorum?` | [`EthereumActiveWalletIdentityQuorum`](interfaces/EthereumActiveWalletIdentityQuorum.md) | Independent finalized-state provider required before the SDK can create a deposit address. |

#### Returns

`Promise`\<[`TBTCContracts`](README.md#tbtccontracts)\>

Handle to tBTC core contracts.

**`Throws`**

Throws an error if the signer's Ethereum chain ID is other than
        the one used to load tBTC contracts.

#### Defined in

[src/lib/ethereum/index.ts:76](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/index.ts#L76)

___

### loadSolanaCrossChainInterfaces

▸ **loadSolanaCrossChainInterfaces**(`solanaProvider`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads Solana implementation of tBTC cross-chain interfaces using
an AnchorProvider (which includes the connection and the wallet).

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `solanaProvider` | `AnchorProvider` | Anchor provider for Solana. Must include both `connection` and `wallet`. |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the cross-chain interfaces for the TBTC interface on Solana.

**`Throws`**

If the connection's genesis hash does not match the expected `genesisHash`.

#### Defined in

[src/lib/solana/index.ts:20](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/solana/index.ts#L20)

___

### loadStarkNetCrossChainContracts

▸ **loadStarkNetCrossChainContracts**(`walletAddress`, `provider?`, `chainId?`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

#### Parameters

| Name | Type | Default value |
| :------ | :------ | :------ |
| `walletAddress` | `string` | `undefined` |
| `provider?` | [`StarkNetProvider`](README.md#starknetprovider) | `undefined` |
| `chainId` | `string` | `Chains.StarkNet.Sepolia` |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

**`Deprecated`**

Use loadStarkNetCrossChainInterfaces instead

#### Defined in

[src/lib/starknet/index.ts:109](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L109)

___

### loadStarkNetCrossChainInterfaces

▸ **loadStarkNetCrossChainInterfaces**(`walletAddress`, `provider?`, `chainId?`): `Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Loads StarkNet implementation of tBTC cross-chain contracts.
Now supports balance queries with deployed tBTC contracts and enhanced configuration.

#### Parameters

| Name | Type | Default value | Description |
| :------ | :------ | :------ | :------ |
| `walletAddress` | `string` | `undefined` | The StarkNet wallet address to use as deposit owner |
| `provider?` | [`StarkNetProvider`](README.md#starknetprovider) | `undefined` | Optional StarkNet provider for blockchain interactions |
| `chainId` | `string` | `Chains.StarkNet.Sepolia` | Optional chain ID (defaults to Sepolia) |

#### Returns

`Promise`\<[`DestinationChainInterfaces`](README.md#destinationchaininterfaces)\>

Handle to the contracts

#### Defined in

[src/lib/starknet/index.ts:43](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/starknet/index.ts#L43)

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
| `reveal` | \{ `blindingFactor`: `string` ; `fundingOutputIndex`: `number` = depositOutputIndex; `refundLocktime`: `string` ; `refundPubKeyHash`: `string` ; `refundXOnlyPublicKey?`: `string` ; `vault`: `string` ; `walletPubKeyHash`: `string` ; `walletXOnlyPublicKey?`: `string`  } |
| `reveal.blindingFactor` | `string` |
| `reveal.fundingOutputIndex` | `number` |
| `reveal.refundLocktime` | `string` |
| `reveal.refundPubKeyHash` | `string` |
| `reveal.refundXOnlyPublicKey?` | `string` |
| `reveal.vault` | `string` |
| `reveal.walletPubKeyHash` | `string` |
| `reveal.walletXOnlyPublicKey?` | `string` |

#### Defined in

[src/lib/ethereum/bridge.ts:1650](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/ethereum/bridge.ts#L1650)

___

### parseP2TRKeyPathWitnessSignature

▸ **parseP2TRKeyPathWitnessSignature**(`witnessSignature`): [`P2TRKeyPathWitnessSignature`](README.md#p2trkeypathwitnesssignature)

Parses the Taproot key-path witness signature encodings currently allowed by
the draft P2TR signature-fraud model.

BIP-341 represents `SIGHASH_DEFAULT` by omitting the trailing sighash byte.
The draft model also allows explicit `SIGHASH_ALL` (`0x01`). Explicit
`SIGHASH_DEFAULT` (`0x00`) and all other sighash bytes are rejected before a
watchtower attempts challenge submission.

 This is a parser primitive for the draft P2TR signature-fraud
              watchtower path. It is not production challenge submission.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `witnessSignature` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Raw witness signature bytes (Hex, Buffer, or hex string) extracted from the Taproot key-path spend. |

#### Returns

[`P2TRKeyPathWitnessSignature`](README.md#p2trkeypathwitnesssignature)

Parsed signature with the 64-byte Schnorr signature and the
         resolved sighash flag.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5295](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5295)

___

### recordP2TRWatchtowerChallengeEvent

▸ **recordP2TRWatchtowerChallengeEvent**(`store`, `event`): `Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `store` | [`P2TRWatchtowerChallengeStore`](interfaces/P2TRWatchtowerChallengeStore.md) |
| `event` | [`P2TRWatchtowerChallengeEvent`](README.md#p2trwatchtowerchallengeevent) |

#### Returns

`Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5196](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5196)

___

### recordP2TRWatchtowerChallengeEventWithRetry

▸ **recordP2TRWatchtowerChallengeEventWithRetry**(`store`, `event`, `attempts?`): `Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)\>

Records a watchtower challenge event, retrying transient persistence failures.

Used for submission lifecycle events where losing the write is consequential:
once a challenge transaction is broadcast, its "submission-broadcast" and
"submission-accepted" records must reach durable storage so the challenge is
not re-broadcast on replay. Retries are bounded and immediate; the durable,
non-replayable "broadcast-pending" status (recorded first via the broadcast
event) is the backstop if persistence remains unavailable.

#### Parameters

| Name | Type | Default value | Description |
| :------ | :------ | :------ | :------ |
| `store` | [`P2TRWatchtowerChallengeStore`](interfaces/P2TRWatchtowerChallengeStore.md) | `undefined` | Challenge record store to persist the event into. |
| `event` | [`P2TRWatchtowerChallengeEvent`](README.md#p2trwatchtowerchallengeevent) | `undefined` | Challenge event to record. |
| `attempts` | `number` | `3` | Maximum number of persistence attempts (bounded to >= 1). |

#### Returns

`Promise`\<[`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord)\>

The updated challenge record after a successful persist.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5258](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5258)

___

### recoverP2TRSignatureFraudPreparedChallengeTransaction

▸ **recoverP2TRSignatureFraudPreparedChallengeTransaction**(`intent`, `rawTransaction`): [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

Authenticates a signed transaction against its durable challenge intent.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the signed bytes must satisfy. |
| `rawTransaction` | `string` | Signed Ethereum transaction bytes. |

#### Returns

[`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

The prepared transaction with every envelope fact rederived from
         the raw bytes rather than taken from the signer response.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2227](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2227)

___

### recoverP2TRSignatureFraudSignedTransactionEnvelope

▸ **recoverP2TRSignatureFraudSignedTransactionEnvelope**(`rawTransaction`): [`P2TRSignatureFraudSignedTransactionEnvelope`](README.md#p2trsignaturefraudsignedtransactionenvelope)

Recovers the exact lane and call from any parseable signed Ethereum
transaction without applying challenge intent or fee policy.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | `string` | Signed Ethereum transaction bytes. |

#### Returns

[`P2TRSignatureFraudSignedTransactionEnvelope`](README.md#p2trsignaturefraudsignedtransactionenvelope)

Hash, sender, nonce, chain, destination, calldata, and value
         recovered only from the signed bytes.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2014](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2014)

___

### resolveP2TRInputPrevouts

▸ **resolveP2TRInputPrevouts**(`rawTransaction`, `bitcoinClient`): `Promise`\<[`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[]\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |
| `bitcoinClient` | [`BitcoinClient`](interfaces/BitcoinClient.md) |

#### Returns

`Promise`\<[`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[]\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5526](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5526)

___

### resolveP2TRWatchtowerObservationIDForBitcoinTxHashAndSpendType

▸ **resolveP2TRWatchtowerObservationIDForBitcoinTxHashAndSpendType**(`recordSource`, `bitcoinTxHash`, `spendType`): `Promise`\<[`Hex`](classes/Hex.md)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `recordSource` | [`P2TRWatchtowerChallengeRecordSource`](interfaces/P2TRWatchtowerChallengeRecordSource.md) |
| `bitcoinTxHash` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> |
| `spendType` | [`P2TRSignatureFraudSpendType`](README.md#p2trsignaturefraudspendtype) |

#### Returns

`Promise`\<[`Hex`](classes/Hex.md)\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:4138](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L4138)

___

### resolveP2TRWatchtowerObservationIDForBridgeChallengeKey

▸ **resolveP2TRWatchtowerObservationIDForBridgeChallengeKey**(`recordSource`, `bridgeChallengeKey`, `lifecycleEvidence?`): `Promise`\<[`Hex`](classes/Hex.md)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `recordSource` | [`P2TRWatchtowerChallengeRecordSource`](interfaces/P2TRWatchtowerChallengeRecordSource.md) |
| `bridgeChallengeKey` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> |
| `lifecycleEvidence?` | [`P2TRSignatureFraudWatchtowerBridgeLifecycleEventEvidence`](README.md#p2trsignaturefraudwatchtowerbridgelifecycleeventevidence) |

#### Returns

`Promise`\<[`Hex`](classes/Hex.md)\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:4085](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L4085)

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

### serializeP2TRSignatureFraudWitnessObservation

▸ **serializeP2TRSignatureFraudWitnessObservation**(`observation`): [`P2TRSignatureFraudWitnessObservationJSON`](README.md#p2trsignaturefraudwitnessobservationjson)

#### Parameters

| Name | Type |
| :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) |

#### Returns

[`P2TRSignatureFraudWitnessObservationJSON`](README.md#p2trsignaturefraudwitnessobservationjson)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3596](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3596)

___

### serializeP2TRWatchtowerChallengeRecord

▸ **serializeP2TRWatchtowerChallengeRecord**(`record`): [`P2TRWatchtowerChallengeRecordJSON`](README.md#p2trwatchtowerchallengerecordjson)

#### Parameters

| Name | Type |
| :------ | :------ |
| `record` | [`P2TRWatchtowerChallengeRecord`](README.md#p2trwatchtowerchallengerecord) |

#### Returns

[`P2TRWatchtowerChallengeRecordJSON`](README.md#p2trwatchtowerchallengerecordjson)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:3787](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L3787)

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

### stripWitnessesFromBitcoinRawTransaction

▸ **stripWitnessesFromBitcoinRawTransaction**(`rawTransaction`): [`BitcoinRawTx`](interfaces/BitcoinRawTx.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |

#### Returns

[`BitcoinRawTx`](interfaces/BitcoinRawTx.md)

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5402](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5402)

___

### summarizeP2TRWatchtowerChallengeRecords

▸ **summarizeP2TRWatchtowerChallengeRecords**(`recordSource`): `Promise`\<[`P2TRWatchtowerChallengeRecordSummary`](README.md#p2trwatchtowerchallengerecordsummary)\>

#### Parameters

| Name | Type |
| :------ | :------ |
| `recordSource` | [`P2TRWatchtowerChallengeRecordSource`](interfaces/P2TRWatchtowerChallengeRecordSource.md) |

#### Returns

`Promise`\<[`P2TRWatchtowerChallengeRecordSummary`](README.md#p2trwatchtowerchallengerecordsummary)\>

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:4049](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L4049)

___

### supportsTaprootDeposits

▸ **supportsTaprootDeposits**(`depositor`): `boolean`

Checks whether a deposit handler explicitly supports Taproot deposits.
Missing capability declarations fail closed for backward compatibility.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `depositor` | [`TaprootDepositorCapability`](interfaces/TaprootDepositorCapability.md) | Deposit handler whose capability should be checked. |

#### Returns

`boolean`

True only when Taproot support is explicitly declared.

#### Defined in

[src/lib/contracts/depositor-proxy.ts:25](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/depositor-proxy.ts#L25)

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

[src/lib/bitcoin/network.ts:63](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/bitcoin/network.ts#L63)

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

[src/lib/contracts/bridge.ts:345](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/lib/contracts/bridge.ts#L345)

___

### validateP2TRCompleteV2SignatureFraudSubmissionIntent

▸ **validateP2TRCompleteV2SignatureFraudSubmissionIntent**(`intent`): `void`

Revalidates a hydrated durable intent without trusting its serialized brand.
This is intentionally stricter than checking `intentID`: arbitrary calldata
cannot become valid merely by recomputing that hash.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent rehydrated from the outbox. |

#### Returns

`void`

An empty return value; throws if the intent is not bound to the
         COMPLETE_V2 evidence protocol.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1155](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1155)

___

### validateP2TRInputPrevouts

▸ **validateP2TRInputPrevouts**(`rawTransaction`, `inputPrevouts`): [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[]

Authenticates a source-provided prevout vector against the raw input
outpoints before it can influence Taproot sighash reconstruction.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) | Raw Bitcoin transaction whose input vector the prevout records must describe. |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] | Source-provided per-input prevout records (outpoint, amount, script). Length must equal the transaction's input vector length and each entry must name its input's outpoint exactly. |

#### Returns

[`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[]

The prevout records in transaction input order, once every entry has
         been authenticated against its raw outpoint.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5576](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5576)

___

### validateP2TRSignatureFraudBoundNonceReservation

▸ **validateP2TRSignatureFraudBoundNonceReservation**(`intent`, `outboxRecordID`, `generation`, `reservationEpoch`, `lane`, `reservation`): [`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation)

Authenticates a nonce reservation before it may be persisted or supplied to
the transaction signer. The binding signature must recover to the exact lane
sender, preventing a remote signer from choosing a sender after invocation.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the reservation is bound to. |
| `outboxRecordID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Outbox record the reservation belongs to. |
| `generation` | `number` | Outbox record generation the reservation was taken under. |
| `reservationEpoch` | `number` | Reservation epoch within that generation. |
| `lane` | [`P2TRSignatureFraudSignerLaneIdentity`](README.md#p2trsignaturefraudsignerlaneidentity) | Signer lane identity that must have produced the reservation. |
| `reservation` | [`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation) | Reservation to authenticate, including its binding signature over the EIP-712 reservation digest. |

#### Returns

[`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation)

The reservation in normalized form, with its recomputed identity.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1575](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1575)

___

### validateP2TRSignatureFraudPayloadBounds

▸ **validateP2TRSignatureFraudPayloadBounds**(`rawTransaction`, `inputPrevouts`, `bounds`): `void`

#### Parameters

| Name | Type |
| :------ | :------ |
| `rawTransaction` | [`BitcoinRawTx`](interfaces/BitcoinRawTx.md) |
| `inputPrevouts` | [`P2TRWalletInputObservationPrevout`](README.md#p2trwalletinputobservationprevout)[] |
| `bounds` | [`P2TRSignatureFraudPayloadBounds`](README.md#p2trsignaturefraudpayloadbounds) |

#### Returns

`void`

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:5441](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L5441)

___

### validateP2TRSignatureFraudPreparedChallengeReplacementTransaction

▸ **validateP2TRSignatureFraudPreparedChallengeReplacementTransaction**(`intent`, `previous`, `replacement`, `minimumReplacementFeeBumpBps`): [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

Authenticates an EIP-1559 replacement against an already-persisted variant.
Both fee caps must satisfy the policy-bound minimum replacement bump, gas
limit cannot decrease, and every call/identity field remains protected by
the durable-intent validator.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent both variants must satisfy. |
| `previous` | [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) | Already-persisted variant being replaced. |
| `replacement` | [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) | Candidate replacement transaction. |
| `minimumReplacementFeeBumpBps` | `number` | Policy-bound minimum transaction-pool bump for both fee caps. |

#### Returns

[`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

The validated replacement transaction.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2710](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2710)

___

### validateP2TRSignatureFraudPreparedChallengeTransaction

▸ **validateP2TRSignatureFraudPreparedChallengeTransaction**(`intent`, `prepared`, `invocation?`): [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

Authenticates signed challenge bytes, signer invocation, and response.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the signed bytes must satisfy. |
| `prepared` | [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) | Prepared transaction whose raw bytes are authenticated. |
| `invocation?` | [`P2TRSignatureFraudSignerInvocationRequest`](README.md#p2trsignaturefraudsignerinvocationrequest) | Exact signer invocation, when validating a fresh response. |

#### Returns

[`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

The canonical prepared transaction derived from the signed bytes.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2276](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2276)

___

### validateP2TRSignatureFraudPreparedChallengeTransactionReservation

▸ **validateP2TRSignatureFraudPreparedChallengeTransactionReservation**(`intent`, `reservation`, `prepared`): [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

Requires signed bytes to consume exactly the authenticated reservation.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the signed bytes must satisfy. |
| `reservation` | [`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation) | Authenticated nonce reservation the transaction must consume, sender and nonce exactly. |
| `prepared` | [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) | Prepared transaction whose raw bytes are authenticated. |

#### Returns

[`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

The validated EIP-1559 transaction.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2669](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2669)

___

### validateP2TRSignatureFraudPreparedEIP1559ChallengeTransaction

▸ **validateP2TRSignatureFraudPreparedEIP1559ChallengeTransaction**(`intent`, `prepared`): [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

Authenticates a prepared transaction and requires an EIP-1559 envelope.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `intent` | [`P2TRSignatureFraudSubmissionIntent`](README.md#p2trsignaturefraudsubmissionintent) | Durable submission intent the signed bytes must satisfy. |
| `prepared` | [`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction) | Prepared transaction whose raw bytes are authenticated. |

#### Returns

[`P2TRSignatureFraudPreparedChallengeTransaction`](README.md#p2trsignaturefraudpreparedchallengetransaction)

The validated transaction, extended with its EIP-1559 fee fields.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2615](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2615)

___

### validateP2TRSignatureFraudPreparedNonceBurnTransaction

▸ **validateP2TRSignatureFraudPreparedNonceBurnTransaction**(`reservation`, `envelope`, `prepared`, `invocation?`): [`P2TRSignatureFraudPreparedNonceBurnTransaction`](README.md#p2trsignaturefraudpreparednonceburntransaction)

Authenticates a burn against the envelope it was asked to sign.

Every field is checked against the request rather than merely being
well-formed, because a burn's only job is to spend one specific nonce: a
signer that returned a burn for a different nonce, a different sender, or
one carrying value or calldata would be spending something else entirely.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `reservation` | [`P2TRSignatureFraudBoundNonceReservation`](README.md#p2trsignaturefraudboundnoncereservation) | Durable reservation whose nonce the burn must spend. |
| `envelope` | [`P2TRSignatureFraudNonceBurnEnvelope`](README.md#p2trsignaturefraudnonceburnenvelope) | Burn envelope the signer was asked to sign: sender, nonce, gas limit and the EIP-1559 fee caps. |
| `prepared` | [`P2TRSignatureFraudPreparedNonceBurnTransaction`](README.md#p2trsignaturefraudpreparednonceburntransaction) | Prepared burn whose raw bytes are authenticated. |
| `invocation?` | [`P2TRSignatureFraudSignerInvocationRequest`](README.md#p2trsignaturefraudsignerinvocationrequest) | Signer invocation request the burn must echo. Optional on the same terms as the challenge validator: supplied, the echo must match exactly; omitted, it is preserved untouched. |

#### Returns

[`P2TRSignatureFraudPreparedNonceBurnTransaction`](README.md#p2trsignaturefraudpreparednonceburntransaction)

The burn with hash, sender, nonce and fee fields rederived from the
         raw bytes rather than taken from the caller.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:2407](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L2407)

___

### validateP2TRSignatureFraudSignerResponseBinding

▸ **validateP2TRSignatureFraudSignerResponseBinding**(`response`, `expectedSigningRequestDigest`, `expectedSignerInvocationID`, `actualTransactionHash`, `expectedSender`): `void`

Verifies that a signer response belongs to the exact active invocation and
that the reserved transaction sender authenticated that correlation.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `response` | [`P2TRSignatureFraudPreparedChallengeTransactionResponse`](README.md#p2trsignaturefraudpreparedchallengetransactionresponse) | Prepared transaction response returned by the signer. |
| `expectedSigningRequestDigest` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Expected exact request digest. |
| `expectedSignerInvocationID` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Expected deterministic invocation ID. |
| `actualTransactionHash` | `string` \| [`Hex`](classes/Hex.md) \| `Buffer`\<`ArrayBufferLike`\> | Hash rederived from the returned transaction. |
| `expectedSender` | `string` | Address owning the authenticated nonce reservation. |

#### Returns

`void`

An empty return value; throws if the response is not authentic.

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:1878](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L1878)

___

### validateP2TRSignatureFraudWitnessObservationConsistency

▸ **validateP2TRSignatureFraudWitnessObservationConsistency**(`observation`, `context`): `void`

#### Parameters

| Name | Type |
| :------ | :------ |
| `observation` | [`P2TRSignatureFraudWitnessObservation`](README.md#p2trsignaturefraudwitnessobservation) |
| `context` | [`P2TRSignatureFraudWitnessObservationConsistencyContext`](README.md#p2trsignaturefraudwitnessobservationconsistencycontext) |

#### Returns

`void`

#### Defined in

[src/services/maintenance/p2tr-signature-fraud.ts:6517](https://github.com/threshold-network/tbtc-v2/blob/main/typescript/src/services/maintenance/p2tr-signature-fraud.ts#L6517)
