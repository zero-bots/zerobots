// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @notice TESTNET ONLY: simulates the non-transferable Binance Agent ID NFT.
contract MockAgentID is ERC721 {
    uint256 public nextId = 1;
    constructor() ERC721("Mock Agent ID", "MAID") {}
    function mintTo(address to) external returns (uint256 id) {
        id = nextId++;
        _mint(to, id);
    }
}

/// @notice TESTNET/TEST ONLY: plain NFT + dApp target used in tests.
contract MockNFT is ERC721 {
    uint256 public nextId = 1;
    constructor() ERC721("Mock NFT", "MNFT") {}
    function mintTo(address to) external { _mint(to, nextId++); }
}

contract MockDapp {
    event Pinged(address indexed user);
    function ping() external { emit Pinged(msg.sender); }
}
