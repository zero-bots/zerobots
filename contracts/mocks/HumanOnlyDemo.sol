// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {OnlyHuman} from "../kit/OnlyHuman.sol";

/// @dev Test-only example of the OnlyHuman kit.
contract HumanOnlyDemo is OnlyHuman {
    uint256 public hits;
    constructor(address score) OnlyHuman(score) {}
    function hit() external onlyHuman { hits++; }
    function vip() external minScore(90) { hits++; }
}
