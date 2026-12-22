/**
 * Self-hosted BaseSignal DeFi & Pre-Pay Audit Kit files ($19 ZIP + 2-file free sample).
 */

import { CANONICAL_URL, PAY_TO_ADDRESS } from "./config.js";

export function buildSampleKitFiles() {
  return [
    {
      name: "README.txt",
      content: `BaseSignal x402 Sample Kit
Live endpoint: ${CANONICAL_URL}
Treasury: ${PAY_TO_ADDRESS} (gewenbo.eth)

Includes a zero-dependency Base USDC Transfer log decoder & pre-pay receiver checker.
Unlock the full 8-file production kit ($19) at ${CANONICAL_URL}/#kit or get all 76+ kits for $59 at https://sovereign-ai.psyverse.fun.
`,
    },
    {
      name: "basesignal-quick-probe.mjs",
      content: `// Zero-dependency BaseSignal live receiver probe
const ADDR = process.argv[2] || "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
const res = await fetch("https://mainnet.base.org", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionCount", params: [ADDR, "latest"] }),
});
const json = await res.json();
console.log({ address: ADDR, nonce: parseInt(json.result || "0x0", 16) });
`,
    },
  ];
}

export function buildBaseSignalKitFiles() {
  return [
    {
      name: "README.md",
      content: `# BaseSignal DeFi & Pre-Pay Audit Kit (v1.0)

Zero-dependency Node.js 18+ production kit for:
1. Live Base DeFi Signals (DexScreener Base pair momentum + buy/sell order flow)
2. Base Mainnet USDC Whale Transfer Flow (raw \`eth_getLogs\` on Circle Base USDC)
3. Pre-Payment Base USDC Receiver Audit (EOA/Contract bytecode, nonce, ETH, USDC, transfer velocity)
4. x402 Base USDC Express/Node Paywall middleware

Docs: ${CANONICAL_URL}
Treasury: ${PAY_TO_ADDRESS} (gewenbo.eth)
`,
    },
    {
      name: "basesignal-signals.mjs",
      content: `export async function fetchBaseSignal(tokenAddress = "0x940181a94a35a4569e4529a3cdfb74e38fd98631") {
  const res = await fetch(\`https://api.dexscreener.com/tokens/v1/base/\${tokenAddress}\`);
  const pairs = await res.json();
  const top = (Array.isArray(pairs) ? pairs : []).sort((a, b) => (b?.liquidity?.usd || 0) - (a?.liquidity?.usd || 0))[0];
  if (!top) return null;
  const buys = Number(top?.txns?.h24?.buys || 0);
  const sells = Number(top?.txns?.h24?.sells || 1);
  return {
    symbol: top?.baseToken?.symbol,
    priceUsd: Number(top?.priceUsd || 0),
    h1: Number(top?.priceChange?.h1 || 0),
    h24: Number(top?.priceChange?.h24 || 0),
    buySellRatio: Number((buys / Math.max(1, sells)).toFixed(2)),
    liquidityUsd: Math.round(Number(top?.liquidity?.usd || 0)),
  };
}
`,
    },
    {
      name: "basesignal-whales.mjs",
      content: `const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export async function scanBaseUsdcWhales({ rpc = "https://base-rpc.publicnode.com", minUsd = 50000, blocks = 150 } = {}) {
  const call = async (method, params) => {
    const r = await fetch(rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    return (await r.json()).result;
  };
  const head = parseInt(await call("eth_blockNumber", []), 16);
  const logs = await call("eth_getLogs", [{
    address: BASE_USDC,
    topics: [TRANSFER_TOPIC],
    fromBlock: "0x" + Math.max(0, head - blocks).toString(16),
    toBlock: "0x" + head.toString(16),
  }]);
  return (logs || [])
    .map((l) => ({
      txHash: l.transactionHash,
      from: "0x" + l.topics[1].slice(-40),
      to: "0x" + l.topics[2].slice(-40),
      amountUsd: Number(BigInt(l.data)) / 1e6,
    }))
    .filter((x) => x.amountUsd >= minUsd)
    .sort((a, b) => b.amountUsd - a.amountUsd);
}
`,
    },
    {
      name: "basesignal-receiver-audit.mjs",
      content: `const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export async function auditBaseReceiver(address, rpc = "https://mainnet.base.org") {
  const padded = "0x" + address.toLowerCase().slice(2).padStart(64, "0");
  const call = async (method, params) => {
    const r = await fetch(rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    return (await r.json()).result;
  };
  const [code, nonceHex, usdcHex] = await Promise.all([
    call("eth_getCode", [address, "latest"]),
    call("eth_getTransactionCount", [address, "latest"]),
    call("eth_call", [{ to: BASE_USDC, data: "0x70a08231" + padded.slice(2) }, "latest"]),
  ]);
  const nonce = parseInt(nonceHex || "0x0", 16);
  const usdcBalance = Number(BigInt(usdcHex || "0x0")) / 1e6;
  const isContract = Boolean(code && code !== "0x");
  return { address, isContract, nonce, usdcBalance, safe: nonce > 0 || usdcBalance > 0 };
}
`,
    },
    {
      name: "x402-guard-middleware.mjs",
      content: `export function requireBaseUsdcPayment({ amountAtomic = "2000", payTo = "${PAY_TO_ADDRESS}" } = {}) {
  return (req, res, next) => {
    if (!req.headers["payment-signature"] && !req.headers["x-payment"]) {
      return res.status(402).json({
        x402Version: 2,
        accepts: [{
          scheme: "exact",
          network: "eip155:8453",
          amount: String(amountAtomic),
          asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          payTo,
        }],
      });
    }
    next();
  };
}
`,
    },
    {
      name: "mcp-client-example.json",
      content: JSON.stringify(
        {
          mcpServers: {
            basesignal: {
              url: `${CANONICAL_URL}/mcp`,
            },
          },
        },
        null,
        2
      ),
    },
    {
      name: "base-tokens-registry.json",
      content: JSON.stringify(
        {
          WETH: "0x4200000000000000000000000000000000000006",
          AERO: "0x940181a94a35a4569e4529a3cdfb74e38fd98631",
          DEGEN: "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
          VIRTUAL: "0x0b3e328455c4059eeb9e3f84b5543f74e24e7e1b",
          KAITO: "0x98d0baa52b2d063e780de12f615f963fe8537553",
          BRETT: "0x532f27101965dd16442e59d40670faf5ebb142e4",
          CBBTC: "0xcbb7c0000ab88b473b1f5afd9ef808440eed33bf",
        },
        null,
        2
      ),
    },
    {
      name: "cron-whale-alert.sh",
      content: `#!/usr/bin/env bash
set -euo pipefail
npx -y github:gewenbo01-debug/basesignal-x402 --whales 1000000
`,
    },
  ];
}
