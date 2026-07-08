// Thin binding to the deployed BotTaskEscrow contract on BOT Chain testnet.
// Read calls go through a plain JSON-RPC provider (no wallet required);
// write calls are signed by the connected wallet.

import { ethers } from "ethers";
import deployment from "../../deployments/bohr-testnet.json";
import { BOHR, currentProvider, switchToBohr } from "./network.js";

export const ESCROW_ADDRESS = deployment.address;
export const ESCROW_EXPLORER = deployment.explorerAddress;
export const DEPLOY_TX = deployment.transactionHash;

// Lifecycle states, mirrored from the on-chain TaskStatus enum.
export const LANES = [
  { key: 0, name: "Open", note: "Funded, awaiting a worker" },
  { key: 1, name: "Proof Submitted", note: "Worker delivered proof" },
  { key: 2, name: "Paid", note: "Escrow released to worker" },
  { key: 3, name: "Refunded", note: "Cancelled, funds returned" }
];

export const ESCROW_ABI = [
  "function taskCount() view returns (uint256)",
  "function getTask(uint256 taskId) view returns (tuple(address requester,address worker,uint256 amount,string title,bytes32 proofHash,uint8 status))",
  "function createTask(string title) payable returns (uint256)",
  "function assignWorker(uint256 taskId,address worker)",
  "function submitProof(uint256 taskId,bytes32 proofHash)",
  "function releasePayment(uint256 taskId)",
  "function cancelTask(uint256 taskId)"
];

function readProvider() {
  return new ethers.JsonRpcProvider(BOHR.rpcUrl, BOHR.chainIdDecimal);
}

// read = view-only contract; write = wallet-signed contract.
export async function escrowContract({ write = false } = {}) {
  if (!write) {
    return new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, readProvider());
  }
  const injected = currentProvider();
  if (!injected) throw new Error("Connect a wallet before sending a transaction.");
  await switchToBohr(injected);
  const signer = await new ethers.BrowserProvider(injected).getSigner();
  return new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, signer);
}

// Pull every task the contract knows about, newest first, for the board view.
export async function fetchBoard() {
  const contract = await escrowContract();
  const total = Number(await contract.taskCount());
  const ids = [...Array(total).keys()];

  const rows = await Promise.all(ids.map(async (id) => {
    const t = await contract.getTask(id);
    return {
      id,
      requester: t.requester,
      worker: t.worker,
      amount: t.amount,
      title: t.title,
      proofHash: t.proofHash,
      status: Number(t.status)
    };
  }));

  return rows.reverse();
}
