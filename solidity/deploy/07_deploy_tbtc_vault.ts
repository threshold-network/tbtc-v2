import { HardhatRuntimeEnvironment } from "hardhat/types"
import { DeployFunction } from "hardhat-deploy/types"

const func: DeployFunction = async function deployTbtcVault(
  hre: HardhatRuntimeEnvironment
) {
  const { deployments, getNamedAccounts, helpers } = hre
  const { deploy } = deployments
  const { deployer } = await getNamedAccounts()

  const Bank = await deployments.get("Bank")
  const TBTC = await deployments.get("TBTC")
  const Bridge = await deployments.get("Bridge")

  const tbtcVault = await deploy("TBTCVault", {
    contract: "TBTCVault",
    from: deployer,
    args: [Bank.address, TBTC.address, Bridge.address],
    log: true,
    waitConfirmations: 1,
  })

  if (hre.network.tags.etherscan) {
    await helpers.etherscan.verify(tbtcVault)
  }

  if (hre.network.tags.tenderly) {
    await hre.tenderly.verify({
      name: "TBTCVault",
      address: tbtcVault.address,
    })
  }
}

export default func

func.tags = ["TBTCVault"]
// The `Bank` and `Bridge` records are read above, but their tags are
// deliberately not dependencies: each would pull its deploy script into every
// `TBTCVault` tag run, even one the `skip` below ends, since hardhat-deploy
// runs a script's dependencies before it consults `skip`. On a network that
// already has a Bridge, `06_deploy_bridge.ts` aborts with "Bridge was already
// deployed", and `05_deploy_bank.ts` re-deploys the Bank whenever its
// recorded deployment transaction no longer matches the build, so this script
// would wire the vault to a Bank the live Bridge does not use. Path order runs
// 05 and 06 before this script in a full deployment, and 12 and 43 list
// `Bridge` ahead of `TBTCVault` in their own dependencies, which runs both
// first. `TBTC` stays: nothing else those two depend on deploys it.
func.dependencies = ["TBTC"]

// Deploy the vault once, as 06 does the Bridge. Against an existing record
// `deploy` compares the recorded deployment transaction with the build and,
// when they differ, deploys a replacement and rewrites the record. On a live
// network the recorded vault is the one the Bridge trusts (12) and the owner
// of TBTC (24), and 95 builds the reservation vault on whichever vault the
// record names. Moving to a new vault is a governance upgrade
// (`TBTCVault.initiateUpgrade`), not a re-run of this script.
func.skip = async (hre: HardhatRuntimeEnvironment): Promise<boolean> =>
  Boolean(await hre.deployments.getOrNull("TBTCVault"))
