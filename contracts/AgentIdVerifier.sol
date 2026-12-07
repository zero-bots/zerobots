// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IHumanVerifier} from "./interfaces/IHumanVerifier.sol";

/// @title AgentIdVerifier
/// @notice A wallet is verified when it holds a Binance Agent ID (non-transferable ERC-721 on BNB Chain).
/// Mainnet Agent ID contract: 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F
contract AgentIdVerifier is IHumanVerifier {
    IERC721 public immutable agentId;

    error ZeroAddress();

    constructor(address agentId_) {
        if (agentId_ == address(0)) revert ZeroAddress();
        agentId = IERC721(agentId_);
    }

    function isVerified(address user) external view returns (bool) {
        if (user == address(0)) return false;
        try agentId.balanceOf(user) returns (uint256 bal) {
            return bal > 0;
        } catch {
            return false;
        }
    }
}
