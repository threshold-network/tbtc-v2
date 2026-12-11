import { ethers, helpers } from "hardhat"
import { expect } from "chai"
import type {
  L1BTCDepositorNtt,
  MockNttManager,
  MockTBTCBridgeWithSweep,
  MockTBTCVault,
  TestERC20,
  TestL1BTCDepositorNtt,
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
// Slot of `defaultSupportedChain` in the implementation before the
// fixed-destination upgrade. The destination chain reuses it, so an upgraded
// proxy starts out with the old default chain as its destination.
const LEGACY_DEFAULT_SUPPORTED_CHAIN_SLOT = 208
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

describe("L1BTCDepositorNtt fixed destination", () => {
  let bridge: MockTBTCBridgeWithSweep
  let tbtcToken: TestERC20
  let tbtcVault: MockTBTCVault
  let nttManager: MockNttManager
  let l1BtcDepositorNtt: L1BTCDepositorNtt
  let l1BtcDepositorNttHarness: TestL1BTCDepositorNtt
  let fixture: ReturnType<typeof loadFixture>
  let deployDepositorProxy: (
    bridgeAddress: string,
    destinationChain: number
  ) => Promise<L1BTCDepositorNtt>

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
    await tbtcVault.setTbtcToken(tbtcToken.target)
    await tbtcVault.setOptimisticMintingFeeDivisor(0)
    await tbtcVault.setBridge(bridge.target)

    const MockNttManager = await ethers.getContractFactory("MockNttManager")
    nttManager = (await MockNttManager.deploy()) as MockNttManager

    fixture = loadFixture(await tbtcVault.getAddress())

    const TestL1BTCDepositorNtt = await ethers.getContractFactory(
      "TestL1BTCDepositorNtt"
    )
    const implementation = await TestL1BTCDepositorNtt.deploy()

    const ProxyFactory = await ethers.getContractFactory("ERC1967Proxy")
    const L1BTCDepositorNtt =
      await ethers.getContractFactory("L1BTCDepositorNtt")
    deployDepositorProxy = async (bridgeAddress, destinationChain) => {
      const initData = implementation.interface.encodeFunctionData(
        "initialize",
        [bridgeAddress, tbtcVault.target, nttManager.target, destinationChain]
      )
      const proxy = await ProxyFactory.deploy(implementation.target, initData)
      return L1BTCDepositorNtt.attach(proxy.target) as L1BTCDepositorNtt
    }

    l1BtcDepositorNtt = await deployDepositorProxy(
      await bridge.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )
    l1BtcDepositorNttHarness = TestL1BTCDepositorNtt.attach(
      l1BtcDepositorNtt.target
    ) as TestL1BTCDepositorNtt
  })

  beforeEach(async () => {
    await createSnapshot()
  })

  afterEach(async () => {
    await restoreSnapshot()
  })

  it("verifies owner", async () => {
    const [owner] = await ethers.getSigners()
    expect(await l1BtcDepositorNtt.owner()).to.equal(owner.address)
  })
  it("initializes the fixed destination chain", async () => {
    expect(await l1BtcDepositorNtt.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await l1BtcDepositorNtt.nttManager()).to.equal(nttManager.target)
  })

  it("quotes the configured destination chain with encoded instructions", async () => {
    // The mock, like the deployed NttManager, rejects empty instructions.
    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    const expectedQuote =
      (await nttManager.MOCK_DELIVERY_PRICE()) +
      (await nttManager.chainSpecificPrices(WORMHOLE_CHAIN_DESTINATION))

    expect(quote).to.equal(expectedQuote)
  })

  it("restricts the V2 migration to the owner", async () => {
    const [, nonOwner] = await ethers.getSigners()

    await expect(
      l1BtcDepositorNtt
        .connect(nonOwner)
        .initializeV2DestinationChain(UPDATED_WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Ownable: caller is not the owner")
  })

  it("does not retarget the destination chain once a deposit is initialized", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await l1BtcDepositorNtt.initializeDeposit(
      fixture.fundingTx,
      fixture.reveal,
      destinationChainDepositOwner
    )

    await expect(
      l1BtcDepositorNtt.initializeV2DestinationChain(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
    ).to.be.revertedWith("Destination chain confirmed")

    expect(await l1BtcDepositorNtt.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
  })

  it("keeps the correction window open until the owner confirms the destination", async () => {
    const [, relayer] = await ethers.getSigners()
    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    const reveal = () =>
      l1BtcDepositorNtt
        .connect(relayer)
        .initializeDeposit(
          fixture.fundingTx,
          fixture.reveal,
          destinationChainDepositOwner
        )

    await expect(reveal()).to.be.revertedWith("Destination unconfirmed")
    expect(await bridge.wasInitializeDepositCalled()).to.be.false
    await expect(
      l1BtcDepositorNtt
        .connect(relayer)
        .confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Ownable: caller is not the owner")

    await l1BtcDepositorNtt.initializeV2DestinationChain(
      UPDATED_WORMHOLE_CHAIN_DESTINATION
    )
    await expect(
      l1BtcDepositorNtt.confirmDestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Unexpected destination")
    await expect(reveal()).to.be.revertedWith("Destination unconfirmed")
    await expect(
      l1BtcDepositorNtt.confirmDestinationChain(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
    )
      .to.emit(l1BtcDepositorNtt, "DestinationChainConfirmed")
      .withArgs(UPDATED_WORMHOLE_CHAIN_DESTINATION)

    expect(await l1BtcDepositorNtt.destinationChainLocked()).to.be.true
    await expect(
      l1BtcDepositorNtt.setDestinationChainId(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Destination chain confirmed")
    await reveal()
    expect(
      await l1BtcDepositorNtt.fixedDestinationDeposits(
        fixture.expectedDepositKey
      )
    ).to.be.true
  })

  it("repairs the inherited destination and Bridge of an upgraded proxy", async () => {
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
      upgraded.initializeDeposit(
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
      .withArgs(codelessBridge, bridge.target)

    expect(await upgraded.destinationChainId()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await upgraded.bridge()).to.equal(bridge.target)

    await upgraded.initializeDeposit(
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
      l1BtcDepositorNtt.initializeV2DestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Vault Bridge not set")
  })

  it("backfills an unset fixed destination chain once during upgrade", async () => {
    await clearDestinationChainIdSlot(
      await l1BtcDepositorNtt.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await l1BtcDepositorNtt.destinationChainId()).to.equal(0)

    await expect(
      l1BtcDepositorNtt.initializeV2DestinationChain(0)
    ).to.be.revertedWith("Chain ID cannot be zero")

    await expect(
      l1BtcDepositorNtt.initializeV2DestinationChain(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
    )
      .to.emit(l1BtcDepositorNtt, "DestinationChainUpdated")
      .withArgs(0, UPDATED_WORMHOLE_CHAIN_DESTINATION)

    expect(await l1BtcDepositorNtt.destinationChainId()).to.equal(
      UPDATED_WORMHOLE_CHAIN_DESTINATION
    )

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    const expectedQuote =
      (await nttManager.MOCK_DELIVERY_PRICE()) +
      (await nttManager.chainSpecificPrices(UPDATED_WORMHOLE_CHAIN_DESTINATION))
    expect(quote).to.equal(expectedQuote)

    await expect(
      l1BtcDepositorNtt.initializeV2DestinationChain(WORMHOLE_CHAIN_DESTINATION)
    ).to.be.revertedWith("Initializable: contract is already initialized")
  })

  it("requires a destination chain before initializing deposits", async () => {
    await clearDestinationChainIdSlot(
      await l1BtcDepositorNtt.getAddress(),
      WORMHOLE_CHAIN_DESTINATION
    )

    await expect(
      l1BtcDepositorNtt.initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
    ).to.be.revertedWith("Destination chain not configured")
  })

  it("passes the EVM deposit owner to NTT unchanged", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNtt.initializeDeposit(
      fixture.fundingTx,
      fixture.reveal,
      destinationChainDepositOwner
    )
    expect(
      await l1BtcDepositorNtt.fixedDestinationDeposits(
        fixture.expectedDepositKey
      )
    ).to.equal(true)
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const deposit = await bridge.deposits(fixture.expectedDepositKey)
    const [, , depositTxMaxFee] = await bridge.depositParameters()
    const tbtcAmount =
      (deposit.amount - deposit.treasuryFee - depositTxMaxFee) *
      TBTC_SATOSHI_MULTIPLIER

    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })
    )
      .to.emit(nttManager, "MockTransferExecuted")
      .withArgs(
        1,
        WORMHOLE_CHAIN_DESTINATION,
        destinationChainDepositOwner,
        tbtcAmount,
        quote
      )

    expect(await nttManager.lastAmount()).to.equal(tbtcAmount)
    expect(await nttManager.lastRecipientChain()).to.equal(
      WORMHOLE_CHAIN_DESTINATION
    )
    expect(await nttManager.lastRecipient()).to.equal(
      destinationChainDepositOwner
    )
  })

  context("when the route enables relaying by the Wormhole transceiver", () => {
    // Without the executor, the transceiver's own relaying delivers the
    // transfer, so the quote and the transfer keep the empty instructions.
    beforeEach(async () => {
      await nttManager.setRelayerFee(RELAYER_FEE)
    })

    it("quotes the relayer delivery", async () => {
      expect(await l1BtcDepositorNtt.quoteFinalizeDeposit()).to.equal(
        (await nttManager.MOCK_DELIVERY_PRICE()) +
          (await nttManager.chainSpecificPrices(WORMHOLE_CHAIN_DESTINATION)) +
          RELAYER_FEE
      )
    })

    it("transfers with empty instructions", async () => {
      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await l1BtcDepositorNtt.initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )
      await bridge.sweepDeposit(fixture.expectedDepositKey)
      await tbtcToken.mint(
        l1BtcDepositorNtt.target,
        await calculateTbtcAmount(bridge, fixture.expectedDepositKey)
      )

      await l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: await l1BtcDepositorNtt.quoteFinalizeDeposit(),
      })

      // An empty list is encoded as its one-byte count, zero.
      expect(await nttManager.lastEncodedInstructions()).to.equal("0x00")
    })
  })

  it("bridges whole satoshis after deducting a fractional optimistic minting fee", async () => {
    const feeDivisor = 3000n
    await tbtcVault.setOptimisticMintingFeeDivisor(feeDivisor)
    await bridge.setNextDepositKey(fixture.expectedDepositKey)
    await l1BtcDepositorNtt.initializeDeposit(
      fixture.fundingTx,
      fixture.reveal,
      destinationChainDepositOwner
    )
    const deposit = await bridge.deposits(fixture.expectedDepositKey)
    const amountAfterTreasury =
      (deposit.amount - deposit.treasuryFee) * TBTC_SATOSHI_MULTIPLIER
    await tbtcVault.setDepositInfo(
      fixture.expectedDepositKey,
      l1BtcDepositorNtt.target,
      amountAfterTreasury
    )
    const minted = amountAfterTreasury - amountAfterTreasury / feeDivisor
    await tbtcToken.mint(l1BtcDepositorNtt.target, minted)

    const [, , txMaxFeeSat] = await bridge.depositParameters()
    const amountAfterFees = minted - txMaxFeeSat * TBTC_SATOSHI_MULTIPLIER
    const dust = amountAfterFees % TBTC_SATOSHI_MULTIPLIER
    expect(dust).to.be.gt(0)
    const transferable = amountAfterFees - dust
    await l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
      value: await l1BtcDepositorNtt.quoteFinalizeDeposit(),
    })
    expect(await nttManager.lastAmount()).to.equal(transferable)
    expect(
      await tbtcToken.allowance(l1BtcDepositorNtt.target, nttManager.target)
    ).to.equal(transferable)
  })

  it("rejects a deposit owner an EVM destination cannot receive", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await expect(
      l1BtcDepositorNtt.initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        chainLikePrefixedDestinationChainDepositOwner
      )
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("rejects a deposit owner with bit 160 set", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await expect(
      l1BtcDepositorNtt.initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        bit160DestinationChainDepositOwner
      )
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("accepts a full 32-byte deposit owner for a Solana destination", async () => {
    await l1BtcDepositorNtt.setDestinationChainId(SOLANA_WORMHOLE_CHAIN_ID)
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNtt.initializeDeposit(
      fixture.fundingTx,
      fixture.reveal,
      chainLikePrefixedDestinationChainDepositOwner
    )

    expect(
      await l1BtcDepositorNtt.fixedDestinationDeposits(
        fixture.expectedDepositKey
      )
    ).to.equal(true)
  })

  it("passes a full 32-byte deposit owner to a non-EVM destination without masking", async () => {
    await nttManager.setSupportedChain(SUI_WORMHOLE_CHAIN_ID, true)
    await l1BtcDepositorNtt.setDestinationChainId(SUI_WORMHOLE_CHAIN_ID)
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNtt.initializeDeposit(
      fixture.fundingTx,
      fixture.reveal,
      chainLikePrefixedDestinationChainDepositOwner
    )
    expect(
      await l1BtcDepositorNtt.fixedDestinationDeposits(
        fixture.expectedDepositKey
      )
    ).to.equal(true)
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })
    )
      .to.emit(nttManager, "MockTransferExecuted")
      .withArgs(
        1,
        SUI_WORMHOLE_CHAIN_ID,
        chainLikePrefixedDestinationChainDepositOwner,
        tbtcAmount,
        quote
      )

    expect(await nttManager.lastRecipient()).to.equal(
      chainLikePrefixedDestinationChainDepositOwner
    )
  })

  it("decodes unmarked legacy packed recipients during upgrade finalization", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNttHarness.initializeLegacyDepositForTest(
      fixture.fundingTx,
      fixture.reveal,
      legacyPackedDestinationChainDepositOwner
    )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })
    )
      .to.emit(nttManager, "MockTransferExecuted")
      .withArgs(
        1,
        WORMHOLE_CHAIN_DESTINATION,
        legacyDecodedDestinationChainDepositOwner,
        tbtcAmount,
        quote
      )

    expect(await nttManager.lastRecipient()).to.equal(
      legacyDecodedDestinationChainDepositOwner
    )
  })

  it("rejects unmarked legacy packed recipients for a different chain", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNttHarness.initializeLegacyDepositForTest(
      fixture.fundingTx,
      fixture.reveal,
      wrongChainLegacyDestinationChainDepositOwner
    )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })
    ).to.be.revertedWith("Legacy destination chain mismatch")
  })

  it("rejects unmarked legacy recipients an EVM destination cannot receive", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNttHarness.initializeLegacyDepositForTest(
      fixture.fundingTx,
      fixture.reveal,
      chainLikePrefixedDestinationChainDepositOwner
    )
    await bridge.sweepDeposit(fixture.expectedDepositKey)

    const tbtcAmount = await calculateTbtcAmount(
      bridge,
      fixture.expectedDepositKey
    )
    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote,
      })
    ).to.be.revertedWith("Recipient is not an EVM address")
  })

  it("reverts when payment exceeds the quoted NTT cost", async () => {
    await bridge.setNextDepositKey(fixture.expectedDepositKey)

    await l1BtcDepositorNtt.initializeDeposit(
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

    await tbtcToken.mint(l1BtcDepositorNtt.target, tbtcAmount)

    const quote = await l1BtcDepositorNtt.quoteFinalizeDeposit()
    await expect(
      l1BtcDepositorNtt.finalizeDeposit(fixture.expectedDepositKey, {
        value: quote + 1n,
      })
    ).to.be.revertedWith("Payment for Wormhole NTT has incorrect value")
  })

  describe("mock NttManager transceiver instructions", () => {
    // The deployed NttManager reads a one-byte instruction count before it
    // quotes or transfers; the depositor tests rely on the mock doing so.
    const transferWithInstructions = (encodedInstructions: string) =>
      nttManager["transfer(uint256,uint16,bytes32,bytes32,bool,bytes)"](
        1,
        WORMHOLE_CHAIN_DESTINATION,
        destinationChainDepositOwner,
        destinationChainDepositOwner,
        false,
        encodedInstructions
      )

    it("rejects empty instructions when quoting", async () => {
      await expect(
        nttManager.quoteDeliveryPrice(WORMHOLE_CHAIN_DESTINATION, "0x")
      )
        .to.be.revertedWithCustomError(nttManager, "LengthMismatch")
        .withArgs(0, 1)
    })

    it("quotes a zero instruction count", async () => {
      const [, totalPrice] = await nttManager.quoteDeliveryPrice(
        WORMHOLE_CHAIN_DESTINATION,
        "0x00"
      )

      expect(totalPrice).to.equal(
        (await nttManager.MOCK_DELIVERY_PRICE()) +
          (await nttManager.chainSpecificPrices(WORMHOLE_CHAIN_DESTINATION))
      )
    })

    it("rejects empty instructions when transferring", async () => {
      await expect(transferWithInstructions("0x"))
        .to.be.revertedWithCustomError(nttManager, "LengthMismatch")
        .withArgs(0, 1)
    })

    it("transfers with a zero instruction count", async () => {
      await transferWithInstructions("0x00")

      expect(await nttManager.lastEncodedInstructions()).to.equal("0x00")
    })

    const quote = (encodedInstructions: string) =>
      nttManager.quoteDeliveryPrice(
        WORMHOLE_CHAIN_DESTINATION,
        encodedInstructions
      )

    const quoteTotalPrice = async (encodedInstructions: string) => {
      const [, totalPrice] = await nttManager.quoteDeliveryPrice(
        WORMHOLE_CHAIN_DESTINATION,
        encodedInstructions
      )
      return totalPrice
    }

    it("rejects an instruction for an unregistered transceiver index", async () => {
      await expect(quote("0x01010101"))
        .to.be.revertedWithCustomError(nttManager, "InvalidInstructionIndex")
        .withArgs(1, 1)
    })

    it("rejects instructions whose indexes do not increase", async () => {
      await expect(quote("0x02000101000101"))
        .to.be.revertedWithCustomError(nttManager, "UnorderedInstructions")
        .withArgs(0, 0)
    })

    it("rejects bytes after the last instruction", async () => {
      await expect(quote("0x0100010100"))
        .to.be.revertedWithCustomError(nttManager, "LengthMismatch")
        .withArgs(5, 4)
    })

    it("rejects an instruction cut short of its payload", async () => {
      await expect(quote("0x010001"))
        .to.be.revertedWithCustomError(nttManager, "LengthMismatch")
        .withArgs(3, 4)
    })

    it("rejects a Wormhole transceiver payload that is not a bool", async () => {
      await expect(quote("0x01000102"))
        .to.be.revertedWithCustomError(nttManager, "InvalidBoolVal")
        .withArgs(2)
    })

    it("rejects a Wormhole transceiver payload longer than one byte", async () => {
      await expect(quote("0x0100020100"))
        .to.be.revertedWithCustomError(nttManager, "LengthMismatch")
        .withArgs(2, 1)
    })

    it("rejects an unregistered transceiver index when transferring", async () => {
      await expect(transferWithInstructions("0x01010101"))
        .to.be.revertedWithCustomError(nttManager, "InvalidInstructionIndex")
        .withArgs(1, 1)
    })

    context("when the route enables relaying", () => {
      beforeEach(async () => {
        await nttManager.setRelayerFee(RELAYER_FEE)
      })

      it("quotes the relayer delivery without an instruction", async () => {
        expect(await quoteTotalPrice("0x00")).to.equal(
          (await quoteTotalPrice("0x01000101")) + RELAYER_FEE
        )
      })

      it("quotes the relayer delivery for an empty Wormhole payload", async () => {
        expect(await quoteTotalPrice("0x010000")).to.equal(
          (await quoteTotalPrice("0x01000101")) + RELAYER_FEE
        )
      })

      it("quotes the relayer delivery when the Wormhole payload keeps it", async () => {
        expect(await quoteTotalPrice("0x01000100")).to.equal(
          (await quoteTotalPrice("0x01000101")) + RELAYER_FEE
        )
      })

      it("leaves the relayer delivery out when the Wormhole payload skips it", async () => {
        expect(await quoteTotalPrice("0x01000101")).to.equal(
          (await nttManager.MOCK_DELIVERY_PRICE()) +
            (await nttManager.chainSpecificPrices(WORMHOLE_CHAIN_DESTINATION))
        )
      })
    })
  })

  describe("retrieveTokens", () => {
    it("allows owner to retrieve tokens", async () => {
      const [owner, , recipient] = await ethers.getSigners()
      await tbtcToken.mint(l1BtcDepositorNtt.target, 1000n)

      const initialBalance = await tbtcToken.balanceOf(recipient.address)
      await l1BtcDepositorNtt
        .connect(owner)
        .retrieveTokens(tbtcToken.target, recipient.address, 1000n)
      expect(await tbtcToken.balanceOf(recipient.address)).to.equal(
        initialBalance + 1000n
      )
    })

    it("reverts retrieveTokens for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        l1BtcDepositorNtt
          .connect(nonOwner)
          .retrieveTokens(tbtcToken.target, nonOwner.address, 1000n)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })
  })

  describe("NTT manager address setter", () => {
    it("updates ntt manager", async () => {
      const [owner, , newManager] = await ethers.getSigners()
      await expect(
        l1BtcDepositorNtt.connect(owner).updateNttManager(newManager.address)
      )
        .to.emit(l1BtcDepositorNtt, "NttManagerUpdated")
        .withArgs(nttManager.target, newManager.address)

      expect(await l1BtcDepositorNtt.nttManager()).to.equal(newManager.address)

      await expect(
        l1BtcDepositorNtt.connect(owner).updateNttManager(ethers.ZeroAddress)
      ).to.be.revertedWith("NTT Manager address cannot be zero")
    })

    it("reverts setter for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        l1BtcDepositorNtt.connect(nonOwner).updateNttManager(nonOwner.address)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })
  })

  describe("setDestinationChainId", () => {
    it("reverts for non-owner", async () => {
      const [, , nonOwner] = await ethers.getSigners()
      await expect(
        l1BtcDepositorNtt
          .connect(nonOwner)
          .setDestinationChainId(UPDATED_WORMHOLE_CHAIN_DESTINATION)
      ).to.be.revertedWith("Ownable: caller is not the owner")
    })

    it("reverts for a zero chain id", async () => {
      await expect(
        l1BtcDepositorNtt.setDestinationChainId(0)
      ).to.be.revertedWith("Chain ID cannot be zero")
    })

    it("retargets the fixed destination chain before any deposit exists", async () => {
      await expect(
        l1BtcDepositorNtt.setDestinationChainId(
          UPDATED_WORMHOLE_CHAIN_DESTINATION
        )
      )
        .to.emit(l1BtcDepositorNtt, "DestinationChainUpdated")
        .withArgs(
          WORMHOLE_CHAIN_DESTINATION,
          UPDATED_WORMHOLE_CHAIN_DESTINATION
        )

      expect(await l1BtcDepositorNtt.destinationChainId()).to.equal(
        UPDATED_WORMHOLE_CHAIN_DESTINATION
      )
    })

    it("locks once the first deposit has been initialized", async () => {
      await bridge.setNextDepositKey(fixture.expectedDepositKey)
      await l1BtcDepositorNtt.initializeDeposit(
        fixture.fundingTx,
        fixture.reveal,
        destinationChainDepositOwner
      )

      await expect(
        l1BtcDepositorNtt.setDestinationChainId(
          UPDATED_WORMHOLE_CHAIN_DESTINATION
        )
      ).to.be.revertedWith("Destination chain confirmed")
    })
  })
})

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
    ethers.toBeHex(chainId, 32),
  ])
}

async function clearDestinationChainIdSlot(
  contractAddress: string,
  currentDestinationChainId: number
) {
  const destinationChainIdSlot = await findStorageSlot(
    contractAddress,
    ethers.toBeHex(currentDestinationChainId, 32)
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
