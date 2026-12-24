import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import http from "node:http";
import {
  assertSafePublicUrl,
  evaluateReceiverRisk,
  getSampleEndpointDemand,
  getSampleReceiverAudit,
  getSampleSignals,
  getSampleWhaleFlow,
  measureEndpointDemand,
  parseX402PaymentRequirements,
  scorePairSignal,
  validateEndpointDemandInput,
  validateReceiverInput,
  validateSignalInput,
  validateWhaleFlowInput,
} from "../src/baseEngine.js";
import { routeRequest } from "../src/router.js";
import { buildSampleZipBuffer, buildZipBuffer, signKitToken, verifyKitToken } from "../src/txVerifier.js";

// 1. Deterministic signal scoring tests
{
  const sig = scorePairSignal("AERO", {
    dexId: "aerodrome",
    priceUsd: "0.95",
    baseToken: { address: "0x940181a94a35a4569e4529a3cdfb74e38fd98631" },
    priceChange: { h1: 2.1, h6: 4.5, h24: 6.2 },
    liquidity: { usd: 15000000 },
    volume: { h24: 12000000 },
    txns: { h24: { buys: 3200, sells: 2100 } },
  });
  assert.equal(sig.action, "BUY");
  assert.ok(sig.confidence >= 70);
  assert.ok(sig.reasoning.includes("AERO BUY"));

  const thin = scorePairSignal("THIN", {
    dexId: "uniswap",
    priceUsd: "0.01",
    priceChange: { h1: 25, h6: 40, h24: 80 },
    liquidity: { usd: 12000 },
    volume: { h24: 500000 },
    txns: { h24: { buys: 50, sells: 10 } },
  });
  assert.equal(thin.action, "HOLD");
  assert.ok(thin.flags.includes("LOW_LIQUIDITY_UNDER_50K"));
}

// 2. Receiver risk evaluation & validation tests
{
  const burn = evaluateReceiverRisk({
    address: "0x0000000000000000000000000000000000000000",
    bytecodeBytes: 0,
    nonce: 0,
    ethBalance: 0,
    usdcBalance: 0,
    incomingTransfers: 0,
    outgoingTransfers: 0,
  });
  assert.equal(burn.verdict, "HIGH_RISK");
  assert.equal(burn.trustScore, 0);

  const good = evaluateReceiverRisk({
    address: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
    bytecodeBytes: 0,
    nonce: 14,
    ethBalance: 0.01,
    usdcBalance: 0.98,
    incomingTransfers: 4,
    outgoingTransfers: 0,
  });
  assert.equal(good.verdict, "SAFE");
  assert.ok(good.trustScore >= 80);

  assert.ok(validateReceiverInput({ address: "not-an-address" }));
  assert.equal(validateReceiverInput({ address: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" }), null);
  assert.ok(validateSignalInput({ address: "bad" }));
  assert.ok(validateWhaleFlowInput({ lookbackBlocks: 9999 }));
  assert.ok(validateEndpointDemandInput({ url: "http://127.0.0.1:3000/api" }));
  assert.ok(validateEndpointDemandInput({ url: "https://localhost/secret" }));
  assert.equal(validateEndpointDemandInput({ url: "https://basesignal.psyverse.fun/api/base/signals" }), null);
  await assert.rejects(
    () => assertSafePublicUrl("https://evil.test/api", async () => [{ address: "10.0.0.5", family: 4 }]),
    /private DNS/i
  );

  const parsedHeader = parseX402PaymentRequirements({
    status: 402,
    paymentRequiredHeader: Buffer.from(
      JSON.stringify({
        accepts: [
          {
            scheme: "exact",
            network: "eip155:8453",
            amount: "5000",
            asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            payTo: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
          },
        ],
      })
    ).toString("base64"),
  });
  assert.equal(parsedHeader.is402, true);
  assert.equal(parsedHeader.payTo, "0x240c74a953fc04fe8cd713c68b53e94d9b449f8c");
  assert.equal(parsedHeader.priceUsdc, 0.005);

  const mockDemand = await measureEndpointDemand(
    { url: "https://mock.psyverse.fun/api/paid", lookbackBlocks: 400 },
    {
      lookupFn: async () => [{ address: "1.1.1.1", family: 4 }],
      fetchFn: async (target, init = {}) => {
        if (String(target).startsWith("https://mock.psyverse.fun")) {
          return new Response(
            JSON.stringify({
              accepts: [
                {
                  scheme: "exact",
                  network: "eip155:8453",
                  amount: "1000",
                  asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
                  payTo: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
                },
              ],
            }),
            { status: 402, headers: { "Content-Type": "application/json" } }
          );
        }
        const rpcBody = JSON.parse(init.body || "{}");
        if (rpcBody.method === "eth_blockNumber") {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x1000" }), { status: 200 });
        }
        if (rpcBody.method === "eth_getCode") {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x" }), { status: 200 });
        }
        if (rpcBody.method === "eth_getTransactionCount") {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0xe" }), { status: 200 });
        }
        if (rpcBody.method === "eth_getBalance") {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x38d7ea4c68000" }), { status: 200 });
        }
        if (rpcBody.method === "eth_call") {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0xf1b30" }), { status: 200 });
        }
        if (rpcBody.method === "eth_getLogs") {
          return new Response(
            JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              result: [
                {
                  transactionHash: "0x" + "a".repeat(64),
                  topics: [
                    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                    "0x000000000000000000000000679ecda12e6a1f9fbe16dd91f73c43b86a1f54b2",
                    "0x000000000000000000000000240c74a953fc04fe8cd713c68b53e94d9b449f8c",
                  ],
                  data: "0x00000000000000000000000000000000000000000000000000000000000003e8",
                },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response("{}", { status: 200 });
      },
    }
  );
  assert.equal(mockDemand.mode, "base-rpc-endpoint-demand-live");
  assert.equal(mockDemand.demand.settlements, 1);
  assert.equal(mockDemand.demand.distinctPayers, 1);
  assert.equal(mockDemand.demand.totalUsdc, 0.001);
}

// 3. ZIP & Kit HMAC Token tests
{
  const fullZip = buildZipBuffer();
  assert.equal(fullZip.subarray(0, 2).toString("utf8"), "PK");
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.subarray(0, 2).toString("utf8"), "PK");

  const tok = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "base", symbol: "USDC", amountUsd: 19 });
  const verified = verifyKitToken(tok);
  assert.equal(verified.valid, true);
  assert.equal(verified.payload.amountUsd, 19);
}

// 4. HTTP Router + 402-first + Pre-settlement validation + MCP Streamable HTTP tests
{
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const homeRes = await fetch(`${base}/`);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.ok(html.includes("BaseSignal"));
    assert.ok(html.includes("tracker.js"));

    const headRes = await fetch(`${base}/sitemap.xml`, { method: "HEAD" });
    assert.equal(headRes.status, 200);

    const paid402 = await fetch(`${base}/api/base/receiver-audit`);
    assert.equal(paid402.status, 402);
    assert.ok(paid402.headers.get("payment-required"));
    assert.ok((paid402.headers.get("access-control-expose-headers") || "").includes("PAYMENT-REQUIRED"));

    const invalidWithPay = await fetch(`${base}/api/base/receiver-audit?address=bad`, {
      headers: { "PAYMENT-SIGNATURE": Buffer.from("{}").toString("base64") },
    });
    assert.equal(invalidWithPay.status, 400);

    const demand402 = await fetch(`${base}/api/base/endpoint-demand`);
    assert.equal(demand402.status, 402);
    assert.ok(demand402.headers.get("payment-required"));

    const ssrfDemand = await fetch(`${base}/api/base/endpoint-demand?url=${encodeURIComponent("http://127.0.0.1:8080")}`, {
      headers: { "PAYMENT-SIGNATURE": Buffer.from("{}").toString("base64") },
    });
    assert.equal(ssrfDemand.status, 400);

    const sampleDemand = await fetch(`${base}/api/sample/endpoint-demand`).then((r) => r.json());
    assert.equal(sampleDemand.ok, true);
    assert.equal(sampleDemand.demand.distinctPayers, 2);

    const sampleSig = await fetch(`${base}/api/sample/signals`).then((r) => r.json());
    assert.equal(sampleSig.ok, true);
    assert.equal(sampleSig.signals.length, 6);

    const guideRes = await fetch(`${base}/guides/base-defi-signals-api-no-api-key`);
    assert.equal(guideRes.status, 200);
    const guideHtml = await guideRes.text();
    assert.ok(guideHtml.includes("FAQPage"));
    assert.ok(guideHtml.includes("SoftwareApplication"));

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }).then((r) => r.json());
    assert.equal(mcpList.result.tools.length, 7);
    assert.ok(mcpList.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    server.close();
  }
}

// 5. CLI --stdio & --sample smoke test
{
  const stdio = spawnSync(
    process.execPath,
    ["bin/cli.mjs", "--stdio"],
    {
      input: `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })}\n`,
      encoding: "utf8",
    }
  );
  assert.equal(stdio.status, 0);
  const parsed = JSON.parse(stdio.stdout.trim());
  assert.equal(parsed.result.serverInfo.name, "io.github.gewenbo01-debug/basesignal-x402");

  assert.equal(getSampleSignals().signals.length, 6);
  assert.equal(getSampleWhaleFlow().transfers.length, 3);
  assert.equal(getSampleReceiverAudit().verdict, "SAFE");
  assert.equal(getSampleEndpointDemand().demand.settlements, 4);
}

console.log("ALL BASESIGNAL TESTS PASSED (5/5 suites)");
