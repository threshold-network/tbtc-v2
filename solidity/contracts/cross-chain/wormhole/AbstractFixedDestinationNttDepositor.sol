// SPDX-License-Identifier: GPL-3.0-only

pragma solidity 0.8.17;

import "../AbstractL1BTCDepositor.sol";

/// @notice Read access to the Bridge a TBTCVault is bound to.
/// @dev `TBTCVault` sets `bridge` once, in its constructor.
interface ITBTCVaultBridge {
    function bridge() external view returns (address);
}

/// @notice Shared fixed-destination logic for Wormhole NTT depositors.
/// @dev This base intentionally has no storage. Child contracts keep their
///      storage fields in place to preserve upgradeable proxy layouts.
abstract contract AbstractFixedDestinationNttDepositor is
    AbstractL1BTCDepositor
{
    uint256 private constant LEGACY_DESTINATION_RECEIVER_MASK =
        type(uint240).max;

    /// @dev Wormhole chain IDs of the non-EVM destinations whose NTT spokes
    ///      take any 32-byte recipient.
    uint16 private constant SOLANA_WORMHOLE_CHAIN_ID = 1;
    uint16 private constant SUI_WORMHOLE_CHAIN_ID = 21;

    /// @dev Transceiver instructions for a transfer that carries none: the
    ///      one-byte instruction count, zero. NttManager parses the
    ///      instructions before it quotes or transfers, and reverts with
    ///      `LengthMismatch(0, 1)` on empty bytes.
    bytes internal constant EMPTY_TRANSCEIVER_INSTRUCTIONS = hex"00";

    /// @notice Emitted when the fixed NTT destination chain is migrated.
    event DestinationChainUpdated(
        uint16 indexed oldDestinationChain,
        uint16 indexed newDestinationChain
    );

    /// @notice Emitted when the Bridge is realigned with the TBTCVault's.
    event BridgeUpdated(address indexed oldBridge, address indexed newBridge);

    /// @notice Migrates a proxy upgraded from the packed-recipient layout:
    ///         sets the fixed destination chain and realigns the Bridge with
    ///         the one the TBTCVault is bound to.
    /// @param _destinationChainId Wormhole chain ID of the destination chain
    /// @dev The destination slot reuses the old `defaultSupportedChain` slot,
    ///      so an upgraded proxy may inherit a chain it must not route to,
    ///      and the Bridge was set once at initialization with no check
    ///      against the vault. The proxy admin cannot run this through
    ///      `upgradeAndCall`, because `onlyOwner` would see the proxy admin
    ///      as the caller, so the upgrade and this migration are separate
    ///      calls. Like `setDestinationChainId`, this reverts once a deposit
    ///      has been initialized after the upgrade, so no deposit may be
    ///      initialized between the two calls:
    ///      - A proxy that cannot initialize a deposit in between may take
    ///        them as two transactions, a plain `upgrade` by the proxy admin
    ///        and then this call by the owner. That holds when the proxy's
    ///        current Bridge has no code, as on the mainnet executor proxy,
    ///        or when its inherited destination slot is zero, so that
    ///        `_beforeDepositInitialized` reverts.
    ///      - Every other proxy, with a working Bridge and a nonzero
    ///        inherited destination, must take both calls atomically, in one
    ///        governance batch: for example a Safe MultiSend, from an account
    ///        that owns both the proxy admin and this contract, that calls
    ///        `ProxyAdmin.upgrade` and then this. A deposit initialized in
    ///        between would lock the inherited chain, after which both this
    ///        and `setDestinationChainId` revert.
    ///      Deposits initialized before the upgrade do not set that lock,
    ///      and each finalizes only if its packed chain ID matches the
    ///      destination, so check that none is in flight before upgrading.
    ///      Shared by both children so the two copies cannot silently
    ///      diverge.
    function initializeV2DestinationChain(uint16 _destinationChainId)
        external
        onlyOwner
        reinitializer(2)
    {
        require(!_destinationChainLocked(), "Deposits already initialized");
        _updateDestinationChain(_destinationChainId);
        _alignBridgeWithVault();
    }

    /// @notice Owner-only corrective setter for the fixed destination chain.
    /// @param _destinationChainId Wormhole chain ID of the destination chain
    /// @dev Unlike `initializeV2DestinationChain`, this is not a one-time
    ///      reinitializer step, so it can still correct the destination
    ///      after the migration has run.
    /// @dev One-shot corrective window: this setter permanently locks once
    ///      the first deposit is initialized, so any correction must happen
    ///      before this contract accepts its first deposit.
    function setDestinationChainId(uint16 _destinationChainId)
        external
        onlyOwner
    {
        require(!_destinationChainLocked(), "Deposits already initialized");
        _updateDestinationChain(_destinationChainId);
    }

    /// @notice Points `bridge` at the Bridge the TBTCVault is bound to.
    /// @dev The TBTCVault mints tBTC only for deposits revealed to that
    ///      Bridge, so a depositor pointing anywhere else cannot complete a
    ///      deposit.
    function _alignBridgeWithVault() internal {
        address vaultBridge = ITBTCVaultBridge(address(tbtcVault)).bridge();
        require(vaultBridge != address(0), "Vault Bridge not set");

        address oldBridge = address(bridge);
        if (oldBridge != vaultBridge) {
            bridge = IBridge(vaultBridge);
            emit BridgeUpdated(oldBridge, vaultBridge);
        }
    }

    /// @notice Updates the fixed destination chain.
    function _updateDestinationChain(uint16 _destinationChainId) internal {
        require(_destinationChainId != 0, "Chain ID cannot be zero");

        uint16 oldDestinationChainId = _destinationChainIdValue();
        _setDestinationChainId(_destinationChainId);

        emit DestinationChainUpdated(
            oldDestinationChainId,
            _destinationChainId
        );
    }

    /// @notice Marks deposits initialized under the fixed-destination format.
    function _afterDepositInitialized(
        uint256 depositKey,
        bytes32 // destinationChainDepositOwner
    ) internal override {
        _markFixedDestinationDeposit(depositKey);
        _lockDestinationChain();
    }

    function _setDestinationChainId(uint16 _destinationChainId)
        internal
        virtual;

    function _markFixedDestinationDeposit(uint256 depositKey) internal virtual;

    /// @notice Permanently locks the fixed destination chain once the
    ///         first deposit has been initialized.
    function _lockDestinationChain() internal virtual;

    /// @notice Returns whether the fixed destination chain is locked
    ///         against further corrective updates via
    ///         `setDestinationChainId`.
    function _destinationChainLocked() internal view virtual returns (bool);

    /// @notice Requires a configured destination and a recipient it can
    ///         deliver to before deposit initialization.
    function _beforeDepositInitialized(bytes32 destinationChainDepositOwner)
        internal
        view
        override
    {
        _requireDeliverableRecipient(
            _destinationChain(),
            destinationChainDepositOwner
        );
    }

    /// @notice Decodes legacy packed recipients for in-flight upgraded deposits.
    function _destinationChainDepositOwnerForTransfer(
        uint256 depositKey,
        bytes32 destinationChainDepositOwner
    ) internal view override returns (bytes32) {
        if (_isFixedDestinationDeposit(depositKey)) {
            return destinationChainDepositOwner;
        }

        uint16 legacyDestinationChain = uint16(
            uint256(destinationChainDepositOwner) >> 240
        );
        require(
            legacyDestinationChain == _destinationChain(),
            "Legacy destination chain mismatch"
        );

        bytes32 legacyRecipient = bytes32(
            uint256(destinationChainDepositOwner) &
                LEGACY_DESTINATION_RECEIVER_MASK
        );
        _requireDeliverableRecipient(legacyDestinationChain, legacyRecipient);

        return legacyRecipient;
    }

    /// @notice Returns the configured destination chain and reverts if unset.
    function _destinationChain() internal view returns (uint16 chainId) {
        chainId = _destinationChainIdValue();
        require(chainId != 0, "Destination chain not configured");
    }

    function _destinationChainIdValue() internal view virtual returns (uint16);

    function _isFixedDestinationDeposit(uint256 depositKey)
        internal
        view
        virtual
        returns (bool);

    /// @notice Requires a recipient the destination's NTT spoke can deliver
    ///         to.
    /// @dev Every destination other than Solana and Sui is treated as an EVM
    ///      chain. Its NttManager converts the recipient with
    ///      `fromWormholeFormat`, which reverts on any nonzero byte in the
    ///      high 12, so the transfer could never be redeemed and its tBTC
    ///      would stay locked on L1. Rejected at deposit initialization, the
    ///      Bitcoin deposit stays refundable instead. A new non-EVM
    ///      destination must be added here before it is configured.
    function _requireDeliverableRecipient(uint16 chainId, bytes32 recipient)
        internal
        pure
    {
        if (
            chainId == SOLANA_WORMHOLE_CHAIN_ID ||
            chainId == SUI_WORMHOLE_CHAIN_ID
        ) {
            return;
        }

        require(
            uint256(recipient) >> 160 == 0,
            "Recipient is not an EVM address"
        );
    }
}
