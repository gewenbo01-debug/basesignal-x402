/**
 * Discovery descriptors for BaseSignal x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  BASESIGNAL_GUIDES,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleEndpointDemand, getSampleReceiverAudit, getSampleSignals, getSampleWhaleFlow } from "./baseEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/base/signals`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live Base Mainnet DeFi signals for ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL, or custom token address with action, confidence, buy/sell flow, and reasoning ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.signalsAtomic,
        "Live Base DeFi signals with momentum, liquidity & buy/sell ratio ($0.002 Base USDC)",
        `${baseUrl}/api/base/signals`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/base/whale-flow`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live Base Mainnet USDC whale transfer tracker via eth_getLogs with DEX router classification ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.whaleFlowAtomic,
        "Base Mainnet USDC whale transfer stream via eth_getLogs ($0.002 Base USDC)",
        `${baseUrl}/api/base/whale-flow`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/base/receiver-audit`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Pre-payment Base USDC seller & receiver verification: EOA/contract bytecode, nonce, ETH, USDC balance, recent transfer logs & trustScore ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.receiverAuditAtomic,
        "Pre-payment Base USDC receiver & seller safety audit ($0.002 Base USDC)",
        `${baseUrl}/api/base/receiver-audit`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/base/endpoint-demand`,
      pricing: "$0.005 USDC (Base)",
      description:
        "Live x402 endpoint demand measurement: probe 402 payTo, scan Base USDC Transfer settlements, distinct payers, receiver safety & coverage ($0.005 Base USDC vs $0.25)",
      accepts: buildAccept(
        PRICING.endpointDemandAtomic,
        "Live x402 endpoint Base USDC demand & payer verification ($0.005 Base USDC)",
        `${baseUrl}/api/base/endpoint-demand`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Live Base DeFi Signals, USDC Whale Flow, Receiver Audit & x402 Endpoint Demand`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/signals`,
    resources: [
      `${baseUrl}/api/base/signals`,
      `${baseUrl}/api/base/whale-flow`,
      `${baseUrl}/api/base/receiver-audit`,
      `${baseUrl}/api/base/endpoint-demand`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Live Base DeFi signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL), Base USDC whale flows via eth_getLogs, and pre-payment Base USDC receiver audit.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/base/signals", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.signalsAtomic },
        { path: "/api/base/whale-flow", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.whaleFlowAtomic },
        { path: "/api/base/receiver-audit", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.receiverAuditAtomic },
        { path: "/api/base/endpoint-demand", method: "GET", priceUsd: "0.005", amountAtomic: PRICING.endpointDemandAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleSignals = getSampleSignals();
  const sampleWhales = getSampleWhaleFlow();
  const sampleReceiver = getSampleReceiverAudit();
  const sampleDemand = getSampleEndpointDemand();

  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Base DeFi signals, Base USDC whale flow scanner via eth_getLogs, pre-payment Base USDC receiver safety audit, and x402 endpoint demand measurement via x402 & MCP.",
      contact: { name: "Psyverse", url: PAYMENT_PORTAL },
      "x-guidance": `1. Test FREE /api/health, /api/sample/signals, /api/sample/whale-flow, /api/sample/receiver-audit, /api/sample/endpoint-demand, or /mcp first. 2. Paid x402 routes require EIP-3009 Base USDC to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002–$0.005). 3. Self-host the $19 BaseSignal DeFi Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/signals": {
        get: {
          operationId: "getSampleSignals",
          summary: "Calibrated offline Base DeFi signals sample",
          security: [],
          responses: {
            "200": { description: "Sample Base signals JSON", content: { "application/json": { example: sampleSignals } } },
          },
        },
      },
      "/api/sample/whale-flow": {
        get: {
          operationId: "getSampleWhaleFlow",
          summary: "Calibrated offline Base USDC whale flow sample",
          security: [],
          responses: {
            "200": { description: "Sample Base USDC whale transfers JSON", content: { "application/json": { example: sampleWhales } } },
          },
        },
      },
      "/api/sample/receiver-audit": {
        get: {
          operationId: "getSampleReceiverAudit",
          summary: "Calibrated offline Base USDC receiver audit sample",
          security: [],
          responses: {
            "200": { description: "Sample receiver audit JSON", content: { "application/json": { example: sampleReceiver } } },
          },
        },
      },
      "/api/sample/endpoint-demand": {
        get: {
          operationId: "getSampleEndpointDemand",
          summary: "Calibrated offline x402 endpoint demand measurement sample",
          security: [],
          responses: {
            "200": { description: "Sample endpoint demand JSON", content: { "application/json": { example: sampleDemand } } },
          },
        },
      },
      "/api/base/signals": {
        get: {
          operationId: "getBaseSignalsGet",
          summary: "Live Base DeFi signals for ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.signalsUsd), currency: "USD" },
          },
          parameters: [
            { name: "tokens", in: "query", required: false, schema: { type: "string", default: "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL" } },
            { name: "address", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Live Base signals" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
        post: {
          operationId: "postBaseSignals",
          summary: "Live Base DeFi signals via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.signalsUsd), currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    tokens: { type: "string", example: "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL" },
                    address: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Live Base signals" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
      },
      "/api/base/whale-flow": {
        get: {
          operationId: "getBaseWhaleFlow",
          summary: "Base Mainnet USDC whale transfer tracker via eth_getLogs ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.whaleFlowUsd), currency: "USD" },
          },
          parameters: [
            { name: "minUsd", in: "query", required: false, schema: { type: "number", default: 50000 } },
            { name: "lookbackBlocks", in: "query", required: false, schema: { type: "number", default: 200 } },
          ],
          responses: { "200": { description: "Base USDC whale transfers" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
        post: {
          operationId: "postBaseWhaleFlow",
          summary: "Base Mainnet USDC whale transfer tracker via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.whaleFlowUsd), currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    minUsd: { type: "number", example: 50000 },
                    lookbackBlocks: { type: "number", example: 200 },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Base USDC whale transfers" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
      },
      "/api/base/receiver-audit": {
        get: {
          operationId: "auditBaseReceiverGet",
          summary: "Pre-payment Base USDC receiver & seller safety verification ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.receiverAuditUsd), currency: "USD" },
          },
          parameters: [
            { name: "address", in: "query", required: true, schema: { type: "string", pattern: "^0x[a-fA-F0-9]{40}$" } },
          ],
          responses: { "200": { description: "Receiver safety verdict" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
        post: {
          operationId: "auditBaseReceiverPost",
          summary: "Pre-payment Base USDC receiver & seller safety verification via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.receiverAuditUsd), currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["address"],
                  properties: {
                    address: { type: "string", example: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Receiver safety verdict" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
      },
      "/api/base/endpoint-demand": {
        get: {
          operationId: "measureEndpointDemandGet",
          summary: "Measure real Base USDC settlements & distinct payers on any x402 endpoint ($0.005 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.endpointDemandUsd), currency: "USD" },
          },
          parameters: [
            { name: "url", in: "query", required: true, schema: { type: "string", format: "uri" } },
            { name: "lookbackBlocks", in: "query", required: false, schema: { type: "number", default: 2000 } },
          ],
          responses: { "200": { description: "Measured x402 endpoint demand" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
        post: {
          operationId: "measureEndpointDemandPost",
          summary: "Measure real Base USDC settlements & distinct payers on any x402 endpoint via POST ($0.005 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.endpointDemandUsd), currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["url"],
                  properties: {
                    url: { type: "string", format: "uri", example: "https://basesignal.psyverse.fun/api/base/signals" },
                    lookbackBlocks: { type: "number", example: 2000 },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Measured x402 endpoint demand" }, "402": { description: "Payment Required (x402 Base USDC)" } },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpRpc",
          summary: "Streamable HTTP MCP endpoint (7 read-only Base DeFi & x402 telemetry tools)",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}

> Live Base DeFi signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL), Base USDC whale transfer flow via eth_getLogs, and pre-payment Base USDC receiver audit via x402 ($0.002) & MCP.

## Free Sample & Discovery Endpoints
- Home & Live Terminal: ${baseUrl}/
- OpenAPI 3.1 Spec: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- MCP Streamable HTTP: ${baseUrl}/mcp
- Sample Base Signals: ${baseUrl}/api/sample/signals
- Sample Base USDC Whale Flow: ${baseUrl}/api/sample/whale-flow
- Sample Pre-Pay Receiver Audit: ${baseUrl}/api/sample/receiver-audit
- Sample x402 Endpoint Demand: ${baseUrl}/api/sample/endpoint-demand

## Paid x402 Endpoints (Base Mainnet USDC · eip155:8453)
- GET|POST ${baseUrl}/api/base/signals ($0.002 USDC) — Multi-pair Base DEX momentum, buy/sell pressure & liquidity depth
- GET|POST ${baseUrl}/api/base/whale-flow ($0.002 USDC) — Base USDC eth_getLogs whale transfer scanner & DEX flow classification
- GET|POST ${baseUrl}/api/base/receiver-audit ($0.002 USDC) — Pre-payment Base USDC receiver audit (bytecode, nonce, balances, recent logs, SHA-256 receipt)
- GET|POST ${baseUrl}/api/base/endpoint-demand ($0.005 USDC) — Live x402 endpoint demand scanner (proves 402 payTo, distinct payers, Base USDC volume & receiver safety)

## Self-Hosted Kit & Bundle
- BaseSignal DeFi Kit ($19 ZIP, 8 files): ${baseUrl}/#kit
- All-Kit Sovereign AI Bundle ($59): ${HUB_URL}
- CLI: npx -y github:gewenbo01-debug/basesignal-x402 --stdio
- Guides: ${BASESIGNAL_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`).join(" | ")}
`;
}
