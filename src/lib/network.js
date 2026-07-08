// Wallet + BOT Chain network helpers.
// Uses EIP-6963 discovery so any injected EVM wallet (MetaMask, Rabby, OKX,
// Coinbase Wallet, ...) can be selected, with a graceful window.ethereum fallback.

export const BOHR = {
  chainIdHex: "0x3c8", // 968
  chainIdDecimal: 968,
  name: "Bohr / BOT Chain Testnet",
  rpcUrl: "https://rpc.bohr.life",
  explorer: "https://scan.bohr.life",
  token: { name: "BOT", symbol: "BOT", decimals: 18 }
};

let activeProvider = null;

// Collect injected wallets announced over EIP-6963 within a short window.
export async function discoverWallets() {
  const found = new Map();

  const collect = (event) => {
    const { info, provider } = event.detail;
    found.set(info.rdns || info.name, { info, provider });
  };

  window.addEventListener("eip6963:announceProvider", collect);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  await new Promise((done) => setTimeout(done, 220));
  window.removeEventListener("eip6963:announceProvider", collect);

  const already = [...found.values()].some((w) => w.provider === window.ethereum);
  if (window.ethereum && !already) {
    found.set("window.ethereum", {
      info: { name: window.ethereum.isMetaMask ? "MetaMask" : "Injected Wallet", rdns: "window.ethereum" },
      provider: window.ethereum
    });
  }

  return [...found.values()];
}

// Make sure the wallet is pointed at Bohr, adding the chain if it is unknown.
export async function switchToBohr(provider) {
  if (!provider) throw new Error("No EVM wallet detected in this browser.");

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BOHR.chainIdHex }]
    });
  } catch (err) {
    if (err.code !== 4902) throw err;
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId: BOHR.chainIdHex,
        chainName: BOHR.name,
        nativeCurrency: BOHR.token,
        rpcUrls: [BOHR.rpcUrl],
        blockExplorerUrls: [BOHR.explorer]
      }]
    });
  }
}

export async function connect(provider) {
  const chosen = provider || (await discoverWallets())[0]?.provider;
  if (!chosen) throw new Error("Install MetaMask, Rabby, OKX or another EVM wallet to continue.");

  activeProvider = chosen;
  await switchToBohr(chosen);
  const [address] = await chosen.request({ method: "eth_requestAccounts" });
  return address;
}

export function currentProvider() {
  return activeProvider || window.ethereum;
}
