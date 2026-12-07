/* eslint-disable @typescript-eslint/no-explicit-any */

import { deployments } from "hardhat"
import { expect } from "chai"
import func from "../../deploy/95_deploy_reservation_vault"

describe("Deploy Script 95: ReservationVault", () => {
  const deployer = "0x1234567890123456789012345678901234567890"
  const bank = "0x0000000000000000000000000000000000000001"
  const tbtcVault = "0x0000000000000000000000000000000000000002"
  const bridge = "0x0000000000000000000000000000000000000003"
  const reservationVault = "0x0000000000000000000000000000000000000004"

  it("does not recursively execute the Bridge deployment", () => {
    expect(func.dependencies).to.deep.equal(["Bank", "TBTCVault"])
  })

  it("reads the existing Bridge address for the vault constructor", async () => {
    const getCalls: string[] = []
    const deployCalls: Array<{ name: string; options: any }> = []
    const addresses: Record<string, string> = {
      Bank: bank,
      TBTCVault: tbtcVault,
      Bridge: bridge,
    }

    const mockHre: any = {
      deployments: {
        get: async (name: string) => {
          getCalls.push(name)
          return { address: addresses[name] }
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

    await func(mockHre)

    expect(getCalls).to.deep.equal(["Bank", "TBTCVault", "Bridge"])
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

  // The full fixture stands in for a live network whose deployment records
  // already hold every contract, the Bridge included. Re-running a tag on it
  // runs the tag's dependency scripts the way `hardhat deploy --tags` does.
  describe("when the network already has a Bridge", () => {
    const runOptions = {
      resetMemory: false,
      deletePreviousDeployments: false,
      writeDeploymentsToFiles: false,
    }

    before(async () => {
      await deployments.fixture()
    })

    it("deploys through the ReservationVault tag without redeploying the Bridge", async () => {
      const bridgeBefore = await deployments.get("Bridge")
      const routerBefore = await deployments.get("ReservationRouter")
      const vaultBefore = await deployments.get("ReservationVault")

      await deployments.run(["ReservationVault"], runOptions)

      const bridgeAfter = await deployments.get("Bridge")
      expect(bridgeAfter.address).to.equal(bridgeBefore.address)
      expect(bridgeAfter.implementation).to.equal(bridgeBefore.implementation)
      expect((await deployments.get("ReservationRouter")).address).to.equal(
        routerBefore.address
      )
      expect((await deployments.get("ReservationVault")).address).to.equal(
        vaultBefore.address
      )
    })

    it("runs the ReservationVaultOwnership tag", async () => {
      const vaultBefore = await deployments.get("ReservationVault")

      await deployments.run(["ReservationVaultOwnership"], runOptions)

      expect((await deployments.get("ReservationVault")).address).to.equal(
        vaultBefore.address
      )
    })
  })
})
