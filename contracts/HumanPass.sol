// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {IHumanVerifier} from "./interfaces/IHumanVerifier.sol";

/// @title HumanPass
/// @notice Free, soulbound pass. Only wallets that hold a Binance Agent ID can mint. One per wallet.
/// Points and badges are not tokens and have no cash value.
contract HumanPass is ERC721, Ownable2Step {
    using Strings for uint256;

    IHumanVerifier public verifier;
    string public baseURI;
    uint256 public totalMinted;
    /// @notice Wallets without an Agent ID that tried to mint (bots blocked).
    uint256 public blockedAttempts;

    mapping(address => uint256) public passOf; // wallet => tokenId (0 = none)
    mapping(uint256 => uint64) public mintedAt;

    event PassMinted(address indexed user, uint256 indexed tokenId);
    event MintBlocked(address indexed wallet);
    event VerifierUpdated(address verifier);
    event BaseURIUpdated(string baseURI);

    error AlreadyMinted();
    error Soulbound();
    error ZeroAddress();

    constructor(IHumanVerifier verifier_, string memory baseURI_, address owner_)
        ERC721("ZeroBots Human Pass", "ZBPASS")
        Ownable(owner_)
    {
        if (address(verifier_) == address(0)) revert ZeroAddress();
        verifier = verifier_;
        baseURI = baseURI_;
    }

    /// @notice Mint your Human Pass. Wallets without an Agent ID are blocked and counted (no revert, so the
    /// attempt is visible on-chain as a blocked bot). Returns the tokenId, or 0 when blocked.
    function mint() external returns (uint256 tokenId) {
        if (passOf[msg.sender] != 0) revert AlreadyMinted();
        if (!verifier.isVerified(msg.sender)) {
            unchecked { ++blockedAttempts; }
            emit MintBlocked(msg.sender);
            return 0;
        }
        tokenId = ++totalMinted;
        passOf[msg.sender] = tokenId;
        mintedAt[tokenId] = uint64(block.timestamp);
        _safeMint(msg.sender, tokenId);
        emit PassMinted(msg.sender, tokenId);
    }

    function hasPass(address user) public view returns (bool) {
        return passOf[user] != 0;
    }

    /// @notice Holds a pass AND still holds an Agent ID.
    function isActiveHuman(address user) external view returns (bool) {
        return passOf[user] != 0 && verifier.isVerified(user);
    }

    // ---- soulbound: only mint allowed ----
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0)) revert Soulbound();
        return super._update(to, tokenId, auth);
    }

    function approve(address, uint256) public pure override { revert Soulbound(); }
    function setApprovalForAll(address, bool) public pure override { revert Soulbound(); }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(baseURI, tokenId.toString());
    }

    // ---- admin ----
    function setVerifier(IHumanVerifier v) external onlyOwner {
        if (address(v) == address(0)) revert ZeroAddress();
        verifier = v;
        emit VerifierUpdated(address(v));
    }

    function setBaseURI(string calldata uri) external onlyOwner {
        baseURI = uri;
        emit BaseURIUpdated(uri);
    }
}
