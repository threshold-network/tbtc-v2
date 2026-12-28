import type { HardhatRuntimeEnvironment } from "hardhat/types"
import type { DeployFunction } from "hardhat-deploy/types"
import { ethers } from "ethers"
import { isDisabledGatewaySupported } from "../deploy_helpers/disabled_gateway"

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments } = hre
  const optimismWormholeGateway = await deployments.get(
    "OptimismWormholeGateway"
  )
  // On live deployments the owner is a governance Safe, not the deployer.
  const owner: string = await deployments.read(
    "OptimismWormholeGateway",
    "owner"
  )

  const disabledGateway = ethers.utils.hexZeroPad("0x01", 32)
  // Arbitrum(23), Base(30), Solana(1) -- matches 13, 15 and 16_block_*.ts.
  // Polygon(5) is already blocked by 14_block_polygon_*.ts. Ethereum(2) is
  // the preserved exit route and is never touched.
  const chainIds = [23, 30, 1]

  const iface = new ethers.utils.Interface([
    "function updateMintingLimit(uint256 limit)",
    "function updateGatewayAddress(uint16 chainId, bytes32 gatewayAddress)",
  ])

  // updateMintingLimit(0) works on the gateway as deployed today; it does not
  // need the DISABLED_GATEWAY upgrade.
  const mintingLimitData = iface.encodeFunctionData("updateMintingLimit", [0])

  deployments.log(
    "Manual updateMintingLimit(0) call:\n" +
      `\t\tfrom: ${owner}\n` +
      `\t\tto: ${optimismWormholeGateway.address}\n` +
      `\t\tdata: ${mintingLimitData}`
  )

  // A gateway without DISABLED_GATEWAY support treats the sentinel as a real
  // peer: every later transfer to a chain mapped to it goes to 0x...01, where
  // nobody can redeem it. So the mapping calls are printed only for an upgraded
  // gateway.
  if (
    !(await isDisabledGatewaySupported(
      hre,
      optimismWormholeGateway.address,
      "OptimismWormholeGateway",
      "Arbitrum, Base and Solana",
      disabledGateway
    ))
  ) {
    return
  }

  // updateGatewayAddress(chainId, DISABLED_GATEWAY())
  chainIds.forEach((chainId) => {
    const data = iface.encodeFunctionData("updateGatewayAddress", [
      chainId,
      disabledGateway,
    ])
    deployments.log(
      `Manual updateGatewayAddress(${chainId}, DISABLED_GATEWAY()) call:\n` +
        `\t\tfrom: ${owner}\n` +
        `\t\tto: ${optimismWormholeGateway.address}\n` +
        `\t\tdata: ${data}`
    )
  })
}

export default func
func.tags = ["ManualDeprecateOptimismWormholeGateway", "DeprecateOptimism"]

// Comment this line when printing the governance calls.
// yarn deploy --tags ManualDeprecateOptimismWormholeGateway --network <network>
func.skip = async () => true
