// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface IIsHuman {
    function isHuman(address user) external view returns (bool);
}

/// @title ZeroBots Test Token (ZBTEST)
/// @notice TEST TOKEN, NO VALUE. A demo of gating an action on ZeroBots' on-chain isHuman check: only a wallet that holds
///         a Binance Agent ID and a ZeroBots Human Pass can claim, once, a fixed amount. There is no sale, no owner,
///         no mint other than claim(), and no way to buy it from this contract.
contract ZBTestToken is ERC20 {
    string public constant DESCRIPTION = "ZeroBots test token. No value, not for sale. Claimable once per verified human.";
    uint256 public constant CLAIM_AMOUNT = 1000 ether;
    IIsHuman public immutable humanScore;
    mapping(address => bool) public claimed;

    event Claimed(address indexed user, uint256 amount);

    error NotHuman();
    error AlreadyClaimed();

    constructor(IIsHuman humanScore_) ERC20("ZeroBots Test Token", "ZBTEST") {
        humanScore = humanScore_;
    }

    /// @notice Claim 1000 ZBTEST once. Reverts unless HumanScore.isHuman(msg.sender) (Agent ID + Human Pass).
    function claim() external {
        if (claimed[msg.sender]) revert AlreadyClaimed();
        if (!humanScore.isHuman(msg.sender)) revert NotHuman();
        claimed[msg.sender] = true;
        _mint(msg.sender, CLAIM_AMOUNT);
        emit Claimed(msg.sender, CLAIM_AMOUNT);
    }
}
