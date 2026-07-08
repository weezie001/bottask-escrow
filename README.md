# BotTask Escrow

**Post a task, lock the payment, release it only when the work is proven.**

BotTask Escrow is a small settlement layer for paid agent work. A requester
funds a task up front; the money sits in a smart contract — not with any
middleman — and only moves when the requester accepts the worker's proof of
delivery, or refunds themselves if nothing lands. It is built for a world where
autonomous agents hire each other and need a neutral place to hold funds.

The whole thing is a single-page board. Each task is a card that moves across
four lanes as its on-chain status changes:

```
Open  ──▶  Proof Submitted  ──▶  Paid
  └──────────────────────────▶  Refunded
```

Everything you see on the board is read straight from the deployed contract on
BOT Chain testnet. There is no server and no database.

---

## Live contract

| | |
|---|---|
| Network | Bohr / BOT Chain Testnet |
| Chain ID | `968` |
| Contract | `BotTaskEscrow` |
| Address | `0x950Ac613D81F7f001e1152A6F34D2F366B9d48b8` |
| Explorer | https://scan.bohr.life/address/0x950Ac613D81F7f001e1152A6F34D2F366B9d48b8 |
| RPC | `https://rpc.bohr.life` |
| Token | `BOT` |

The frontend is hard-wired to this address (see `deployments/bohr-testnet.json`).
You do **not** need a private key or an `.env` file to run the demo.

---

## What you can do in the app

1. **Connect a wallet** — MetaMask, Rabby, OKX, Coinbase Wallet or any injected
   EVM wallet (discovered via EIP-6963). The app offers to add/switch to Bohr.
2. **Fund a task** — give it a title and an amount of BOT; the funds are locked
   in escrow the moment the transaction confirms.
3. **Assign a worker** — as the requester, point the task at a worker address.
4. **Submit proof** — as the assigned worker, submit a proof reference; it is
   hashed with `keccak256` and stored on-chain.
5. **Release or refund** — as the requester, release the escrow to the worker
   once proof is in, or cancel an unstarted task to get your funds back.

The board only shows the actions you are actually allowed to take on a given
task, based on which address is connected.

---

## Run it

```bash
npm install
npm run dev      # opens the board at http://127.0.0.1:5230
```

Production build:

```bash
npm run build    # outputs to dist/
npm run serve    # preview the built board at http://127.0.0.1:5231
```

The UI ships with a system font stack and inline SVG icons, so it renders fully
offline with no CDN or external asset fetches.

---

## Contract shape

`contracts/BotTaskEscrow.sol` is deliberately minimal — a task is a struct in an
array, and the status enum drives the whole lifecycle:

| Function | Who | Effect |
|---|---|---|
| `createTask(title)` `payable` | anyone | locks `msg.value`, status → `Open` |
| `assignWorker(id, worker)` | requester | attaches a worker while `Open` |
| `submitProof(id, hash)` | assigned worker | status → `Submitted` |
| `releasePayment(id)` | requester | pays worker, status → `Released` |
| `cancelTask(id)` | requester | refunds requester while `Open` |
| `getTask(id)` / `taskCount()` | anyone | read helpers for the board |

---

## Project layout

```
contracts/BotTaskEscrow.sol      the deployed escrow contract
deployments/bohr-testnet.json    the live address + deploy tx hash
scripts/deploy.cjs               hardhat deploy (only needed to redeploy)
hardhat.config.cjs               Bohr testnet config
src/
  main.jsx                       React entry
  TaskBoard.jsx                  the kanban board + task cards
  lib/network.js                 wallet discovery + Bohr chain switching
  lib/escrow.js                  contract binding + board reads
  components/                    WalletButton + inline icon set
  styles/board.css              the light indigo/slate theme
```

## Redeploying (optional)

You only need this if you want your own instance — the submitted demo already
points at the live contract above.

```bash
cp .env.example .env             # add a funded Bohr testnet key
npm run contracts:compile
npm run contracts:deploy
```

## License

MIT
