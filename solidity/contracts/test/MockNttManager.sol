// SPDX-License-Identifier: GPL-3.0-only

pragma solidity 0.8.17;

/// @notice Mock NTT Manager for testing
/// @dev Implements the INttManager interface for unit tests
contract MockNttManager {
    uint256 public constant MOCK_DELIVERY_PRICE = 10000000000000000; // 0.01 ETH

    /// @notice Transceivers registered with the deployed tBTC NttManager:
    ///         only the Wormhole transceiver, at index 0.
    uint256 public constant REGISTERED_TRANSCEIVERS = 1;

    uint64 public nextMsgId = 1;

    mapping(uint16 => bool) public supportedChains;
    mapping(uint16 => uint256) public chainSpecificPrices;

    /// @notice Standard or special relayer delivery the Wormhole transceiver
    ///         adds to its quote unless the transfer skips relaying.
    uint256 public relayerFee;

    uint256 public lastAmount;
    uint16 public lastRecipientChain;
    bytes32 public lastRecipient;
    bytes32 public lastRefundAddress;
    bool public lastShouldQueue;
    bytes public lastEncodedInstructions;
    uint256 public lastMsgValue;

    event MockTransferExecuted(
        uint64 indexed msgId,
        uint16 indexed chain,
        bytes32 indexed recipient,
        uint256 amount,
        uint256 value
    );

    /// @notice Raised by NttManager when transceiver instructions do not
    ///         parse, e.g. empty bytes without the instruction count.
    error LengthMismatch(uint256 encodedLength, uint256 expectedLength);

    /// @notice Raised by NttManager when instruction indexes do not strictly
    ///         increase.
    error UnorderedInstructions(uint256 lastIndex, uint256 instructionIndex);

    /// @notice Raised by NttManager for an instruction to a transceiver index
    ///         it has not registered.
    error InvalidInstructionIndex(
        uint256 providedIndex,
        uint256 numTransceivers
    );

    /// @notice Raised by the Wormhole transceiver when its payload byte is
    ///         not a bool.
    error InvalidBoolVal(uint8 val);

    constructor() {
        // Set up supported chains for testing
        supportedChains[2] = true; // Ethereum
        supportedChains[32] = true; // Sample destination
        supportedChains[30] = true; // Base
        supportedChains[23] = true; // Arbitrum
        supportedChains[40] = true; // Sample EVM destination

        // Set chain-specific prices
        chainSpecificPrices[32] = 2000000000000000; // Sample destination: +0.002 ETH
        chainSpecificPrices[40] = 2000000000000000; // Sample EVM destination: +0.002 ETH
        chainSpecificPrices[30] = 1500000000000000; // Base: +0.0015 ETH
        chainSpecificPrices[23] = 1000000000000000; // Arbitrum: +0.001 ETH
    }

    /// @notice Mock implementation of quoteDeliveryPrice matching INttManager interface
    function quoteDeliveryPrice(
        uint16 recipientChain,
        bytes memory transceiverInstructions
    ) external view returns (uint256[] memory priceQuotes, uint256 totalPrice) {
        bool shouldSkipRelayerSend = _parseTransceiverInstructions(
            transceiverInstructions
        );
        require(supportedChains[recipientChain], "Chain not supported");

        // Create array with single quote (simulating single transceiver)
        priceQuotes = new uint256[](1);

        // Base price + chain-specific price
        uint256 basePrice = MOCK_DELIVERY_PRICE;
        uint256 chainPrice = chainSpecificPrices[recipientChain];
        uint256 totalQuote = basePrice + chainPrice;
        if (!shouldSkipRelayerSend) {
            totalQuote += relayerFee;
        }

        priceQuotes[0] = totalQuote;
        totalPrice = totalQuote;
    }

    /// @notice Mock implementation of the simple NTT transfer overload
    /// @dev NttManager sends this overload with an empty instruction list.
    function transfer(
        uint256 amount,
        uint16 recipientChain,
        bytes32 recipient
    ) external payable returns (uint64 msgId) {
        msgId = _recordTransfer(
            amount,
            recipientChain,
            recipient,
            bytes32(0),
            false,
            new bytes(1)
        );
    }

    /// @notice Mock implementation of the full NTT transfer overload
    function transfer(
        uint256 amount,
        uint16 recipientChain,
        bytes32 recipient,
        bytes32 refundAddress,
        bool shouldQueue,
        bytes memory encodedInstructions
    ) external payable returns (uint64 msgId) {
        _parseTransceiverInstructions(encodedInstructions);
        msgId = _recordTransfer(
            amount,
            recipientChain,
            recipient,
            refundAddress,
            shouldQueue,
            encodedInstructions
        );
    }

    /// @notice Add support for a chain (for testing)
    function setSupportedChain(uint16 chainId, bool supported) external {
        supportedChains[chainId] = supported;
    }

    /// @notice Set chain-specific price (for testing)
    function setChainSpecificPrice(uint16 chainId, uint256 price) external {
        chainSpecificPrices[chainId] = price;
    }

    /// @notice Set the relayer delivery fee (for testing)
    function setRelayerFee(uint256 fee) external {
        relayerFee = fee;
    }

    /// @dev Mirrors NttManager's instruction parser for its one registered
    ///      transceiver: a one-byte instruction count, then per instruction
    ///      a one-byte transceiver index, a one-byte payload length and the
    ///      payload. Indexes must strictly increase and be registered, and
    ///      the encoding must end with the last instruction. NttManager
    ///      reads past the end unchecked and fails the final length check;
    ///      reading missing bytes as zero does the same, so empty bytes
    ///      revert with `LengthMismatch(0, 1)`.
    /// @return shouldSkipRelayerSend Whether the Wormhole transceiver's
    ///         instruction turns its relaying off.
    function _parseTransceiverInstructions(bytes memory encoded)
        internal
        pure
        returns (bool shouldSkipRelayerSend)
    {
        uint256 instructionCount = _byteAt(encoded, 0);
        uint256 offset = 1;
        uint256 lastIndex = 0;
        uint256 wormholePayloadOffset = 0;
        uint256 wormholePayloadLength = 0;

        for (uint256 i = 0; i < instructionCount; i++) {
            uint256 index = _byteAt(encoded, offset);
            uint256 payloadLength = _byteAt(encoded, offset + 1);
            offset += 2;

            if (i != 0 && index <= lastIndex) {
                revert UnorderedInstructions(lastIndex, index);
            }
            if (index >= REGISTERED_TRANSCEIVERS) {
                revert InvalidInstructionIndex(index, REGISTERED_TRANSCEIVERS);
            }
            lastIndex = index;

            // Only index 0, the Wormhole transceiver, gets past the checks.
            wormholePayloadOffset = offset;
            wormholePayloadLength = payloadLength;
            offset += payloadLength;
        }

        if (encoded.length != offset) {
            revert LengthMismatch(encoded.length, offset);
        }

        return
            _parseWormholeTransceiverPayload(
                encoded,
                wormholePayloadOffset,
                wormholePayloadLength
            );
    }

    /// @dev Mirrors the Wormhole transceiver's instruction parser: without a
    ///      payload, relaying stays on; otherwise the payload is exactly one
    ///      bool byte, `shouldSkipRelayerSend`.
    function _parseWormholeTransceiverPayload(
        bytes memory encoded,
        uint256 payloadOffset,
        uint256 payloadLength
    ) internal pure returns (bool) {
        if (payloadLength == 0) {
            return false;
        }

        uint8 value = uint8(encoded[payloadOffset]);
        if (value > 1) {
            revert InvalidBoolVal(value);
        }
        if (payloadLength != 1) {
            revert LengthMismatch(payloadLength, 1);
        }

        return value == 1;
    }

    function _byteAt(bytes memory encoded, uint256 offset)
        internal
        pure
        returns (uint256)
    {
        return offset < encoded.length ? uint8(encoded[offset]) : 0;
    }

    function _recordTransfer(
        uint256 amount,
        uint16 recipientChain,
        bytes32 recipient,
        bytes32 refundAddress,
        bool shouldQueue,
        bytes memory encodedInstructions
    ) internal returns (uint64 msgId) {
        require(supportedChains[recipientChain], "Chain not supported");

        msgId = nextMsgId++;
        lastAmount = amount;
        lastRecipientChain = recipientChain;
        lastRecipient = recipient;
        lastRefundAddress = refundAddress;
        lastShouldQueue = shouldQueue;
        lastEncodedInstructions = encodedInstructions;
        lastMsgValue = msg.value;

        emit MockTransferExecuted(
            msgId,
            recipientChain,
            recipient,
            amount,
            msg.value
        );
    }
}
