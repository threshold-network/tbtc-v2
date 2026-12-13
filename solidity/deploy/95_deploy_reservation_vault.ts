import type { HardhatRuntimeEnvironment } from "hardhat/types"
import type { DeployFunction } from "hardhat-deploy/types"

const func: DeployFunction = async (hre: HardhatRuntimeEnvironment) => {
  const { deployments, getNamedAccounts, helpers } = hre
  const { deployer } = await getNamedAccounts()

  const existingDeployment = async (name: string) => {
    const deployment = await deployments.getOrNull(name)
    if (!deployment) {
      throw new Error(
        `ReservationVault requires an existing ${name} deployment. ` +
          "On a fresh network, run the full deployment without --tags."
      )
    }
    return deployment
  }

  const Bank = await existingDeployment("Bank")
  const TBTCVault = await existingDeployment("TBTCVault")
  const Bridge = await existingDeployment("Bridge")

  const reservationVault = await deployments.deploy("ReservationVault", {
    from: deployer,
    args: [Bank.address, TBTCVault.address, Bridge.address],
    log: true,
    waitConfirmations: 1,
  })

  // This script leaves the vault inert. Activation is a separate process.
  // 1. Wire the router before staging parameters. Script 06 wires a fresh
  //    Bridge. On an existing proxy, ProxyAdmin.upgradeAndCall can invoke
  //    initializeV6_SetReservationRouter during the upgrade or later.
  //    initializeV7_RepairReservationRouter also permits a first wire but
  //    consumes the one-time repair.
  // 2. If BridgeGovernance lacks reservation parameter updates, transfer
  //    governance to a version that supports them (48-hour delay on mainnet).
  //    If a RedemptionWatchtower is configured, upgrade its proxy to a
  //    version that implements getReservedRedemptionDelay.
  // 3. Stage and finalize the vault and parameters through BridgeGovernance
  //    while the vault is untrusted. Call setVaultStatus(vault, true) last.

  if (hre.network.tags.etherscan) {
    await helpers.etherscan.verify(reservationVault)
  }
}

export default func

// Keep both vault tags independent of core deploy scripts. Script 06 rejects
// an existing Bridge and scripts 02/05/07 can redeploy live contracts when
// bytecode changes. A full deployment runs them before this script by filename.
func.tags = ["ReservationVault"]
