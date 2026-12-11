import { ethers, helpers } from "hardhat"
import { expect } from "chai"
import type {
  L1BTCDepositorNttWithExecutor,
  MaliciousReentrantRefundReceiver,
  MockNttManager,
  MockNttManagerWithExecutor,
  MockTBTCBridgeWithSweep,
  MockTBTCVault,
  ReimbursementPool,
  TestERC20,
  TestL1BTCDepositorNttWithExecutor,
} from "../../../typechain"

const { createSnapshot, restoreSnapshot } = helpers.snapshot

const WORMHOLE_CHAIN_DESTINATION = 32
const UPDATED_WORMHOLE_CHAIN_DESTINATION = 40
const SOLANA_WORMHOLE_CHAIN_ID = 1
const SUI_WORMHOLE_CHAIN_ID = 21
const TBTC_SATOSHI_MULTIPLIER = 10n ** 10n
// EVM destinations take a 20-byte address left-padded to 32 bytes.
const destinationChainDepositOwner = ethers.zeroPadValue(
  "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
  32
)
const chainLikePrefixedDestinationChainDepositOwner = `0x0020${"11".repeat(30)}`
// A 20-byte address with bit 160 set, the lowest bit an EVM NttManager's
// `fromWormholeFormat` rejects.
const bit160DestinationChainDepositOwner = `0x${"00".repeat(11)}01${"ab".repeat(
  20
)}`
// Packed `[2-byte chain id][30-byte recipient]` extra data of deposits
// initialized before the fixed-destination upgrade.
const legacyPackedDestinationChainDepositOwner = `0x0020${"00".repeat(
  10
)}${"11".repeat(20)}`
const legacyDecodedDestinationChainDepositOwner = `0x0000${"00".repeat(
  10
)}${"11".repeat(20)}`
const wrongChainLegacyDestinationChainDepositOwner = `0x0021${"00".repeat(
  10
)}${"22".repeat(20)}`
// Slot of `defaultSupportedChain` in the implementation deployed before the
// fixed-destination upgrade. The destination chain reuses it, so an upgraded
// proxy starts out with the old default chain as its destination.
const LEGACY_DEFAULT_SUPPORTED_CHAIN_SLOT = 209
// Executor transfers turn off the Wormhole transceiver's relaying: one
// instruction, for transceiver index 0, with the one-byte payload `true`.
const SKIP_RELAYER_TRANSCEIVER_INSTRUCTIONS = "0x01000101"
// Fee the Wormhole transceiver quotes for a standard or special relayer
// delivery on a route that enables one.
const RELAYER_FEE = ethers.parseEther("0.05")

const loadFixture = (vault: string) => ({
  fundingTx: {
    version: "0x01000000",
    inputVector:
      "0x018348cdeb551134fe1f19d378a8adec9b146671cb67b945b71bf56b20d" +
      "c2b952f0100000000ffffffff",
    outputVector:
      "0x021027000000000000220020bfaeddba12b0de6feeb649af76376876bc1" +
      "feb6c2248fbfef9293ba3ac51bb4a10d73b00000000001600147ac2d9378a" +
      "1c47e589dfb8095ca95ed2140d2726",
    locktime: "0x00000000",
  },
  reveal: {
    fundingOutputIndex: 0,
    blindingFactor: "0xf9f0c90d00039523",
    walletPubKeyHash: "0x8db50eb52063ea9d98b3eac91489a90f738986f6",
    refundPubKeyHash: "0x28e081f285138ccbe389c1eb8985716230129f89",
    refundLocktime: "0x60bcea61",
    vault,
  },
  expectedDepositKey:
    "0xebff13c2304229ab4a97bfbfabeac82c9c0704e4aae2acf022252ac8dc1101d1",
})

describe("L1BTCDepositorNttWithExecutor fixed destination", () => {
  let bridge: MockTBTCBridgeWithSweep
  let tbtcToken: TestERC20
  let tbtcVault: MockTBTCVault
  let nttManagerWithExecutor: MockNttManagerWithExecutor
  let underlyingNttManager: MockNttManager
  let depositor: L1BTCDepositorNttWithExecutor
  let depositorHarness: TestL1BTCDepositorNttWithExecutor
  let fixture: ReturnType<typeof loadFixture>
  let deployDepositorProxy: (
    bridgeAddress: string,
    destinationChain: number
  ) => Promise<L1BTCDepositorNttWithExecutor>

  before(async () => {
    const TestERC20 = await ethers.getContractFactory("TestERC20")
    tbtcToken = (await TestERC20.deploy()) as TestERC20

    const MockBridge = await ethers.getContractFactory(
      "MockTBTCBridgeWithSweep"
    )
    bridge = (await MockBridge.deploy()) as MockTBTCBridgeWithSweep

    const MockTBTCVault = await ethers.getContractFactory(
      "contracts/test/MockTBTCVault.sol:MockTBTCVault"
    )
    tbtcVault = (await MockTBTCVault.deploy()) as MockTBTCVault
    await tbtcVault.setTbtcToken(await tbtcToken.getAddress())
    await tbtcVault.setOptimisticMintingFeeDivisor(0)
    await tbtcVault.setBridge(await bridge.getAddress())

    const MockNttManager = await ethers.getContractFactory("MockNttManager")
    underlyingNttManager = (await MockNttManager.deploy()) as MockNttManager

    const MockNttManagerWithExecutor = await ethers.getContractFactory(
      "MockNttManagerWithExecutor"
    )
    nttManagerWithExecutor =
      (await MockNttManagerWithExecutor.deploy()) as MockNttManagerWithExecutor

    fixture = loadFixture(await tbtcVault.getAddress())

    const TestL1BTCDepositorNttWithExecutor = await ethers.getContractFactory(
      "TestL1BTCDepositorNttWithExecutor"
    )
    const implementation = await TestL1BTCDepositorNttWithExecutor.deploy()

    const ProxyFactory = await ethers.getContractFactory("ERC1967Proxy")
    const L1BTCDepositorNttWithExecutor = await ethers.getContractFactory(
      "L1BTCDepositorNttWithExecutor"
    )
    deployDepositorProxy = async (bridgeAddress, destinationChain) => {
      const initData = implementation.interface.encodeFunctionData(
        "initialize",
        [
          bridgeAddress,
          await tbtcVault.getAddress(),
          await nttManagerWithExecutor.getAddress(),
          await underlyingNttManager.getAddress(),
          destinationChain,
        ]
      )
      const proxy = await ProxyFactory.deploy(
        await implementation.getAddress(),
        initData
      )
      return L1BTCDepositorNttWithExecutor.attach(
        await proxy.getAddress()
      ) as L1BTCDepositorNttWithExecutor
    }

    depositor = await deployDepositorProxy(
      await bridge.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )
    depositorHarness = TestL1BTCDepositorNttWithExecutor.attach(
      await depositor.getAddress()
    ) as TestL1BTCDepositorNttWithExecutor
  })

  beforeEach(async () => {
    await createSnapshot()
  })

  afterEach(async () => {
    await restoreSnapshot()
  })

  it("initializes the fixed destination chain", async () => {
    expect(await depositor.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await depositor.nttManagerWithExecutor()).to.equal(
      await nttManagerWithExecutor.getAddress()
    )
    expect(await depositor.underlyingNttManager()).to.equal(
      await underlyingNttManager.getAddress()
    )
  })

  it("quotes the NTT delivery price plus the executor value", async () => {
    // The shim has no quote function: it pays the underlying NttManager's
    // delivery price and the executor value out of the attached ETH.
    const [, relayer] = await ethers.getSigners()
    const executorArgs = buildExecutorArgs(70000n, relayer.address)
    const feeArgs = buildFeeArgs()

    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    const expectedQuote =
      (await underlyingNttManager.MOCK_DELIVERY_PRICE()) +
      (await underlyingNttManager.chainSpecificPrices(
        WORMHOLE_CHAIN_DESTINATION
      )) +
      executorArgs.value

    expect(quote).to.equal(expectedQuote)
  })

  it("restricts the V2 migration to the owner", async () => {
    const [, nonOwner] = await ethers.getSigners()

    await expect(
      depositor
        .connect(nonOwner)
        .initializeV2DestinationChain(UPDATED_WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Ownable: caller is not the owner")
  })

  it("does not retarget the destination chain once a deposit is initialized", async () => {
    const [, relayer] = await ethers.getSigners()
    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )

    await expect(
      depositor.initializeV2DestinationChain(UPDATED_WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Destination chain confirmed")

    expect(await depositor.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
  })

  it("repairs the inherited destination and Bridge of an upgraded proxy", async () => {
    const [, relayer] = await ethers.getSigners()
    // An upgraded proxy keeps the default chain the old implementation
    // stored in the slot the destination reuses, and the Bridge set at its
    // initialization may have no code. The old chain goes into that slot
    // directly rather than through the fixed-destination initializer.
    const codelessBridge = ethers.Wallet.createRandom().address
    const upgraded = await deployDepositorProxy(
      codelessBridge,
      WORMHOLE_CHAIN_DESTINATION
    )
    await setLegacyDefaultSupportedChain(
      await upgraded.getAddress(),
      UPDATED_WORMHOLE_CHAIN_DESTINATION
    )
    expect(await upgraded.destinationChainId()).to.equal(
      UPDATED_WORMHOLE_CHAIN_DESTINATION
    )
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await expect(
      upgraded
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
    ).to.be.reverted

    const migration = upgraded.initializeV2DestinationChain(
      WORMHOLE_CHAIN_DESTINATION
    )
    await expect(migration)
      .to.emit(upgraded, "DestinationChainUpdated")
      .withArgs(UPDATED_WORMHOLE_CHAIN_DESTINATION, WORMHOLE_CHAIN_DESTINATION)
    await expect(migration)
      .to.emit(upgraded, "BridgeUpdated")
      .withArgs(codelessBridge, await bridge.getAddress())

    expect(await upgraded.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await upgraded.bridge()).to.equal(await bridge.getAddress())

    await upgraded.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await upgraded
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    expect(await upgraded.fixedDestinationDeposits(fixture.expectedDepositKey))
      .to.be.true

    await expect(
      upgraded.initializeV2DestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Initializable: contract is already initialized")
  })

  it("rejects the V2 migration when the vault reports no Bridge", async () => {
    await tbtcVault.setBridge(ethers.ZeroAddress)

    await expect(
      depositor.initializeV2DestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Vault Bridge not set")
  })

  it("backfills an unset fixed destination chain once during upgrade", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorArgs = buildExecutorArgs(70000n, relayer.address)
    const feeArgs = buildFeeArgs()

    await clearDestinationChainIdSlot(
      await depositor.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await depositor.destinationChainId()).to.equal(0)

    await expect(depositor.initializeV2DestinationChain(0)).to.be.revertedWith(
      "Chain ID cannot be zero"
    )

    await expect(
      depositor.initializeV2DestinationChain(UPDATED_WORMHOLE_CHAIN_DESTINATION)
    )
      .to.emit(depositor, "DestinationChainUpdated")
      .withArgs(0, UPDATED_WORMHOLE_CHAIN_DESTINATION)

    expect(await depositor.destinationChainId()).to.equal(
      UPDATED_WORMHOLE_CHAIN_DESTINATION
    )

    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    const expectedQuote =
      (await underlyingNttManager.MOCK_DELIVERY_PRICE()) +
      (await underlyingNttManager.chainSpecificPrices(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )) +
      executorArgs.value
    expect(quote).to.equal(expectedQuote)

    await expect(
      depositor.initializeV2DestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Initializable: contract is already initialized")
  })

  it("requires a destination chain before initializing deposits", async () => {
    const [, relayer] = await ethers.getSigners()

    await clearDestinationChainIdSlot(
      await depositor.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )

    await expect(
      depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
    ).to.be.revertedWith("Destination chain not configured")
  })

  it("sets only active default parameters", async () => {
    const [, , platformFeeRecipient] = await ethers.getSigners()
    const gasLimit = 800000n
    const platformFeeDbps = 100

    await expect(
      depositor.setDefaultParameters(
        gasLimit,
        platformFeeDbps,
        platformFeeRecipient.address
      )
    )
      .to.emit(depositor, "DefaultParametersUpdated")
      .withArgs(gasLimit, platformFeeDbps, platformFeeRecipient.address)

    expect(await depositor.defaultDestinationGasLimit()).to.equal(gasLimit)
    expect(await depositor.defaultPlatformFeeDbps()).to.equal(platformFeeDbps)
    expect(await depositor.defaultPlatformFeeRecipient()).to.equal(
      platformFeeRecipient.address
    )
  })

  it("uses dbps units for platform fee updates", async () => {
    const [, , platformFeeRecipient] = await ethers.getSigners()
    const platformFeeDbps = 100

    expect(await depositor.MAX_PLATFORM_FEE_DBPS()).to.equal(10000)

    await depositor.setDefaultPlatformFeeRecipient(platformFeeRecipient.address)

    await expect(depositor.setDefaultPlatformFeeDbps(platformFeeDbps))
      .to.emit(depositor, "DefaultPlatformFeeDbpsUpdated")
      .withArgs(0, platformFeeDbps)

    expect(await depositor.defaultPlatformFeeDbps()).to.equal(platformFeeDbps)
  })

  it("passes the EVM deposit owner and encoded instructions to NTT with executor", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    expect(
      await depositor.fixedDestinationDeposits(fixture.expectedDepositKey)
    ).to.equal(true)
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const deposit = await bridge.deposits(fixture.expectedDepositKey)
    const [, , depositTxMaxFee] = await bridge.depositParameters()
    const tbtcAmount =
      (deposit.amount - deposit.treasuryFee - depositTxMaxFee) *
      TBTC_SATOSHI_MULTIPLIER

    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })

    expect(await nttManagerWithExecutor.lastNttManager()).to.equal(
      await underlyingNttManager.getAddress()
    )
    expect(await nttManagerWithExecutor.lastAmount()).to.equal(tbtcAmount)
    expect(await nttManagerWithExecutor.lastRecipientChain()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await nttManagerWithExecutor.lastRecipientAddress()).to.equal(
      destinationChainDepositOwner
    )
    // One instruction, for transceiver index 0, whose one-byte payload
    // tells the Wormhole transceiver to skip its own relaying.
    expect(await nttManagerWithExecutor.lastEncodedInstructions()).to.equal(
      SKIP_RELAYER_TRANSCEIVER_INSTRUCTIONS
    )
  })

  context("when the route enables relaying by the Wormhole transceiver", () => {
    // The executor is paid for delivery, so neither the staged quote nor the
    // transfer may also pay for a relayer delivery.
    beforeEach(async () => {
      await underlyingNttManager.setRelayerFee(RELAYER_FEE)
    })

    it("stages a quote without the relayer delivery", async () => {
      const [, relayer] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, relayer.address)

      await depositor
        .connect(relayer)
        .setExecutorParameters(executorArgs, buildFeeArgs())

      expect(await depositor.connect(relayer).quoteFinalizeDeposit()).to.equal(
        (await underlyingNttManager.MOCK_DELIVERY_PRICE()) +
          (await underlyingNttManager.chainSpecificPrices(
            WORMHOLE_CHAIN_DESTINATION
          )) +
          executorArgs.value
      )
    })

    it("finalizes with instructions that skip the relayer delivery", async () => {
      const [, relayer] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, relayer.address)

      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
      await depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
      await bridge.sweepDeposit(fixture.expectedDepositKey)
      await tbtcToken.mint(
        await depositor.getAddress(),
        await calculateTbtcAmount(bridge, fixture.expectedDepositKey)
      )
      await depositor
        .connect(relayer)
        .setExecutorParameters(executorArgs, buildFeeArgs())

      // The shim requires the NttManager's quote for the instructions it
      // forwards, so this payment covers only a transfer that skips relaying.
      const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
      await depositor
        .connect(relayer)
        .finalizeDeposit(fixture.expectedDepositKey, { value: quote })

      expect(await nttManagerWithExecutor.lastEncodedInstructions()).to.equal(
        SKIP_RELAYER_TRANSCEIVER_INSTRUCTIONS
      )
    })
  })

  it("rejects a deposit owner an EVM destination cannot receive", async () => {
    const [, relayer] = await ethers.getSigners()
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await expect(
      depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          chainLikePrefixedDestinationChainDepositOwner
        )
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("rejects a deposit owner with bit 160 set", async () => {
    const [, relayer] = await ethers.getSigners()
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await expect(
      depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          bit160DestinationChainDepositOwner
        )
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("accepts a full 32-byte deposit owner for a Solana destination", async () => {
    const [, relayer] = await ethers.getSigners()
    await depositor.setDestinationChainId(SOLANA_WORMHOLE_CHAIN_ID)
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await depositor.confirmDestinationChain(SOLANA_WORMHOLE_CHAIN_ID)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        chainLikePrefixedDestinationChainDepositOwner
      )

    expect(
      await depositor.fixedDestinationDeposits(fixture.expectedDepositKey)
    ).to.equal(true)
  })

  it("passes a full 32-byte deposit owner to a non-EVM destination without masking", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await underlyingNttManager.setSupportedChain(SUI_WORMHOLE_CHAIN_ID, true)
    await nttManagerWithExecutor.setSupportedChain(SUI_WORMHOLE_CHAIN_ID, true)
    await depositor.setDestinationChainId(SUI_WORMHOLE_CHAIN_ID)
    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(SUI_WORMHOLE_CHAIN_ID)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        chainLikePrefixedDestinationChainDepositOwner
      )
    expect(
      await depositor.fixedDestinationDeposits(fixture.expectedDepositKey)
    ).to.equal(true)
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })

    expect(await nttManagerWithExecutor.lastRecipientChain()).to.equal(
      SUI_WORMHOLE_CHAIN_ID
    )
    expect(await nttManagerWithExecutor.lastRecipientAddress()).to.equal(
      chainLikePrefixedDestinationChainDepositOwner
    )
  })

  it("decodes unmarked legacy packed recipients with executor", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositorHarness
      .connect(relayer)
      .initializeLegacyDepositForTest(
        fixture.fundingTx,
        fixture.reveal,
        legacyPackedDestinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, { value: quote })

    expect(await nttManagerWithExecutor.lastRecipientAddress()).to.equal(
      legacyDecodedDestinationChainDepositOwner
    )
    expect(await nttManagerWithExecutor.lastRefundAddress()).to.equal(
      legacyDecodedDestinationChainDepositOwner
    )
  })

  it("rejects unmarked legacy packed recipients for a different chain with executor", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositorHarness
      .connect(relayer)
      .initializeLegacyDepositForTest(
        fixture.fundingTx,
        fixture.reveal,
        wrongChainLegacyDestinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await expect(
      depositor
        .connect(relayer)
        .finalizeDeposit(fixture.expectedDepositKey, { value: quote })
    ).to.be.revertedWith("Legacy destination chain mismatch")
  })

  it("rejects unmarked legacy recipients an EVM destination cannot receive with executor", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositorHarness
      .connect(relayer)
      .initializeLegacyDepositForTest(
        fixture.fundingTx,
        fixture.reveal,
        chainLikePrefixedDestinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await expect(
      depositor
        .connect(relayer)
        .finalizeDeposit(fixture.expectedDepositKey, { value: quote })
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("reverts when executor payment omits the NTT delivery price", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const deposit = await bridge.deposits(fixture.expectedDepositKey)
    const [, , depositTxMaxFee] = await bridge.depositParameters()
    const tbtcAmount =
      (deposit.amount - deposit.treasuryFee - depositTxMaxFee) *
      TBTC_SATOSHI_MULTIPLIER

    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    await expect(
      depositor.connect(relayer).finalizeDeposit(fixture.expectedDepositKey, {
        value: executorValue,
      })
    ).to.be.revertedWith("Payment for Wormhole NTT has incorrect value")
  })

  it("reverts when the NTT delivery price rose after staging", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)
    const stagedPayment = await depositor
      .connect(relayer)
      .quoteFinalizeDeposit()

    // The staged payment still passes the depositor's exact-value check, but
    // the NttManager requires its current quote from the part the shim
    // forwards.
    await underlyingNttManager.setChainSpecificPrice(
      WORMHOLE_CHAIN_DESTINATION,
      (await underlyingNttManager.chainSpecificPrices(
        WORMHOLE_CHAIN_DESTINATION
      )) + 1n
    )
    const [, currentNttDeliveryPrice] =
      await underlyingNttManager.quoteDeliveryPrice(
        WORMHOLE_CHAIN_DESTINATION,
        SKIP_RELAYER_TRANSCEIVER_INSTRUCTIONS
      )
    const forwardedNttPayment = stagedPayment - executorValue

    await expect(
      depositor
        .connect(relayer)
        .finalizeDeposit(fixture.expectedDepositKey, { value: stagedPayment })
    )
      .to.be.revertedWithCustomError(
        nttManagerWithExecutor,
        "DeliveryPaymentTooLow"
      )
      .withArgs(currentNttDeliveryPrice, forwardedNttPayment)
  })

  it("forces platform fee payments to the configured platform recipient", async () => {
    const [, relayer, platformFeeRecipient] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = {
      dbps: 100,
      payee: relayer.address,
    }

    await depositor.setDefaultPlatformFeeRecipient(platformFeeRecipient.address)
    await depositor.setDefaultPlatformFeeDbps(feeArgs.dbps)

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const deposit = await bridge.deposits(fixture.expectedDepositKey)
    const [, , depositTxMaxFee] = await bridge.depositParameters()
    const tbtcAmount =
      (deposit.amount - deposit.treasuryFee - depositTxMaxFee) *
      TBTC_SATOSHI_MULTIPLIER

    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })

    expect(await nttManagerWithExecutor.lastFeeDbps()).to.equal(feeArgs.dbps)
    expect(await nttManagerWithExecutor.lastFeePayee()).to.equal(
      platformFeeRecipient.address
    )
  })

  it("defaults the destination refund to the deposit recipient", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    expect(await depositor.destinationRefundAddress()).to.equal(ethers.ZeroHash)

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, { value: quote })

    // With no configured refund address, the refund falls back to the full
    // 32-byte recipient, which is always a controllable account on the
    // destination chain (including non-EVM chains).
    expect(await nttManagerWithExecutor.lastRefundAddress()).to.equal(
      destinationChainDepositOwner
    )
  })

  it("routes the destination refund to the configured refund address", async () => {
    const [, relayer] = await ethers.getSigners()
    const executorValue = 70000n
    const executorArgs = buildExecutorArgs(executorValue, relayer.address)
    const feeArgs = buildFeeArgs()

    const configuredRefund = `0x${"ab".repeat(32)}`
    await expect(depositor.setDestinationRefundAddress(configuredRefund))
      .to.emit(depositor, "DestinationRefundAddressUpdated")
      .withArgs(ethers.ZeroHash, configuredRefund)
    expect(await depositor.destinationRefundAddress()).to.equal(
      configuredRefund
    )

    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    await depositor
      .connect(relayer)
      .initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    await depositor
      .connect(relayer)
      .setExecutorParameters(executorArgs, feeArgs)

    const quote = await depositor.connect(relayer).quoteFinalizeDeposit()
    await depositor
      .connect(relayer)
      .finalizeDeposit(fixture.expectedDepositKey, { value: quote })

    expect(await nttManagerWithExecutor.lastRefundAddress()).to.equal(
      configuredRefund
    )
  })

  it("restricts setting the destination refund address to the owner", async () => {
    const [, nonOwner] = await ethers.getSigners()
    await expect(
      depositor
        .connect(nonOwner)
        .setDestinationRefundAddress(`0x${"cd".repeat(32)}`)
    ).to.be.revertedWith("Ownable: caller is not the owner")
  })
  describe("executor parameter management", () => {
    it("refreshes existing nonce for same user before expiry", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()

      await depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      const [, nonce1] = await depositor
        .connect(user)
        .areExecutorParametersSet()

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      )
        .to.emit(depositor, "ExecutorParametersRefreshed")
        .withArgs(
          user.address,
          nonce1,
          ethers.getBytes(executorArgs.signedQuote).length,
          executorArgs.value
        )

      const [, nonce2] = await depositor
        .connect(user)
        .areExecutorParametersSet()
      expect(nonce2).to.equal(nonce1)
    })

    it("mints new nonce for same user after expiry", async () => {
      const [owner, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()

      await depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)

      const expiry = await depositor.parameterExpirationTime()
      await helpers.time.increaseTime(Number(expiry + 1n))
      await ethers.provider.send("evm_mine", [])

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.emit(depositor, "ExecutorParametersSet")
    })

    it("rejects expired parameters for quoting and finalization", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()

      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
      await depositor
        .connect(user)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
      await bridge.sweepDeposit(fixture.expectedDepositKey)

      const tbtcAmount = await calculateTbtcAmount(
        bridge,
        fixture.expectedDepositKey
      )
      await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
      await depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)

      const expiry = await depositor.parameterExpirationTime()
      await helpers.time.increaseTime(Number(expiry + 1n))
      await ethers.provider.send("evm_mine", [])

      await expect(
        depositor.connect(user).quoteFinalizeDeposit()
      ).to.be.revertedWith("Executor parameters expired")
      expect((await depositor.connect(user).areExecutorParametersSet()).isSet)
        .to.be.false
      await expect(
        depositor.connect(user).finalizeDeposit(fixture.expectedDepositKey)
      ).to.be.revertedWith("Executor parameters expired")
    })

    it("isolates nonce state between different users", async () => {
      const [, user1, user2] = await ethers.getSigners()
      const executorArgs1 = buildExecutorArgs(70000n, user1.address)
      const executorArgs2 = buildExecutorArgs(80000n, user2.address)
      const feeArgs = buildFeeArgs()

      await depositor
        .connect(user1)
        .setExecutorParameters(executorArgs1, feeArgs)
      await depositor
        .connect(user2)
        .setExecutorParameters(executorArgs2, feeArgs)

      const [isSet1, nonce1] = await depositor
        .connect(user1)
        .areExecutorParametersSet()
      const [isSet2, nonce2] = await depositor
        .connect(user2)
        .areExecutorParametersSet()

      expect(isSet1).to.be.true
      expect(isSet2).to.be.true
      expect(nonce1).to.not.equal(nonce2)
      expect(await depositor.connect(user1).getStoredExecutorValue()).to.equal(
        executorArgs1.value
      )
      expect(await depositor.connect(user2).getStoredExecutorValue()).to.equal(
        executorArgs2.value
      )

      // Clearing one user's parameters must not disturb the other user's.
      await depositor.connect(user1).clearExecutorParameters()
      const [isSet1After] = await depositor
        .connect(user1)
        .areExecutorParametersSet()
      const [isSet2After] = await depositor
        .connect(user2)
        .areExecutorParametersSet()
      expect(isSet1After).to.be.false
      expect(isSet2After).to.be.true
    })

    it("clears own executor parameters", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()

      await depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      const [isSetBefore] = await depositor
        .connect(user)
        .areExecutorParametersSet()
      expect(isSetBefore).to.be.true

      await depositor.connect(user).clearExecutorParameters()
      const [isSetAfter] = await depositor
        .connect(user)
        .areExecutorParametersSet()
      expect(isSetAfter).to.be.false

      await expect(depositor.connect(user).clearExecutorParameters()).to.not.be
        .reverted
    })
  })

  describe("retrieveTokens", () => {
    it("allows owner to retrieve tokens", async () => {
      const [owner, , recipient] = await ethers.getSigners()
      await tbtcToken.mint(await depositor.getAddress(), 1000n)

      const initialBalance = await tbtcToken.balanceOf(recipient.address)
      await depositor
        .connect(owner)
        .retrieveTokens(await tbtcToken.getAddress(), recipient.address, 1000n)
      expect(await tbtcToken.balanceOf(recipient.address)).to.equal(
        initialBalance + 1000n
      )
    })

    it("reverts retrieveTokens for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        depositor
          .connect(nonOwner)
          .retrieveTokens(await tbtcToken.getAddress(), nonOwner.address, 1000n)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })
  })

  describe("NTT manager address setters", () => {
    it("updates underlying ntt manager", async () => {
      const [owner, , , newManager] = await ethers.getSigners()
      await expect(
        depositor.connect(owner).updateUnderlyingNttManager(newManager.address)
      )
        .to.emit(depositor, "UnderlyingNttManagerUpdated")
        .withArgs(await underlyingNttManager.getAddress(), newManager.address)

      expect(await depositor.underlyingNttManager()).to.equal(
        newManager.address
      )

      await expect(
        depositor.connect(owner).updateUnderlyingNttManager(ethers.ZeroAddress)
      ).to.be.revertedWith("NTT Manager address cannot be zero")
    })

    it("updates ntt manager with executor", async () => {
      const [owner, , , newManager] = await ethers.getSigners()
      await expect(
        depositor
          .connect(owner)
          .updateNttManagerWithExecutor(newManager.address)
      )
        .to.emit(depositor, "NttManagerWithExecutorUpdated")
        .withArgs(await nttManagerWithExecutor.getAddress(), newManager.address)

      expect(await depositor.nttManagerWithExecutor()).to.equal(
        newManager.address
      )

      await expect(
        depositor
          .connect(owner)
          .updateNttManagerWithExecutor(ethers.ZeroAddress)
      ).to.be.revertedWith("Address cannot be zero")
    })

    it("reverts setters for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        depositor.connect(nonOwner).updateUnderlyingNttManager(nonOwner.address)
      ).to.be.revertedWith("Ownable: caller is not the owner")
      await expect(
        depositor
          .connect(nonOwner)
          .updateNttManagerWithExecutor(nonOwner.address)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })
  })

  describe("setExecutorParameters input validation", () => {
    it("reverts if empty signed quote", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      executorArgs.signedQuote = "0x"
      const feeArgs = buildFeeArgs()

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.be.revertedWith(
        "Real signed quote from Wormhole Executor API is required"
      )
    })

    it("reverts if refund address mismatch", async () => {
      const [, user, other] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, other.address)
      const feeArgs = buildFeeArgs()

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.be.revertedWith("Executor refund address must be caller")
    })

    it("reverts if fee exceeds maximum", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()
      feeArgs.dbps = 10001 // Assuming MAX is 10000

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.be.revertedWith("Fee exceeds maximum")
    })

    it("reverts if fee does not equal default", async () => {
      const [, user] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()
      feeArgs.dbps += 1

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.be.revertedWith("Fee must equal the default platform fee")
    })

    it("reverts if the underlying NttManager cannot quote the destination", async () => {
      const [, user] = await ethers.getSigners()
      await underlyingNttManager.setSupportedChain(
        WORMHOLE_CHAIN_DESTINATION,
        false
      )
      const executorArgs = buildExecutorArgs(70000n, user.address)
      const feeArgs = buildFeeArgs()

      await expect(
        depositor.connect(user).setExecutorParameters(executorArgs, feeArgs)
      ).to.be.revertedWith("Chain not supported")
    })
  })

  describe("owner-only setter boundary/revert tests", () => {
    it("reverts on zero gas limit for setDefaultDestinationGasLimit", async () => {
      const [owner] = await ethers.getSigners()
      await expect(
        depositor.connect(owner).setDefaultDestinationGasLimit(0)
      ).to.be.revertedWith("Gas limit must be greater than zero")
    })

    it("reverts when fee exceeds max for setDefaultPlatformFeeDbps", async () => {
      const [owner] = await ethers.getSigners()
      await expect(
        depositor.connect(owner).setDefaultPlatformFeeDbps(10001)
      ).to.be.revertedWith("Fee exceeds maximum")
    })

    it("reverts on zero recipient for setDefaultPlatformFeeRecipient", async () => {
      const [owner, , platformFeeRecipient] = await ethers.getSigners()
      // A non-zero fee requires a recipient to already be set, so set the
      // recipient first, then the fee, to reach the state under test.
      await depositor
        .connect(owner)
        .setDefaultPlatformFeeRecipient(platformFeeRecipient.address)
      await depositor.connect(owner).setDefaultPlatformFeeDbps(100)

      await expect(
        depositor
          .connect(owner)
          .setDefaultPlatformFeeRecipient(ethers.ZeroAddress)
      ).to.be.revertedWith(
        "Recipient address cannot be zero when platform fee is set"
      )
    })

    it("reverts on zero gas limit for setDefaultParameters", async () => {
      const [owner, , platformFeeRecipient] = await ethers.getSigners()
      await expect(
        depositor
          .connect(owner)
          .setDefaultParameters(0, 0, platformFeeRecipient.address)
      ).to.be.revertedWith("Gas limit must be greater than zero")
    })

    it("reverts when fee exceeds max for setDefaultParameters", async () => {
      const [owner, , platformFeeRecipient] = await ethers.getSigners()
      await expect(
        depositor
          .connect(owner)
          .setDefaultParameters(800000, 10001, platformFeeRecipient.address)
      ).to.be.revertedWith("Platform fee exceeds maximum")
    })

    it("reverts on zero recipient with nonzero fee for setDefaultParameters", async () => {
      const [owner] = await ethers.getSigners()
      await expect(
        depositor
          .connect(owner)
          .setDefaultParameters(800000, 100, ethers.ZeroAddress)
      ).to.be.revertedWith(
        "Platform fee recipient cannot be zero when platform fee is set"
      )
    })
  })

  describe("setDestinationChainId", () => {
    it("reverts for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        depositor
          .connect(nonOwner)
          .setDestinationChainId(UPDATED_WORMHOLE_CHAIN_DESTINATION)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })

    it("reverts for a zero chain id", async () => {
      await expect(depositor.setDestinationChainId(0)).to.be.revertedWith(
        "Chain ID cannot be zero"
      )
    })

    it("retargets the fixed destination chain before any deposit exists", async () => {
      await expect(
        depositor.setDestinationChainId(UPDATED_WORMHOLE_CHAIN_DESTINATION)
      )
        .to.emit(depositor, "DestinationChainUpdated")
        .withArgs(
          WORMHOLE_CHAIN_DESTINATION,
          UPDATED_WORMHOLE_CHAIN_DESTINATION
        )

      expect(await depositor.destinationChainId()).to.equal(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
    })

    it("keeps the destination locked after an open deposit", async () => {
      const [, relayer] = await ethers.getSigners()

      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
      await depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )

      await expect(
        depositor.setDestinationChainId(UPDATED_WORMHOLE_CHAIN_DESTINATION)
      ).to.be.revertedWith("Destination chain confirmed")
    })
  })

  describe("executor finalize path revalidation", () => {
    it("reverts finalization when the destination chain was retargeted after staging", async () => {
      const [, relayer] = await ethers.getSigners()
      const executorValue = 70000n
      const executorArgs = buildExecutorArgs(executorValue, relayer.address)
      const feeArgs = buildFeeArgs()

      await depositor
        .connect(relayer)
        .setExecutorParameters(executorArgs, feeArgs)

      const quote = await depositor.connect(relayer).quoteFinalizeDeposit()

      // Retarget the destination before confirming it for public deposits.
      await depositor.setDestinationChainId(UPDATED_WORMHOLE_CHAIN_DESTINATION)

      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await depositor.confirmDestinationChain(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
      await depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
      await bridge.sweepDeposit(fixture.expectedDepositKey)

      const tbtcAmount = await calculateTbtcAmount(
        bridge,
        fixture.expectedDepositKey
      )
      await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)

      await expect(
        depositor.connect(relayer).quoteFinalizeDeposit()
      ).to.be.revertedWith(
        "Executor parameters bound to a different destination chain"
      )
      await expect(
        depositor
          .connect(relayer)
          .finalizeDeposit(fixture.expectedDepositKey, { value: quote })
      ).to.be.revertedWith(
        "Executor parameters bound to a different destination chain"
      )
    })

    it("requires re-staging after a change to the platform fee rate or recipient", async () => {
      const [owner, relayer, platformFeeRecipient] = await ethers.getSigners()
      const executorArgs = buildExecutorArgs(70000n, relayer.address)
      const feeArgs = buildFeeArgs()

      await depositor
        .connect(relayer)
        .setExecutorParameters(executorArgs, feeArgs)
      const quote = await depositor.connect(relayer).quoteFinalizeDeposit()

      // A recipient-only change invalidates the stage even at the same rate.
      await depositor
        .connect(owner)
        .setDefaultPlatformFeeRecipient(platformFeeRecipient.address)
      await expect(
        depositor.connect(relayer).quoteFinalizeDeposit()
      ).to.be.revertedWith("Fee no longer matches current default")
      await depositor
        .connect(relayer)
        .setExecutorParameters(executorArgs, feeArgs)
      expect(await depositor.connect(relayer).quoteFinalizeDeposit()).to.equal(
        quote
      )

      // A rate-only change requires fresh terms as well.
      await depositor.connect(owner).setDefaultPlatformFeeDbps(100)

      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
      await depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )
      await bridge.sweepDeposit(fixture.expectedDepositKey)

      const tbtcAmount = await calculateTbtcAmount(
        bridge,
        fixture.expectedDepositKey
      )
      await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)

      await expect(
        depositor.connect(relayer).quoteFinalizeDeposit()
      ).to.be.revertedWith("Fee no longer matches current default")
      expect(
        (await depositor.connect(relayer).areExecutorParametersSet()).isSet
      ).to.be.false
      expect(
        (await depositor.getUserWorkflowStatus(relayer.address))
          .hasActiveWorkflow
      ).to.be.false
      expect(
        (await depositor.getUserWorkflowInfo(relayer.address)).timeRemaining
      ).to.equal(0)
      expect(await depositor.canUserStartNewWorkflow(relayer.address)).to.be
        .true
      await expect(
        depositor
          .connect(relayer)
          .finalizeDeposit(fixture.expectedDepositKey, { value: quote })
      ).to.be.revertedWith("Fee no longer matches current default")

      await expect(
        depositor
          .connect(relayer)
          .setExecutorParameters(executorArgs, { ...feeArgs, dbps: 100 })
      ).to.emit(depositor, "ExecutorParametersRefreshed")
      const refreshed = await depositor.connect(relayer).quoteFinalizeDeposit()
      await depositor
        .connect(relayer)
        .finalizeDeposit(fixture.expectedDepositKey, { value: refreshed })
      expect(await nttManagerWithExecutor.lastFeeDbps()).to.equal(100)
      expect(await nttManagerWithExecutor.lastFeePayee()).to.equal(
        platformFeeRecipient.address
      )
    })
  })

  describe("Deposit Finalization & Checks-Effects-Interactions Security", () => {
    // Reentrancy attack surface: the mock executor manager refunds payment
    // above the NTT delivery price via a raw ETH transfer mid-
    // `finalizeDeposit`. These tests confirm that refund cannot be used to
    // re-enter `finalizeDeposit` and either double-finalize the same deposit
    // or replay staged executor parameters against a second one.
    beforeEach(async () => {
      await depositor.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    })

    const decodeRevertReason = (data: string): string => {
      if (!data || data.length < 138) return ""
      const reasonData = `0x${data.slice(10)}`
      return ethers.AbiCoder.defaultAbiCoder().decode(["string"], reasonData)[0]
    }

    const signedQuote = `0x${"1".repeat(128)}`
    const instructions = `0x${"2".repeat(64)}`
    const executorValue = ethers.parseEther("0.01")

    // The depositor computes the real deposit key on-chain as
    // `keccak256(hash256(fundingTx) | fundingOutputIndex)` (see
    // `AbstractBTCDepositor._calculateDepositKey`); the mock bridge's
    // `setNextDepositKey` must be primed with that same value so
    // `bridge.deposits(depositKey)` resolves for `_finalizeDeposit`. These
    // are precomputed for `fixture.fundingTx` at fundingOutputIndex 1 and 2
    // (index 0 is already used by `fixture.expectedDepositKey` elsewhere in
    // this file), keeping each deposit key here distinct from that one.
    const DEPOSIT_KEY_OUTPUT_INDEX_1 =
      "0x2edac88e52814978b282061d3d3fccb845ca402ead8ab9009be8ef8fe34f8e6f"
    const DEPOSIT_KEY_OUTPUT_INDEX_2 =
      "0x4d2c8826c99ea50c88057cd4e783bcf22f29f2dab1e7f5259c43e5a8d6302315"

    const deployMaliciousReceiver = async () => {
      const MaliciousFactory = await ethers.getContractFactory(
        "MaliciousReentrantRefundReceiver"
      )
      const maliciousReceiver = (await MaliciousFactory.deploy(
        await depositor.getAddress()
      )) as MaliciousReentrantRefundReceiver
      await maliciousReceiver.waitForDeployment()
      return maliciousReceiver
    }

    const quoteNttDeliveryPrice = async () => {
      const [, nttDeliveryPrice] =
        await underlyingNttManager.quoteDeliveryPrice(
          WORMHOLE_CHAIN_DESTINATION,
          SKIP_RELAYER_TRANSCEIVER_INSTRUCTIONS
        )
      return nttDeliveryPrice
    }

    const quoteRequiredPayment = async () =>
      (await quoteNttDeliveryPrice()) + executorValue

    // A delivery price drop after staging leaves an excess that the shim
    // refunds to the staging caller.
    const lowerNttDeliveryPrice = () =>
      underlyingNttManager.setChainSpecificPrice(WORMHOLE_CHAIN_DESTINATION, 0)

    const initializeAndFundDeposit = async (
      fundingOutputIndex: number,
      depositKey: string,
      recipient = destinationChainDepositOwner
    ) => {
      const [, relayer] = await ethers.getSigners()
      await bridge.setNextDepositKey(depositKey)
      await depositor
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          { ...fixture.reveal, fundingOutputIndex },
          recipient
        )
      await bridge.sweepDeposit(depositKey)
      const tbtcAmount = await calculateTbtcAmount(bridge, depositKey)
      await tbtcToken.mint(await depositor.getAddress(), tbtcAmount)
    }

    it("should prevent reentrancy during ETH refund step when attacking same deposit", async () => {
      const maliciousReceiver = await deployMaliciousReceiver()
      const depositKey = DEPOSIT_KEY_OUTPUT_INDEX_1

      await maliciousReceiver.stageExecutorParameters(
        executorValue,
        signedQuote,
        instructions
      )
      const stagedNttDeliveryPrice = await quoteNttDeliveryPrice()
      const requiredPayment = await quoteRequiredPayment()
      await initializeAndFundDeposit(1, depositKey)
      await lowerNttDeliveryPrice()
      const priceDrop = stagedNttDeliveryPrice - (await quoteNttDeliveryPrice())
      const balanceBefore = await ethers.provider.getBalance(
        await maliciousReceiver.getAddress()
      )

      // Configure the malicious receiver to re-enter finalizeDeposit on the
      // same depositKey during the refund it receives mid-finalization.
      await maliciousReceiver.setAttackConfig(depositKey, 0, false)

      await maliciousReceiver.finalize(depositKey, {
        value: requiredPayment,
        gasLimit: 2_000_000,
      })

      expect(await maliciousReceiver.attackAttempted()).to.be.true
      expect(await maliciousReceiver.attackSucceeded()).to.be.false
      const revertReason = decodeRevertReason(
        await maliciousReceiver.lastRevertData()
      )
      expect(revertReason).to.equal("Wrong deposit state")
      // The shim charges the current NTT quote and refunds only the rest.
      expect(
        await ethers.provider.getBalance(await maliciousReceiver.getAddress())
      ).to.equal(balanceBefore + priceDrop)
    })

    it("should prevent reentrancy parameter reuse during ETH refund step on second deposit", async () => {
      const maliciousReceiver = await deployMaliciousReceiver()
      const depositKey1 = DEPOSIT_KEY_OUTPUT_INDEX_1
      const depositKey2 = DEPOSIT_KEY_OUTPUT_INDEX_2

      await maliciousReceiver.stageExecutorParameters(
        executorValue,
        signedQuote,
        instructions
      )
      const requiredPayment = await quoteRequiredPayment()
      await initializeAndFundDeposit(1, depositKey1)
      await initializeAndFundDeposit(2, depositKey2)
      await lowerNttDeliveryPrice()

      // Configure the malicious receiver to attempt finalizing depositKey2
      // during depositKey1's refund, replaying the same staged parameters.
      await maliciousReceiver.setAttackConfig(depositKey2, 0, false)

      await maliciousReceiver.finalize(depositKey1, {
        value: requiredPayment,
        gasLimit: 2_000_000,
      })

      // Blocked because the staged parameters are deleted before the
      // external call that triggers the refund (checks-effects-interactions).
      expect(await maliciousReceiver.attackAttempted()).to.be.true
      expect(await maliciousReceiver.attackSucceeded()).to.be.false
      const revertReason = decodeRevertReason(
        await maliciousReceiver.lastRevertData()
      )
      expect(revertReason).to.equal("Executor parameters not set")
    })

    it("should revert top-level finalizeDeposit when reentrant call bubbles up revert on refund", async () => {
      const maliciousReceiver = await deployMaliciousReceiver()
      const depositKey = DEPOSIT_KEY_OUTPUT_INDEX_1

      await maliciousReceiver.stageExecutorParameters(
        executorValue,
        signedQuote,
        instructions
      )
      const requiredPayment = await quoteRequiredPayment()
      await initializeAndFundDeposit(1, depositKey)
      await lowerNttDeliveryPrice()

      // bubbleUp = true: the reentrant attempt's failure is re-thrown from
      // `receive`, so the mock manager's refund call fails.
      await maliciousReceiver.setAttackConfig(depositKey, 0, true)

      await expect(
        maliciousReceiver.finalize(depositKey, {
          value: requiredPayment,
          gasLimit: 2_000_000,
        })
      ).to.be.revertedWith("Refund failed")
    })

    context("when the finalizer is reimbursed", () => {
      // Large next to the gas cost of a finalization, so the pool payout
      // shows whether the refunded price drop was reimbursed as well.
      const stagedChainPrice = ethers.parseEther("0.5")
      const gasPrice = ethers.parseUnits("1", "gwei")
      const gasLimit = 2_000_000

      let reimbursementPool: ReimbursementPool

      beforeEach(async () => {
        const [owner, relayer] = await ethers.getSigners()

        await underlyingNttManager.setChainSpecificPrice(
          WORMHOLE_CHAIN_DESTINATION,
          stagedChainPrice
        )
        // Relaying is enabled on the route, so a quote with instructions
        // other than the transfer's would count a relayer delivery the shim
        // never spends, and the payouts below would include part of the
        // refunded drop.
        await underlyingNttManager.setRelayerFee(RELAYER_FEE)
        // Initialized before the pool is attached, so no deferred
        // initialization reimbursement adds to the payouts below.
        await initializeAndFundDeposit(1, DEPOSIT_KEY_OUTPUT_INDEX_1)
        await initializeAndFundDeposit(2, DEPOSIT_KEY_OUTPUT_INDEX_2)

        reimbursementPool = (await (
          await ethers.getContractFactory("ReimbursementPool")
        ).deploy(10000, gasPrice)) as ReimbursementPool
        await reimbursementPool.authorize(await depositor.getAddress())
        await owner.sendTransaction({
          to: await reimbursementPool.getAddress(),
          value: ethers.parseEther("2"),
        })
        await depositor.updateReimbursementPool(
          await reimbursementPool.getAddress()
        )
        await depositor.updateReimbursementAuthorization(relayer.address, true)
      })

      // Stages the relayer's executor parameters and returns the payment
      // its finalization must attach.
      const stageExecutorParameters = async () => {
        const [, relayer] = await ethers.getSigners()
        await depositor
          .connect(relayer)
          .setExecutorParameters(
            buildExecutorArgs(executorValue, relayer.address),
            buildFeeArgs()
          )
        return depositor.connect(relayer).quoteFinalizeDeposit()
      }

      // Finalizes as the relayer and returns what the pool paid it.
      const finalizeAndMeasurePayout = async (
        depositKey: string,
        payment: bigint
      ) => {
        const [, relayer] = await ethers.getSigners()
        const poolBalanceBefore = await ethers.provider.getBalance(
          await reimbursementPool.getAddress()
        )
        await depositor
          .connect(relayer)
          .finalizeDeposit(depositKey, { value: payment, gasPrice, gasLimit })
        return (
          poolBalanceBefore -
          (await ethers.provider.getBalance(
            await reimbursementPool.getAddress()
          ))
        )
      }

      // The most the pool can add for gas: everything the transaction may
      // burn plus the depositor's finalization gas offset.
      const gasCostBound = async () =>
        (BigInt(gasLimit) + (await depositor.finalizeDepositGasOffset())) *
        gasPrice

      it("reimburses only the net delivery payment after a price drop", async () => {
        const stagedPayment = await stageExecutorParameters()
        await lowerNttDeliveryPrice()
        const netPayment = await quoteRequiredPayment()

        const payout = await finalizeAndMeasurePayout(
          DEPOSIT_KEY_OUTPUT_INDEX_1,
          stagedPayment
        )

        expect(payout).to.be.gte(netPayment)
        expect(payout).to.be.lt(stagedPayment)
        expect(payout - netPayment).to.be.lte(await gasCostBound())
      })

      it("reimburses the full payment when the price holds", async () => {
        const stagedPayment = await stageExecutorParameters()

        const payout = await finalizeAndMeasurePayout(
          DEPOSIT_KEY_OUTPUT_INDEX_1,
          stagedPayment
        )

        expect(payout).to.be.gte(stagedPayment)
        expect(payout - stagedPayment).to.be.lte(await gasCostBound())
      })

      it("reimburses a finalization re-entered from the shim's refund only for its own payment", async () => {
        const maliciousReceiver = await deployMaliciousReceiver()
        await depositor.updateReimbursementAuthorization(
          await maliciousReceiver.getAddress(),
          true
        )
        await maliciousReceiver.stageExecutorParameters(
          executorValue,
          signedQuote,
          instructions
        )
        const stagedPayment = await quoteRequiredPayment()
        await lowerNttDeliveryPrice()
        const netPayment = await quoteRequiredPayment()
        // The refund of the first finalization's excess re-stages and
        // finalizes the second deposit at the lowered price, which leaves
        // no excess, before the first finalization is reimbursed.
        await maliciousReceiver.setAttackConfig(
          DEPOSIT_KEY_OUTPUT_INDEX_2,
          netPayment,
          false
        )
        await maliciousReceiver.setRestageBeforeAttack(true)
        const poolBalanceBefore = await ethers.provider.getBalance(
          await reimbursementPool.getAddress()
        )

        await maliciousReceiver.finalize(DEPOSIT_KEY_OUTPUT_INDEX_1, {
          value: stagedPayment,
          gasPrice,
          gasLimit,
        })

        const payout =
          poolBalanceBefore -
          (await ethers.provider.getBalance(
            await reimbursementPool.getAddress()
          ))
        expect(await maliciousReceiver.attackSucceeded()).to.be.true
        expect(payout).to.be.gte(netPayment * 2n)
        expect(payout).to.be.lt(stagedPayment)
        expect(payout - netPayment * 2n).to.be.lte((await gasCostBound()) * 2n)
      })

      it("does not carry a price drop over to the next finalization", async () => {
        const droppedPayment = await stageExecutorParameters()
        await lowerNttDeliveryPrice()
        await finalizeAndMeasurePayout(
          DEPOSIT_KEY_OUTPUT_INDEX_1,
          droppedPayment
        )
        const stagedPayment = await stageExecutorParameters()

        const payout = await finalizeAndMeasurePayout(
          DEPOSIT_KEY_OUTPUT_INDEX_2,
          stagedPayment
        )

        expect(payout).to.be.gte(stagedPayment)
        expect(payout - stagedPayment).to.be.lte(await gasCostBound())
      })
    })
  })
})

function buildExecutorArgs(value: bigint, refundAddress = ethers.ZeroAddress) {
  return {
    value,
    refundAddress,
    signedQuote: `0x${"11".repeat(32)}`,
    instructions: "0x",
  }
}

function buildFeeArgs() {
  return {
    dbps: 0,
    payee: ethers.ZeroAddress,
  }
}

async function calculateTbtcAmount(
  bridge: MockTBTCBridgeWithSweep,
  depositKey: string
) {
  const deposit = await bridge.deposits(depositKey)
  const [, , depositTxMaxFee] = await bridge.depositParameters()

  return (
    (deposit.amount - deposit.treasuryFee - depositTxMaxFee) *
    TBTC_SATOSHI_MULTIPLIER
  )
}

async function setLegacyDefaultSupportedChain(
  contractAddress: string,
  chainId: number
) {
  await ethers.provider.send("hardhat_setStorageAt", [
    contractAddress,
    ethers.toQuantity(LEGACY_DEFAULT_SUPPORTED_CHAIN_SLOT),
    ethers.zeroPadValue(ethers.toBeHex(chainId), 32),
  ])
}

async function clearDestinationChainIdSlot(
  contractAddress: string,
  currentDestinationChainId: number
) {
  const destinationChainIdSlot = await findStorageSlot(
    contractAddress,
    ethers.zeroPadValue(ethers.toBeHex(currentDestinationChainId), 32)
  )

  await ethers.provider.send("hardhat_setStorageAt", [
    contractAddress,
    destinationChainIdSlot,
    ethers.ZeroHash,
  ])
}

async function findStorageSlot(contractAddress: string, expectedValue: string) {
  const storageSlots = await Promise.all(
    Array.from({ length: 300 }, async (_, slot) => {
      const slotKey = ethers.toQuantity(slot)
      const value = await ethers.provider.getStorage(contractAddress, slotKey)

      return { slotKey, value }
    })
  )

  const matchingSlot = storageSlots.find(
    ({ value }) => value.toLowerCase() === expectedValue.toLowerCase()
  )

  if (matchingSlot) {
    return matchingSlot.slotKey
  }

  throw new Error(`Storage slot not found for value ${expectedValue}`)
}
