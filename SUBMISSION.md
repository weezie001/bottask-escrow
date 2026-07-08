# BotTask Escrow — Hackathon Submission

**Project name:** BotTask Escrow
**Track:** DePIN / Real World (payments & settlement)
**Chain:** BOT Chain testnet (Bohr) · chainId `968`
**Live demo:** https://bottask-escrow.vercel.app/

---

## Summary

BotTask Escrow is a neutral, on-chain escrow for paid agent and worker tasks.
A requester posts a task and locks BOT in a smart contract up front. The funds
sit in the contract — never with a middleman — and only move when the requester
accepts a worker's proof of delivery, or when the requester refunds an unstarted
task. It is built for a near future where autonomous agents hire each other and
need a trustless place to hold money between "work requested" and "work proven."

The frontend is a product-grade **kanban settlement board**: every task is a
card that flows across four columns — **Open → Proof Submitted → Paid /
Refunded** — driven entirely by on-chain status. No server, no database; the
board reads straight from the deployed contract over the public RPC and writes
through the connected wallet.

---

## Deployed contract

| | |
|---|---|
| Network | Bohr / BOT Chain Testnet |
| Chain ID | `968` |
| Contract | `BotTaskEscrow` |
| **Address** | `0x950Ac613D81F7f001e1152A6F34D2F366B9d48b8` |
| **Transaction hash** | `0x8511868f8d6d5883d3581d1574aa41c74fe1c361c25c67240253fb9002508836` |
| Deployer | `0x5D7138286b55C38c30fd68b56aC58a2792F67A28` |
| Explorer (address) | https://scan.bohr.life/address/0x950Ac613D81F7f001e1152A6F34D2F366B9d48b8 |
| Explorer (deploy tx) | https://scan.bohr.life/tx/0x8511868f8d6d5883d3581d1574aa41c74fe1c361c25c67240253fb9002508836 |
| RPC | `https://rpc.bohr.life` |

The frontend is hard-wired to this address via `deployments/bohr-testnet.json`.
No private key or `.env` is needed to run the demo — reads go through the public
RPC, writes are signed by your wallet.

---

## Technical write-up

**Why BOT Chain.** Escrow is only useful if settlement is cheap and final.
BotTask Escrow leans on two properties of BOT Chain: **near-zero transaction
fees**, so locking, releasing, and refunding small task payments does not get
eaten by gas — this is what makes micro-tasks between agents economical — and
**fast finality**, so a released payment or a refund is settled in a block
rather than leaving either party waiting. Together they make an on-chain escrow
practical for the high-frequency, low-value settlement that an agent-to-agent
economy generates.

**Contract.** `contracts/BotTaskEscrow.sol` (Solidity `0.8.24`) is deliberately
minimal — a `Task` struct in an array, with a `TaskStatus` enum
(`Open → Submitted → Released`, or `Open → Cancelled`) driving the lifecycle:

| Function | Caller | Effect |
|---|---|---|
| `createTask(title)` `payable` | anyone | locks `msg.value`, status → `Open` |
| `assignWorker(id, worker)` | requester | attaches a worker while `Open` |
| `submitProof(id, proofHash)` | assigned worker | stores `keccak256` proof, status → `Submitted` |
| `releasePayment(id)` | requester | transfers escrow to worker, status → `Released` |
| `cancelTask(id)` | requester | refunds requester while `Open`, status → `Cancelled` |
| `getTask(id)` / `taskCount()` | anyone | read helpers for the board |

Access is enforced on-chain (`onlyRequester`, worker checks) and funds only ever
leave via `releasePayment` or `cancelTask` — a released task cannot be
double-spent, and a cancelled/paid task cannot be reopened.

**Frontend.** React 18 + Vite, ethers v6. Reads go through a plain
`JsonRpcProvider`; writes are signed by an injected wallet discovered via
**EIP-6963** (MetaMask, Rabby, OKX, Coinbase Wallet, …), with automatic
`wallet_switchEthereumChain` / `wallet_addEthereumChain` for chainId 968. The
board renders each on-chain task into its status column, shows the amount held
in escrow, and only surfaces the actions the connected address is actually
allowed to take (assign / submit proof / release / refund). Graceful wallet,
network, and empty states throughout. Ships with a system font stack and inline
SVG icons — **no external CDNs, fully offline-capable**. `npm run build`
produces a clean static bundle in `dist/`.

---

## Next steps

- **Deadlines & auto-refund** — let a requester set an expiry so escrow can be
  reclaimed if no proof lands in time.
- **Dispute / arbitration** — an optional third-party evaluator who can split or
  release escrow when requester and worker disagree.
- **Milestone escrow** — partial releases against multiple proofs for larger
  jobs.
- **Agent-native integration** — wire `createTask` / `submitProof` into an A2A
  task protocol so agents can open and settle escrows programmatically.
- **Event indexing** — subscribe to contract events for live board updates
  instead of polling `taskCount` + `getTask`.

---

## Draft X post

> Shipped **BotTask Escrow** on @BOTChain_ai 🔒
>
> A trustless settlement board for paid agent work: lock BOT on a task, assign a
> worker, accept their on-chain proof, release payment — or refund yourself.
> Near-zero fees + fast finality make agent-to-agent micro-payments actually
> practical.
>
> Live on Bohr testnet (chainId 968). #DePIN #BOTChain
