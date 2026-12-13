/* eslint-disable @typescript-eslint/no-explicit-any */

import { deployments } from "hardhat"
import chai, { expect } from "chai"
import chaiAsPromised from "chai-as-promised"
import func from "../../deploy/95_deploy_reservation_vault"

chai.use(chaiAsPromised)

describe("Deploy Script 95: ReservationVault", () => {
  const deployer = "0x1234567890123456789012345678901234567890"
  const bank = "0x0000000000000000000000000000000000000001"
  const tbtcVault = "0x0000000000000000000000000000000000000002"
  const bridge = "0x0000000000000000000000000000000000000003"
  const reservationVault = "0x0000000000000000000000000000000000000004"

  function mockDeployment(missing?: string) {
    const getCalls: string[] = []
    const deployCalls: Array<{ name: string; options: any }> = []
    const addresses: Record<string, string> = {
      Bank: bank,
      TBTCVault: tbtcVault,
      Bridge: bridge,
    }

    const mockHre: any = {
      deployments: {
        getOrNull: async (name: string) => {
          getCalls.push(name)
          return name === missing ? null : { address: addresses[name] }
        },
        deploy: async (name: string, options: any) => {
          deployCalls.push({ name, options })
          return { address: reservationVault }
        },
      },
      getNamedAccounts: async () => ({ deployer }),
      helpers: {
        etherscan: {
          verify: async () => undefined,
        },
      },
      network: { tags: {} },
    }

    return { mockHre, getCalls, deployCalls }
  }

  it("does not recursively execute core deployments", () => {
    expect(func.dependencies).to.be.undefined
  })

  const prerequisites = ["Bank", "TBTCVault", "Bridge"]
  prerequisites.forEach((name) => {
    it(`requires an existing ${name} before deploying the vault`, async () => {
      const { mockHre, deployCalls } = mockDeployment(name)
      await expect(func(mockHre)).to.be.rejectedWith(
        new RegExp(`existing ${name} deployment.*full deployment`)
      )
      expect(deployCalls).to.be.empty
    })
  })

  it("reads the existing addresses for the vault constructor", async () => {
    const { mockHre, getCalls, deployCalls } = mockDeployment()
    await func(mockHre)

    expect(getCalls).to.deep.equal(prerequisites)
    expect(deployCalls).to.have.lengthOf(1)
    expect(deployCalls[0]).to.deep.equal({
      name: "ReservationVault",
      options: {
        from: deployer,
        args: [bank, tbtcVault, bridge],
        log: true,
        waitConfirmations: 1,
      },
    })
  })

  describe("when the network already has a Bridge", () => {
    const runOptions = {
      resetMemory: false,
      deletePreviousDeployments: false,
      writeDeploymentsToFiles: false,
    }

    const readDeployedAddresses = async () => {
      const bridgeDeployment = await deployments.get("Bridge")
      return {
        bank: (await deployments.get("Bank")).address,
        tbtc: (await deployments.get("TBTC")).address,
        tbtcVault: (await deployments.get("TBTCVault")).address,
        bridge: bridgeDeployment.address,
        bridgeImplementation: bridgeDeployment.implementation,
        reservationRouter: (await deployments.get("ReservationRouter")).address,
        reservationVault: (await deployments.get("ReservationVault")).address,
      }
    }

    before(async () => {
      await deployments.fixture()
    })

    const tags = ["ReservationVault", "ReservationVaultOwnership"]
    tags.forEach((tag) => {
      it(`runs ${tag} without attempting to redeploy core contracts`, async () => {
        const addressesBefore = await readDeployedAddresses()

        // A same-build fixture reuses the original addresses even if core
        // scripts run. Check every deploy attempt so a different live build
        // cannot turn a silent reuse into a redeployment.
        const { deploy } = deployments
        const attempts: string[] = []
        deployments.deploy = (name, options) => {
          attempts.push(name)
          return deploy(name, options)
        }
        try {
          await deployments.run([tag], runOptions)
        } finally {
          deployments.deploy = deploy
        }

        expect(attempts).to.deep.equal(["ReservationVault"])
        expect(await readDeployedAddresses()).to.deep.equal(addressesBefore)
      })
    })
  })
})
