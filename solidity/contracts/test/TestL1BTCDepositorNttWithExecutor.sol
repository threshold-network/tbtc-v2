// SPDX-License-Identifier: GPL-3.0-only

pragma solidity 0.8.17;

import "../cross-chain/wormhole/L1BTCDepositorNttWithExecutor.sol";

/// @notice Test harness for `L1BTCDepositorNttWithExecutor` that
///         constructs legacy (pre-fixed-destination) deposit state
///         deterministically instead of relying on internal, undocumented
///         Hardhat compiler tasks to locate and mutate storage slots
///         directly.
/// @dev Test-only: never deployed outside the test suite. `initialize` is
///      inherited unchanged from `L1BTCDepositorNttWithExecutor`.
contract TestL1BTCDepositorNttWithExecutor is L1BTCDepositorNttWithExecutor {
    /// @notice Initializes a deposit the way the implementation before the
    ///         fixed-destination upgrade did: the packed
    ///         `[2-byte chain id][30-byte recipient]` extra data is revealed
    ///         unchecked, and the deposit is neither marked as a
    ///         fixed-destination deposit nor locks the destination chain.
    function initializeLegacyDepositForTest(
        IBridgeTypes.BitcoinTxInfo calldata fundingTx,
        IBridgeTypes.DepositRevealInfo calldata reveal,
        bytes32 packedDestinationChainDepositOwner
    ) external {
        (uint256 depositKey, ) = _initializeDeposit(
            fundingTx,
            reveal,
            packedDestinationChainDepositOwner
        );
        deposits[depositKey] = DepositState.Initialized;
    }
}
