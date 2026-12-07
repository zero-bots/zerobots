// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Answers "is this address a verified human?". First implementation: Binance Agent ID.
interface IHumanVerifier {
    function isVerified(address user) external view returns (bool);
}
