// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title Badges
/// @notice Soulbound ERC-1155 badges. Badge id = campaign id. Only the QuestRegistry can mint.
/// Points and badges are not tokens and have no cash value.
contract Badges is ERC1155, Ownable2Step {
    using Strings for uint256;

    string public name = "ZeroBots Badges";
    string public symbol = "ZBBADGE";
    address public minter;
    mapping(address => uint256) public badgeCount;

    event MinterUpdated(address minter);

    error NotMinter();
    error Soulbound();
    error AlreadyHasBadge();

    constructor(string memory uri_, address owner_) ERC1155(uri_) Ownable(owner_) {}

    function mint(address to, uint256 id) external {
        if (msg.sender != minter) revert NotMinter();
        if (balanceOf(to, id) != 0) revert AlreadyHasBadge();
        unchecked { ++badgeCount[to]; }
        _mint(to, id, 1, "");
    }

    function uri(uint256 id) public view override returns (string memory) {
        return string.concat(super.uri(id), id.toString());
    }

    function _update(address from, address to, uint256[] memory ids, uint256[] memory values) internal override {
        if (from != address(0)) revert Soulbound();
        super._update(from, to, ids, values);
    }

    function setApprovalForAll(address, bool) public pure override { revert Soulbound(); }

    function setMinter(address m) external onlyOwner {
        minter = m;
        emit MinterUpdated(m);
    }

    function setURI(string calldata u) external onlyOwner {
        _setURI(u);
    }
}
