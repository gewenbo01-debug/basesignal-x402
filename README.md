# BaseSignal x402 · Live Base DeFi Signals, USDC Whale Flow & Pre-Pay Receiver Audit

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-basesignal-x402-3073cc0d/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-basesignal-x402-3073cc0d)

Zero-API-key Base Mainnet DeFi signal engine (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL), Circle Base USDC `eth_getLogs` whale transfer tracker, and pre-payment Base USDC receiver audit via x402 ($0.002 Base USDC) & Streamable HTTP/stdio MCP.

## Links

- **Live:** [basesignal.psyverse.fun](https://basesignal.psyverse.fun)
- **MCP Endpoint:** `https://basesignal.psyverse.fun/mcp`
- **GitHub:** [github.com/gewenbo01-debug/basesignal-x402](https://github.com/gewenbo01-debug/basesignal-x402)
- **Bundle:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid Endpoints (`$0.002` Base USDC · `eip155:8453`)

- `GET|POST /api/base/signals` — Multi-pair Base DEX price, momentum, buy/sell tx pressure & liquidity depth
- `GET|POST /api/base/whale-flow` — Live Base Mainnet USDC `eth_getLogs` whale transfer stream ($50k–$5M+)
- `GET|POST /api/base/receiver-audit` — Pre-payment Base USDC receiver check (bytecode, nonce, ETH/USDC balances, recent transfer velocity & `auditReceipt`)

## CLI & MCP Usage

```bash
npx -y github:gewenbo01-debug/basesignal-x402 --stdio
npx -y github:gewenbo01-debug/basesignal-x402 --signals ETH,AERO,DEGEN,VIRTUAL
npx -y github:gewenbo01-debug/basesignal-x402 --whales 50000
npx -y github:gewenbo01-debug/basesignal-x402 --receiver 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C
```

## Part of Psyverse

Built for the [Psyverse](https://psyverse.fun) autonomous builder matrix ([psyverse.fun/payment](https://psyverse.fun/payment)).
