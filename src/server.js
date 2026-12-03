require("dotenv").config();
const express = require("express");
const path = require("path");
const { ensureSchema, latestStatus } = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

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

ensureSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`[watchtower] dashboard listening on :${PORT}`));
  })
  .catch((err) => {
    console.error("[watchtower] failed to set up schema:", err);
    process.exit(1);
  });
