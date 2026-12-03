require("dotenv").config();
const targets = require("./targets");
const { checkHttp } = require("./checks/http");
const { checkTls } = require("./checks/tls");
const { scoreHeaders } = require("./checks/headers");
const { ensureSchema, insertCheck, pool } = require("./db");

async function runOne(target) {
  const http = await checkHttp(target.url);
  const hostname = new URL(target.url).hostname;
  const tlsResult = await checkTls(hostname);
  const { securityScore, missingHeaders } = scoreHeaders(http.headers);

  const result = {
    name: target.name,
    url: target.url,
    isUp: http.isUp,
    statusCode: http.statusCode,
    responseMs: http.responseMs,
    certDaysRemaining: tlsResult.certDaysRemaining,
    securityScore: http.isUp ? securityScore : null,
    missingHeaders: http.isUp ? missingHeaders : null,
    error: http.error ?? null,
  };

  await insertCheck(result);
  console.log(
    `[watchtower] ${target.name}: ${result.isUp ? "UP" : "DOWN"} ` +
      `(${result.statusCode ?? "-"}, ${result.responseMs}ms, score ${result.securityScore ?? "-"})`
  );
}

// Runs one round of checks against every target. Does not touch the pool's
// lifecycle, so it's safe to call repeatedly from a long-running process
// (the server's own scheduler) as well as from the one-shot CLI below.
async function runAllChecks() {
  await ensureSchema();
  for (const target of targets) {
    try {
      await runOne(target);
    } catch (err) {
      console.error(`[watchtower] ${target.name} failed:`, err.message);
    }
  }
}

// Only run as a standalone script (npm run check) when this file is the
// actual entry point, not when it's required by server.js.
if (require.main === module) {
  runAllChecks()
    .then(() => pool.end())
    .catch((err) => {
      console.error("[watchtower] fatal:", err);
      process.exit(1);
    });
}

module.exports = { runAllChecks };
