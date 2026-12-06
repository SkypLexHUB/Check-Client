const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

const clients = new Map();
const OFFLINE_AFTER_MS = 40 * 1000; // หากไม่ส่งข้อมูลเกิน 40 วินาที ให้ถือว่าออฟไลน์/ค้าง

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

app.get("/", (_req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Roblox Client Live Monitor</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #090d16; color: #f8fafc; margin: 0; padding: 24px; }
    h1 { margin: 0 0 16px; font-size: 22px; color: #38bdf8; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    .card { background: #131c2e; border: 1px solid #24324d; border-radius: 12px; padding: 16px; }
    .row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .badge { padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .on { background: rgba(34,197,94,0.18); color: #4ade80; }
    .off { background: rgba(239,68,68,0.18); color: #f87171; }
    .meta { font-size: 13px; color: #cbd5e1; line-height: 1.6; }
    .gui-list { margin-top: 8px; font-size: 12px; color: #94a3b8; word-break: break-word; }
  </style>
</head>
<body>
  <h1>Roblox Client Monitor</h1>
  <div id="grid" class="grid"></div>
  <script>
    async function refresh() {
      const res = await fetch("/api/clients");
      const items = await res.json();
      const grid = document.getElementById("grid");
      if (!items.length) {
        grid.innerHTML = "<div class='card'>ยังไม่มี Client ส่งข้อมูลเข้ามา</div>";
        return;
      }
      grid.innerHTML = items.map(c => {
        const isOn = c.status === "RUNNING";
        const pos = c.position ? \`\${c.position.x}, \${c.position.y}, \${c.position.z}\` : "ไม่มีตัวละคร";
        const guis = (c.visibleGuis || []).join(", ") || "ไม่มี";
        return \`
          <div class="card">
            <div class="row">
              <strong>\${c.displayName || c.username || c.id} (@\${c.username || c.id})</strong>
              <span class="badge \${isOn ? "on" : "off"}">\${c.status}</span>
            </div>
            <div class="meta">
              อัปเดตล่าสุด: <b>\${c.agoSec}s</b> ที่แล้ว<br/>
              ทำงานมาแล้ว: <b>\${c.uptimeSec || 0}s</b> | FPS: <b>\${c.fps || 0}</b> | Ping: <b>\${c.pingMs || 0}ms</b><br/>
              เลือด: <b>\${c.health || 0}/\${c.maxHealth || 0}</b> | ตำแหน่ง: <b>\${pos}</b><br/>
              หน้าจอ: <b>\${c.viewport?.x || 0}x\${c.viewport?.y || 0}</b> | PlaceId: <b>\${c.placeId || "-"}</b>
            </div>
            <div class="gui-list">GUI ที่เปิดอยู่: \${guis}</div>
          </div>
        \`;
      }).join("");
    }
    refresh();
    setInterval(refresh, 3000);
  </script>
</body>
</html>`);
});

app.listen(PORT, () => console.log("Monitor listening on port", PORT));
