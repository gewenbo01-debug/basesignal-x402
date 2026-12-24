#!/usr/bin/env node
import readline from "node:readline";
import {
  auditBaseReceiver,
  getBaseSignals,
  getBaseWhaleFlow,
  getSampleEndpointDemand,
  getSampleReceiverAudit,
  getSampleSignals,
  getSampleWhaleFlow,
  measureEndpointDemand,
} from "../src/baseEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--signals")) {
  const tokens = getArg("--signals", "ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL");
  const out = args.includes("--sample") ? getSampleSignals() : await getBaseSignals({ tokens });
  console.log(JSON.stringify(out, null, 2));
} else if (args.includes("--whales")) {
  const minUsd = Number(getArg("--whales", "50000"));
  const out = args.includes("--sample") ? getSampleWhaleFlow() : await getBaseWhaleFlow({ minUsd });
  console.log(JSON.stringify(out, null, 2));
} else if (args.includes("--receiver")) {
  const address = getArg("--receiver", "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C");
  const out = args.includes("--sample") ? getSampleReceiverAudit() : await auditBaseReceiver({ address });
  console.log(JSON.stringify(out, null, 2));
} else if (args.includes("--endpoint-demand")) {
  const url = getArg("--endpoint-demand", "https://basesignal.psyverse.fun/api/base/signals");
  const out = args.includes("--sample") ? getSampleEndpointDemand() : await measureEndpointDemand({ url });
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(`BaseSignal x402 CLI (https://basesignal.psyverse.fun)
Usage:
  basesignal-x402 --stdio
  basesignal-x402 --signals [ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL] [--sample]
  basesignal-x402 --whales [50000] [--sample]
  basesignal-x402 --receiver <0xAddress> [--sample]
  basesignal-x402 --endpoint-demand <https://...> [--sample]`);
}
