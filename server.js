const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const clients = new Map();
const OFFLINE_AFTER_MS = 40 * 1000;

app.post("/api/heartbeat", (req, res) => {
  const data = req.body || {};
  const key = String(data.username || data.clientLabel || "unknown");

  clients.set(key, {
    ...data,
    lastSeen: Date.now(),
  });

  res.json({ ok: true });
});

app.get("/api/clients", (_req, res) => {
  const now = Date.now();
  const list = [];

  for (const [id, info] of clients.entries()) {
    const agoMs = now - info.lastSeen;
    const status = agoMs <= OFFLINE_AFTER_MS ? "RUNNING" : "STALE / OFFLINE";
    list.push({
      id,
      status,
      agoSec: Math.floor(agoMs / 1000),
      ...info,
    });
  }

  res.json(list);
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Roblox Client Monitor running on port ${PORT}`);
});
