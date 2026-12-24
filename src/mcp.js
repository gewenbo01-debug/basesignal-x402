/**
 * Streamable HTTP & stdio MCP Server for BaseSignal x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  auditBaseReceiver,
  getBaseSignals,
  getBaseWhaleFlow,
  getSampleEndpointDemand,
  getSampleReceiverAudit,
  getSampleSignals,
  getSampleWhaleFlow,
  measureEndpointDemand,
  validateEndpointDemandInput,
  validateReceiverInput,
  validateSignalInput,
  validateWhaleFlowInput,
} from "./baseEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_base_defi_signals",
    description:
      "Fetch live Base Mainnet DEX signals for ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL, or any custom Base token address with action (BUY/HOLD/REDUCE), confidence, buy/sell ratio, liquidity, and deterministic reasoning.",
    annotations: {
      title: "Base DeFi Momentum & Flow Signals",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        tokens: { type: "string", description: "Comma-separated Base symbols (default ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL)" },
        address: { type: "string", pattern: "^0x[a-fA-F0-9]{40}$", description: "Optional custom Base ERC-20 address" },
        sample: { type: "boolean", description: "Return calibrated offline sample signals" },
      },
    },
  },
  {
    name: "scan_base_usdc_whales",
    description:
      "Scan Base Mainnet Circle USDC (0x833589...) Transfer logs via eth_getLogs for large transfers ($50k to $5M+) and classify Aerodrome/Uniswap DEX inflows vs outflows.",
    annotations: {
      title: "Base Mainnet USDC Whale Flow Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        minUsd: { type: "number", minimum: 100, maximum: 1000000000, description: "Minimum USDC transfer threshold in USD (default 50000)" },
        lookbackBlocks: { type: "number", minimum: 10, maximum: 500, description: "Recent Base blocks to scan (default 200)" },
        sample: { type: "boolean", description: "Return calibrated offline sample whale transfers" },
      },
    },
  },
  {
    name: "audit_base_usdc_receiver",
    description:
      "Pre-payment seller verification: inspect any Base Mainnet 0x address for EOA/contract bytecode, nonce, ETH gas, USDC balance, recent USDC transfer velocity, and SAFE/CAUTION/HIGH_RISK verdict.",
    annotations: {
      title: "Pre-Payment Base USDC Receiver Audit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        address: { type: "string", pattern: "^0x[a-fA-F0-9]{40}$", description: "Base Mainnet 0x receiver address to audit before paying" },
        sample: { type: "boolean", description: "Return calibrated offline sample receiver audit" },
      },
    },
  },
  {
    name: "measure_x402_endpoint_demand",
    description:
      "Probe any public HTTPS x402 endpoint, extract its 402 payTo address, audit the receiver, and aggregate Base Mainnet USDC settlements, distinct payers, and honest coverage caveats ($0.005 vs $0.25 alternatives).",
    annotations: {
      title: "x402 Endpoint Base USDC Demand Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", description: "Public HTTPS x402 endpoint URL to probe and measure" },
        lookbackBlocks: { type: "number", minimum: 100, maximum: 10000, description: "Recent Base blocks to scan in 500-block chunks (default 2000)" },
        sample: { type: "boolean", description: "Return calibrated offline sample demand measurement" },
      },
    },
  },
  {
    name: "get_basesignal_health",
    description: "Check BaseSignal x402 service health, Base USDC treasury address, and live RPC engine status.",
    annotations: {
      title: "BaseSignal Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "preview_basesignal_sample",
    description: "Return calibrated offline sample responses for Base DeFi signals, USDC whale transfers, or receiver verification.",
    annotations: {
      title: "BaseSignal Sample Preview",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["signals", "whale-flow", "receiver-audit", "endpoint-demand"], description: "Sample mode to preview" },
      },
    },
  },
  {
    name: "get_basesignal_pricing",
    description: "Return BaseSignal x402 per-call Base USDC pricing ($0.002) and $19 8-file self-hosted BaseSignal DeFi Kit details.",
    annotations: {
      title: "BaseSignal Pricing & Kit Details",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonContent(obj) {
  return { content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } };
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, version: SERVICE_VERSION },
      },
    };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }
  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_basesignal_health") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          ok: true,
          service: SERVICE_ID,
          name: SERVICE_NAME,
          version: SERVICE_VERSION,
          network: "eip155:8453",
          tools: TOOL_LIST.length,
        }),
      };
    }

    if (toolName === "get_basesignal_pricing") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          x402: {
            signals: "$0.002 Base USDC",
            whaleFlow: "$0.002 Base USDC",
            receiverAudit: "$0.002 Base USDC",
            endpointDemand: "$0.005 Base USDC",
          },
          selfHostedKit: { priceUsd: PRICING.kitUsd, files: 8, chains: ["base", "arbitrum", "polygon", "ethereum", "optimism"] },
        }),
      };
    }

    if (toolName === "preview_basesignal_sample") {
      const m = args.mode || "signals";
      const data =
        m === "whale-flow"
          ? getSampleWhaleFlow()
          : m === "receiver-audit"
          ? getSampleReceiverAudit()
          : m === "endpoint-demand"
          ? getSampleEndpointDemand()
          : getSampleSignals();
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    if (toolName === "get_base_defi_signals") {
      const errMsg = validateSignalInput(args);
      if (errMsg) return { jsonrpc: "2.0", id, error: { code: -32602, message: errMsg } };
      const paymentPayload = extractPaymentHeader(headers);
      if (paymentPayload) {
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: PRICING.signalsAtomic,
          resourceUrl: `${baseUrl}/api/base/signals`,
          description: "Live Base DeFi signals ($0.002 Base USDC)",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent(
                buildPaymentRequiredBody({
                  amountAtomic: PRICING.signalsAtomic,
                  resourceUrl: `${baseUrl}/api/base/signals`,
                  description: "Live Base DeFi signals ($0.002 Base USDC)",
                })
              ),
            },
          };
        }
      }
      return { jsonrpc: "2.0", id, result: jsonContent(await getBaseSignals(args)) };
    }

    if (toolName === "scan_base_usdc_whales") {
      const errMsg = validateWhaleFlowInput(args);
      if (errMsg) return { jsonrpc: "2.0", id, error: { code: -32602, message: errMsg } };
      const paymentPayload = extractPaymentHeader(headers);
      if (paymentPayload) {
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: PRICING.whaleFlowAtomic,
          resourceUrl: `${baseUrl}/api/base/whale-flow`,
          description: "Base USDC whale transfer stream ($0.002 Base USDC)",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent(
                buildPaymentRequiredBody({
                  amountAtomic: PRICING.whaleFlowAtomic,
                  resourceUrl: `${baseUrl}/api/base/whale-flow`,
                  description: "Base USDC whale transfer stream ($0.002 Base USDC)",
                })
              ),
            },
          };
        }
      }
      return { jsonrpc: "2.0", id, result: jsonContent(await getBaseWhaleFlow(args)) };
    }

    if (toolName === "audit_base_usdc_receiver") {
      const payload = args.address ? args : { ...args, sample: true };
      const errMsg = validateReceiverInput(payload);
      if (errMsg) return { jsonrpc: "2.0", id, error: { code: -32602, message: errMsg } };
      const paymentPayload = extractPaymentHeader(headers);
      if (paymentPayload) {
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: PRICING.receiverAuditAtomic,
          resourceUrl: `${baseUrl}/api/base/receiver-audit`,
          description: "Pre-payment Base USDC receiver audit ($0.002 Base USDC)",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent(
                buildPaymentRequiredBody({
                  amountAtomic: PRICING.receiverAuditAtomic,
                  resourceUrl: `${baseUrl}/api/base/receiver-audit`,
                  description: "Pre-payment Base USDC receiver audit ($0.002 Base USDC)",
                })
              ),
            },
          };
        }
      }
      return { jsonrpc: "2.0", id, result: jsonContent(await auditBaseReceiver(payload)) };
    }

    if (toolName === "measure_x402_endpoint_demand") {
      const payload = args.url ? args : { ...args, sample: true };
      const errMsg = validateEndpointDemandInput(payload);
      if (errMsg) return { jsonrpc: "2.0", id, error: { code: -32602, message: errMsg } };
      const paymentPayload = extractPaymentHeader(headers);
      if (paymentPayload) {
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: PRICING.endpointDemandAtomic,
          resourceUrl: `${baseUrl}/api/base/endpoint-demand`,
          description: "Live x402 endpoint demand measurement ($0.005 Base USDC)",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent(
                buildPaymentRequiredBody({
                  amountAtomic: PRICING.endpointDemandAtomic,
                  resourceUrl: `${baseUrl}/api/base/endpoint-demand`,
                  description: "Live x402 endpoint demand measurement ($0.005 Base USDC)",
                })
              ),
            },
          };
        }
      }
      return { jsonrpc: "2.0", id, result: jsonContent(await measureEndpointDemand(payload)) };
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } };
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
