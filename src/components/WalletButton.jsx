import React, { useEffect, useRef, useState } from "react";
import { connect, discoverWallets } from "../lib/network.js";

const abbreviate = (value) =>
  value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "Connect wallet";

export function WalletButton({ account, onConnected }) {
  const [wallets, setWallets] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const boxRef = useRef(null);

  useEffect(() => {
    discoverWallets().then(setWallets).catch(() => setWallets([]));
  }, []);

  useEffect(() => {
    const onClickAway = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  async function pick(provider) {
    try {
      setError("");
      const address = await connect(provider);
      onConnected(address);
      setOpen(false);
    } catch (err) {
      setError(err.shortMessage || err.message);
    }
  }

  const options = wallets.length
    ? wallets
    : [{ info: { name: "Injected wallet", rdns: "window.ethereum" }, provider: window.ethereum }];

  return (
    <div className="wallet" ref={boxRef}>
      <button
        type="button"
        className={account ? "wallet__pill wallet__pill--live" : "wallet__pill"}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="wallet__dot" aria-hidden="true" />
        {abbreviate(account)}
      </button>

      {open && (
        <div className="wallet__menu" role="menu">
          <p className="wallet__menu-head">Choose a wallet</p>
          {options.map((w) => (
            <button
              key={w.info.rdns || w.info.name}
              type="button"
              className="wallet__option"
              onClick={() => pick(w.provider)}
            >
              {w.info.icon && <img src={w.info.icon} alt="" width="20" height="20" />}
              <span>{w.info.name}</span>
            </button>
          ))}
          {error && <p className="wallet__error">{error}</p>}
        </div>
      )}
    </div>
  );
}
