import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BotTask Escrow runs entirely client-side and talks straight to the
// BOT Chain testnet RPC, so no proxy or backend is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5230
  },
  preview: {
    host: "127.0.0.1",
    port: 5231
  }
});
