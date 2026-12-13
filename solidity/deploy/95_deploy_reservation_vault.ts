import type { HardhatRuntimeEnvironment } from "hardhat/types"
import type { DeployFunction } from "hardhat-deploy/types"

// Keep reservations disabled on the temporary storage layout. Before
// activation on the final router layout, ensure Bridge governance is held
// by a BridgeGovernance that supports reservation parameter updates and
// upgrade any configured RedemptionWatchtower proxy to support
// isSafeReservedRedemption, getReservedRedemptionDelay and raiseReservedObjection.
// When replacing a vault, revoke its trust before changing the designation.
// Otherwise pooled deposits can incur an additional initiation fee.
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
func.dependencies = ["Bank", "TBTCVault"]
