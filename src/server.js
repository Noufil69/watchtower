require("dotenv").config();
const express = require("express");
const path = require("path");
const { ensureSchema, latestStatus } = require("./db");
const { runAllChecks } = require("./check");

const app = express();
const PORT = process.env.PORT || 3000;

// Render's free Cron Job tier was discontinued, so the free web service
// does its own scheduling instead: one round of checks right away (so the
// dashboard isn't empty while it's cold), then every 15 minutes after.
const CHECK_INTERVAL_MS = 15 * 60 * 1000;

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/status", async (req, res) => {
  try {
    const { latest, history } = await latestStatus();
    res.json({ latest, history, generatedAt: new Date().toISOString() });
  } catch (err) {
    console.error("[watchtower] /api/status failed:", err);
    res.status(500).json({ error: "Could not load status." });
  }
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

function scheduleChecks() {
  runAllChecks().catch((err) => console.error("[watchtower] scheduled check failed:", err));
  setInterval(() => {
    runAllChecks().catch((err) => console.error("[watchtower] scheduled check failed:", err));
  }, CHECK_INTERVAL_MS);
}

ensureSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`[watchtower] dashboard listening on :${PORT}`));
    scheduleChecks();
  })
  .catch((err) => {
    console.error("[watchtower] failed to set up schema:", err);
    process.exit(1);
  });
