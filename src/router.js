/**
 * Shared HTTP router for Aliyun FC Gateway, Vercel Serverless (api/index.js), and local Node server (server.js).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BASESIGNAL_GUIDES,
  CANONICAL_URL,
  PAY_TO_ADDRESS,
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
import { buildLlmsTxt, buildMcpManifest, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { MCP_TOOLS, handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (host.includes("basesignal.psyverse.fun")) return CANONICAL_URL;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handlePaidX402Route({
  req,
  res,
  baseUrl,
  amountAtomic,
  description,
  bazaarMeta,
  validateInput,
  runner,
}) {
  const resourceUrl = `${baseUrl}${new URL(req.url, baseUrl).pathname}`;
  const paymentPayload = extractPaymentHeader(req.headers);

  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED":
        encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const inputError = validateInput ? validateInput() : null;
  if (inputError) {
    return sendJson(req, res, 400, { error: inputError });
  }

  let settled;
  try {
    settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic,
      resourceUrl,
      description,
    });
  } catch (err) {
    return sendJson(req, res, 400, { error: err?.message || "Invalid request parameters" });
  }

  if (!settled.ok) {
    const body = {
      ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta }),
      verificationFailedReason: settled.reason,
    };
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED":
        encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const result = await runner();
  const receiptHeader = encodeBase64Json({
    success: true,
    payer: settled.payer,
    settlement: settled.settlement,
  });
  return sendJson(req, res, 200, { ...result, paymentSettled: true, payer: settled.payer }, {
    "PAYMENT-RESPONSE": receiptHeader,
    "X-PAYMENT-RESPONSE": receiptHeader,
  });
}

function servePublicAsset(req, res, filename, contentType) {
  const filePath = path.join(PUBLIC_DIR, filename);
  if (!fs.existsSync(filePath)) return false;
  const buf = fs.readFileSync(filePath);
  sendRaw(req, res, 200, buf, {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=3600",
  });
  return true;
}

export async function routeRequest(req, res) {
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders());
      res.end();
      return;
    }

    const baseUrl = getBaseUrl(req);
    const parsedUrl = new URL(req.url || "/", baseUrl);
    const pathname = parsedUrl.pathname;

    if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
      return sendHtml(req, res, 200, renderHomePage(baseUrl));
    }

    if (pathname === "/icon.svg" && (req.method === "GET" || req.method === "HEAD")) {
      if (servePublicAsset(req, res, "icon.svg", "image/svg+xml")) return;
    }
    if (pathname === "/og.png" && (req.method === "GET" || req.method === "HEAD")) {
      if (servePublicAsset(req, res, "og.png", "image/png")) return;
    }
    if (pathname === "/logo-400.png" && (req.method === "GET" || req.method === "HEAD")) {
      if (servePublicAsset(req, res, "logo-400.png", "image/png")) return;
    }

    if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(
        req,
        res,
        200,
        `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_URL}/sitemap.xml\n`,
        { "Content-Type": "text/plain; charset=utf-8" }
      );
    }

    if (pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
      const urls = [
        `${CANONICAL_URL}/`,
        `${CANONICAL_URL}/report`,
        ...BASESIGNAL_GUIDES.map((g) => `${CANONICAL_URL}/guides/${g.slug}`),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc></url>`)
        .join("\n")}\n</urlset>\n`;
      return sendRaw(req, res, 200, xml, { "Content-Type": "application/xml; charset=utf-8" });
    }

    if (pathname === "/llms.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(req, res, 200, buildLlmsTxt(baseUrl), { "Content-Type": "text/plain; charset=utf-8" });
    }

    if (
      (pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      return sendJson(req, res, 200, buildX402Catalog(baseUrl));
    }

    if (pathname === "/.well-known/mcp.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, buildMcpManifest(baseUrl));
    }

    if (pathname === "/openapi.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
    }

    if (pathname.startsWith("/guides/") && (req.method === "GET" || req.method === "HEAD")) {
      const slug = pathname.replace("/guides/", "").replace(/\/$/, "");
      const guide = BASESIGNAL_GUIDES.find((g) => g.slug === slug);
      if (!guide) return sendJson(req, res, 404, { error: "Guide not found" });
      return sendHtml(req, res, 200, renderGuidePage(guide));
    }

    if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
      const mode = parsedUrl.searchParams.get("mode") || "signals";
      const svg = renderBadgeSvg({ label: `BaseSignal ${mode}`, status: "Base x402 · $0.002" });
      return sendRaw(req, res, 200, svg, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }

    if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
      const mode = parsedUrl.searchParams.get("mode") || "signals";
      const report =
        mode === "whale-flow"
          ? getSampleWhaleFlow()
          : mode === "receiver-audit"
          ? getSampleReceiverAudit()
          : mode === "endpoint-demand"
          ? getSampleEndpointDemand()
          : getSampleSignals();
      return sendHtml(req, res, 200, renderReportPage({ mode, report }));
    }

    if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        ok: true,
        service: SERVICE_ID,
        name: SERVICE_NAME,
        version: SERVICE_VERSION,
        canonicalUrl: CANONICAL_URL,
        payTo: PAY_TO_ADDRESS,
        network: "eip155:8453",
        runtime: "pure-node-zero-dep",
        mcpTools: MCP_TOOLS.length,
        paidEndpoints: [
          { path: "/api/base/signals", usd: PRICING.signalsUsd },
          { path: "/api/base/whale-flow", usd: PRICING.whaleFlowUsd },
          { path: "/api/base/receiver-audit", usd: PRICING.receiverAuditUsd },
          { path: "/api/base/endpoint-demand", usd: PRICING.endpointDemandUsd },
        ],
      });
    }

    if (pathname === "/api/sample/signals" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleSignals());
    }
    if (pathname === "/api/sample/whale-flow" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleWhaleFlow());
    }
    if (pathname === "/api/sample/receiver-audit" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleReceiverAudit());
    }
    if (pathname === "/api/sample/endpoint-demand" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleEndpointDemand());
    }

    if (pathname === "/api/preview" && req.method === "POST") {
      const body = await readJsonBody(req);
      const mode = String(body.mode || "signals").toLowerCase();
      if (mode === "whale-flow") {
        const errMsg = validateWhaleFlowInput(body);
        if (errMsg) return sendJson(req, res, 400, { error: errMsg });
        return sendJson(req, res, 200, await getBaseWhaleFlow(body));
      }
      if (mode === "receiver-audit") {
        const payload = body.address ? body : { ...body, sample: true };
        const errMsg = validateReceiverInput(payload);
        if (errMsg) return sendJson(req, res, 400, { error: errMsg });
        return sendJson(req, res, 200, await auditBaseReceiver(payload));
      }
      if (mode === "endpoint-demand") {
        const payload = body.url ? body : { ...body, sample: true };
        const errMsg = validateEndpointDemandInput(payload);
        if (errMsg) return sendJson(req, res, 400, { error: errMsg });
        return sendJson(req, res, 200, await measureEndpointDemand(payload));
      }
      const errMsg = validateSignalInput(body);
      if (errMsg) return sendJson(req, res, 400, { error: errMsg });
      return sendJson(req, res, 200, await getBaseSignals(body));
    }

    if (pathname === "/api/kit-manifest" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getKitManifest());
    }

    if (pathname === "/api/sample-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const zip = buildSampleZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="basesignal-sample-kit.zip"',
      });
    }

    if (pathname === "/api/verify-tx" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({ chain: body.chain, txHash: body.txHash });
      return sendJson(req, res, result.status || 200, result);
    }

    if (pathname === "/api/download-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const token = parsedUrl.searchParams.get("token") || "";
      const verified = verifyKitToken(token);
      if (!verified.valid) return sendJson(req, res, 403, { error: verified.reason });
      const zip = buildZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="basesignal-defi-kit-v1.0.zip"',
      });
    }

    // Paid x402 Route 1: /api/base/signals ($0.002 Base USDC)
    if (pathname === "/api/base/signals" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const params =
        req.method === "POST"
          ? await readJsonBody(req)
          : {
              tokens: parsedUrl.searchParams.get("tokens") || "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL",
              address: parsedUrl.searchParams.get("address") || undefined,
              sample: parsedUrl.searchParams.get("sample") === "true",
            };
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.signalsAtomic,
        description:
          "Live Base DeFi signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL) with action, confidence, buy/sell pressure, and liquidity depth ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method === "POST" ? "POST" : "GET",
          queryParams: { tokens: "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL" },
          bodyParams: { tokens: "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL" },
          outputExample: getSampleSignals(),
        },
        validateInput: () => validateSignalInput(params),
        runner: () => getBaseSignals(params),
      });
    }

    // Paid x402 Route 2: /api/base/whale-flow ($0.002 Base USDC)
    if (pathname === "/api/base/whale-flow" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const params =
        req.method === "POST"
          ? await readJsonBody(req)
          : {
              minUsd: parsedUrl.searchParams.get("minUsd") || 50000,
              lookbackBlocks: parsedUrl.searchParams.get("lookbackBlocks") || 200,
              sample: parsedUrl.searchParams.get("sample") === "true",
            };
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.whaleFlowAtomic,
        description:
          "Base Mainnet Circle USDC whale transfer stream via eth_getLogs with Aerodrome & Uniswap router tags ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method === "POST" ? "POST" : "GET",
          queryParams: { minUsd: "50000", lookbackBlocks: "200" },
          bodyParams: { minUsd: 50000, lookbackBlocks: 200 },
          outputExample: getSampleWhaleFlow(),
        },
        validateInput: () => validateWhaleFlowInput(params),
        runner: () => getBaseWhaleFlow(params),
      });
    }

    // Paid x402 Route 3: /api/base/receiver-audit ($0.002 Base USDC)
    if (pathname === "/api/base/receiver-audit" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const params =
        req.method === "POST"
          ? await readJsonBody(req)
          : {
              address: parsedUrl.searchParams.get("address") || "",
              sample: parsedUrl.searchParams.get("sample") === "true",
            };
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.receiverAuditAtomic,
        description:
          "Pre-payment Base USDC seller & receiver verification: EOA/contract bytecode, nonce, ETH, USDC balance & recent transfer logs ($0.002 Base USDC)",
        bazaarMeta: {
          method: req.method === "POST" ? "POST" : "GET",
          queryParams: { address: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" },
          bodyParams: { address: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" },
          requiredParams: ["address"],
          outputExample: getSampleReceiverAudit(),
        },
        validateInput: () => validateReceiverInput(params),
        runner: () => auditBaseReceiver(params),
      });
    }

    // Paid x402 Route 4: /api/base/endpoint-demand ($0.005 Base USDC — 50x cheaper than Kristo $0.25)
    if (pathname === "/api/base/endpoint-demand" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const params =
        req.method === "POST"
          ? await readJsonBody(req)
          : {
              url: parsedUrl.searchParams.get("url") || "",
              lookbackBlocks: parsedUrl.searchParams.get("lookbackBlocks") || 2000,
              sample: parsedUrl.searchParams.get("sample") === "true",
            };
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.endpointDemandAtomic,
        description:
          "Live x402 endpoint demand scanner: probe 402 payTo, verify Base USDC settlements, distinct payers & receiver safety ($0.005 Base USDC)",
        bazaarMeta: {
          method: req.method === "POST" ? "POST" : "GET",
          queryParams: { url: "https://basesignal.psyverse.fun/api/base/signals", lookbackBlocks: "2000" },
          bodyParams: { url: "https://basesignal.psyverse.fun/api/base/signals", lookbackBlocks: 2000 },
          requiredParams: ["url"],
          outputExample: getSampleEndpointDemand(),
        },
        validateInput: () => validateEndpointDemandInput(params),
        runner: () => measureEndpointDemand(params),
      });
    }

    if (pathname === "/mcp" && req.method === "POST") {
      const rpc = await readJsonBody(req);
      const reply = await handleMcpRequest(rpc, { baseUrl, headers: req.headers });
      if (reply === null) {
        res.writeHead(202, corsHeaders());
        res.end();
        return;
      }
      return sendJson(req, res, 200, reply);
    }

    if (pathname === "/mcp" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        service: SERVICE_ID,
        name: SERVICE_NAME,
        transport: "streamable-http",
        endpoint: `${baseUrl}/mcp`,
        tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
      });
    }

    return sendJson(req, res, 404, { error: "Not found", path: pathname });
  } catch (err) {
    return sendJson(req, res, 500, { error: err?.message || "Internal server error" });
  }
}
