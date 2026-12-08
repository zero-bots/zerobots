// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice HumanScore on BNB Chain mainnet: 0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B (read-only, no owner).
interface IHumanScore {
    function isHuman(address user) external view returns (bool);
    function scoreOf(address user) external view returns (uint256);
}

/// @title OnlyHuman: gate any function to Binance Agent ID humans verified by ZeroBots
/// @notice Library contract for builders, not deployed by ZeroBots. Inherit it and add `onlyHuman` or `minScore(n)`.
///   contract Faucet is OnlyHuman(0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B) { function drip() external onlyHuman { ... } }
abstract contract OnlyHuman {
    IHumanScore public immutable humanScore;

    error NotHuman(address user);
    error ScoreTooLow(address user, uint256 score, uint256 needed);

    constructor(address humanScore_) {
        humanScore = IHumanScore(humanScore_);
    }

    /// @dev Wallet holds a Binance Agent ID and a ZeroBots Human Pass.
    modifier onlyHuman() {
        if (!humanScore.isHuman(msg.sender)) revert NotHuman(msg.sender);
        _;
    }

    /// @dev Human with at least `needed` HumanScore (0-100).
    modifier minScore(uint256 needed) {
        if (!humanScore.isHuman(msg.sender)) revert NotHuman(msg.sender);
        uint256 s = humanScore.scoreOf(msg.sender);
        if (s < needed) revert ScoreTooLow(msg.sender, s, needed);
        _;
    }
}
