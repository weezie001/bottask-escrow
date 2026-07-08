import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import {
  ESCROW_ADDRESS,
  ESCROW_EXPLORER,
  LANES,
  escrowContract,
  fetchBoard
} from "./lib/escrow.js";
import { WalletButton } from "./components/WalletButton.jsx";
import {
  IconArrow,
  IconCoin,
  IconLock,
  IconPlus,
  IconRefresh,
  IconShield,
  IconUser
} from "./components/icons.jsx";

const abbreviate = (v) => (v ? `${v.slice(0, 6)}…${v.slice(-4)}` : "—");
const ZERO = "0x0000000000000000000000000000000000000000";

const emptyForm = { title: "", amount: "0.01", worker: "", proofText: "" };

export default function TaskBoard() {
  const [account, setAccount] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState({ tone: "idle", text: "Reading escrow ledger from BOT Chain…" });
  const [form, setForm] = useState(emptyForm);
  const [selectedId, setSelectedId] = useState(null);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const board = await fetchBoard();
      setTasks(board);
      setBanner({ tone: "idle", text: `Ledger synced — ${board.length} task${board.length === 1 ? "" : "s"} on-chain.` });
    } catch (err) {
      setBanner({ tone: "warn", text: `Could not read the contract: ${err.shortMessage || err.message}` });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function send(label, run) {
    if (!account) {
      setBanner({ tone: "warn", text: "Connect a wallet first." });
      return;
    }
    try {
      setBanner({ tone: "pending", text: `Confirm “${label}” in your wallet…` });
      const contract = await escrowContract({ write: true });
      const tx = await run(contract);
      setBanner({ tone: "pending", text: `Submitted ${abbreviate(tx.hash)} — waiting for a block…` });
      await tx.wait();
      setBanner({ tone: "ok", text: `“${label}” settled on BOT Chain.` });
      await refresh();
    } catch (err) {
      setBanner({ tone: "warn", text: err.shortMessage || err.reason || err.message });
    }
  }

  const createTask = () =>
    send("Fund new task", (c) =>
      c.createTask(form.title.trim() || "Untitled task", { value: ethers.parseEther(form.amount || "0") })
    ).then(() => setForm(emptyForm));

  const assignWorker = (id) => send("Assign worker", (c) => c.assignWorker(id, form.worker.trim()));
  const submitProof = (id) => send("Submit proof", (c) => c.submitProof(id, ethers.id(form.proofText.trim() || "proof")));
  const releasePayment = (id) => send("Release payment", (c) => c.releasePayment(id));
  const refundTask = (id) => send("Refund requester", (c) => c.cancelTask(id));

  const lanes = useMemo(() => {
    return LANES.map((lane) => ({
      ...lane,
      items: tasks.filter((t) => t.status === lane.key)
    }));
  }, [tasks]);

  const totalLocked = useMemo(
    () => tasks.filter((t) => t.status === 0 || t.status === 1).reduce((sum, t) => sum + t.amount, 0n),
    [tasks]
  );

  const me = account.toLowerCase();

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar__brand">
          <span className="topbar__mark"><img src="/logo.svg" width="42" height="42" alt="BotTask Escrow" /></span>
          <div>
            <strong>BotTask Escrow</strong>
            <small>Settlement board for agent work</small>
          </div>
        </div>
        <div className="topbar__meta">
          <a className="chip chip--link" href={ESCROW_EXPLORER} target="_blank" rel="noreferrer">
            <IconLock /> {abbreviate(ESCROW_ADDRESS)}
          </a>
          <span className="chip">Bohr · 968</span>
          <WalletButton account={account} onConnected={(a) => { setAccount(a); refresh(); }} />
        </div>
      </header>

      <section className="trust">
        <div className="trust__value">
          <span className="trust__label"><IconCoin /> Held in escrow now</span>
          <strong>{ethers.formatEther(totalLocked)} BOT</strong>
          <small>Locked in the contract until proof is accepted or a task is refunded.</small>
        </div>
        <ol className="pipeline">
          {LANES.map((lane, i) => (
            <li key={lane.key}>
              <span className={`pipeline__step pipeline__step--${lane.key}`}>{lane.name}</span>
              {i < LANES.length - 1 && <IconArrow className="pipeline__arrow" />}
            </li>
          ))}
        </ol>
        <button className="btn btn--ghost" onClick={refresh} disabled={loading}>
          <IconRefresh /> {loading ? "Syncing…" : "Refresh"}
        </button>
      </section>

      <section className={`status status--${banner.tone}`}>{banner.text}</section>

      <section className="composer">
        <div className="composer__head">
          <IconPlus /> <h2>Fund a new task</h2>
        </div>
        <div className="composer__grid">
          <label>
            Task title
            <input
              placeholder="Label a dataset of 500 images"
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
            />
          </label>
          <label>
            Escrow amount (BOT)
            <input
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setField("amount", e.target.value)}
            />
          </label>
          <button className="btn btn--primary" onClick={createTask}>
            <IconLock /> Lock funds & post
          </button>
        </div>
        <p className="composer__note">
          Posting locks your BOT in the contract. It only moves when you release it to a worker or refund yourself.
        </p>
      </section>

      <section className="board">
        {lanes.map((lane) => (
          <div className="lane" key={lane.key}>
            <div className={`lane__head lane__head--${lane.key}`}>
              <h3>{lane.name}</h3>
              <span className="lane__count">{lane.items.length}</span>
            </div>
            <p className="lane__note">{lane.note}</p>
            <div className="lane__body">
              {lane.items.length === 0 && <p className="lane__empty">No tasks here yet.</p>}
              {lane.items.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  me={me}
                  open={selectedId === task.id}
                  onToggle={() => setSelectedId(selectedId === task.id ? null : task.id)}
                  form={form}
                  setField={setField}
                  onAssign={() => assignWorker(task.id)}
                  onProof={() => submitProof(task.id)}
                  onRelease={() => releasePayment(task.id)}
                  onRefund={() => refundTask(task.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      <footer className="foot">
        <span>Contract</span>
        <a href={ESCROW_EXPLORER} target="_blank" rel="noreferrer">{ESCROW_ADDRESS}</a>
        <span>on BOT Chain testnet · verify every state change on the explorer.</span>
      </footer>
    </div>
  );
}

function TaskCard({ task, me, open, onToggle, form, setField, onAssign, onProof, onRelease, onRefund }) {
  const hasWorker = task.worker && task.worker !== ZERO;
  const isRequester = me && task.requester.toLowerCase() === me;
  const isWorker = hasWorker && task.worker.toLowerCase() === me;

  return (
    <article className={`card card--${task.status}`}>
      <button className="card__top" onClick={onToggle}>
        <span className="card__id">#{task.id}</span>
        <span className="card__title">{task.title || "Untitled task"}</span>
        <span className="card__amount">{ethers.formatEther(task.amount)} BOT</span>
      </button>

      <div className="card__people">
        <span><IconUser /> requester {abbreviate(task.requester)}{isRequester && " · you"}</span>
        <span><IconUser /> worker {hasWorker ? abbreviate(task.worker) : "unassigned"}{isWorker && " · you"}</span>
      </div>

      {open && (
        <div className="card__actions">
          {task.status === 0 && isRequester && !hasWorker && (
            <div className="act">
              <label>
                Worker address
                <input
                  placeholder="0x…"
                  value={form.worker}
                  onChange={(e) => setField("worker", e.target.value)}
                />
              </label>
              <button className="btn btn--primary" onClick={onAssign}>Assign worker</button>
            </div>
          )}

          {task.status === 0 && isWorker && (
            <div className="act">
              <label>
                Proof reference (hashed on-chain)
                <input
                  placeholder="ipfs://… or a commit URL"
                  value={form.proofText}
                  onChange={(e) => setField("proofText", e.target.value)}
                />
              </label>
              <button className="btn btn--primary" onClick={onProof}>Submit proof</button>
            </div>
          )}

          {task.status === 1 && (
            <div className="act">
              <p className="act__proof">Proof hash: <code>{abbreviate(task.proofHash)}</code></p>
              {isRequester && <button className="btn btn--pay" onClick={onRelease}><IconCoin /> Release payment</button>}
            </div>
          )}

          {task.status === 0 && isRequester && (
            <button className="btn btn--ghost" onClick={onRefund}>Cancel & refund</button>
          )}

          {task.status >= 2 && <p className="act__done">This task is closed. See it on the explorer.</p>}

          {!isRequester && !isWorker && (
            <p className="act__hint">Connect as the requester or assigned worker to act on this task.</p>
          )}
        </div>
      )}
    </article>
  );
}
