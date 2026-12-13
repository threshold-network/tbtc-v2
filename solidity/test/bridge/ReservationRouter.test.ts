import { artifacts, ethers, helpers, upgrades, waffle } from "hardhat"
import { expect } from "chai"
import type { SignerWithAddress } from "@nomiclabs/hardhat-ethers/signers"

import bridgeFixture from "../fixtures/bridge"
import reservationRouterStorageLayoutSnapshot from "../fixtures/reservation-router-storage-layout.snapshot.json"
import type { Bridge, BridgeStub, ReservationRouter } from "../../typechain"
import {
  getStorageLayout,
  getBridgeStorageLayout,
  canonicalLayout,
} from "../helpers/storage-layout"

const fullFormat = ethers.utils.FormatTypes.full

describe("ReservationRouter", () => {
  let thirdParty: SignerWithAddress
  let deployer: SignerWithAddress
  let bridge: Bridge & BridgeStub & ReservationRouter
  let deployBridge: (
    txProofDifficultyFactor: number,
    wireReservationRouter?: boolean
  ) => Promise<any>
  let routerAddress: string

  before(async () => {
    // eslint-disable-next-line @typescript-eslint/no-extra-semi
    ;({ thirdParty, deployer, bridge, deployBridge } = await waffle.loadFixture(
      bridgeFixture
    ))

    routerAddress = (await helpers.contracts.getContract("ReservationRouter"))
      .address
  })

  describe("EIP-170 deployment size", () => {
    // The local network allows oversized test stubs. Check the actual
    // deployment artifacts, each compiled with its own optimizer settings.
    const contracts = ["Bridge", "ReservationRouter", "Reservation"]
    contracts.forEach((name) => {
      it(`keeps ${name} within the deployed bytecode limit`, async () => {
        const { deployedBytecode } = await artifacts.readArtifact(name)
        // Link placeholders have the same width as their final addresses.
        const size = (deployedBytecode.length - 2) / 2
        expect(size).to.be.at.most(24576)
      })
    })
  })

  describe("storage layout parity", () => {
    it("should give the router the exact storage layout of the Bridge", async () => {
      const bridgeLayout = await getBridgeStorageLayout()
      const routerLayout = await getStorageLayout(
        "contracts/bridge/ReservationRouter.sol",
        "ReservationRouter"
      )

      // Every storage variable reachable by router code must live at the
      // same slot/offset and have the same canonical type as in the Bridge.
      // The Bridge and the router are compiled in different compilation
      // units, hence the comparison of canonicalized layouts rather than
      // raw solc output.
      expect(canonicalLayout(routerLayout)).to.deep.equal(
        canonicalLayout(bridgeLayout)
      )
    })

    it("should keep the BridgeStub used in tests layout-compatible", async () => {
      const bridgeLayout = await getBridgeStorageLayout()
      const stubLayout = await getStorageLayout(
        "contracts/test/BridgeStub.sol",
        "BridgeStub"
      )

      // The stub may append storage after the Bridge's own variables but
      // must never alter the shared prefix.
      const prefix = stubLayout.storage.slice(0, bridgeLayout.storage.length)
      expect(
        canonicalLayout({ storage: prefix, types: stubLayout.types })
      ).to.deep.equal(canonicalLayout(bridgeLayout))
    })

    it("should match the storage layout snapshot pinned when the router was introduced", async () => {
      // Both contracts recompile against the same BridgeState. Compare with
      // the pinned layout as well so a shared change can't silently pass.
      // Review any append and the corresponding gap reduction before
      // regenerating the snapshot.
      const routerLayout = await getStorageLayout(
        "contracts/bridge/ReservationRouter.sol",
        "ReservationRouter"
      )

      expect(canonicalLayout(routerLayout)).to.deep.equal(
        reservationRouterStorageLayoutSnapshot
      )
    })
  })

  describe("selector disjointness", () => {
    // The `Governable` base is inherited by both contracts for storage
    // parity, so its two members are declared on both sides with
    // identical semantics. The Bridge's own copies win and the router's
    // are unreachable, which is exactly the intent. Anything else
    // overlapping means a router function is silently unreachable.
    const knownIdenticalInherited = new Set([
      "governance()",
      "transferGovernance(address)",
    ])

    async function assertNoShadowedRouterFunctions(
      bridgeSideContractName: string
    ) {
      const bridgeArtifact = await artifacts.readArtifact(
        bridgeSideContractName
      )
      const routerArtifact = await artifacts.readArtifact("ReservationRouter")

      const bridgeInterface = new ethers.utils.Interface(bridgeArtifact.abi)
      const routerInterface = new ethers.utils.Interface(routerArtifact.abi)

      const bridgeSelectors = new Set(
        Object.values(bridgeInterface.functions).map((fragment) =>
          bridgeInterface.getSighash(fragment)
        )
      )

      const shadowed = Object.values(routerInterface.functions).filter(
        (fragment) => bridgeSelectors.has(routerInterface.getSighash(fragment))
      )

      expect(
        shadowed
          .map((fragment) => fragment.format())
          .filter((signature) => !knownIdenticalInherited.has(signature)),
        "router functions unreachable behind identical Bridge selectors"
      ).to.be.empty
    }

    it("should not shadow any router function with a Bridge function", async () => {
      await assertNoShadowedRouterFunctions("Bridge")
    })

    // The fixture wires the router onto `BridgeStub` (which adds test-only
    // externals on top of `Bridge`), not the plain `Bridge` contract -- a
    // stub-only selector collision would silently shadow the router path
    // there with none of the reservation tests failing, since they all run
    // against the stub. Guard the fixture's actual wiring target too.
    it("should not shadow any router function with a BridgeStub function", async () => {
      await assertNoShadowedRouterFunctions("BridgeStub")
    })
  })

  describe("event declaration parity with the Reservation library", () => {
    it("should keep every re-declared event identical to its Reservation library counterpart", async () => {
      // The router exposes the library's events to clients using the Bridge
      // address. Only require parity for events the library declares.
      const routerArtifact = await artifacts.readArtifact("ReservationRouter")
      const reservationArtifact = await artifacts.readArtifact("Reservation")

      const routerInterface = new ethers.utils.Interface(routerArtifact.abi)
      const reservationInterface = new ethers.utils.Interface(
        reservationArtifact.abi
      )

      const reservationEvents = Object.values(reservationInterface.events)
      expect(reservationEvents).to.not.be.empty

      reservationEvents.forEach((event) => {
        // The event signature alone omits indexed flags.
        const routerEvent = routerInterface.getEvent(event.format())
        expect(routerEvent.format(fullFormat)).to.equal(
          event.format(fullFormat)
        )
      })
    })
  })

  describe("IReservationBridge / IReservationBridgeGovernance conformance", () => {
    it("should implement every interface member with an identical signature", async () => {
      // The governance interface extends the consumer interface. Bridge
      // implements treasury() directly and routes the remaining functions.
      const bridgeArtifact = await artifacts.readArtifact("Bridge")
      const routerArtifact = await artifacts.readArtifact("ReservationRouter")
      const governanceInterfaceArtifact = await artifacts.readArtifact(
        "IReservationBridgeGovernance"
      )

      const bridgeInterface = new ethers.utils.Interface(bridgeArtifact.abi)
      const routerInterface = new ethers.utils.Interface(routerArtifact.abi)
      const governanceInterface = new ethers.utils.Interface(
        governanceInterfaceArtifact.abi
      )

      Object.values(governanceInterface.functions).forEach((fragment) => {
        const target =
          fragment.name === "treasury" ? bridgeInterface : routerInterface
        const implementation = target.getFunction(fragment.format())
        // Selectors alone omit return types and state mutability.
        expect(implementation.format(fullFormat)).to.equal(
          fragment.format(fullFormat)
        )
      })
    })
  })

  describe("setReservationRouter", () => {
    context("when called on a bridge with the router already set", () => {
      it("should revert", async () => {
        // A fresh bridge is governed by the deployer (the main bridge's
        // governance was transferred to the BridgeGovernance contract by
        // the deployment scripts).
        const [freshBridge] = await deployBridge(1)
        await expect(
          freshBridge.connect(deployer).setReservationRouter(routerAddress)
        ).to.be.revertedWith("Reservation router already set")
      })
    })

    context("when called by a third party on a fresh bridge", () => {
      it("should revert", async () => {
        const [freshBridge] = await deployBridge(1, false)
        await expect(
          freshBridge.connect(thirdParty).setReservationRouter(routerAddress)
        ).to.be.revertedWith("Caller is not the governance")
      })
    })

    context("when called with the zero address", () => {
      it("should revert", async () => {
        const [freshBridge] = await deployBridge(1, false)
        await expect(
          freshBridge
            .connect(deployer)
            .setReservationRouter(ethers.constants.AddressZero)
        ).to.be.revertedWith("Reservation router address must not be 0x0")

        await freshBridge.connect(deployer).setReservationRouter(routerAddress)
        expect(
          await bridge.attach(freshBridge.address).reservationRouter()
        ).to.equal(routerAddress)
      })
    })

    context("when called with an EOA", () => {
      it("should revert without consuming the one-time slot", async () => {
        const [freshBridge] = await deployBridge(1, false)

        await expect(
          freshBridge.connect(deployer).setReservationRouter(thirdParty.address)
        ).to.be.revertedWith("Reservation router must be a contract")

        await freshBridge.connect(deployer).setReservationRouter(routerAddress)
        expect(
          await bridge.attach(freshBridge.address).reservationRouter()
        ).to.equal(routerAddress)
      })
    })

    context("when called with a not-yet-deployed address", () => {
      it("should revert without consuming the one-time slot", async () => {
        const [freshBridge] = await deployBridge(1, false)
        const notYetDeployedAddress = ethers.utils.getContractAddress({
          from: thirdParty.address,
          nonce: await thirdParty.getTransactionCount(),
        })

        expect(await ethers.provider.getCode(notYetDeployedAddress)).to.equal(
          "0x"
        )
        await expect(
          freshBridge
            .connect(deployer)
            .setReservationRouter(notYetDeployedAddress)
        ).to.be.revertedWith("Reservation router must be a contract")
        expect(await ethers.provider.getCode(notYetDeployedAddress)).to.equal(
          "0x"
        )
        expect(
          ethers.utils.getContractAddress({
            from: thirdParty.address,
            nonce: await thirdParty.getTransactionCount(),
          })
        ).to.equal(notYetDeployedAddress)

        await freshBridge.connect(deployer).setReservationRouter(routerAddress)
        expect(
          await bridge.attach(freshBridge.address).reservationRouter()
        ).to.equal(routerAddress)
      })
    })

    context(
      "when called with a contract that is not a reservation router",
      () => {
        it("should revert without consuming the one-time slot", async () => {
          // The BridgeStub has deployed code but declares no
          // `reservationRouter()` view, so the shape probe's call fails and
          // the guard rejects it (this is the P1 hardening: a wrong
          // but code-bearing address can no longer be committed, because a
          // bad wire used to be unrecoverable short of shipping an entire
          // new Bridge implementation).
          const [freshBridge] = await deployBridge(1, false)

          await expect(
            freshBridge
              .connect(deployer)
              .setReservationRouter(freshBridge.address)
          ).to.be.revertedWith(
            "Reservation router does not implement router ABI"
          )

          await freshBridge
            .connect(deployer)
            .setReservationRouter(routerAddress)
          expect(
            await bridge.attach(freshBridge.address).reservationRouter()
          ).to.equal(routerAddress)
        })
      }
    )

    context("when called by the governance on a fresh bridge", () => {
      it("should set the router and emit ReservationRouterSet", async () => {
        const [freshBridge] = await deployBridge(1, false)
        const tx = await freshBridge
          .connect(deployer)
          .setReservationRouter(routerAddress)

        // The event is declared in the BridgeState library; resolve it
        // through the router-merged interface of the main bridge handle.
        await expect(tx)
          .to.emit(bridge.attach(freshBridge.address), "ReservationRouterSet")
          .withArgs(routerAddress)

        expect(
          await bridge.attach(freshBridge.address).reservationRouter()
        ).to.equal(routerAddress)

        await expect(
          freshBridge.connect(deployer).setReservationRouter(routerAddress)
        ).to.be.revertedWith("Reservation router already set")
      })
    })
  })

  describe("BridgeGovernance has no reservation-router passthrough", () => {
    it("should not expose setReservationRouter on BridgeGovernance", async () => {
      // A delayed transfer can give a new governance contract the right
      // to wire an unset router. BridgeGovernance has no direct setter.
      const governanceArtifact = await artifacts.readArtifact(
        "BridgeGovernance"
      )
      const governanceInterface = new ethers.utils.Interface(
        governanceArtifact.abi
      )
      expect(
        Object.values(governanceInterface.functions)
          .map((fragment) => fragment.name)
          .filter((name) => name.startsWith("setReservationRouter"))
      ).to.deep.equal([])
    })
  })

  describe("initializeV6_SetReservationRouter", () => {
    let esdm: SignerWithAddress

    before(async () => {
      // eslint-disable-next-line @typescript-eslint/no-extra-semi
      ;({ esdm } = await helpers.signers.getNamedSigners())
    })

    context(
      "when called directly, not through ProxyAdmin.upgradeAndCall",
      () => {
        it("should revert", async () => {
          const [freshBridge] = await deployBridge(1, false)
          await expect(
            freshBridge
              .connect(thirdParty)
              .initializeV6_SetReservationRouter(routerAddress)
          ).to.be.revertedWith("Caller is not the proxy admin")
        })
      }
    )

    context(
      "when called by the proxy admin via ProxyAdmin.upgradeAndCall",
      () => {
        it("should set the router and emit ReservationRouterSet", async () => {
          const [freshBridge, freshDeployment] = await deployBridge(1, false)

          const proxyAdmin = await upgrades.admin.getInstance()
          const proxyAdminWithUpgrade = await ethers.getContractAt(
            [
              "function upgradeAndCall(address proxy, address implementation, bytes data)",
            ],
            proxyAdmin.address,
            esdm
          )

          const upgradeData = freshBridge.interface.encodeFunctionData(
            "initializeV6_SetReservationRouter",
            [routerAddress]
          )

          const tx = await proxyAdminWithUpgrade.upgradeAndCall(
            freshBridge.address,
            freshDeployment.implementation,
            upgradeData
          )

          await expect(tx)
            .to.emit(freshBridge, "ReservationRouterSet")
            .withArgs(routerAddress)

          expect(await freshBridge.getReservationRouter()).to.equal(
            routerAddress
          )
        })
      }
    )

    context("when the router is already set", () => {
      it("should revert even when called by the proxy admin", async () => {
        const [freshBridge, freshDeployment] = await deployBridge(1)

        const proxyAdmin = await upgrades.admin.getInstance()
        const proxyAdminWithUpgrade = await ethers.getContractAt(
          [
            "function upgradeAndCall(address proxy, address implementation, bytes data)",
          ],
          proxyAdmin.address,
          esdm
        )

        const upgradeData = freshBridge.interface.encodeFunctionData(
          "initializeV6_SetReservationRouter",
          [thirdParty.address]
        )

        await expect(
          proxyAdminWithUpgrade.upgradeAndCall(
            freshBridge.address,
            freshDeployment.implementation,
            upgradeData
          )
        ).to.be.revertedWith("Reservation router already set")
      })
    })
  })

  describe("initializeV7_RepairReservationRouter", () => {
    let esdm: SignerWithAddress

    before(async () => {
      // eslint-disable-next-line @typescript-eslint/no-extra-semi
      ;({ esdm } = await helpers.signers.getNamedSigners())
    })

    context(
      "when called directly, not through ProxyAdmin.upgradeAndCall",
      () => {
        it("should revert", async () => {
          const [freshBridge] = await deployBridge(1, false)
          await expect(
            freshBridge
              .connect(thirdParty)
              .initializeV7_RepairReservationRouter(routerAddress)
          ).to.be.revertedWith("Caller is not the proxy admin")
        })
      }
    )

    context("when the router is not wired yet", () => {
      it("should wire it and emit ReservationRouterRepaired", async () => {
        // Distinct from `initializeV6`: repairs may run whether or not the
        // router is already set, so this also works on an unwired bridge
        // (emit `ReservationRouterRepaired(old=0x0, new=routerAddress)`).
        const [freshBridge, freshDeployment] = await deployBridge(1, false)

        const proxyAdmin = await upgrades.admin.getInstance()
        const proxyAdminWithUpgrade = await ethers.getContractAt(
          [
            "function upgradeAndCall(address proxy, address implementation, bytes data)",
          ],
          proxyAdmin.address,
          esdm
        )

        const upgradeData = freshBridge.interface.encodeFunctionData(
          "initializeV7_RepairReservationRouter",
          [routerAddress]
        )

        const tx = await proxyAdminWithUpgrade.upgradeAndCall(
          freshBridge.address,
          freshDeployment.implementation,
          upgradeData
        )

        await expect(tx)
          .to.emit(freshBridge, "ReservationRouterRepaired")
          .withArgs(ethers.constants.AddressZero, routerAddress)

        expect(await freshBridge.getReservationRouter()).to.equal(routerAddress)
      })
    })

    context("when the router is already wired", () => {
      it("should allow rebinding to a different router", async () => {
        // The repair path exists precisely because a one-shot
        // `setReservationRouter`/`initializeV6` cannot be re-run after a
        // bad wire. Wire one router via governance, then repair to a
        // freshly deployed second one via the proxy admin.
        const [freshBridge, freshDeployment] = await deployBridge(1, false)
        await freshBridge.connect(deployer).setReservationRouter(routerAddress)
        expect(await freshBridge.getReservationRouter()).to.equal(routerAddress)

        // A second, independent router deployment (also unwired, i.e.
        // `reservationRouter()` returns 0x0 on its own empty storage, so
        // the shape probe accepts it).
        const Reservation = await helpers.contracts.getContract("Reservation")
        const RouterFactory = await ethers.getContractFactory(
          "ReservationRouter",
          { libraries: { Reservation: Reservation.address } }
        )
        const secondRouter = await RouterFactory.deploy()
        await secondRouter.deployed()
        expect(await secondRouter.reservationRouter()).to.equal(
          ethers.constants.AddressZero
        )

        const proxyAdmin = await upgrades.admin.getInstance()
        const proxyAdminWithUpgrade = await ethers.getContractAt(
          [
            "function upgradeAndCall(address proxy, address implementation, bytes data)",
          ],
          proxyAdmin.address,
          esdm
        )

        const upgradeData = freshBridge.interface.encodeFunctionData(
          "initializeV7_RepairReservationRouter",
          [secondRouter.address]
        )
        const tx = await proxyAdminWithUpgrade.upgradeAndCall(
          freshBridge.address,
          freshDeployment.implementation,
          upgradeData
        )

        await expect(tx)
          .to.emit(freshBridge, "ReservationRouterRepaired")
          .withArgs(routerAddress, secondRouter.address)
        expect(await freshBridge.getReservationRouter()).to.equal(
          secondRouter.address
        )
      })

      it("should revert when the router is unchanged", async () => {
        const [freshBridge, freshDeployment] = await deployBridge(1)
        // `wireReservationRouter=true` already wired `routerAddress` via
        // governance during deployBridge.

        const proxyAdmin = await upgrades.admin.getInstance()
        const proxyAdminWithUpgrade = await ethers.getContractAt(
          [
            "function upgradeAndCall(address proxy, address implementation, bytes data)",
          ],
          proxyAdmin.address,
          esdm
        )

        const upgradeData = freshBridge.interface.encodeFunctionData(
          "initializeV7_RepairReservationRouter",
          [routerAddress]
        )

        await expect(
          proxyAdminWithUpgrade.upgradeAndCall(
            freshBridge.address,
            freshDeployment.implementation,
            upgradeData
          )
        ).to.be.revertedWith("Reservation router unchanged")
      })
    })
  })

  describe("fallback routing", () => {
    context("before the router is set", () => {
      it("should revert reservation calls with a clear error", async () => {
        const [freshBridge] = await deployBridge(1, false)
        const routed = bridge.attach(freshBridge.address)
        await expect(routed.reservationParameters()).to.be.revertedWith(
          "Unknown function"
        )
      })
    })

    context("after the router is set", () => {
      it("should serve the reservation surface at the Bridge address", async () => {
        // The fixture wires the router, so the reservation views must
        // resolve through the fallback and read Bridge storage.
        expect(await bridge.reservationRouter()).to.equal(routerAddress)

        const params = await bridge.reservationParameters()
        expect(params.reservationVault).to.be.properAddress
      })

      it("should bubble the router's error for unknown selectors", async () => {
        await expect(
          thirdParty.sendTransaction({
            to: bridge.address,
            data: "0xdeadbeef",
          })
        ).to.be.revertedWith("Unknown function")
      })

      it("should preserve an empty revert from a known router function", async () => {
        // Omitting the reservation key makes Solidity's ABI decoder revert
        // with no data. Inspect the raw RPC error before ethers decodes it.
        const data = bridge.interface.getSighash("reservations")
        try {
          await ethers.provider.send("eth_call", [
            { to: bridge.address, data },
            "latest",
          ])
        } catch (error) {
          expect(error).to.have.property("data", "0x")
          return
        }
        expect.fail("Expected reservations without a key to revert")
      })

      it("should not accept plain value transfers", async () => {
        await expect(
          thirdParty.sendTransaction({
            to: bridge.address,
            value: 1,
          })
        ).to.be.reverted
      })
    })

    context("delegatecall dispatch overhead", () => {
      it("should bound the extra gas for reading the router address via fallback", async () => {
        // Both getters read the same slot and return one address through the
        // same proxy. The fallback warms the slot before the routed read,
        // so this delta is specific to this getter.
        expect(await bridge.getReservationRouter()).to.equal(
          await bridge.reservationRouter()
        )
        const baselineGas = await bridge.estimateGas.getReservationRouter()
        const routedGas = await bridge.estimateGas.reservationRouter()
        const overhead = routedGas.sub(baselineGas)

        // eslint-disable-next-line no-console
        console.log(
          `      fallback dispatch overhead: ${overhead.toString()} gas ` +
            `(baseline: ${baselineGas.toString()}, routed: ${routedGas.toString()})`
        )

        // The observed delta is about 3,200 gas. Allow small compiler
        // differences while catching an extra cold storage read.
        expect(overhead.toNumber()).to.be.within(2500, 4000)
      })
    })
  })

  describe("standalone router hardening", () => {
    let standaloneRouter: ReservationRouter

    before(async () => {
      standaloneRouter = (await ethers.getContractAt(
        "ReservationRouter",
        routerAddress
      )) as ReservationRouter
    })

    it("should have empty storage of its own", async () => {
      // Direct calls execute on the router's own storage where nothing has
      // ever been initialized.
      expect(await standaloneRouter.reservationRouter()).to.equal(
        ethers.constants.AddressZero
      )
      const params = await standaloneRouter.reservationParameters()
      expect(params.reservationVault).to.equal(ethers.constants.AddressZero)
    })

    it("should reject state-changing calls made directly", async () => {
      await expect(
        standaloneRouter
          .connect(thirdParty)
          .updateReservationParameters(
            ethers.constants.AddressZero,
            1000000,
            10000,
            20000,
            31536000,
            2592000,
            100000000000,
            10,
            100000
          )
      ).to.be.revertedWith("Caller is not the governance")

      await expect(
        standaloneRouter.connect(thirdParty).extendReservation(1)
      ).to.be.revertedWith("Caller is not the reservation vault")

      await expect(
        standaloneRouter
          .connect(thirdParty)
          .requestReservedRedemption(
            1,
            thirdParty.address,
            "0x1600144b47c798",
            false
          )
      ).to.be.revertedWith("Caller is not the reservation vault")

      await expect(
        standaloneRouter.connect(thirdParty).notifyReservedRedemptionVeto(1)
      ).to.be.revertedWith("Caller is not the redemption watchtower")

      // The single entry point for all reservation lifecycle SPV proofs.
      // Gated by `onlySpvMaintainer` in the router itself (not the
      // library), so this is the one guard not already exercised by a
      // `Reservation` library-level "Caller is not ..." check above.
      const emptyBitcoinTxInfo = {
        version: "0x00000000",
        inputVector: "0x00",
        outputVector: "0x00",
        locktime: "0x00000000",
      }
      const emptyBitcoinTxProof = {
        merkleProof: "0x",
        txIndexInBlock: 0,
        bitcoinHeaders: "0x",
        coinbasePreimage: ethers.constants.HashZero,
        coinbaseProof: "0x",
      }
      const emptyMainUtxo = {
        txHash: ethers.constants.HashZero,
        txOutputIndex: 0,
        txOutputValue: 0,
      }
      await expect(
        standaloneRouter
          .connect(thirdParty)
          .submitReservationProof(
            0,
            emptyBitcoinTxInfo,
            emptyBitcoinTxProof,
            emptyMainUtxo,
            1
          )
      ).to.be.revertedWith("Caller is not SPV maintainer")

      // The only permissionless mutator; its safety rests entirely on the
      // reservation state check below rather than an access-control
      // require, since a standalone router's `reservations` mapping is
      // empty and every entry defaults to `ReservationState.Unknown` (the
      // enum's zero value), not `RedemptionRequested`.
      await expect(
        standaloneRouter
          .connect(thirdParty)
          .notifyReservedRedemptionTimeout(1, [])
      ).to.be.revertedWith("No pending reserved redemption")
    })
  })
})
