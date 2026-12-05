// SPDX-License-Identifier: GPL-3.0-only

pragma solidity 0.8.17;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice ExecutorArgs structure for NttManagerWithExecutor
struct ExecutorArgs {
    uint256 value;
    address refundAddress;
    bytes signedQuote;
    bytes instructions;
}

/// @notice FeeArgs structure for NttManagerWithExecutor
struct FeeArgs {
    uint16 dbps;
    address payee;
}

interface IMockNttManagerQuote {
    function quoteDeliveryPrice(
        uint16 recipientChain,
        bytes memory transceiverInstructions
    ) external view returns (uint256[] memory priceQuotes, uint256 totalPrice);
}

/// @notice Mock NTT Manager With Executor for testing
/// @dev Simulates the behavior of INttManagerWithExecutor for unit tests.
///      Like the deployed shim it has no quote function: the underlying
///      NttManager's delivery quote is paid out of
///      `msg.value - executorArgs.value`, and any excess is refunded to
///      `executorArgs.refundAddress`.
contract MockNttManagerWithExecutor {
    using SafeERC20 for IERC20;

    uint64 public nextMsgId = 1;

    mapping(uint16 => bool) public supportedChains;

    mapping(bytes => bool) public validSignedQuotes;

    address public lastNttManager;
    uint256 public lastAmount;
    uint16 public lastRecipientChain;
    bytes32 public lastRecipientAddress;
    bytes32 public lastRefundAddress;
    bytes public lastEncodedInstructions;
    uint256 public lastExecutorValue;
    uint16 public lastFeeDbps;
    address public lastFeePayee;
    uint256 public lastMsgValue;

    // Mock events to match real implementation
    event MockTransferExecuted(
        uint64 indexed msgId,
        uint16 indexed chain,
        uint256 value
    );
    event MockExecutorRequested(
        uint16 indexed chain,
        bytes32 indexed targetAddress
    );

    /// @notice Raised by NttManager when the value it receives is below its
    ///         delivery quote.
    error DeliveryPaymentTooLow(
        uint256 requiredPayment,
        uint256 providedPayment
    );

    constructor() {
        // Set up supported chains for testing
        supportedChains[2] = true; // Ethereum
        supportedChains[32] = true; // Sample destination
        supportedChains[30] = true; // Base
        supportedChains[23] = true; // Arbitrum
        supportedChains[40] = true; // Sample EVM destination
    }

    /// @notice Mock implementation of transfer matching real NttManagerWithExecutor
    function transfer(
        address nttManager,
        uint256 amount,
        uint16 recipientChain,
        bytes32 recipientAddress,
        bytes32 refundAddress,
        bytes memory encodedInstructions,
        ExecutorArgs calldata executorArgs,
        FeeArgs calldata feeArgs
    ) external payable returns (uint64 msgId) {
        require(supportedChains[recipientChain], "Chain not supported");
        require(
            msg.value >= executorArgs.value,
            "Insufficient executor payment"
        );
        require(executorArgs.signedQuote.length > 0, "Empty signed quote");

        (, uint256 deliveryPrice) = IMockNttManagerQuote(nttManager)
            .quoteDeliveryPrice(recipientChain, encodedInstructions);
        uint256 nttPayment = msg.value - executorArgs.value;
        if (nttPayment < deliveryPrice) {
            revert DeliveryPaymentTooLow(deliveryPrice, nttPayment);
        }

        msgId = nextMsgId++;
        lastNttManager = nttManager;
        lastAmount = amount;
        lastRecipientChain = recipientChain;
        lastRecipientAddress = recipientAddress;
        lastRefundAddress = refundAddress;
        lastEncodedInstructions = encodedInstructions;
        lastExecutorValue = executorArgs.value;
        lastFeeDbps = feeArgs.dbps;
        lastFeePayee = feeArgs.payee;
        lastMsgValue = msg.value;

        // Mock fee calculation (simplified)
        uint256 fee = calculateFee(amount, feeArgs.dbps);
        uint256 transferAmount = amount;
        if (fee > 0 && feeArgs.payee != address(0)) {
            transferAmount -= fee;
        }

        // Emit mock events for testing
        emit MockTransferExecuted(msgId, recipientChain, msg.value);
        emit MockExecutorRequested(recipientChain, recipientAddress);

        // Mock refund logic
        uint256 refundAmount = nttPayment - deliveryPrice;
        if (refundAmount > 0) {
            // solhint-disable-next-line avoid-low-level-calls
            (bool success, ) = payable(executorArgs.refundAddress).call{
                value: refundAmount
            }("");
            require(success, "Refund failed");
        }
    }

    /// @notice Add support for a chain (for testing)
    function setSupportedChain(uint16 chainId, bool supported) external {
        supportedChains[chainId] = supported;
    }

    /// @notice Add valid signed quote for testing
    function addValidSignedQuote(bytes memory signedQuote) external {
        validSignedQuotes[signedQuote] = true;
    }

    /// @notice Calculate fee matching real implementation
    function calculateFee(uint256 amount, uint16 dbps)
        public
        pure
        returns (uint256 fee)
    {
        unchecked {
            uint256 q = amount / 100000;
            uint256 r = amount % 100000;
            fee = q * dbps + (r * dbps) / 100000;
        }
    }

    /// @notice Receive function for native token refunds
    receive() external payable {}
}
