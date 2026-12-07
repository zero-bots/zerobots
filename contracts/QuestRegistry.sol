// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IHumanVerifier} from "./interfaces/IHumanVerifier.sol";

interface IPass {
    function hasPass(address user) external view returns (bool);
    function verifier() external view returns (IHumanVerifier);
}

interface ICheckIn {
    function longestStreak(address user) external view returns (uint256);
}

interface IBadges {
    function mint(address to, uint256 id) external;
}

/// @title QuestRegistry
/// @notice Campaigns and tasks that only Agent ID holders with a Human Pass can complete.
/// Proof-of-Action: CONTRACT_CALL tasks complete only with an attestation, signed by the ZeroBots indexer
/// after it saw the user's real transaction to the target contract on-chain. No self-claim.
/// Points and badges are not tokens and have no cash value.
contract QuestRegistry is Ownable2Step, EIP712 {
    enum TaskType {
        CHECKIN_STREAK,    // amount = required longest streak (days)
        HOLD_PASS,         // holds a Human Pass
        HOLD_EXTERNAL_NFT, // target = ERC-721, amount = min balance (ecosystem badge), fully on-chain
        HOLD_TOKEN,        // target = ERC-20, amount = min balance, fully on-chain
        CONTRACT_CALL      // target = dApp contract, needs indexer attestation of a real tx (Proof-of-Action)
    }

    struct Campaign {
        address creator;
        uint64 startTime;
        uint64 endTime;
        bool hidden;
        string name;
        string metadataURI;
    }

    struct Task {
        TaskType taskType;
        address target;
        uint256 amount;
        uint32 points;
        string label;
    }

    bytes32 public constant ATTESTATION_TYPEHASH =
        keccak256("Attestation(address user,uint256 campaignId,uint256 taskId,bytes32 txHash,uint256 deadline)");
    uint256 public constant MAX_TASKS = 10;

    IPass public immutable pass;
    ICheckIn public immutable checkInContract;
    IBadges public immutable badges;
    address public attestationSigner;

    Campaign[] internal _campaigns;
    mapping(uint256 => Task[]) internal _tasks;
    mapping(address => bool) public isCreator;

    mapping(uint256 => mapping(uint256 => mapping(address => bool))) public completed; // campaign => task => user
    mapping(uint256 => mapping(address => uint256)) public completedCount;            // campaign => user => n
    mapping(uint256 => mapping(address => bool)) public badgeClaimed;
    mapping(uint256 => uint256) public campaignCompletions;                           // badge claims per campaign
    mapping(uint256 => uint256) public campaignBlocked;                               // blocked attempts per campaign
    mapping(bytes32 => bool) public usedTx;                                           // a tx proves one task only

    mapping(address => uint256) public points;
    mapping(address => uint256) public actionProofs;   // # verified CONTRACT_CALL tasks (real dApp use)
    mapping(address => uint256) public ecosystemProofs; // # HOLD_EXTERNAL_NFT tasks
    mapping(address => mapping(address => bool)) public usedDapp; // user => target => counted
    mapping(address => uint256) public distinctDapps;   // # distinct dApps proven

    event CampaignCreated(uint256 indexed campaignId, address indexed creator, string name);
    event CampaignHidden(uint256 indexed campaignId, bool hidden);
    event TaskAdded(uint256 indexed campaignId, uint256 indexed taskId, TaskType taskType, address target);
    event TaskCompleted(address indexed user, uint256 indexed campaignId, uint256 indexed taskId, uint256 points, bytes32 txHash);
    event TaskBlocked(address indexed wallet, uint256 indexed campaignId, uint256 indexed taskId);
    event BadgeClaimed(address indexed user, uint256 indexed campaignId);
    event CreatorSet(address indexed creator, bool allowed);
    event SignerUpdated(address signer);

    error NotCreator();
    error BadCampaign();
    error BadTask();
    error NotActive();
    error CampaignIsHidden();
    error AlreadyCompleted();
    error RequirementNotMet();
    error InvalidAttestation();
    error AttestationExpired();
    error TxAlreadyUsed();
    error NotAllTasksDone();
    error BadgeAlreadyClaimed();
    error TooManyTasks();
    error ZeroAddress();

    constructor(IPass pass_, ICheckIn checkIn_, IBadges badges_, address signer_, address owner_)
        Ownable(owner_)
        EIP712("ZeroBots QuestRegistry", "1")
    {
        if (address(pass_) == address(0) || address(checkIn_) == address(0) || address(badges_) == address(0)) {
            revert ZeroAddress();
        }
        pass = pass_;
        checkInContract = checkIn_;
        badges = badges_;
        attestationSigner = signer_;
    }

    // ------------------------------------------------------------------ campaigns

    modifier onlyCreator() {
        if (msg.sender != owner() && !isCreator[msg.sender]) revert NotCreator();
        _;
    }

    function createCampaign(string calldata name, string calldata metadataURI, uint64 startTime, uint64 endTime)
        external
        onlyCreator
        returns (uint256 campaignId)
    {
        if (endTime != 0 && endTime <= startTime) revert BadCampaign();
        campaignId = _campaigns.length;
        _campaigns.push(Campaign(msg.sender, startTime, endTime, false, name, metadataURI));
        emit CampaignCreated(campaignId, msg.sender, name);
    }

    function addTask(
        uint256 campaignId,
        TaskType taskType,
        address target,
        uint256 amount,
        uint32 points_,
        string calldata label
    ) external returns (uint256 taskId) {
        if (campaignId >= _campaigns.length) revert BadCampaign();
        Campaign storage c = _campaigns[campaignId];
        if (msg.sender != c.creator && msg.sender != owner()) revert NotCreator();
        if (_tasks[campaignId].length >= MAX_TASKS) revert TooManyTasks();
        if (
            (taskType == TaskType.HOLD_EXTERNAL_NFT || taskType == TaskType.HOLD_TOKEN || taskType == TaskType.CONTRACT_CALL)
                && target == address(0)
        ) revert ZeroAddress();
        taskId = _tasks[campaignId].length;
        _tasks[campaignId].push(Task(taskType, target, amount, points_, label));
        emit TaskAdded(campaignId, taskId, taskType, target);
    }

    // ------------------------------------------------------------------ players

    /// @notice Complete a task. `proof` is only used for CONTRACT_CALL: abi.encode(txHash, deadline, signature).
    /// Wallets without Agent ID + Human Pass are blocked and counted (no revert).
    function completeTask(uint256 campaignId, uint256 taskId, bytes calldata proof) external returns (bool) {
        if (campaignId >= _campaigns.length) revert BadCampaign();
        if (taskId >= _tasks[campaignId].length) revert BadTask();
        Campaign storage c = _campaigns[campaignId];
        if (c.hidden) revert CampaignIsHidden();
        if (block.timestamp < c.startTime || (c.endTime != 0 && block.timestamp > c.endTime)) revert NotActive();

        if (!_isHuman(msg.sender)) {
            unchecked { ++campaignBlocked[campaignId]; }
            emit TaskBlocked(msg.sender, campaignId, taskId);
            return false;
        }
        if (completed[campaignId][taskId][msg.sender]) revert AlreadyCompleted();

        Task storage t = _tasks[campaignId][taskId];
        bytes32 txHash;
        if (t.taskType == TaskType.CHECKIN_STREAK) {
            if (checkInContract.longestStreak(msg.sender) < t.amount) revert RequirementNotMet();
        } else if (t.taskType == TaskType.HOLD_PASS) {
            // already checked by _isHuman
        } else if (t.taskType == TaskType.HOLD_EXTERNAL_NFT) {
            if (IERC721(t.target).balanceOf(msg.sender) < (t.amount == 0 ? 1 : t.amount)) revert RequirementNotMet();
            unchecked { ++ecosystemProofs[msg.sender]; }
        } else if (t.taskType == TaskType.HOLD_TOKEN) {
            if (IERC20(t.target).balanceOf(msg.sender) < t.amount) revert RequirementNotMet();
        } else {
            txHash = _verifyAttestation(campaignId, taskId, proof);
            unchecked { ++actionProofs[msg.sender]; }
            if (!usedDapp[msg.sender][t.target]) {
                usedDapp[msg.sender][t.target] = true;
                unchecked { ++distinctDapps[msg.sender]; }
            }
        }

        completed[campaignId][taskId][msg.sender] = true;
        unchecked {
            ++completedCount[campaignId][msg.sender];
            points[msg.sender] += t.points;
        }
        emit TaskCompleted(msg.sender, campaignId, taskId, t.points, txHash);
        return true;
    }

    /// @notice Claim the soulbound badge of a campaign once all its tasks are done.
    function claimBadge(uint256 campaignId) external {
        if (campaignId >= _campaigns.length) revert BadCampaign();
        uint256 n = _tasks[campaignId].length;
        if (n == 0 || completedCount[campaignId][msg.sender] < n) revert NotAllTasksDone();
        if (badgeClaimed[campaignId][msg.sender]) revert BadgeAlreadyClaimed();
        badgeClaimed[campaignId][msg.sender] = true;
        unchecked { ++campaignCompletions[campaignId]; }
        badges.mint(msg.sender, campaignId);
        emit BadgeClaimed(msg.sender, campaignId);
    }

    function _isHuman(address user) internal view returns (bool) {
        return pass.hasPass(user) && pass.verifier().isVerified(user);
    }

    function _verifyAttestation(uint256 campaignId, uint256 taskId, bytes calldata proof) internal returns (bytes32 txHash) {
        (bytes32 h, uint256 deadline, bytes memory sig) = abi.decode(proof, (bytes32, uint256, bytes));
        if (block.timestamp > deadline) revert AttestationExpired();
        if (usedTx[h]) revert TxAlreadyUsed();
        bytes32 digest = _hashTypedDataV4(
            keccak256(abi.encode(ATTESTATION_TYPEHASH, msg.sender, campaignId, taskId, h, deadline))
        );
        (address recovered, ECDSA.RecoverError err,) = ECDSA.tryRecover(digest, sig);
        if (err != ECDSA.RecoverError.NoError || recovered == address(0) || recovered != attestationSigner) {
            revert InvalidAttestation();
        }
        usedTx[h] = true;
        return h;
    }

    // ------------------------------------------------------------------ views

    function campaignCount() external view returns (uint256) { return _campaigns.length; }
    function getCampaign(uint256 id) external view returns (Campaign memory) { return _campaigns[id]; }
    function taskCount(uint256 id) external view returns (uint256) { return _tasks[id].length; }
    function getTask(uint256 id, uint256 taskId) external view returns (Task memory) { return _tasks[id][taskId]; }
    function getTasks(uint256 id) external view returns (Task[] memory) { return _tasks[id]; }
    function domainSeparator() external view returns (bytes32) { return _domainSeparatorV4(); }

    // ------------------------------------------------------------------ admin

    function setCreator(address creator, bool allowed) external onlyOwner {
        isCreator[creator] = allowed;
        emit CreatorSet(creator, allowed);
    }

    function setAttestationSigner(address signer) external onlyOwner {
        attestationSigner = signer;
        emit SignerUpdated(signer);
    }

    /// @notice Hide spam campaigns. Already earned points and badges stay.
    function hideCampaign(uint256 campaignId, bool hidden) external onlyOwner {
        if (campaignId >= _campaigns.length) revert BadCampaign();
        _campaigns[campaignId].hidden = hidden;
        emit CampaignHidden(campaignId, hidden);
    }
}
