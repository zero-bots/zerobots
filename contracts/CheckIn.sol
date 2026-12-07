// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IHumanVerifier} from "./interfaces/IHumanVerifier.sol";

interface IHumanPass {
    function hasPass(address user) external view returns (bool);
    function verifier() external view returns (IHumanVerifier);
}

/// @title CheckIn
/// @notice Daily on-chain check-in (once per UTC day) for Human Pass holders that still hold an Agent ID.
contract CheckIn {
    IHumanPass public immutable pass;

    struct Stats {
        uint32 lastDay;   // UTC day number of last check-in
        uint32 streak;    // current streak
        uint32 longest;   // longest streak ever
        uint32 total;     // total check-in days
    }

    mapping(address => Stats) public stats;
    uint256 public totalCheckIns;

    event CheckedIn(address indexed user, uint256 indexed day, uint256 streak);

    error NoPass();
    error NotVerified();
    error AlreadyCheckedIn();

    constructor(IHumanPass pass_) {
        pass = pass_;
    }

    function today() public view returns (uint32) {
        return uint32(block.timestamp / 1 days);
    }

    function checkIn() external {
        if (!pass.hasPass(msg.sender)) revert NoPass();
        if (!pass.verifier().isVerified(msg.sender)) revert NotVerified();
        uint32 d = today();
        Stats storage s = stats[msg.sender];
        if (s.total != 0 && s.lastDay == d) revert AlreadyCheckedIn();
        s.streak = (s.total != 0 && s.lastDay + 1 == d) ? s.streak + 1 : 1;
        if (s.streak > s.longest) s.longest = s.streak;
        s.lastDay = d;
        unchecked { ++s.total; ++totalCheckIns; }
        emit CheckedIn(msg.sender, d, s.streak);
    }

    /// @notice Streak that is still alive (checked in today or yesterday), else 0.
    function currentStreak(address user) public view returns (uint256) {
        Stats memory s = stats[user];
        if (s.total == 0) return 0;
        uint32 d = today();
        return (s.lastDay == d || s.lastDay + 1 == d) ? s.streak : 0;
    }

    function checkedInToday(address user) external view returns (bool) {
        Stats memory s = stats[user];
        return s.total != 0 && s.lastDay == today();
    }

    function longestStreak(address user) external view returns (uint256) { return stats[user].longest; }
    function totalDays(address user) external view returns (uint256) { return stats[user].total; }
}
