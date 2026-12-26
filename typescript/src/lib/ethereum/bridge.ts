import { assertCrossChainOperationsAllowed } from "../utils/cross-chain-pause"
import {
  Bridge as BridgeTypechain,
  Deposit as DepositTypechain,
  Redemption as RedemptionTypechain,
  Wallets as WalletsTypechain,
} from "../../../typechain/Bridge"
import {
  Bridge,
  GetChainEvents,
  ChainIdentifier,
  WalletRegistry,
  NewWalletRegisteredEvent,
  Wallet,
  WalletState,
  RedemptionRequest,
  RedemptionRequestedEvent,
  RedemptionsCompletedEvent,
  RedemptionTimedOutEvent,
  DepositRevealedEvent,
  DepositReceipt,
  DepositRequest,
  Chains,
} from "../contracts"
import {
  ContractTransaction,
  Event as EthersEvent,
} from "@ethersproject/contracts"
import { BigNumber } from "@ethersproject/bignumber"
import { defaultAbiCoder } from "@ethersproject/abi"
import { AddressZero } from "@ethersproject/constants"
import { keccak256 as solidityKeccak256 } from "@ethersproject/solidity"
import { backoffRetrier, Hex } from "../utils"
import {
  BitcoinPublicKeyUtils,
  BitcoinHashUtils,
  BitcoinRawTxVectors,
  BitcoinSpvProof,
  BitcoinCompactSizeUint,
  BitcoinTxHash,
  BitcoinUtxo,
} from "../bitcoin"
import {
  EthersContractConfig,
  EthersContractDeployment,
  EthersContractHandle,
  EthersEventUtils,
  EthersTransactionUtils,
} from "./adapter"
import { EthereumAddress } from "./address"
import { EthereumWalletRegistry } from "./wallet-registry"

import MainnetBridgeDeployment from "./artifacts/mainnet/Bridge.json"
import SepoliaBridgeDeployment from "./artifacts/sepolia/Bridge.json"
import LocalBridgeDeployment from "@keep-network/tbtc-v2/artifacts/Bridge.json"

type DepositRequestTypechain = DepositTypechain.DepositRequestStructOutput

type RedemptionRequestTypechain =
  RedemptionTypechain.RedemptionRequestStructOutput

/**
 * Implementation of the Ethereum Bridge handle.
 * @see {Bridge} for reference.
 */
export class EthereumBridge
  extends EthersContractHandle<BridgeTypechain>
  implements Bridge
{
  constructor(
    config: EthersContractConfig,
    chainId: Chains.Ethereum = Chains.Ethereum.Local
  ) {
    let deployment: EthersContractDeployment

    switch (chainId) {
      case Chains.Ethereum.Local:
        deployment = LocalBridgeDeployment
        break
      case Chains.Ethereum.Sepolia:
        deployment = SepoliaBridgeDeployment
        break
      case Chains.Ethereum.Mainnet:
        deployment = MainnetBridgeDeployment
        break
      default:
        throw new Error("Unsupported deployment type")
    }

    super(config, deployment)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#getChainIdentifier}
   */
  getChainIdentifier(): ChainIdentifier {
    return EthereumAddress.from(this._instance.address)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#getDepositRevealedEvents}
   */
  async getDepositRevealedEvents(
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<DepositRevealedEvent[]> {
    const events: EthersEvent[] = await this.getEvents(
      "DepositRevealed",
      options,
      ...filterArgs
    )

    return events.map<DepositRevealedEvent>((event) => {
      return {
        blockNumber: BigNumber.from(event.blockNumber).toNumber(),
        blockHash: Hex.from(event.blockHash),
        transactionHash: Hex.from(event.transactionHash),
        fundingTxHash: BitcoinTxHash.from(event.args!.fundingTxHash).reverse(),
        fundingOutputIndex: BigNumber.from(
          event.args!.fundingOutputIndex
        ).toNumber(),
        depositor: EthereumAddress.from(event.args!.depositor),
        amount: BigNumber.from(event.args!.amount),
        blindingFactor: Hex.from(event.args!.blindingFactor),
        walletPublicKeyHash: Hex.from(event.args!.walletPubKeyHash),
        refundPublicKeyHash: Hex.from(event.args!.refundPubKeyHash),
        refundLocktime: Hex.from(event.args!.refundLocktime),
        vault:
          event.args!.vault === AddressZero
            ? undefined
            : EthereumAddress.from(event.args!.vault),
      }
    })
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#pendingRedemptions}
   */
  async pendingRedemptions(
    walletPublicKey: Hex,
    redeemerOutputScript: Hex
  ): Promise<RedemptionRequest> {
    const walletPublicKeyHash = BitcoinHashUtils.computeHash160(walletPublicKey)
    return this.pendingRedemptionsByWalletPKH(
      walletPublicKeyHash,
      redeemerOutputScript
    )
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#pendingRedemptionsByWalletPKH}
   */
  async pendingRedemptionsByWalletPKH(
    walletPublicKeyHash: Hex,
    redeemerOutputScript: Hex,
    blockNumber?: number
  ): Promise<RedemptionRequest> {
    const redemptionKey = EthereumBridge.buildRedemptionKey(
      walletPublicKeyHash,
      redeemerOutputScript
    )

    const request: RedemptionRequestTypechain =
      await backoffRetrier<RedemptionRequestTypechain>(
        this._totalRetryAttempts
      )(async () => {
        return await this._instance.pendingRedemptions(redemptionKey, {
          blockTag: blockNumber ?? "latest",
        })
      })

    return this.parseRedemptionRequest(request, redeemerOutputScript)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#timedOutRedemptions}
   */
  async timedOutRedemptions(
    walletPublicKey: Hex,
    redeemerOutputScript: Hex
  ): Promise<RedemptionRequest> {
    const redemptionKey = EthereumBridge.buildRedemptionKey(
      BitcoinHashUtils.computeHash160(walletPublicKey),
      redeemerOutputScript
    )

    const request: RedemptionRequestTypechain =
      await backoffRetrier<RedemptionRequestTypechain>(
        this._totalRetryAttempts
      )(async () => {
        return await this._instance.timedOutRedemptions(redemptionKey)
      })

    return this.parseRedemptionRequest(request, redeemerOutputScript)
  }

  /**
   * Builds a redemption key required to refer a redemption request.
   * @param walletPublicKeyHash The wallet public key hash that identifies the
   *        pending redemption (along with the redeemer output script).
   * @param redeemerOutputScript The redeemer output script that identifies the
   *        pending redemption (along with the wallet public key hash). Must not
   *        be prepended with length.
   * @returns The redemption key.
   */
  static buildRedemptionKey(
    walletPublicKeyHash: Hex,
    redeemerOutputScript: Hex
  ): string {
    // Convert the output script to raw bytes buffer.
    const rawRedeemerOutputScript = redeemerOutputScript.toBuffer()
    // Prefix the output script bytes buffer with 0x and its own length.
    const prefixedRawRedeemerOutputScript = `0x${Buffer.concat([
      Buffer.from([rawRedeemerOutputScript.length]),
      rawRedeemerOutputScript,
    ]).toString("hex")}`
    // Build the redemption key by using the 0x-prefixed wallet PKH and
    // prefixed output script.
    return solidityKeccak256(
      ["bytes32", "bytes20"],
      [
        solidityKeccak256(["bytes"], [prefixedRawRedeemerOutputScript]),
        `0x${walletPublicKeyHash.toString()}`,
      ]
    )
  }

  /**
   * Parses a redemption request using data fetched from the on-chain contract.
   * @param request Data of the request.
   * @param redeemerOutputScript The redeemer output script that identifies the
   *        pending redemption (along with the wallet public key hash). Must not
   *        be prepended with length.
   * @returns Parsed redemption request.
   */
  private parseRedemptionRequest(
    request: RedemptionRequestTypechain,
    redeemerOutputScript: Hex
  ): RedemptionRequest {
    return {
      redeemer: EthereumAddress.from(request.redeemer),
      redeemerOutputScript: redeemerOutputScript,
      requestedAmount: BigNumber.from(request.requestedAmount),
      treasuryFee: BigNumber.from(request.treasuryFee),
      txMaxFee: BigNumber.from(request.txMaxFee),
      requestedAt: BigNumber.from(request.requestedAt).toNumber(),
    }
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#revealDeposit}
   */
  async revealDeposit(
    depositTx: BitcoinRawTxVectors,
    depositOutputIndex: number,
    deposit: DepositReceipt,
    vault?: ChainIdentifier
  ): Promise<Hex> {
    if (deposit.extraData !== undefined) {
      assertCrossChainOperationsAllowed()
    }

    const { fundingTx, reveal, extraData } = packRevealDepositParameters(
      depositTx,
      depositOutputIndex,
      deposit,
      vault
    )

    const tx = await EthersTransactionUtils.sendWithRetry<ContractTransaction>(
      async () => {
        if (typeof extraData !== "undefined") {
          return await this._instance.revealDepositWithExtraData(
            fundingTx,
            reveal,
            extraData
          )
        }

        return await this._instance.revealDeposit(fundingTx, reveal)
      },
      this._totalRetryAttempts,
      undefined,
      ["Deposit already revealed"]
    )

    return Hex.from(tx.hash)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#submitDepositSweepProof}
   */
  async submitDepositSweepProof(
    sweepTx: BitcoinRawTxVectors,
    sweepProof: BitcoinSpvProof,
    mainUtxo: BitcoinUtxo,
    vault?: ChainIdentifier
  ): Promise<Hex> {
    const sweepTxParam = {
      version: `0x${sweepTx.version}`,
      inputVector: `0x${sweepTx.inputs}`,
      outputVector: `0x${sweepTx.outputs}`,
      locktime: `0x${sweepTx.locktime}`,
    }

    const sweepProofParam = {
      merkleProof: sweepProof.merkleProof.toPrefixedString(),
      txIndexInBlock: sweepProof.txIndexInBlock,
      bitcoinHeaders: sweepProof.bitcoinHeaders.toPrefixedString(),
      coinbasePreimage: sweepProof.coinbasePreimage.toPrefixedString(),
      coinbaseProof: sweepProof.coinbaseProof.toPrefixedString(),
    }

    const mainUtxoParam = {
      // The Ethereum Bridge expects this hash to be in the Bitcoin internal
      // byte order.
      txHash: mainUtxo.transactionHash.reverse().toPrefixedString(),
      txOutputIndex: mainUtxo.outputIndex,
      txOutputValue: mainUtxo.value,
    }

    const vaultParam = vault ? `0x${vault.identifierHex}` : AddressZero

    const tx = await EthersTransactionUtils.sendWithRetry<ContractTransaction>(
      async () => {
        return await this._instance.submitDepositSweepProof(
          sweepTxParam,
          sweepProofParam,
          mainUtxoParam,
          vaultParam
        )
      },
      this._totalRetryAttempts
    )

    return Hex.from(tx.hash)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#txProofDifficultyFactor}
   */
  async txProofDifficultyFactor(): Promise<number> {
    const txProofDifficultyFactor: BigNumber = await backoffRetrier<BigNumber>(
      this._totalRetryAttempts
    )(async () => {
      return await this._instance.txProofDifficultyFactor()
    })

    return txProofDifficultyFactor.toNumber()
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#requestRedemption}
   */
  async requestRedemption(
    walletPublicKey: Hex,
    mainUtxo: BitcoinUtxo,
    redeemerOutputScript: Hex,
    amount: BigNumber
  ): Promise<Hex> {
    const walletPublicKeyHash =
      BitcoinHashUtils.computeHash160(walletPublicKey).toPrefixedString()

    const mainUtxoParam = {
      // The Ethereum Bridge expects this hash to be in the Bitcoin internal
      // byte order.
      txHash: mainUtxo.transactionHash.reverse().toPrefixedString(),
      txOutputIndex: mainUtxo.outputIndex,
      txOutputValue: mainUtxo.value,
    }

    // Convert the output script to raw bytes buffer.
    const rawRedeemerOutputScript = redeemerOutputScript.toBuffer()
    // Prefix the output script bytes buffer with 0x and its own length.
    const prefixedRawRedeemerOutputScript = `0x${Buffer.concat([
      Buffer.from([rawRedeemerOutputScript.length]),
      rawRedeemerOutputScript,
    ]).toString("hex")}`

    const tx = await EthersTransactionUtils.sendWithRetry<ContractTransaction>(
      async () => {
        return await this._instance.requestRedemption(
          walletPublicKeyHash,
          mainUtxoParam,
          prefixedRawRedeemerOutputScript,
          amount
        )
      },
      this._totalRetryAttempts
    )

    return Hex.from(tx.hash)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#submitRedemptionProof}
   */
  async submitRedemptionProof(
    redemptionTx: BitcoinRawTxVectors,
    redemptionProof: BitcoinSpvProof,
    mainUtxo: BitcoinUtxo,
    walletPublicKey: Hex
  ): Promise<Hex> {
    const redemptionTxParam = {
      version: `0x${redemptionTx.version}`,
      inputVector: `0x${redemptionTx.inputs}`,
      outputVector: `0x${redemptionTx.outputs}`,
      locktime: `0x${redemptionTx.locktime}`,
    }

    const redemptionProofParam = {
      merkleProof: redemptionProof.merkleProof.toPrefixedString(),
      txIndexInBlock: redemptionProof.txIndexInBlock,
      bitcoinHeaders: redemptionProof.bitcoinHeaders.toPrefixedString(),
      coinbasePreimage: redemptionProof.coinbasePreimage.toPrefixedString(),
      coinbaseProof: redemptionProof.coinbaseProof.toPrefixedString(),
    }

    const mainUtxoParam = {
      // The Ethereum Bridge expects this hash to be in the Bitcoin internal
      // byte order.
      txHash: mainUtxo.transactionHash.reverse().toPrefixedString(),
      txOutputIndex: mainUtxo.outputIndex,
      txOutputValue: mainUtxo.value,
    }

    const walletPublicKeyHash =
      BitcoinHashUtils.computeHash160(walletPublicKey).toPrefixedString()

    const tx = await EthersTransactionUtils.sendWithRetry<ContractTransaction>(
      async () => {
        return await this._instance.submitRedemptionProof(
          redemptionTxParam,
          redemptionProofParam,
          mainUtxoParam,
          walletPublicKeyHash
        )
      },
      this._totalRetryAttempts
    )

    return Hex.from(tx.hash)
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#deposits}
   */
  async deposits(
    depositTxHash: BitcoinTxHash,
    depositOutputIndex: number
  ): Promise<DepositRequest> {
    const depositKey = EthereumBridge.buildDepositKey(
      depositTxHash,
      depositOutputIndex
    )

    const deposit: DepositRequestTypechain =
      await backoffRetrier<DepositRequestTypechain>(this._totalRetryAttempts)(
        async () => {
          return await this._instance.deposits(depositKey)
        }
      )

    return this.parseDepositRequest(deposit)
  }

  /**
   * Builds the deposit key required to refer a revealed deposit.
   * @param depositTxHash The revealed deposit transaction's hash.
   * @param depositOutputIndex Index of the deposit transaction output that
   *        funds the revealed deposit.
   * @returns Deposit key.
   */
  static buildDepositKey(
    depositTxHash: BitcoinTxHash,
    depositOutputIndex: number
  ): string {
    const prefixedReversedDepositTxHash = depositTxHash
      .reverse()
      .toPrefixedString()

    return solidityKeccak256(
      ["bytes32", "uint32"],
      [prefixedReversedDepositTxHash, depositOutputIndex]
    )
  }

  /**
   * Parses a deposit request using data fetched from the on-chain contract.
   * @param deposit Data of the deposit request.
   * @returns Parsed deposit request.
   */
  private parseDepositRequest(
    deposit: DepositRequestTypechain
  ): DepositRequest {
    return {
      depositor: EthereumAddress.from(deposit.depositor),
      amount: BigNumber.from(deposit.amount),
      vault:
        deposit.vault === AddressZero
          ? undefined
          : EthereumAddress.from(deposit.vault),
      revealedAt: BigNumber.from(deposit.revealedAt).toNumber(),
      sweptAt: BigNumber.from(deposit.sweptAt).toNumber(),
      treasuryFee: BigNumber.from(deposit.treasuryFee),
    }
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#activeWalletPublicKey}
   */
  async activeWalletPublicKey(): Promise<Hex | undefined> {
    const activeWalletPublicKeyHash: string = await backoffRetrier<string>(
      this._totalRetryAttempts
    )(async () => {
      return await this._instance.activeWalletPubKeyHash()
    })

    if (
      activeWalletPublicKeyHash === "0x0000000000000000000000000000000000000000"
    ) {
      // If there is no active wallet currently, return undefined.
      return undefined
    }

    const { walletPublicKey } = await this.wallets(
      Hex.from(activeWalletPublicKeyHash)
    )

    return walletPublicKey
  }

  private async getWalletCompressedPublicKey(
    ecdsaWalletID: Hex
  ): Promise<Hex | undefined> {
    const walletRegistry = await this.walletRegistry()

    try {
      // Skip retries when the wallet is not registered: this path iterates
      // over closed/terminated wallets during redemption wallet lookup, and
      // retrying a wallet that is gone from the contract state only slows
      // the process down.
      const uncompressedPublicKey = await walletRegistry.getWalletPublicKey(
        ecdsaWalletID,
        true
      )

      return Hex.from(
        BitcoinPublicKeyUtils.compressPublicKey(uncompressedPublicKey)
      )
    } catch (error) {
      console.log(
        `cannot get wallet public key for ${ecdsaWalletID}; error: ${error}`
      )

      return undefined
    }
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#getNewWalletRegisteredEvents}
   */
  async getNewWalletRegisteredEvents(
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<NewWalletRegisteredEvent[]> {
    const events: EthersEvent[] = await this.getEvents(
      "NewWalletRegistered",
      options,
      ...filterArgs
    )

    return events.map<NewWalletRegisteredEvent>((event) => {
      return {
        blockNumber: BigNumber.from(event.blockNumber).toNumber(),
        blockHash: Hex.from(event.blockHash),
        transactionHash: Hex.from(event.transactionHash),
        ecdsaWalletID: Hex.from(event.args!.ecdsaWalletID),
        walletPublicKeyHash: Hex.from(event.args!.walletPubKeyHash),
      }
    })
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#walletRegistry}
   */
  async walletRegistry(): Promise<WalletRegistry> {
    const { ecdsaWalletRegistry } = await backoffRetrier<{
      ecdsaWalletRegistry: string
    }>(this._totalRetryAttempts)(async () => {
      return await this._instance.contractReferences()
    })

    return new EthereumWalletRegistry({
      address: ecdsaWalletRegistry,
      signerOrProvider: this._instance.signer || this._instance.provider,
    })
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#wallets}
   */
  async wallets(walletPublicKeyHash: Hex): Promise<Wallet> {
    const wallet = await backoffRetrier<WalletsTypechain.WalletStructOutput>(
      this._totalRetryAttempts
    )(async () => {
      return await this._instance.wallets(
        walletPublicKeyHash.toPrefixedString()
      )
    })

    return this.parseWalletDetails(wallet)
  }

  /**
   * Parses a wallet data using data fetched from the on-chain contract.
   * @param wallet Data of the wallet.
   * @returns Parsed wallet data.
   */
  private async parseWalletDetails(
    wallet: WalletsTypechain.WalletStructOutput
  ): Promise<Wallet> {
    const ecdsaWalletID = Hex.from(wallet.ecdsaWalletID)

    return {
      ecdsaWalletID,
      walletPublicKey: await this.getWalletCompressedPublicKey(ecdsaWalletID),
      mainUtxoHash: Hex.from(wallet.mainUtxoHash),
      pendingRedemptionsValue: wallet.pendingRedemptionsValue,
      createdAt: wallet.createdAt,
      movingFundsRequestedAt: wallet.movingFundsRequestedAt,
      closingStartedAt: wallet.closingStartedAt,
      pendingMovedFundsSweepRequestsCount:
        wallet.pendingMovedFundsSweepRequestsCount,
      state: WalletState.parse(wallet.state),
      movingFundsTargetWalletsCommitmentHash: Hex.from(
        wallet.movingFundsTargetWalletsCommitmentHash
      ),
    }
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * Builds the UTXO hash based on the UTXO components. UTXO hash is computed as
   * `keccak256(txHash | txOutputIndex | txOutputValue)`.
   *
   * @see {Bridge#buildUtxoHash}
   */
  buildUtxoHash(utxo: BitcoinUtxo): Hex {
    return Hex.from(
      solidityKeccak256(
        ["bytes32", "uint32", "uint64"],
        [
          utxo.transactionHash.reverse().toPrefixedString(),
          utxo.outputIndex,
          utxo.value,
        ]
      )
    )
  }

  /**
   * Reads the redemption timeout at the specified block.
   * @param blockNumber Block to read, or the latest block when omitted.
   * @returns Timeout in seconds.
   */
  async getRedemptionTimeout(blockNumber?: number): Promise<number> {
    return backoffRetrier<number>(this._totalRetryAttempts)(async () => {
      const parameters = await this._instance.redemptionParameters({
        blockTag: blockNumber ?? "latest",
      })
      return BigNumber.from(parameters.redemptionTimeout).toNumber()
    })
  }

  /**
   * Reads accepted redemption proof events.
   * @param options Event query options.
   * @param filterArgs Indexed event filters.
   * @returns Completion events with Bitcoin hashes in display byte order.
   */
  async getRedemptionsCompletedEvents(
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<RedemptionsCompletedEvent[]> {
    const events = await this.getRedemptionEvents(
      "RedemptionsCompleted",
      options,
      ...filterArgs
    )
    return events.map((event) => ({
      blockNumber: event.blockNumber,
      blockHash: Hex.from(event.blockHash),
      transactionHash: Hex.from(event.transactionHash),
      walletPublicKeyHash: Hex.from(event.args!.walletPubKeyHash),
      redemptionTxHash: BitcoinTxHash.from(
        event.args!.redemptionTxHash
      ).reverse(),
    }))
  }

  /**
   * Reads reported redemption timeout events.
   * @param options Event query options.
   * @param filterArgs Indexed event filters.
   * @returns Timeout events with output scripts without their length prefix.
   */
  async getRedemptionTimedOutEvents(
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<RedemptionTimedOutEvent[]> {
    const events = await this.getRedemptionEvents(
      "RedemptionTimedOut",
      options,
      ...filterArgs
    )
    return events.map((event) => {
      const prefixedScript = Hex.from(event.args!.redeemerOutputScript)
      return {
        blockNumber: event.blockNumber,
        blockHash: Hex.from(event.blockHash),
        transactionHash: Hex.from(event.transactionHash),
        walletPublicKeyHash: Hex.from(event.args!.walletPubKeyHash),
        redeemerOutputScript: Hex.from(
          prefixedScript
            .toString()
            .slice(BitcoinCompactSizeUint.read(prefixedScript).byteLength * 2)
        ),
      }
    })
  }

  /**
   * Queries redemption lifecycle events with ABI-correct wallet topics.
   * @param eventName Name of the lifecycle event.
   * @param options Event query options.
   * @param filterArgs Indexed event filters.
   * @returns Matching events.
   */
  private async getRedemptionEvents(
    eventName:
      | "RedemptionsCompleted"
      | "RedemptionTimedOut"
      | "RedemptionRequested",
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<EthersEvent[]> {
    if (filterArgs.length > 1) {
      // encodeFilterTopics is positional over the full ABI parameter list
      // (indexed and non-indexed), unlike the typechain filter helpers used
      // elsewhere in this file, which are positional over indexed params
      // only. RedemptionRequested's second indexed param (redeemer) is not
      // at ABI slot 1 (that is the non-indexed redeemerOutputScript), so a
      // second positional filter argument cannot be forwarded correctly.
      // Fail loudly instead of silently filtering on the wrong field.
      throw new Error(
        "getRedemptionEvents only supports filtering by the wallet public key hash"
      )
    }
    const walletFilter = filterArgs[0]
    if (Array.isArray(walletFilter) && walletFilter.length === 0) {
      return Promise.resolve([])
    }
    const filter = {
      address: this._instance.address,
      topics: this._instance.interface.encodeFilterTopics(eventName, []),
    }
    if (walletFilter != null) {
      // Ethers v5 left-pads indexed bytes20 filters, but Solidity emits them
      // right-padded. All three redemption lifecycle events index the wallet
      // PKH as their first argument. Use the ABI coder for exact-length
      // validation and canonical right padding, including each alternative
      // in an OR filter. Null/omitted stays wildcard. The wallet filter is
      // encoded manually rather than through encodeFilterTopics because that
      // call cannot hexlify an SDK Hex instance, only raw BytesLike values.
      const normalizeWallet = (wallet: unknown): string => {
        if (wallet instanceof Hex) {
          return wallet.toPrefixedString()
        }
        return wallet as string
      }
      const walletTopic = (wallet: unknown): string =>
        defaultAbiCoder.encode(["bytes20"], [normalizeWallet(wallet)])
      filter.topics[1] = Array.isArray(walletFilter)
        ? walletFilter.map(walletTopic)
        : walletTopic(walletFilter)
    }

    return backoffRetrier<EthersEvent[]>(
      options?.retries ?? this._totalRetryAttempts
    )(async () => {
      return EthersEventUtils.getEvents(
        this._instance,
        filter,
        options?.fromBlock ?? this._deployedAtBlockNumber,
        options?.toBlock,
        options?.batchedQueryBlockInterval,
        options?.logger
      )
    })
  }

  // eslint-disable-next-line valid-jsdoc
  /**
   * @see {Bridge#getRedemptionRequestedEvents}
   */
  async getRedemptionRequestedEvents(
    options?: GetChainEvents.Options,
    ...filterArgs: Array<unknown>
  ): Promise<RedemptionRequestedEvent[]> {
    const events: EthersEvent[] = await this.getRedemptionEvents(
      "RedemptionRequested",
      options,
      ...filterArgs
    )

    return events.map<RedemptionRequestedEvent>((event) => {
      const prefixedRedeemerOutputScript = Hex.from(
        event.args!.redeemerOutputScript
      )
      const redeemerOutputScript = prefixedRedeemerOutputScript
        .toString()
        .slice(
          BitcoinCompactSizeUint.read(prefixedRedeemerOutputScript).byteLength *
            2
        )

      return {
        blockNumber: BigNumber.from(event.blockNumber).toNumber(),
        blockHash: Hex.from(event.blockHash),
        transactionHash: Hex.from(event.transactionHash),
        walletPublicKeyHash: Hex.from(event.args!.walletPubKeyHash),
        redeemer: EthereumAddress.from(event.args!.redeemer),
        redeemerOutputScript: Hex.from(redeemerOutputScript),
        requestedAmount: BigNumber.from(event.args!.requestedAmount),
        treasuryFee: BigNumber.from(event.args!.treasuryFee),
        txMaxFee: BigNumber.from(event.args!.txMaxFee),
      }
    })
  }
}

/**
 * Packs deposit parameters to match the ABI of the revealDeposit and
 * revealDepositWithExtraData functions of the Ethereum Bridge contract.
 * @param depositTx - Deposit transaction data
 * @param depositOutputIndex - Index of the deposit transaction output that
 *        funds the revealed deposit
 * @param deposit - Data of the revealed deposit
 * @param vault - Optional parameter denoting the vault the given deposit
 *        should be routed to
 * @returns Packed parameters.
 */
export function packRevealDepositParameters(
  depositTx: BitcoinRawTxVectors,
  depositOutputIndex: number,
  deposit: DepositReceipt,
  vault?: ChainIdentifier
) {
  const fundingTx = {
    version: depositTx.version.toPrefixedString(),
    inputVector: depositTx.inputs.toPrefixedString(),
    outputVector: depositTx.outputs.toPrefixedString(),
    locktime: depositTx.locktime.toPrefixedString(),
  }

  const reveal = {
    fundingOutputIndex: depositOutputIndex,
    blindingFactor: deposit.blindingFactor.toPrefixedString(),
    walletPubKeyHash: deposit.walletPublicKeyHash.toPrefixedString(),
    refundPubKeyHash: deposit.refundPublicKeyHash.toPrefixedString(),
    refundLocktime: deposit.refundLocktime.toPrefixedString(),
    vault: vault ? `0x${vault.identifierHex}` : AddressZero,
  }

  const extraData: string | undefined = deposit.extraData?.toPrefixedString()

  return {
    fundingTx,
    reveal,
    extraData,
  }
}
