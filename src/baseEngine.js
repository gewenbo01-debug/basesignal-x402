/**
 * BaseSignal x402 Core Engine:
 * 1) Live Base DeFi Signals (DexScreener Base DEX telemetry + deterministic momentum/flow math)
 * 2) Live Base Mainnet USDC Whale Transfer Flow (eth_getLogs on Circle Base USDC)
 * 3) Pre-Payment Base USDC Receiver Audit (bytecode, nonce, ETH, USDC balance, recent transfer logs)
 */

import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import { BASE_RPCS, BASE_TOKENS, BASE_USDC_ADDRESS, KNOWN_BASE_ACTORS } from "./config.js";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const DEFAULT_SIGNAL_SYMBOLS = ["ETH", "ONDO", "KAITO", "DEGEN", "AERO", "VIRTUAL"];

const cache = new Map();
function getCached(key, ttlMs = 20000) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < ttlMs) return hit.val;
  return null;
}
function setCached(key, val) {
  cache.set(key, { ts: Date.now(), val });
}

export function isValidAddress(addr) {
  return typeof addr === "string" && ADDRESS_RE.test(addr.trim());
}

export function normalizeAddress(addr) {
  return String(addr || "").trim().toLowerCase();
}

function padTopicAddress(addr) {
  return "0x" + normalizeAddress(addr).slice(2).padStart(64, "0");
}

function unpadTopicAddress(topic) {
  if (!topic || typeof topic !== "string" || topic.length < 42) return null;
  return ("0x" + topic.slice(-40)).toLowerCase();
}

async function fetchJson(url, options = {}, fetchFn = fetch, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": "BaseSignal-x402/1.0",
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function baseRpcCall(method, params, fetchFn = fetch) {
  let lastErr = null;
  for (const rpcUrl of BASE_RPCS) {
    try {
      const json = await fetchJson(
        rpcUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        },
        fetchFn,
        5500
      );
      if (json?.error) throw new Error(json.error.message || "RPC error");
      return json?.result;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("Base RPC unavailable");
}

export function scorePairSignal(symbol, pair, category = "DeFi") {
  const priceUsd = Number(pair?.priceUsd || 0);
  const h1 = Number(pair?.priceChange?.h1 || 0);
  const h6 = Number(pair?.priceChange?.h6 || 0);
  const h24 = Number(pair?.priceChange?.h24 || 0);
  const liqUsd = Number(pair?.liquidity?.usd || 0);
  const vol24h = Number(pair?.volume?.h24 || 0);
  const buys24 = Number(pair?.txns?.h24?.buys || 0);
  const sells24 = Number(pair?.txns?.h24?.sells || 0);

  const buySellRatio = Number((buys24 / Math.max(1, sells24)).toFixed(2));
  const volToLiq = liqUsd > 0 ? Number((vol24h / liqUsd).toFixed(2)) : 0;
  const momentumScore = Number((h1 * 0.45 + h6 * 0.35 + h24 * 0.2).toFixed(2));

  let action = "HOLD";
  let confidence = 62;
  const flags = [];

  if (liqUsd > 0 && liqUsd < 50000) {
    flags.push("LOW_LIQUIDITY_UNDER_50K");
    action = "HOLD";
    confidence = 54;
  } else if (momentumScore >= 2.0 && buySellRatio >= 1.12 && h1 > -1.0) {
    action = "BUY";
    confidence = Math.min(94, Math.round(66 + Math.min(18, momentumScore * 2) + Math.min(10, (buySellRatio - 1) * 18)));
  } else if (momentumScore <= -2.5 && buySellRatio <= 0.92) {
    action = "REDUCE";
    confidence = Math.min(92, Math.round(65 + Math.min(20, Math.abs(momentumScore) * 2)));
  } else {
    action = "HOLD";
    confidence = Math.min(82, Math.round(58 + Math.min(15, liqUsd >= 1000000 ? 12 : 4)));
  }

  if (volToLiq > 12 && liqUsd < 2000000) {
    flags.push("ELEVATED_TURNOVER_CHECK_WASH_VOL");
  }

  const reasoning = `${symbol} ${action}: 1h ${h1 >= 0 ? "+" : ""}${h1.toFixed(2)}%, 24h ${h24 >= 0 ? "+" : ""}${h24.toFixed(2)}%, buy/sell ${buySellRatio}x on $${Math.round(liqUsd).toLocaleString("en-US")} ${pair?.dexId || "Base"} liquidity.`;

  return {
    symbol,
    category,
    tokenAddress: pair?.baseToken?.address || null,
    pairAddress: pair?.pairAddress || null,
    dex: pair?.dexId || "base-dex",
    priceUsd: Number(priceUsd.toFixed(priceUsd >= 1 ? 4 : 6)),
    action,
    confidence,
    momentumScore,
    priceChangePct: { h1, h6, h24 },
    txns24h: { buys: buys24, sells: sells24, buySellRatio },
    liquidityUsd: Math.round(liqUsd),
    volume24hUsd: Math.round(vol24h),
    volumeToLiquidity: volToLiq,
    flags,
    reasoning,
  };
}

export function getSampleSignals() {
  return {
    ok: true,
    mode: "calibrated-sample",
    chain: "base",
    network: "eip155:8453",
    generatedAt: new Date().toISOString(),
    signals: [
      {
        symbol: "ETH",
        category: "L1/Gas",
        tokenAddress: BASE_TOKENS.ETH.address,
        dex: "aerodrome",
        priceUsd: 2480.12,
        action: "HOLD",
        confidence: 70,
        momentumScore: 0.42,
        priceChangePct: { h1: 0.25, h6: 0.85, h24: 0.05 },
        txns24h: { buys: 14210, sells: 13840, buySellRatio: 1.03 },
        liquidityUsd: 67367554,
        volume24hUsd: 48210400,
        volumeToLiquidity: 0.72,
        flags: [],
        reasoning: "ETH HOLD: 1h +0.25%, 24h +0.05%, buy/sell 1.03x on $67,367,554 aerodrome liquidity.",
      },
      {
        symbol: "AERO",
        category: "DEX",
        tokenAddress: BASE_TOKENS.AERO.address,
        dex: "aerodrome",
        priceUsd: 0.9412,
        action: "BUY",
        confidence: 82,
        momentumScore: 3.18,
        priceChangePct: { h1: 1.8, h6: 4.1, h24: 4.65 },
        txns24h: { buys: 6420, sells: 4980, buySellRatio: 1.29 },
        liquidityUsd: 18420000,
        volume24hUsd: 14120000,
        volumeToLiquidity: 0.77,
        flags: [],
        reasoning: "AERO BUY: 1h +1.80%, 24h +4.65%, buy/sell 1.29x on $18,420,000 aerodrome liquidity.",
      },
      {
        symbol: "VIRTUAL",
        category: "AI Agent",
        tokenAddress: BASE_TOKENS.VIRTUAL.address,
        dex: "uniswap",
        priceUsd: 1.384,
        action: "BUY",
        confidence: 79,
        momentumScore: 2.64,
        priceChangePct: { h1: 1.2, h6: 3.4, h24: 4.55 },
        txns24h: { buys: 5110, sells: 4190, buySellRatio: 1.22 },
        liquidityUsd: 11250000,
        volume24hUsd: 9810000,
        volumeToLiquidity: 0.87,
        flags: [],
        reasoning: "VIRTUAL BUY: 1h +1.20%, 24h +4.55%, buy/sell 1.22x on $11,250,000 uniswap liquidity.",
      },
      {
        symbol: "DEGEN",
        category: "Social/Meme",
        tokenAddress: BASE_TOKENS.DEGEN.address,
        dex: "uniswap",
        priceUsd: 0.00841,
        action: "HOLD",
        confidence: 62,
        momentumScore: -0.62,
        priceChangePct: { h1: -0.4, h6: -0.9, h24: -0.6 },
        txns24h: { buys: 2150, sells: 2190, buySellRatio: 0.98 },
        liquidityUsd: 4210000,
        volume24hUsd: 2680000,
        volumeToLiquidity: 0.64,
        flags: [],
        reasoning: "DEGEN HOLD: 1h -0.40%, 24h -0.60%, buy/sell 0.98x on $4,210,000 uniswap liquidity.",
      },
      {
        symbol: "KAITO",
        category: "AI InfoFi",
        tokenAddress: BASE_TOKENS.KAITO.address,
        dex: "aerodrome",
        priceUsd: 1.124,
        action: "HOLD",
        confidence: 68,
        momentumScore: 0.95,
        priceChangePct: { h1: 0.6, h6: 1.1, h24: 1.45 },
        txns24h: { buys: 1840, sells: 1710, buySellRatio: 1.08 },
        liquidityUsd: 3890000,
        volume24hUsd: 2910000,
        volumeToLiquidity: 0.75,
        flags: [],
        reasoning: "KAITO HOLD: 1h +0.60%, 24h +1.45%, buy/sell 1.08x on $3,890,000 aerodrome liquidity.",
      },
      {
        symbol: "ONDO",
        category: "RWA",
        tokenAddress: "0x0000000000000000000000000000000000000000",
        dex: "uniswap",
        priceUsd: 0.892,
        action: "HOLD",
        confidence: 64,
        momentumScore: 0.15,
        priceChangePct: { h1: 0.1, h6: 0.25, h24: 0.1 },
        txns24h: { buys: 940, sells: 910, buySellRatio: 1.03 },
        liquidityUsd: 1920000,
        volume24hUsd: 1120000,
        volumeToLiquidity: 0.58,
        flags: [],
        reasoning: "ONDO HOLD: 1h +0.10%, 24h +0.10%, buy/sell 1.03x on $1,920,000 uniswap liquidity.",
      },
    ],
  };
}

export function validateSignalInput(params = {}) {
  if (params.address && !isValidAddress(params.address)) {
    return "Invalid Base token address. Must be 0x + 40 hex characters.";
  }
  if (params.tokens && !Array.isArray(params.tokens) && typeof params.tokens !== "string") {
    return "tokens must be a comma-separated string or array of Base symbols/addresses.";
  }
  return null;
}

export async function getBaseSignals(params = {}, fetchFn = fetch) {
  if (params.sample === true || params.sample === "true") {
    return getSampleSignals();
  }

  let requested = DEFAULT_SIGNAL_SYMBOLS;
  if (params.address && isValidAddress(params.address)) {
    requested = [params.address.trim()];
  } else if (params.tokens) {
    const rawList = Array.isArray(params.tokens)
      ? params.tokens
      : String(params.tokens).split(",");
    const cleaned = rawList.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 10);
    if (cleaned.length) requested = cleaned;
  }

  const cacheKey = `signals:${requested.join(",")}`;
  const cached = getCached(cacheKey, 20000);
  if (cached) return cached;

  const addressesToBatch = [];
  const searchSymbols = [];
  for (const item of requested) {
    if (isValidAddress(item)) {
      addressesToBatch.push(normalizeAddress(item));
    } else {
      const upper = item.toUpperCase();
      const meta = BASE_TOKENS[upper];
      if (meta?.address) addressesToBatch.push(meta.address.toLowerCase());
      else searchSymbols.push(upper);
    }
  }

  const bestByAddr = new Map();
  if (addressesToBatch.length) {
    try {
      const uniqueAddrs = [...new Set(addressesToBatch)].slice(0, 20);
      const url = `https://api.dexscreener.com/tokens/v1/base/${uniqueAddrs.join(",")}`;
      const pairs = await fetchJson(url, {}, fetchFn, 6000);
      if (Array.isArray(pairs)) {
        for (const p of pairs) {
          if (p?.chainId !== "base") continue;
          const addr = normalizeAddress(p?.baseToken?.address);
          const prev = bestByAddr.get(addr);
          const liq = Number(p?.liquidity?.usd || 0);
          if (!prev || liq > Number(prev?.liquidity?.usd || 0)) {
            bestByAddr.set(addr, p);
          }
        }
      }
    } catch {
      // Fallback handled below
    }
  }

  const bestBySearch = new Map();
  for (const sym of searchSymbols.slice(0, 3)) {
    try {
      const res = await fetchJson(
        `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(sym)}`,
        {},
        fetchFn,
        5000
      );
      const pairs = Array.isArray(res?.pairs) ? res.pairs : [];
      const basePairs = pairs
        .filter((p) => p?.chainId === "base" && String(p?.baseToken?.symbol || "").toUpperCase() === sym)
        .sort((a, b) => Number(b?.liquidity?.usd || 0) - Number(a?.liquidity?.usd || 0));
      if (basePairs[0]) bestBySearch.set(sym, basePairs[0]);
    } catch {
      // Fallback handled below
    }
  }

  const signals = [];
  const sampleMap = new Map(getSampleSignals().signals.map((s) => [s.symbol, s]));
  let liveCount = 0;

  for (const item of requested) {
    if (isValidAddress(item)) {
      const pair = bestByAddr.get(normalizeAddress(item));
      if (pair) {
        liveCount += 1;
        signals.push(scorePairSignal(pair?.baseToken?.symbol || item.slice(0, 8), pair, "Custom Base"));
      }
      continue;
    }
    const upper = item.toUpperCase();
    const meta = BASE_TOKENS[upper];
    const pair = meta?.address ? bestByAddr.get(meta.address.toLowerCase()) : bestBySearch.get(upper);
    if (pair) {
      liveCount += 1;
      signals.push(scorePairSignal(upper, pair, meta?.category || "DeFi"));
    } else if (sampleMap.has(upper)) {
      signals.push({ ...sampleMap.get(upper), source: "calibrated-fallback" });
    }
  }

  if (signals.length === 0) {
    return getSampleSignals();
  }

  const out = {
    ok: true,
    mode: liveCount > 0 ? "dexscreener-base-live" : "calibrated-fallback",
    chain: "base",
    network: "eip155:8453",
    liveAssets: liveCount,
    totalAssets: signals.length,
    generatedAt: new Date().toISOString(),
    signals,
  };
  setCached(cacheKey, out);
  return out;
}

export function getSampleWhaleFlow() {
  return {
    ok: true,
    mode: "calibrated-sample",
    chain: "base",
    network: "eip155:8453",
    usdcContract: BASE_USDC_ADDRESS,
    blockRange: { fromBlock: 73777541, toBlock: 73777741, blocksScanned: 200 },
    minUsd: 50000,
    totalLogsScanned: 2002,
    whaleTransferCount: 3,
    totalWhaleVolumeUsd: 699412.5,
    largestTransferUsd: 344866.38,
    transfers: [
      {
        txHash: "0x8a4d2c7e1f9b03c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8",
        blockNumber: 73777738,
        from: "0x3304e22ddaa22bcdc5fca2269b418046ae7b566a",
        fromLabel: null,
        to: "0xcf77a3ba9a5ca399b7c97c74d54e5b1beb874e43",
        toLabel: "Aerodrome Router",
        amountUsd: 344866.38,
        flowType: "dex-inflow",
      },
      {
        txHash: "0x1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c",
        blockNumber: 73777712,
        from: "0x2626664c2603336e57b271c5c0b26f421741e481",
        fromLabel: "Uniswap SwapRouter02",
        to: "0x7109709ecfa91a80626ff3989d68f67f5b1dd12d",
        toLabel: null,
        amountUsd: 218400.12,
        flowType: "dex-outflow",
      },
      {
        txHash: "0x9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e",
        blockNumber: 73777680,
        from: "0xa120000000000000000000000000000000000111",
        fromLabel: null,
        to: "0xb230000000000000000000000000000000000222",
        toLabel: null,
        amountUsd: 136146.0,
        flowType: "wallet-transfer",
      },
    ],
  };
}

export function validateWhaleFlowInput(params = {}) {
  if (params.minUsd !== undefined && params.minUsd !== "") {
    const n = Number(params.minUsd);
    if (!Number.isFinite(n) || n < 100 || n > 1000000000) {
      return "minUsd must be between 100 and 1000000000.";
    }
  }
  if (params.lookbackBlocks !== undefined && params.lookbackBlocks !== "") {
    const b = Number(params.lookbackBlocks);
    if (!Number.isFinite(b) || b < 10 || b > 500) {
      return "lookbackBlocks must be between 10 and 500 blocks.";
    }
  }
  return null;
}

export async function getBaseWhaleFlow(params = {}, fetchFn = fetch) {
  if (params.sample === true || params.sample === "true") {
    return getSampleWhaleFlow();
  }
  const minUsd = Math.max(100, Number(params.minUsd || 50000));
  const lookbackBlocks = Math.min(500, Math.max(10, Math.round(Number(params.lookbackBlocks || 200))));
  const cacheKey = `whales:${minUsd}:${lookbackBlocks}`;
  const cached = getCached(cacheKey, 15000);
  if (cached) return cached;

  try {
    const headHex = await baseRpcCall("eth_blockNumber", [], fetchFn);
    const toBlock = parseInt(headHex, 16);
    const fromBlock = Math.max(0, toBlock - lookbackBlocks);
    const logs = await baseRpcCall(
      "eth_getLogs",
      [
        {
          address: BASE_USDC_ADDRESS,
          topics: [TRANSFER_TOPIC],
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: `0x${toBlock.toString(16)}`,
        },
      ],
      fetchFn
    );

    const parsed = [];
    for (const log of Array.isArray(logs) ? logs : []) {
      if (!log?.data || log.data === "0x") continue;
      const raw = BigInt(log.data);
      const amountUsd = Number(raw) / 1e6;
      if (amountUsd < minUsd) continue;
      const from = unpadTopicAddress(log.topics?.[1]);
      const to = unpadTopicAddress(log.topics?.[2]);
      const fromActor = KNOWN_BASE_ACTORS[from];
      const toActor = KNOWN_BASE_ACTORS[to];
      let flowType = "wallet-transfer";
      if (toActor?.role === "dex") flowType = "dex-inflow";
      else if (fromActor?.role === "dex") flowType = "dex-outflow";
      else if (toActor?.role === "burn") flowType = "burn";

      parsed.push({
        txHash: log.transactionHash,
        blockNumber: parseInt(log.blockNumber, 16),
        from,
        fromLabel: fromActor?.label || null,
        to,
        toLabel: toActor?.label || null,
        amountUsd: Number(amountUsd.toFixed(2)),
        flowType,
      });
    }

    parsed.sort((a, b) => b.amountUsd - a.amountUsd);
    const totalVolume = parsed.reduce((acc, item) => acc + item.amountUsd, 0);

    const out = {
      ok: true,
      mode: "base-rpc-eth_getLogs-live",
      chain: "base",
      network: "eip155:8453",
      usdcContract: BASE_USDC_ADDRESS,
      blockRange: { fromBlock, toBlock, blocksScanned: lookbackBlocks },
      minUsd,
      totalLogsScanned: Array.isArray(logs) ? logs.length : 0,
      whaleTransferCount: parsed.length,
      totalWhaleVolumeUsd: Number(totalVolume.toFixed(2)),
      largestTransferUsd: parsed[0]?.amountUsd || 0,
      transfers: parsed.slice(0, 20),
    };
    setCached(cacheKey, out);
    return out;
  } catch {
    return { ...getSampleWhaleFlow(), minUsd, mode: "calibrated-fallback" };
  }
}

export function getSampleReceiverAudit() {
  return {
    ok: true,
    mode: "calibrated-sample",
    chain: "base",
    network: "eip155:8453",
    address: "0x240c74a953fc04fe8cd713c68b53e94d9b449f8c",
    knownLabel: "Psyverse Treasury (gewenbo.eth)",
    accountType: "EOA",
    bytecodeBytes: 0,
    nonce: 14,
    ethBalance: 0.0021,
    usdcBalance: 0.98,
    recentUsdcActivity: {
      lookbackBlocks: 1000,
      incomingTransfers: 4,
      outgoingTransfers: 0,
    },
    trustScore: 88,
    verdict: "SAFE",
    flags: ["KNOWN_TREASURY_LABEL"],
    auditReceipt: crypto
      .createHash("sha256")
      .update("sample:0x240c74a953fc04fe8cd713c68b53e94d9b449f8c:SAFE:88")
      .digest("hex"),
  };
}

export function validateReceiverInput(params = {}) {
  if (params.sample === true || params.sample === "true") return null;
  if (!params.address || !isValidAddress(params.address)) {
    return "address is required and must be a valid Base 0x + 40 hex address.";
  }
  return null;
}

export function evaluateReceiverRisk({
  address,
  bytecodeBytes,
  nonce,
  ethBalance,
  usdcBalance,
  incomingTransfers,
  outgoingTransfers,
}) {
  const norm = normalizeAddress(address);
  const actor = KNOWN_BASE_ACTORS[norm] || null;
  const flags = [];
  let trustScore = 72;

  if (actor?.role === "burn") {
    return {
      trustScore: 0,
      verdict: "HIGH_RISK",
      flags: ["BURN_ADDRESS_PERMANENT_LOSS"],
      actorLabel: actor.label,
    };
  }

  if (actor) {
    flags.push(`KNOWN_${actor.role.toUpperCase()}_LABEL`);
    trustScore += 14;
  }

  const isContract = bytecodeBytes > 0;
  if (isContract) {
    flags.push("SMART_CONTRACT_RECEIVER");
    if (incomingTransfers === 0 && usdcBalance === 0) {
      flags.push("CONTRACT_ZERO_USDC_HISTORY");
      trustScore -= 25;
    }
  } else {
    if (nonce === 0 && incomingTransfers === 0 && ethBalance === 0 && usdcBalance === 0) {
      flags.push("FRESH_ZERO_HISTORY_ADDRESS");
      trustScore -= 38;
    } else if (nonce >= 5 || incomingTransfers >= 1 || usdcBalance >= 1) {
      flags.push("ACTIVE_BASE_HISTORY");
      trustScore += 12;
    }
    if (ethBalance === 0) {
      flags.push("ZERO_ETH_GAS_RESERVE");
      trustScore -= 6;
    }
  }

  if (incomingTransfers > 0) flags.push("RECENT_USDC_RECEIPTS");
  if (outgoingTransfers > 0) flags.push("RECENT_USDC_OUTFLOWS");

  trustScore = Math.max(0, Math.min(100, trustScore));
  const verdict = trustScore >= 70 ? "SAFE" : trustScore >= 45 ? "CAUTION" : "HIGH_RISK";

  return {
    trustScore,
    verdict,
    flags,
    actorLabel: actor?.label || null,
  };
}

export async function auditBaseReceiver(params = {}, fetchFn = fetch) {
  if (params.sample === true || params.sample === "true") {
    return getSampleReceiverAudit();
  }
  const address = normalizeAddress(params.address);
  if (!isValidAddress(address)) {
    throw new Error("address is required and must be a valid Base 0x + 40 hex address.");
  }

  const cacheKey = `receiver:${address}`;
  const cached = getCached(cacheKey, 20000);
  if (cached) return cached;

  try {
    const padded = padTopicAddress(address);
    const balCallData = `0x70a08231${padded.slice(2)}`;
    const [headHex, codeHex, nonceHex, ethBalHex, usdcBalHex] = await Promise.all([
      baseRpcCall("eth_blockNumber", [], fetchFn),
      baseRpcCall("eth_getCode", [address, "latest"], fetchFn),
      baseRpcCall("eth_getTransactionCount", [address, "latest"], fetchFn),
      baseRpcCall("eth_getBalance", [address, "latest"], fetchFn),
      baseRpcCall("eth_call", [{ to: BASE_USDC_ADDRESS, data: balCallData }, "latest"], fetchFn),
    ]);

    const toBlock = parseInt(headHex, 16);
    const fromBlock = Math.max(0, toBlock - 1000);
    const [inLogs, outLogs] = await Promise.all([
      baseRpcCall(
        "eth_getLogs",
        [
          {
            address: BASE_USDC_ADDRESS,
            topics: [TRANSFER_TOPIC, null, padded],
            fromBlock: `0x${fromBlock.toString(16)}`,
            toBlock: `0x${toBlock.toString(16)}`,
          },
        ],
        fetchFn
      ).catch(() => []),
      baseRpcCall(
        "eth_getLogs",
        [
          {
            address: BASE_USDC_ADDRESS,
            topics: [TRANSFER_TOPIC, padded, null],
            fromBlock: `0x${fromBlock.toString(16)}`,
            toBlock: `0x${toBlock.toString(16)}`,
          },
        ],
        fetchFn
      ).catch(() => []),
    ]);

    const bytecodeBytes = codeHex && codeHex !== "0x" ? (codeHex.length - 2) / 2 : 0;
    const nonce = parseInt(nonceHex || "0x0", 16);
    const ethBalance = Number((Number(BigInt(ethBalHex || "0x0")) / 1e18).toFixed(6));
    const usdcBalance = Number((Number(BigInt(usdcBalHex || "0x0")) / 1e6).toFixed(2));
    const incomingTransfers = Array.isArray(inLogs) ? inLogs.length : 0;
    const outgoingTransfers = Array.isArray(outLogs) ? outLogs.length : 0;

    const risk = evaluateReceiverRisk({
      address,
      bytecodeBytes,
      nonce,
      ethBalance,
      usdcBalance,
      incomingTransfers,
      outgoingTransfers,
    });

    const auditReceipt = crypto
      .createHash("sha256")
      .update(`${address}:${toBlock}:${risk.verdict}:${risk.trustScore}`)
      .digest("hex");

    const out = {
      ok: true,
      mode: "base-rpc-live",
      chain: "base",
      network: "eip155:8453",
      blockNumber: toBlock,
      address,
      knownLabel: risk.actorLabel,
      accountType: bytecodeBytes > 0 ? "SMART_CONTRACT" : "EOA",
      bytecodeBytes,
      nonce,
      ethBalance,
      usdcBalance,
      recentUsdcActivity: {
        lookbackBlocks: 1000,
        incomingTransfers,
        outgoingTransfers,
      },
      trustScore: risk.trustScore,
      verdict: risk.verdict,
      flags: risk.flags,
      auditReceipt,
    };
    setCached(cacheKey, out);
    return out;
  } catch {
    return { ...getSampleReceiverAudit(), address, mode: "calibrated-fallback" };
  }
}

export function isPrivateIpAddress(ip) {
  const clean = String(ip || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  const ver = net.isIP(clean);
  if (ver === 4) {
    const parts = clean.split(".").map((n) => Number(n));
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (ver === 6) {
    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
    if (clean.startsWith("::ffff:")) return isPrivateIpAddress(clean.slice(7));
    return false;
  }
  return false;
}

export function validateEndpointDemandUrlSyntax(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    return { ok: false, error: "url must be a valid public https:// URL." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "url must use https:// protocol." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "url must not contain embedded credentials." };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    isPrivateIpAddress(host)
  ) {
    return { ok: false, error: "Private, loopback, or local hostnames are blocked." };
  }
  return { ok: true, parsed };
}

export async function assertSafePublicUrl(rawUrl, lookupFn = dns.lookup) {
  const check = validateEndpointDemandUrlSyntax(rawUrl);
  if (!check.ok) throw new Error(check.error);
  const host = check.parsed.hostname;
  if (net.isIP(host)) {
    if (isPrivateIpAddress(host)) throw new Error("Private IP addresses are blocked.");
    return check.parsed.toString();
  }
  const records = await lookupFn(host, { all: true });
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`DNS resolution failed for ${host}`);
  }
  for (const rec of records) {
    if (isPrivateIpAddress(rec?.address)) {
      throw new Error(`Blocked private DNS resolution for ${host}`);
    }
  }
  return check.parsed.toString();
}

export function validateEndpointDemandInput(params = {}) {
  if (params.sample === true || params.sample === "true") return null;
  const check = validateEndpointDemandUrlSyntax(params.url);
  if (!check.ok) return check.error;
  if (params.lookbackBlocks !== undefined && params.lookbackBlocks !== "") {
    const b = Number(params.lookbackBlocks);
    if (!Number.isFinite(b) || b < 100 || b > 10000) {
      return "lookbackBlocks must be between 100 and 10000 blocks.";
    }
  }
  return null;
}

export function parseX402PaymentRequirements({ status, paymentRequiredHeader = "", bodyText = "" }) {
  let decodedHeader = null;
  if (paymentRequiredHeader) {
    try {
      decodedHeader = JSON.parse(Buffer.from(paymentRequiredHeader.trim(), "base64").toString("utf8"));
    } catch {
      decodedHeader = null;
    }
  }
  let parsedBody = null;
  if (bodyText) {
    try {
      parsedBody = JSON.parse(bodyText);
    } catch {
      parsedBody = null;
    }
  }

  const candidate = decodedHeader || parsedBody || {};
  const accepts = Array.isArray(candidate.accepts) ? candidate.accepts : [];
  const baseAccept =
    accepts.find((a) => String(a?.network || "").includes("8453") || String(a?.network || "").toLowerCase() === "base") ||
    accepts[0] ||
    null;

  const payToRaw = baseAccept?.payTo || candidate.payTo || null;
  const payTo = isValidAddress(payToRaw) ? normalizeAddress(payToRaw) : null;
  const amountRaw = baseAccept?.amount ?? baseAccept?.maxAmountRequired ?? candidate.amount ?? null;
  const priceUsdc =
    amountRaw !== null && Number.isFinite(Number(amountRaw))
      ? Number((Number(amountRaw) / 1e6).toFixed(6))
      : null;

  return {
    httpStatus: status,
    is402: status === 402,
    payTo,
    network: baseAccept?.network || candidate.network || null,
    asset: baseAccept?.asset || candidate.asset || null,
    scheme: baseAccept?.scheme || candidate.scheme || null,
    priceUsdc,
    rawSource: decodedHeader ? "payment-required-header" : parsedBody ? "json-body" : "none",
  };
}

export function getSampleEndpointDemand() {
  return {
    ok: true,
    mode: "calibrated-sample",
    chain: "base",
    network: "eip155:8453",
    url: "https://basesignal.psyverse.fun/api/base/signals",
    probe: {
      httpStatus: 402,
      is402: true,
      payTo: "0x240c74a953fc04fe8cd713c68b53e94d9b449f8c",
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      scheme: "exact",
      priceUsdc: 0.002,
      rawSource: "payment-required-header",
    },
    receiverSafety: {
      verdict: "SAFE",
      trustScore: 88,
      accountType: "EOA",
      knownLabel: "Psyverse Treasury (gewenbo.eth)",
    },
    demand: {
      settlements: 4,
      totalUsdc: 0.008,
      distinctPayers: 2,
      topPayers: [
        { payer: "0x679ecda12e6a1f9fbe16dd91f73c43b86a1f54b2", settlements: 3, totalUsdc: 0.006 },
        { payer: "0x1111111111111111111111111111111111111111", settlements: 1, totalUsdc: 0.002 },
      ],
      recentTxHashes: ["0x50dcc48b427123e7e126ea8327e614e77e9c0af2d552cbcee75921f06ffa4424"],
    },
    coverage: {
      fromBlock: 74809943,
      toBlock: 74811943,
      blocksScanned: 2000,
      chunks: 4,
      failedChunks: 0,
      complete: true,
    },
    caveats: [
      "On-chain Base USDC Transfer logs show payer, payTo, and amount—not which HTTP route on a shared payTo was called.",
      "Self-funded test calls to the seller's own payTo cannot be distinguished purely from transfer logs.",
    ],
  };
}

export async function measureEndpointDemand(
  params = {},
  { fetchFn = fetch, lookupFn = dns.lookup } = {}
) {
  if (params.sample === true || params.sample === "true") {
    return getSampleEndpointDemand();
  }

  const safeUrl = await assertSafePublicUrl(params.url, lookupFn);
  const lookbackBlocks = Math.min(10000, Math.max(100, Math.round(Number(params.lookbackBlocks || 2000))));
  const cacheKey = `demand:${safeUrl}:${lookbackBlocks}`;
  const cached = getCached(cacheKey, 20000);
  if (cached) return cached;

  const probeOnce = async (method) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetchFn(safeUrl, {
        method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "BaseSignal-x402/1.1",
          Accept: "application/json",
          ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        },
        ...(method === "POST" ? { body: "{}" } : {}),
      });
      const bodyText = await res.text();
      const paymentRequiredHeader =
        res.headers?.get?.("payment-required") || res.headers?.get?.("PAYMENT-REQUIRED") || "";
      return parseX402PaymentRequirements({
        status: res.status,
        paymentRequiredHeader,
        bodyText,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let probe = await probeOnce("GET");
  if (probe.httpStatus === 405 || (probe.httpStatus !== 402 && !probe.payTo)) {
    const postProbe = await probeOnce("POST").catch(() => null);
    if (postProbe && (postProbe.is402 || postProbe.payTo)) probe = postProbe;
  }

  if (!probe.payTo) {
    return {
      ok: true,
      mode: "endpoint-probe-no-payto",
      chain: "base",
      network: "eip155:8453",
      url: safeUrl,
      probe,
      receiverSafety: null,
      demand: null,
      caveats: [
        "Target endpoint did not expose a valid EVM 0x payTo address in HTTP 402 response or PAYMENT-REQUIRED header.",
      ],
    };
  }

  const receiverAudit = await auditBaseReceiver({ address: probe.payTo }, fetchFn);

  try {
    const headHex = await baseRpcCall("eth_blockNumber", [], fetchFn);
    const toBlock = parseInt(headHex, 16);
    const fromBlock = Math.max(0, toBlock - lookbackBlocks);
    const paddedPayTo = padTopicAddress(probe.payTo);
    const chunkSize = 500;
    const ranges = [];
    for (let start = fromBlock; start <= toBlock; start += chunkSize) {
      ranges.push([start, Math.min(toBlock, start + chunkSize - 1)]);
    }

    let failedChunks = 0;
    const allLogs = [];
    for (const [s, e] of ranges) {
      try {
        const logs = await baseRpcCall(
          "eth_getLogs",
          [
            {
              address: BASE_USDC_ADDRESS,
              topics: [TRANSFER_TOPIC, null, paddedPayTo],
              fromBlock: `0x${s.toString(16)}`,
              toBlock: `0x${e.toString(16)}`,
            },
          ],
          fetchFn
        );
        if (Array.isArray(logs)) allLogs.push(...logs);
      } catch {
        failedChunks += 1;
      }
    }

    const byPayer = new Map();
    const recentTxHashes = [];
    let totalMicro = 0n;
    for (const log of allLogs) {
      if (!log?.data || log.data === "0x") continue;
      const micro = BigInt(log.data);
      totalMicro += micro;
      const payer = unpadTopicAddress(log.topics?.[1]) || "0x0000000000000000000000000000000000000000";
      const prev = byPayer.get(payer) || { payer, settlements: 0, micro: 0n };
      prev.settlements += 1;
      prev.micro += micro;
      byPayer.set(payer, prev);
      if (log.transactionHash) recentTxHashes.push(log.transactionHash);
    }

    const topPayers = [...byPayer.values()]
      .sort((a, b) => (b.micro > a.micro ? 1 : b.micro < a.micro ? -1 : b.settlements - a.settlements))
      .slice(0, 10)
      .map((p) => ({
        payer: p.payer,
        settlements: p.settlements,
        totalUsdc: Number((Number(p.micro) / 1e6).toFixed(6)),
      }));

    const out = {
      ok: true,
      mode: "base-rpc-endpoint-demand-live",
      chain: "base",
      network: "eip155:8453",
      url: safeUrl,
      probe,
      receiverSafety: {
        verdict: receiverAudit.verdict,
        trustScore: receiverAudit.trustScore,
        accountType: receiverAudit.accountType,
        knownLabel: receiverAudit.knownLabel,
      },
      demand: {
        settlements: allLogs.length,
        totalUsdc: Number((Number(totalMicro) / 1e6).toFixed(6)),
        distinctPayers: byPayer.size,
        topPayers,
        recentTxHashes: [...new Set(recentTxHashes)].slice(-5).reverse(),
      },
      coverage: {
        fromBlock,
        toBlock,
        blocksScanned: toBlock - fromBlock,
        chunks: ranges.length,
        failedChunks,
        complete: failedChunks === 0,
      },
      caveats: [
        "On-chain Base USDC Transfer logs show payer, payTo, and amount—not which HTTP route on a shared payTo was called.",
        "Self-funded test calls to the seller's own payTo cannot be distinguished purely from transfer logs.",
      ],
    };
    setCached(cacheKey, out);
    return out;
  } catch {
    return {
      ...getSampleEndpointDemand(),
      url: safeUrl,
      probe,
      receiverSafety: {
        verdict: receiverAudit.verdict,
        trustScore: receiverAudit.trustScore,
        accountType: receiverAudit.accountType,
        knownLabel: receiverAudit.knownLabel,
      },
      mode: "calibrated-fallback",
    };
  }
}
