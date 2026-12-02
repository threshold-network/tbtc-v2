import type { HardhatRuntimeEnvironment } from "hardhat/types"
import type { DeployFunction } from "hardhat-deploy/types"

const func: DeployFunction = async (hre: HardhatRuntimeEnvironment) => {
  const { deployments, getNamedAccounts, helpers } = hre
  const { deployer } = await getNamedAccounts()

  const Bank = await deployments.get("Bank")
  const TBTCVault = await deployments.get("TBTCVault")
  const Bridge = await deployments.get("Bridge")

  const reservationVault = await deployments.deploy("ReservationVault", {
    from: deployer,
    args: [Bank.address, TBTCVault.address, Bridge.address],
    log: true,
    waitConfirmations: 1,
  })

  // NOTE: To activate reservations, governance must additionally:
  // 1. While the vault remains untrusted, stage and finalize the reservation
  //    vault and parameters through `BridgeGovernance`,
  // 2. As the final activation step, mark the vault as trusted through
  //    `BridgeGovernance.setVaultStatus(vault, true)`.
  // Neither action is performed by this script.

  if (hre.network.tags.etherscan) {
    await helpers.etherscan.verify(reservationVault)
  }
}

export default func

func.tags = ["ReservationVault"]
// No dependencies: this script reads the `Bank`, `TBTCVault` and `Bridge`
// *records*, never the deploy scripts that write them. hardhat-deploy
// resolves a script's `dependencies` before it consults `skip` (1.0.4,
// `DeploymentsManager.executeDeployScripts`), so depending on those tags
// re-runs 05, 07 and 06 whenever this tag runs. On a network that already
// has a Bridge -- the Sepolia drill runs `--tags ReservationVault`, and the
// mainnet ceremony needs this script's record -- 06 then aborts with
// "Bridge was already deployed", after hardhat-deploy has re-deployed every
// contract whose recorded deployment transaction no longer matches the build
// and rewritten those records.
//
// A full deployment still runs this script after the records it reads: the
// scripts run in path order (05, 06, 07 before 95). A local run that needs
// those records built first passes the tags explicitly:
// `--tags Bank,Bridge,TBTCVault,ReservationVault`.
