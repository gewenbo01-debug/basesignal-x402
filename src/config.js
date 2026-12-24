export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/basesignal-x402";
export const SERVICE_NAME = "BaseSignal x402";
export const SERVICE_VERSION = "1.1.0";
export const CANONICAL_URL = "https://basesignal.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/basesignal-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/basesignal-x402";
export const GLAMA_BADGE_URL = `${GLAMA_CONNECTOR_URL}/badge`;

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const ENS_NAME = "gewenbo.eth";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.LICENSE_SIGNING_SECRET || "basesignal-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  signalsUsd: 0.002,
  signalsAtomic: "2000", // $0.002 Base USDC
  whaleFlowUsd: 0.002,
  whaleFlowAtomic: "2000", // $0.002 Base USDC
  receiverAuditUsd: 0.002,
  receiverAuditAtomic: "2000", // $0.002 Base USDC
  endpointDemandUsd: 0.005,
  endpointDemandAtomic: "5000", // $0.005 Base USDC (50x cheaper than Kristo $0.25)
  kitUsd: 19,
};

export const BASE_RPCS = [
  process.env.BASE_RPC_URL || "https://mainnet.base.org",
  "https://base-rpc.publicnode.com",
];

export const BASE_TOKENS = {
  ETH: { symbol: "ETH", address: "0x4200000000000000000000000000000000000006", category: "L1/Gas" },
  WETH: { symbol: "WETH", address: "0x4200000000000000000000000000000000000006", category: "L1/Gas" },
  AERO: { symbol: "AERO", address: "0x940181a94a35a4569e4529a3cdfb74e38fd98631", category: "DEX" },
  DEGEN: { symbol: "DEGEN", address: "0x4ed4e862860bed51a9570b96d89af5e1b0efefed", category: "Social/Meme" },
  VIRTUAL: { symbol: "VIRTUAL", address: "0x0b3e328455c4059eeb9e3f84b5543f74e24e7e1b", category: "AI Agent" },
  KAITO: { symbol: "KAITO", address: "0x98d0baa52b2d063e780de12f615f963fe8537553", category: "AI InfoFi" },
  BRETT: { symbol: "BRETT", address: "0x532f27101965dd16442e59d40670faf5ebb142e4", category: "Meme" },
  CBBTC: { symbol: "CBBTC", address: "0xcbb7c0000ab88b473b1f5afd9ef808440eed33bf", category: "BTC" },
  ONDO: { symbol: "ONDO", searchQuery: "ONDO", category: "RWA" },
};

export const KNOWN_BASE_ACTORS = {
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913": { label: "Base USDC Contract", role: "token" },
  "0xcf77a3ba9a5ca399b7c97c74d54e5b1beb874e43": { label: "Aerodrome Router", role: "dex" },
  "0x2626664c2603336e57b271c5c0b26f421741e481": { label: "Uniswap SwapRouter02", role: "dex" },
  "0x111111125421ca6dc452d289314280a0f8842a65": { label: "1inch Aggregation Router v6", role: "dex" },
  "0x240c74a953fc04fe8cd713c68b53e94d9b449f8c": { label: "Psyverse Treasury (gewenbo.eth)", role: "treasury" },
  "0x0000000000000000000000000000000000000000": { label: "Zero Burn Address", role: "burn" },
  "0x000000000000000000000000000000000000dead": { label: "Dead Burn Address", role: "burn" },
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://mainnet.base.org",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { mode: "signals", label: "Live Base DeFi Signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL)" },
  { mode: "whale-flow", label: "Base Mainnet USDC Whale Flow (eth_getLogs >= $50k)" },
  { mode: "receiver-audit", label: "Pre-Payment Base USDC Receiver Audit (0x240C...9F8C)" },
  { mode: "endpoint-demand", label: "x402 Endpoint Demand Scanner ($0.005 vs Kristo $0.25)" },
];

export const BASESIGNAL_GUIDES = [
  {
    slug: "base-defi-signals-api-no-api-key",
    title: "Base DeFi Signals API Without $49/mo Subscriptions: ETH, ONDO, KAITO, DEGEN",
    description:
      "How autonomous trading and treasury agents pull deterministic Base DEX signals, buy/sell pressure, and liquidity-weighted confidence via x402 ($0.002) without monthly SaaS lock-in.",
    summary:
      "Replace opaque signal bots and $49/mo REST keys with deterministic multi-pair DexScreener + Base RPC telemetry scored across 1h/6h/24h momentum and buy/sell order flow.",
    competitor: "Kristo Intelligence or Nansen Pro",
    competitorRule:
      "Choose Nansen Pro or custom Glassnode desks if you need cross-chain entity clustering labels across 25+ L1s and historical CEX orderbook depth.",
    pitfalls: [
      "Single-pool signal APIs often pick thin $15k liquidity pairs whose 24h price change is spoofed by one wash trade.",
      "Paying $0.05/call on bundled signal gateways burns $150/month for an agent polling every 5 minutes, versus $0.002/call here.",
      "Opaque LLM sentiment summaries cannot be audited or backtested against buy/sell transaction ratios.",
    ],
    rows: [
      ["Price per Call", "$0.002 Base USDC", "$0.005–$0.050 / call or $49/mo"],
      ["Pool Selection", "Highest-liquidity eligible Base pair", "Single unverified pair or opaque backend"],
      ["Signal Transparency", "h1/h6/h24 %, buy/sell ratio, liq/vol math", "One-line LLM opinion only"],
      ["MCP + CLI Support", "Streamable HTTP /mcp + stdio npx", "REST only"],
    ],
    faqs: [
      {
        q: "Which Base assets are covered by default?",
        a: "ETH/WETH, AERO, DEGEN, VIRTUAL, KAITO, ONDO, BRETT, and CBBTC, plus any custom Base ERC-20 address.",
      },
      {
        q: "How is confidence scored without an LLM?",
        a: "Confidence combines 1h/6h/24h directional alignment, 24h buy-vs-sell transaction ratio, and pool liquidity depth.",
      },
      {
        q: "Why does BaseSignal enforce a minimum liquidity check?",
        a: "Pools below $50k USD liquidity can swing 30% on a single $500 swap and produce false BUY signals.",
      },
      {
        q: "Can my agent verify signals before executing a swap?",
        a: "Yes. Pair /api/base/signals with TokenRisk /api/base/token-watch for full bytecode and proxy slot checks.",
      },
      {
        q: "How do I self-host the signal engine?",
        a: "Unlock the $19 8-file BaseSignal DeFi Kit ZIP via 5-chain USDC/USDT or PayPal with zero native dependencies.",
      },
    ],
  },
  {
    slug: "track-base-usdc-whale-transfers-eth-getlogs",
    title: "Track Base Mainnet USDC Whale Transfers via Raw eth_getLogs",
    description:
      "Monitor $50k to $5M+ Base Mainnet USDC transfers directly from public EVM RPC logs without paid indexer keys or Dune delays.",
    summary:
      "Query Base USDC (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) Transfer events over recent blocks, classify Aerodrome/Uniswap DEX flows, and rank top senders.",
    competitor: "Dune Analytics or Arkham Enterprise",
    competitorRule:
      "Stick with Dune or Arkham if you need multi-year SQL backfills across millions of blocks and historical wallet attribution tags.",
    pitfalls: [
      "Public EVM RPCs silently fail or timeout when queried for >2,000 blocks of high-volume USDC Transfer logs.",
      "Unfiltered whale trackers count internal DEX router hops twice and hide net directional pressure.",
      "Indexer APIs lag 30–120 seconds behind head block during volatile Base memecoin or DeFi rotations.",
    ],
    rows: [
      ["Data Latency", "Head block (~2s Base block time)", "30s–5m indexer lag"],
      ["Threshold Filter", "Custom minUsd ($1k to $10M+)", "Fixed >= $5M threshold only"],
      ["Unit Cost", "$0.002 Base USDC", "$0.02–$0.05/call or $99/mo"],
      ["RPC Protection", "Clamped 10–500 block window", "Prone to RPC timeout on wide scans"],
    ],
    faqs: [
      {
        q: "Which contract address is monitored for Base USDC?",
        a: "Native Circle USDC on Base Mainnet at 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 using the ERC-20 Transfer topic.",
      },
      {
        q: "Can I filter specifically for $5M+ whale moves?",
        a: "Yes. Pass minUsd=5000000 to isolate institutional >= $5M USDC transfers, or minUsd=50000 for active flow.",
      },
      {
        q: "Why cap lookbackBlocks at 500 blocks?",
        a: "Base produces a block every 2 seconds and ~10 USDC transfers per block; 500 blocks captures ~17 minutes safely inside public RPC limits.",
      },
      {
        q: "Are Aerodrome and Uniswap routers labeled?",
        a: "Yes. Known Base DEX routers, burn addresses, and treasury actors are tagged automatically in each transfer record.",
      },
      {
        q: "Does it require a Moralis or Alchemy API key?",
        a: "No. BaseSignal queries standard public Base Mainnet JSON-RPC endpoints with automatic failover.",
      },
    ],
  },
  {
    slug: "pre-payment-base-usdc-receiver-audit",
    title: "Pre-Payment Base USDC Receiver Audit: Check Any Seller Before Paying",
    description:
      "Verify EOA vs smart contract bytecode, transaction nonce, ETH gas balance, USDC holdings, and recent transfer velocity on Base before autonomous x402 or vendor settlement.",
    summary:
      "Autonomous agents sending USDC cannot reverse mistaken transfers. Audit any Base receiver address in <1 second for burn patterns, zero-history wallets, and opaque contracts.",
    competitor: "Chainalysis KYT or TRM Labs",
    competitorRule:
      "Choose Chainalysis KYT or TRM Labs if your regulated fintech entity requires OFAC/sanctions compliance attestations and SAR case management.",
    pitfalls: [
      "Sending USDC to a newly deployed zero-nonce contract or burn address permanently strands funds.",
      "Paying a receiver with 0 ETH gas and 0 historical USDC activity often signals a disposable sybil sink.",
      "Skipping pre-settlement address regex validation wastes x402 payment calls on malformed 0x strings.",
    ],
    rows: [
      ["Checks Performed", "Bytecode + Nonce + ETH + USDC + Recent Logs", "Address format check only"],
      ["Pre-Pay Settlement Guard", "400 before settlement on invalid 0x address", "Charges on bad input"],
      ["Verdict Output", "SAFE / CAUTION / HIGH_RISK + trustScore", "Raw hex RPC fields"],
      ["Cost", "$0.002 Base USDC", "$500+/mo compliance SaaS"],
    ],
    faqs: [
      {
        q: "What triggers a HIGH_RISK verdict on a Base receiver?",
        a: "Known burn addresses (0x000...000 / 0x...dead), malformed inputs, or zero-nonce contracts with zero ETH and zero recent USDC activity.",
      },
      {
        q: "Does receiver audit distinguish an EOA from a Safe or smart contract?",
        a: "Yes. eth_getCode detects contract bytecode length and reports SMART_CONTRACT vs EOA.",
      },
      {
        q: "Are invalid 0x addresses charged an x402 fee?",
        a: "No. If a payment header is supplied with a malformed address, validation returns HTTP 400 before settlement.",
      },
      {
        q: "Can I verify a receiver from the command line?",
        a: "Yes. Run npx -y github:gewenbo01-debug/basesignal-x402 --receiver 0x... for instant local RPC checks.",
      },
      {
        q: "Does it emit an immutable audit receipt?",
        a: "Yes. Every response includes a deterministic SHA-256 auditReceipt over the address, block number, and trustScore.",
      },
    ],
  },
  {
    slug: "x402-vs-subscription-defi-data-apis",
    title: "x402 Pay-Per-Call ($0.002) vs $99/mo DeFi Data Subscriptions for AI Agents",
    description:
      "Compare Base USDC x402 micropayments against fixed monthly API subscriptions for low-volume and bursty AI agent trading workflows.",
    summary:
      "Most agent workflows poll DeFi signals 50–300 times a week. Paying $99/mo for a SaaS API key equals $0.16–$0.50 per call, whereas x402 settles at $0.002 per request.",
    competitor: "CoinGecko Pro or Moralis Paid Plans",
    competitorRule:
      "Pick CoinGecko Pro or Moralis paid plans if your production indexer runs >100,000 requests/day and needs bulk historical OHLCV exports.",
    pitfalls: [
      "Monthly API keys sit 95% idle between agent runs while still billing $49–$199/month.",
      "Embedding shared API keys in agent prompts risks key leakage and unexpected overage bills.",
      "Closed-source data vendors restrict commercial redistribution in MCP server workflows.",
    ],
    rows: [
      ["Billing Model", "$0.002 USDC per successful call", "$49–$199/month fixed"],
      ["Credential Risk", "Zero long-lived API keys in prompts", "Bearer key leakage exposure"],
      ["Break-even Volume", "<24,500 calls/mo cheaper on x402", "Only cheaper >25k calls/mo"],
      ["Settlement Rail", "Base USDC EIP-3009 (0% platform fee)", "Credit card + tax + overages"],
    ],
    faqs: [
      {
        q: "At what request volume is a $49/mo plan cheaper than $0.002 x402?",
        a: "At $0.002 per call, $49 covers 24,500 calls. Below 24,500 calls/month, x402 saves money immediately.",
      },
      {
        q: "How does x402 prevent charging on failed requests?",
        a: "Validation runs before facilitator settlement, and the server only settles after verifying valid parameters.",
      },
      {
        q: "Can human teams pay without Base USDC?",
        a: "Yes. Self-host the full 8-file BaseSignal DeFi Kit for a $19 one-time transfer via 5-chain USDC/USDT or PayPal.",
      },
      {
        q: "Which MCP clients are supported?",
        a: "Any Streamable HTTP MCP client at /mcp or local stdio client via npx basesignal-x402 --stdio.",
      },
      {
        q: "Are responses cached or real-time?",
        a: "Signals, whale logs, and receiver checks query live DexScreener and Base Mainnet RPC with a short 20s cache shield.",
      },
    ],
  },
  {
    slug: "aerodrome-uniswap-base-liquidity-signal-guide",
    title: "Filtering Wash-Volume Traps on Base: Aerodrome & Uniswap v3 Signal Rules",
    description:
      "How to rank Base DeFi pairs using liquidity-to-volume ratios and 24h transaction counts before acting on momentum signals.",
    summary:
      "Naive token trackers treat 100x volume/liquidity spikes on illiquid Base pools as bullish breakouts. Filtering by minimum pool USD and buy/sell tx count removes wash-trade noise.",
    competitor: "DexTools Pro or Defined.fi",
    competitorRule:
      "Choose DexTools Pro or Defined.fi if you want interactive candlestick charting, token-holder bubble maps, and manual browser alerts.",
    pitfalls: [
      "Wash-trading bots cycle the same $5k across a pool to manufacture fake 24h volume spikes.",
      "Unfiltered search endpoints often return dead wrapped pairs on wrong chains or V2 dust pools.",
      "Ignoring 1h vs 24h divergence causes agents to buy the exact top after an earlier spike fades.",
    ],
    rows: [
      ["Chain Isolation", "Strict chainId === 'base' filter", "Mixed-chain search pollution"],
      ["Wash-Vol Flag", "Flags volume24h > 12x liquidity", "Unflagged raw volume sort"],
      ["Pair Ranking", "Sorted by USD liquidity descending", "Sorted by promoted or 24h gain"],
      ["Agent Output", "Structured JSON + action/confidence", "Browser chart UI"],
    ],
    faqs: [
      {
        q: "Why sort Base DEX pairs by USD liquidity first?",
        a: "The deepest pool represents true price discovery and prevents dust pools from distorting token signals.",
      },
      {
        q: "What volume-to-liquidity ratio flags potential wash trading?",
        a: "When 24h volume exceeds 12x pool liquidity on a smaller token, BaseSignal flags elevated churn/wash risk.",
      },
      {
        q: "Does BaseSignal support custom Base token addresses?",
        a: "Yes. Pass any valid Base 0x40-hex token contract to /api/base/signals to inspect its live pair.",
      },
      {
        q: "Can I see both 1h, 6h, and 24h price deltas?",
        a: "Yes. Every signal includes h1, h6, and h24 percentage changes alongside buy and sell transaction counts.",
      },
      {
        q: "Is the kit safe to run inside serverless functions?",
        a: "Yes. It uses zero native binaries and standard Node.js 18+ fetch with strict 6s timeouts.",
      },
    ],
  },
  {
    slug: "x402-endpoint-demand-measurement-base-usdc",
    title: "Measure Real Base USDC Demand on Any x402 Endpoint ($0.005 vs $0.25)",
    description:
      "Probe any x402 endpoint's live 402 payTo address and scan Base Mainnet USDC Transfer logs to verify real distinct payers, settlement counts, and USDC volume before buying or listing.",
    summary:
      "Catalog view counts can be inflated or stale. BaseSignal probes any HTTPS x402 endpoint's live 402 response, extracts its payTo address, and scans Base USDC Transfer logs at $0.005/call (50x cheaper than $0.25 alternatives).",
    competitor: "Kristo Intelligence ($0.25/call)",
    competitorRule:
      "Use Kristo Intelligence's batch snapshots if you want multi-week historical rollups across thousands of archived blocks without running your own archive RPC.",
    pitfalls: [
      "Listing directories only show self-reported prices or page views, not whether real wallets actually paid USDC on Base.",
      "Paying $0.25 per endpoint demand lookup costs $25 to screen 100 candidate endpoints, vs $0.50 on BaseSignal ($0.005/call).",
      "Single-wallet payTo addresses shared across multiple routes can overstate demand for a single route unless explicitly flagged.",
    ],
    rows: [
      ["Price per Call", "$0.005 Base USDC", "$0.250 Base USDC (50x costlier)"],
      ["Probe + Receiver Audit", "Includes live 402 probe + payTo safety verdict", "Aggregate table only"],
      ["SSRF & Input Guard", "Blocks private IPs & validates URL before settlement", "Standard URL check"],
      ["MCP & CLI Access", "measure_x402_endpoint_demand + --endpoint-demand", "REST only"],
    ],
    faqs: [
      {
        q: "How does endpoint demand measurement extract payTo?",
        a: "It probes the target HTTPS URL, decodes the Base64 PAYMENT-REQUIRED header or JSON 402 accepts[] payload, and extracts payTo, network, asset, and unit price.",
      },
      {
        q: "Can on-chain Base USDC logs prove which exact route was paid?",
        a: "No. An ERC-20 Transfer log records payer, recipient, and amount—not the HTTP path. BaseSignal reports this caveat transparently alongside payer totals.",
      },
      {
        q: "How many Base blocks does it scan?",
        a: "Default 2,000 blocks (~66 minutes on Base's 2s block time) in 500-block RPC chunks, configurable from 100 to 10,000 blocks.",
      },
      {
        q: "Are private or localhost URLs blocked?",
        a: "Yes. Strict SSRF protection blocks localhost, RFC1918, link-local, and non-HTTPS targets before any x402 settlement.",
      },
      {
        q: "How does this compare to /api/base/receiver-audit?",
        a: "receiver-audit checks a known 0x address for $0.002; endpoint-demand probes an HTTPS x402 URL, extracts its payTo, audits the receiver, and aggregates Base USDC payers for $0.005.",
      },
    ],
  },
];
