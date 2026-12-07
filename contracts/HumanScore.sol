// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IHumanVerifier} from "./interfaces/IHumanVerifier.sol";

interface IScorePass {
    function hasPass(address user) external view returns (bool);
    function verifier() external view returns (IHumanVerifier);
}

interface IScoreCheckIn {
    function longestStreak(address user) external view returns (uint256);
    function totalDays(address user) external view returns (uint256);
}

interface IScoreRegistry {
    function distinctDapps(address user) external view returns (uint256);
}

interface IScoreBadges {
    function badgeCount(address user) external view returns (uint256);
}

/// @title HumanScore
/// @notice Public, read-only anti-bot signal any BNB Chain dApp can call.
///   isHuman(user)  = holds a Binance Agent ID AND a ZeroBots Human Pass.
///   scoreOf(user)  = 0..100, formula below (also committed on-chain as RULES_HASH).
contract HumanScore {
    string public constant RULES =
        "ZeroBots HumanScore v1 (0-100): 0 if not isHuman. "
        "+30 Agent ID + Human Pass; "
        "+2 per day of longest check-in streak (max 20); "
        "+5 per ZeroBots badge (max 20); "
        "+4 per distinct dApp proven by a real on-chain tx (max 20); "
        "+1 per total check-in day (max 10).";
    bytes32 public constant RULES_HASH = keccak256(bytes(RULES));

    IScorePass public immutable pass;
    IScoreCheckIn public immutable checkIn;
    IScoreRegistry public immutable registry;
    IScoreBadges public immutable badges;

    struct Breakdown {
        bool human;
        uint256 base;
        uint256 streak;
        uint256 badges;
        uint256 dapps;
        uint256 days_;
        uint256 total;
    }

    constructor(IScorePass pass_, IScoreCheckIn checkIn_, IScoreRegistry registry_, IScoreBadges badges_) {
        pass = pass_;
        checkIn = checkIn_;
        registry = registry_;
        badges = badges_;
    }

    function isHuman(address user) public view returns (bool) {
        return pass.hasPass(user) && pass.verifier().isVerified(user);
    }

    function scoreOf(address user) external view returns (uint256) {
        return breakdownOf(user).total;
    }

    function breakdownOf(address user) public view returns (Breakdown memory b) {
        b.human = isHuman(user);
        if (!b.human) return b;
        b.base = 30;
        b.streak = _cap(checkIn.longestStreak(user) * 2, 20);
        b.badges = _cap(badges.badgeCount(user) * 5, 20);
        b.dapps = _cap(registry.distinctDapps(user) * 4, 20);
        b.days_ = _cap(checkIn.totalDays(user), 10);
        b.total = b.base + b.streak + b.badges + b.dapps + b.days_;
    }

    /// @notice Convenience gate: isHuman and score >= minScore.
    function passes(address user, uint256 minScore) external view returns (bool) {
        Breakdown memory b = breakdownOf(user);
        return b.human && b.total >= minScore;
    }

    function _cap(uint256 v, uint256 max) private pure returns (uint256) {
        return v > max ? max : v;
    }
}
