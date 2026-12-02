import { expect } from "chai"
import { deployments } from "hardhat"
import deployTbtcVault from "../../deploy/07_deploy_tbtc_vault"
import deployReservationVault from "../../deploy/95_deploy_reservation_vault"
import transferReservationVaultOwnership from "../../deploy/96_transfer_reservation_vault_ownership"

/**
 * The reservation vault tags and the TBTCVault tag must run on a network that
 * already has a Bridge.
 *
 * The Sepolia drill deploys the vault with `--tags ReservationVault` and
 * hands it over with `--tags ReservationVaultOwnership`, and the mainnet
 * ceremony needs the same record. hardhat-deploy resolves a script's
 * `dependencies` before it consults `skip` (1.0.4,
 * `DeploymentsManager.executeDeployScripts`), so a `Bank`, `TBTCVault` or
 * `Bridge` dependency re-runs 05, 07 or 06 there, and 06 aborts with
 * "Bridge was already deployed" after hardhat-deploy has re-deployed every
 * contract whose recorded deployment transaction no longer matches the build.
 * 05 does harm without 06: against a stale Bank record it deploys a new Bank,
 * and 07 then builds TBTCVault on a Bank the live Bridge does not use. 07
 * does the same to the vault itself: against a stale TBTCVault record it
 * deploys a vault the Bridge does not trust, so it deploys only on a network
 * without one. The scripts read those records, never the scripts that write
 * them.
 */
describe("deploy/07, 95 and 96 the vault scripts", () => {
  const runOptions = {
    resetMemory: false,
    deletePreviousDeployments: false,
    writeDeploymentsToFiles: false,
  }

  // A script re-run against the build that wrote its record sends no
  // transaction and keeps every address, so the re-run shows only in the
  // names the scripts hand to `deployments.deploy`: 05 deploys `Bank`, 06
  // the Bridge libraries and 07 `TBTCVault`.
  async function deploymentsMadeBy(tag: string): Promise<string[]> {
    const names: string[] = []
    const { deploy } = deployments
    deployments.deploy = (name, options) => {
      names.push(name)
      return deploy(name, options)
    }
    try {
      await deployments.run([tag], runOptions)
    } finally {
      deployments.deploy = deploy
    }
    return names
  }

  describe("declared dependencies", () => {
    it("95 declares no dependencies at all", () => {
      expect(deployReservationVault.dependencies ?? []).to.deep.equal([])
    })

    it("96 depends only on the ReservationVault tag", () => {
      expect(transferReservationVaultOwnership.dependencies).to.deep.equal([
        "ReservationVault",
      ])
    })

    it("07 depends only on the TBTC tag", () => {
      expect(deployTbtcVault.dependencies).to.deep.equal(["TBTC"])
    })
  })

  describe("when the runbook tags run after a full deployment", () => {
    let bridgeAddress: string

    before(async () => {
      await deployments.fixture()
      bridgeAddress = (await deployments.get("Bridge")).address
    })

    it("should deploy only the vault under the ReservationVault tag", async () => {
      expect(await deploymentsMadeBy("ReservationVault")).to.deep.equal([
        "ReservationVault",
      ])
    })

    it("should deploy only the vault under the ReservationVaultOwnership tag", async () => {
      expect(
        await deploymentsMadeBy("ReservationVaultOwnership")
      ).to.deep.equal(["ReservationVault"])
    })

    it("should run none of 05, 06 and 07 under the TBTCVault tag", async () => {
      // `TBTC` comes from 02, which 07 still depends on; 07 itself skips, as
      // the network already has a vault record.
      expect(await deploymentsMadeBy("TBTCVault")).to.deep.equal(["TBTC"])
    })

    it("should keep the Bridge record", async () => {
      expect((await deployments.get("Bridge")).address).to.equal(bridgeAddress)
    })
  })

  describe("when the TBTCVault tag runs on a network without a vault record", () => {
    before(async () => {
      await deployments.fixture()
      await deployments.delete("TBTCVault")
    })

    it("should deploy the vault", async () => {
      expect(await deploymentsMadeBy("TBTCVault")).to.deep.equal([
        "TBTC",
        "TBTCVault",
      ])
    })
  })
})
