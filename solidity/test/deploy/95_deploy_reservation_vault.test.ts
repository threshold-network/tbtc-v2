import { expect } from "chai"
import { deployments } from "hardhat"
import deployTbtcVault from "../../deploy/07_deploy_tbtc_vault"
import deployReservationVault from "../../deploy/95_deploy_reservation_vault"
import transferReservationVaultOwnership from "../../deploy/96_transfer_reservation_vault_ownership"

/**
 * The reservation vault tags must run on a network that already has a
 * Bridge.
 *
 * The Sepolia drill deploys the vault with `--tags ReservationVault` and
 * hands it over with `--tags ReservationVaultOwnership`, and the mainnet
 * ceremony needs the same record. hardhat-deploy resolves a script's
 * `dependencies` before it consults `skip` (1.0.4,
 * `DeploymentsManager.executeDeployScripts`), so a `Bank`, `TBTCVault` or
 * `Bridge` dependency re-runs 05, 07 or 06 there, and 06 aborts with
 * "Bridge was already deployed" after hardhat-deploy has re-deployed every
 * script whose recorded deployment transaction no longer matches the build.
 * The scripts read those records, never the scripts that write them.
 */
describe("deploy/95 and 96 the reservation vault scripts", () => {
  describe("declared dependencies", () => {
    it("95 declares no dependencies at all", () => {
      expect(deployReservationVault.dependencies ?? []).to.deep.equal([])
    })

    it("96 depends only on the ReservationVault tag", () => {
      expect(transferReservationVaultOwnership.dependencies).to.deep.equal([
        "ReservationVault",
      ])
    })

    it("07 does not depend on the Bridge tag", () => {
      expect(deployTbtcVault.dependencies ?? []).to.not.include("Bridge")
    })
  })

  describe("when the runbook tags run after a full deployment", () => {
    const runOptions = {
      resetMemory: false,
      deletePreviousDeployments: false,
      writeDeploymentsToFiles: false,
    }
    let bridgeAddress: string

    before(async () => {
      await deployments.fixture()
      bridgeAddress = (await deployments.get("Bridge")).address
    })

    it("should run the ReservationVault tag", async () => {
      await deployments.run(["ReservationVault"], runOptions)
    })

    it("should run the ReservationVaultOwnership tag", async () => {
      await deployments.run(["ReservationVaultOwnership"], runOptions)
    })

    it("should run the TBTCVault tag", async () => {
      await deployments.run(["TBTCVault"], runOptions)
    })

    it("should keep the Bridge record", async () => {
      expect((await deployments.get("Bridge")).address).to.equal(bridgeAddress)
    })
  })
})
