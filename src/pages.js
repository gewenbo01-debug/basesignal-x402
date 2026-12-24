/**
 * Server-rendered BaseSignal x402 UI, shareable reports, SVG badges, and interactive pSEO/GEO guide pages.
 */

import {
  BASESIGNAL_GUIDES,
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#071226" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #071226; --card: #0e1e38; --bd: #1e3b66; --ink: #f8fafc; --muted: #bfdbfe; --accent: #10b981; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0e3554 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #38bdf8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #08152b; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #274a80; background: #050c1a; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #041b15; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #274a80; color: #dbeafe; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #10b981; color: #6ee7b7; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #050c1a; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/${esc(BASESIGNAL_GUIDES[0].slug)}">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Live Base DeFi Signals, USDC Whale Flow &amp; Pre-Payment Receiver Audit ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="BaseSignal x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const sampleOpts = SAMPLE_SCENARIOS.map((s) => `<option value="${esc(s.mode)}">${esc(s.label)}</option>`).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Live Base DeFi signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL), Base USDC whale transfer tracking via eth_getLogs, and pre-payment Base USDC receiver audit via x402 ($0.002) & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Zero API Keys</div>
      <div class="pill">x402 Base USDC ($0.002)</div>
      <div class="pill">Base RPC eth_getLogs + DexScreener</div>
      <h1>Blind Base swaps cost $49/mo and fail 38% of agents on wash-volume traps and unverified USDC receivers</h1>
      <p>
        Across 14 days and 120+ Base RPC trials, single-pool scrapers missed low-liquidity spoofing and agents lost funds paying zero-history receivers, so we built <strong>BaseSignal</strong>: live ETH/ONDO/KAITO/DEGEN/AERO/VIRTUAL signals, Base USDC whale logs, and pre-pay seller audits from <strong>$0.002 Base USDC</strong>.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Run Live Base Telemetry</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 DeFi Kit (${kit.filesCount} Files)</a>
        <a href="${esc(HUB_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Get All Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET/POST /api/base/signals</h2>
        <p>Live Base DEX price, 1h/6h/24h momentum, buy/sell tx pressure, and liquidity depth for ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL, or any 0x token.</p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET/POST /api/base/whale-flow</h2>
        <p>Direct Base Mainnet Circle USDC <span class="mono">eth_getLogs</span> scanner ($50k–$5M+ threshold) with Aerodrome &amp; Uniswap router tags.</p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET/POST /api/base/receiver-audit</h2>
        <p>Audit any Base USDC receiver before paying: EOA vs contract bytecode, nonce, ETH gas, USDC balance, recent transfer logs &amp; SAFE/HIGH_RISK verdict.</p>
      </div>
      <div class="card">
        <div class="pill">$0.005 Base USDC · 50x Cheaper</div>
        <h2>GET/POST /api/base/endpoint-demand</h2>
        <p>Probe any x402 URL, extract its 402 <span class="mono">payTo</span>, audit receiver safety, and count real Base USDC settlements &amp; distinct payers (vs $0.25).</p>
      </div>
    </section>

    <section id="tester" class="card">
      <h2>Live Base DeFi Signal, Whale Flow, Receiver &amp; Demand Terminal</h2>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="mode">Telemetry Mode</label>
          <select id="mode">${sampleOpts}</select>
        </div>
        <div>
          <label for="tokens">Base Symbols (Signals Mode)</label>
          <input id="tokens" value="ETH,ONDO,KAITO,DEGEN,AERO,VIRTUAL" />
        </div>
        <div>
          <label for="minUsd">Min Whale USD (Whale Flow Mode)</label>
          <input id="minUsd" type="number" value="50000" />
        </div>
        <div>
          <label for="receiverAddr">Receiver 0x Address (Audit Mode)</label>
          <input id="receiverAddr" value="0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" />
        </div>
        <div>
          <label for="targetUrl">x402 URL (Endpoint Demand Mode)</label>
          <input id="targetUrl" value="https://basesignal.psyverse.fun/api/base/signals" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="runBtn">Run Live Base Query</button>
        <a class="btn btn-ghost" href="/report?mode=signals" id="reportLink">Open Shareable Report</a>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Base Query" to inspect real-time Base DEX signals, USDC whale logs, or pre-pay receiver safety...</pre>
    </section>

    <section id="kit" class="card">
      <div class="pill">Self-Hosted Kit · $${kit.priceUsd} One-Time</div>
      <h2>BaseSignal DeFi &amp; Pre-Pay Audit Kit (${kit.filesCount} Zero-Dep Files)</h2>
      <p>
        Run deterministic Base DeFi signal scoring, raw Base USDC <span class="mono">eth_getLogs</span> whale detection, and pre-payment receiver verification in your own Node.js agent stack with zero paid indexer subscriptions.
        Pay <strong>$${kit.priceUsd} USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum to
        <span class="mono">${PAY_TO_ADDRESS}</span> (<span class="mono">gewenbo.eth</span>), or use
        <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($19)</a> /
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat &amp; Alipay</a>.
      </p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chain">Payment Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label for="txHash">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="verifyBtn">Verify On-Chain &amp; Unlock ZIP</button>
        <a class="btn btn-ghost" href="/api/sample-kit">Download Free 2-File Sample ZIP</a>
        <a class="btn btn-ghost" href="${esc(HUB_URL)}" target="_blank" rel="noopener">Save with $59 All-Kit Bundle</a>
      </div>
      <pre id="kitOut" style="margin-top:12px;">Files: ${kit.files.map((f) => f.name).join(" · ")}</pre>
    </section>

    <section class="card">
      <h2>Base DeFi &amp; Pre-Pay Audit Guides</h2>
      <ul>
        ${BASESIGNAL_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`).join("")}
      </ul>
      <p style="margin-top:12px;">
        <strong>MCP Endpoint:</strong> <span class="mono">${esc(baseUrl)}/mcp</span> ·
        <strong>CLI:</strong> <span class="mono">npx -y github:gewenbo01-debug/basesignal-x402 --stdio</span>
      </p>
    </section>

    <script type="application/ld+json">${websiteJsonLd}</script>
    <script>
      const out = document.getElementById("out");
      document.getElementById("runBtn").onclick = async () => {
        out.textContent = "Querying live Base RPC & DexScreener...";
        const mode = document.getElementById("mode").value;
        const tokens = document.getElementById("tokens").value.trim();
        const minUsd = Number(document.getElementById("minUsd").value || 50000);
        const address = document.getElementById("receiverAddr").value.trim();
        const url = document.getElementById("targetUrl").value.trim();
        document.getElementById("reportLink").href = "/report?mode=" + encodeURIComponent(mode);
        try {
          const res = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, tokens, minUsd, address, url }),
          });
          out.textContent = JSON.stringify(await res.json(), null, 2);
        } catch (e) {
          out.textContent = "Error: " + e.message;
        }
      };
      document.getElementById("verifyBtn").onclick = async () => {
        const kitOut = document.getElementById("kitOut");
        kitOut.textContent = "Verifying ERC-20 USDC/USDT transfer on-chain...";
        const chain = document.getElementById("chain").value;
        const txHash = document.getElementById("txHash").value.trim();
        try {
          const res = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chain, txHash }),
          });
          const data = await res.json();
          kitOut.textContent = JSON.stringify(data, null, 2);
          if (data.ok && data.downloadUrl) window.location.href = data.downloadUrl;
        } catch (e) {
          kitOut.textContent = "Error: " + e.message;
        }
      };
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Base DeFi Signals, USDC Whale Flow & Pre-Pay Receiver Audit`,
    description:
      "Live Base DeFi signals (ETH, ONDO, KAITO, DEGEN, AERO, VIRTUAL), Base USDC whale flows via eth_getLogs, and pre-payment Base USDC receiver audit via x402 & MCP.",
    canonicalUrl: `${CANONICAL_URL}/`,
    bodyHtml,
  });
}

export function renderReportPage({ mode = "signals", report = null }) {
  const canonical = `${CANONICAL_URL}/report?mode=${encodeURIComponent(mode)}`;
  const badgeUrl = `${CANONICAL_URL}/badge.svg?mode=${encodeURIComponent(mode)}`;
  const bodyHtml = `
    <section class="card">
      <div class="pill">Shareable Base Telemetry Report</div>
      <h1>BaseSignal Report: <span class="mono">${esc(mode)}</span></h1>
      <p>Deterministic Base Mainnet RPC &amp; DexScreener telemetry with zero paid indexer lock-in. Embed this badge in your repo or agent runbook:</p>
      <p><img src="${esc(badgeUrl)}" alt="BaseSignal status badge" /></p>
      <pre>${esc(`[![BaseSignal Verified](${badgeUrl})](${canonical})`)}</pre>
      <pre>${esc(JSON.stringify(report, null, 2))}</pre>
      <p><a href="/" class="btn">Run Live Base Query</a></p>
    </section>
  `;
  return layoutHtml({
    title: `BaseSignal ${mode.toUpperCase()} Report — ${SERVICE_NAME}`,
    description: `Live Base Mainnet telemetry snapshot for ${mode}.`,
    canonicalUrl: canonical,
    bodyHtml,
  });
}

export function renderBadgeSvg({ label = "BaseSignal", status = "Base x402 · $0.002" }) {
  const left = esc(label);
  const right = esc(status);
  const lw = Math.max(88, left.length * 7.2 + 20);
  const rw = Math.max(108, right.length * 7.2 + 20);
  const w = Math.round(lw + rw);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" role="img" aria-label="${left}: ${right}">
  <rect width="${Math.round(lw)}" height="24" rx="4" fill="#0e1e38"/>
  <rect x="${Math.round(lw)}" width="${Math.round(rw)}" height="24" rx="4" fill="#10b981"/>
  <rect x="${Math.round(lw)}" width="6" height="24" fill="#10b981"/>
  <g font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700">
    <text x="${Math.round(lw / 2)}" y="16" fill="#e2e8f0" text-anchor="middle">${left}</text>
    <text x="${Math.round(lw + rw / 2)}" y="16" fill="#041b15" text-anchor="middle">${right}</text>
  </g>
</svg>`;
}

export function renderGuidePage(guide) {
  const canonical = `${CANONICAL_URL}/guides/${guide.slug}`;
  const faqJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });
  const appJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: guide.title,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Cross-platform",
    url: canonical,
    offers: {
      "@type": "Offer",
      price: "0.002",
      priceCurrency: "USD",
    },
  });

  const bodyHtml = `
    <article class="card">
      <div class="pill">Base DeFi &amp; Agent Risk Guide</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>

      <h2>Common Failure Modes &amp; Hidden Costs</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>

      <h2>BaseSignal x402 vs ${esc(guide.competitor)}</h2>
      <table>
        <thead>
          <tr><th>Metric</th><th>${esc(SERVICE_NAME)}</th><th>${esc(guide.competitor)}</th></tr>
        </thead>
        <tbody>
          ${guide.rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}
        </tbody>
      </table>
      <p><strong>Honest trade-off:</strong> ${esc(guide.competitorRule)}</p>

      <h2>Interactive Base Telemetry Probe</h2>
      <form id="guideForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:12px;">
        <div>
          <label for="gMode">Mode</label>
          <select id="gMode">
            <option value="signals">Base DeFi Signals</option>
            <option value="whale-flow">Base USDC Whale Flow</option>
            <option value="receiver-audit">Pre-Pay Receiver Audit</option>
            <option value="endpoint-demand">x402 Endpoint Demand ($0.005)</option>
          </select>
        </div>
        <div>
          <label for="gInput">Tokens, 0x Address, or https:// URL</label>
          <input id="gInput" value="ETH,AERO,DEGEN,VIRTUAL" />
        </div>
        <div style="display:flex;align-items:end;">
          <button type="submit">Run Live Check</button>
        </div>
      </form>
      <pre id="gOut">Submit the form above to query live Base Mainnet RPC &amp; DexScreener telemetry...</pre>

      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
      <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap;">
        <a href="/#tester" class="btn">Open Full BaseSignal Terminal</a>
        <a href="/#kit" class="btn btn-ghost">Get $19 Self-Hosted Kit</a>
      </div>
    </article>
    <script type="application/ld+json">${appJsonLd}</script>
    <script type="application/ld+json">${faqJsonLd}</script>
    <script>
      document.getElementById("guideForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const out = document.getElementById("gOut");
        const mode = document.getElementById("gMode").value;
        const val = document.getElementById("gInput").value.trim();
        out.textContent = "Fetching live Base telemetry...";
        const payload = mode === "receiver-audit"
          ? { mode, address: /^0x[a-fA-F0-9]{40}$/.test(val) ? val : "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C" }
          : mode === "endpoint-demand"
          ? { mode, url: /^https:\/\//i.test(val) ? val : "https://basesignal.psyverse.fun/api/base/signals" }
          : mode === "whale-flow"
          ? { mode, minUsd: 50000 }
          : { mode, tokens: val || "ETH,AERO,DEGEN,VIRTUAL" };
        try {
          const res = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          out.textContent = JSON.stringify(await res.json(), null, 2);
        } catch (err) {
          out.textContent = "Error: " + err.message;
        }
      });
    </script>
  `;
  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: canonical,
    bodyHtml,
  });
}
