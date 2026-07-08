// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BotTaskEscrow
/// @notice Neutral escrow for paid agent/worker tasks. A requester locks BOT
///         when creating a task; the funds only move when the requester
///         releases them to a worker who has submitted proof, or when the
///         requester cancels an unstarted task for a refund.
/// @dev Lifecycle: Open -> Submitted -> Released, or Open -> Cancelled.
contract BotTaskEscrow {
    enum TaskStatus {
        Open,
        Submitted,
        Released,
        Cancelled
    }

    struct Task {
        address requester;
        address payable worker;
        uint256 amount;
        string title;
        bytes32 proofHash;
        TaskStatus status;
    }

    Task[] private tasks;

    event TaskCreated(uint256 indexed taskId, address indexed requester, uint256 amount, string title);
    event WorkerAssigned(uint256 indexed taskId, address indexed worker);
    event ProofSubmitted(uint256 indexed taskId, bytes32 proofHash);
    event PaymentReleased(uint256 indexed taskId, address indexed worker, uint256 amount);
    event TaskCancelled(uint256 indexed taskId);

    modifier onlyRequester(uint256 taskId) {
        require(tasks[taskId].requester == msg.sender, "not requester");
        _;
    }

    function createTask(string calldata title) external payable returns (uint256 taskId) {
        require(msg.value > 0, "funding required");

        taskId = tasks.length;
        tasks.push(Task({
            requester: msg.sender,
            worker: payable(address(0)),
            amount: msg.value,
            title: title,
            proofHash: bytes32(0),
            status: TaskStatus.Open
        }));

        emit TaskCreated(taskId, msg.sender, msg.value, title);
    }

    function assignWorker(uint256 taskId, address payable worker) external onlyRequester(taskId) {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Open, "task not open");
        require(worker != address(0), "invalid worker");
        task.worker = worker;
        emit WorkerAssigned(taskId, worker);
    }

    function submitProof(uint256 taskId, bytes32 proofHash) external {
        Task storage task = tasks[taskId];
        require(task.worker == msg.sender, "not worker");
        require(task.status == TaskStatus.Open, "task not open");
        task.proofHash = proofHash;
        task.status = TaskStatus.Submitted;
        emit ProofSubmitted(taskId, proofHash);
    }

    function releasePayment(uint256 taskId) external onlyRequester(taskId) {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Submitted, "proof not submitted");
        task.status = TaskStatus.Released;
        task.worker.transfer(task.amount);
        emit PaymentReleased(taskId, task.worker, task.amount);
    }

    function cancelTask(uint256 taskId) external onlyRequester(taskId) {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Open, "cannot cancel");
        task.status = TaskStatus.Cancelled;
        payable(task.requester).transfer(task.amount);
        emit TaskCancelled(taskId);
    }

    function taskCount() external view returns (uint256) {
        return tasks.length;
    }

    function getTask(uint256 taskId) external view returns (Task memory) {
        require(taskId < tasks.length, "task not found");
        return tasks[taskId];
    }
}
