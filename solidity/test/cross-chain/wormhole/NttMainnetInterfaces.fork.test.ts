import { expect } from "chai"
import { Contract } from "ethers"
import { artifacts, ethers, network } from "hardhat"
import mainnetDeployment from "../../../deployments/mainnet/L1BTCDepositorNttWithExecutor.json"

// Read-only snapshot of the dependencies configured on the mainnet proxy.
// FORKING_URL=<mainnet archive RPC> FORKING_BLOCK=26500000 npx hardhat test <this file>
const blockTag = 26_500_000
const destinationChain = 30 // Wormhole Base mainnet
const skipRelayer = "0x01000101" // one instruction, index zero, one-byte true payload
const describeFork =
  process.env.FORKING_URL && network.name === "hardhat"
    ? describe
    : describe.skip

describeFork(
  "Deployed tBTC NTT manager and executor shim",
  function forkSuite() {
    this.timeout(180_000)
    let manager: Contract
    let shim: Contract
    const executorArgs = [0, mainnetDeployment.address, "0x", "0x"]
    const feeArgs = [0, ethers.ZeroAddress]

    before(async () => {
      const { forkedNetwork } = await network.provider.send("hardhat_metadata")
      expect(forkedNetwork.chainId).to.equal(1)
      const proxy = new ethers.Contract(
        mainnetDeployment.address,
        mainnetDeployment.abi,
        ethers.provider
      )
      manager = new ethers.Contract(
        await proxy.underlyingNttManager({ blockTag }),
        [
          "function NTT_MANAGER_VERSION() view returns (string)",
          "function quoteDeliveryPrice(uint16,bytes) view returns (uint256[] prices,uint256 total)",
          "function getPeer(uint16) view returns (tuple(bytes32 peerAddress,uint8 tokenDecimals))",
          "error LengthMismatch(uint256,uint256)",
        ],
        ethers.provider
      )
      const { abi } = await artifacts.readArtifact("INttManagerWithExecutor")
      // Use the depositor's transfer ABI and probe the quote selector separately.
      // The v0.0.1 shim has no quote method on-chain.
      shim = new ethers.Contract(
        await proxy.nttManagerWithExecutor({ blockTag }),
        [
          ...abi.filter((entry) => entry.name === "transfer"),
          "function VERSION() view returns (string)",
          "function quoteDeliveryPrice(address,uint16,bytes,(uint256,address,bytes,bytes),(uint16,address)) view returns (uint256)",
          "error InvalidPeerDecimals()",
        ],
        ethers.provider
      )
      expect(await manager.NTT_MANAGER_VERSION({ blockTag })).to.equal("1.1.0")
      expect(await shim.VERSION({ blockTag })).to.equal(
        "NttManagerWithExecutor-0.0.1"
      )
    })

    it("rejects empty bytes and quotes both the empty list and skip-relayer instruction", async () => {
      await expect(
        manager.quoteDeliveryPrice(destinationChain, "0x", { blockTag })
      )
        .to.be.revertedWithCustomError(manager, "LengthMismatch")
        .withArgs(0, 1)
      const quotes = await Promise.all(
        ["0x00", skipRelayer].map((instructions) =>
          manager.quoteDeliveryPrice(destinationChain, instructions, {
            blockTag,
          })
        )
      )
      quotes.forEach(({ prices, total }) => {
        // This deployment has one Wormhole transceiver.
        expect(prices).to.have.length(1)
        expect(total).to.equal(prices[0])
      })
    })

    it("cannot quote delivery through the configured executor shim", async () => {
      await expect(
        shim.quoteDeliveryPrice(
          await manager.getAddress(),
          destinationChain,
          skipRelayer,
          executorArgs,
          feeArgs,
          { blockTag }
        )
      ).to.be.revertedWithoutReason()
    })

    it("rejects transfers through the deployed shim when the manager has no peer", async () => {
      const peer = await manager.getPeer(destinationChain, { blockTag })
      expect(peer.peerAddress).to.equal(ethers.ZeroHash)
      expect(peer.tokenDecimals).to.equal(0n)

      const recipient = ethers.zeroPadValue(mainnetDeployment.address, 32)
      // A zero-amount eth_call reaches the shim's peer check without requiring
      // an allowance or consuming funds. The hub delivery quote alone succeeds.
      await expect(
        shim.transfer.staticCall(
          await manager.getAddress(),
          0,
          destinationChain,
          recipient,
          recipient,
          skipRelayer,
          executorArgs,
          feeArgs,
          { from: mainnetDeployment.address, blockTag }
        )
      ).to.be.revertedWithCustomError(shim, "InvalidPeerDecimals")
    })
  }
)
