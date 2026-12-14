// ============================================================
//  server.js — ConfluX Background Local Runner & API Server
//  Allows dashboard to trigger node main.js with percentage tracking
// ============================================================

const http = require("http");
const fs = require("fs");
const { spawn } = require("child_process");
const path = require("path");

const PORT = 3847;
const ALLOWED_ORIGINS = new Set([
  `http://127.0.0.1:${PORT}`,
  `http://localhost:${PORT}`,
]);

const PUBLIC_FILES = new Set([
  "index.html",
  "dashboard.html",
  "manifest.json",
  "sw.js",
  "favicon.svg",
  "favicon-32.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-192.png",
  "icon-maskable-512.png",
  "cached_data.json",
  "cached_candles.json",
  "delivery_data.json",
  "signal_history.json",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

let isRunning = false;
let progressPercent = 0;
let statusText = "Ready";
let totalScans = 8;
let lastRunTime = null;
let lastRunError = false;

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  let url;
  let reqPath;
  try {
    const hostHeader = req.headers.host || `127.0.0.1:${PORT}`;
    url = new URL(req.url || "/", `http://${hostHeader}`);
    reqPath = decodeURIComponent(url.pathname || "/");
  } catch (e) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  if (url.pathname === "/status") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({
      running: isRunning,
      percent: progressPercent,
      text: statusText,
      lastRunTime,
      error: lastRunError,
    }));
    return;
  }

  if (url.pathname === "/run") {
    if (req.method !== "POST") {
      res.writeHead(405, { "Content-Type": "application/json; charset=utf-8", Allow: "POST, OPTIONS" });
      res.end(JSON.stringify({ error: "Method Not Allowed. Use POST /run." }));
      return;
    }

    if (isRunning) {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ started: false, running: true, percent: progressPercent, text: statusText }));
      return;
    }

    isRunning = true;
    lastRunError = false;
    progressPercent = 5;
    statusText = "Starting... (5%)";
    console.log("[Server] Received trigger to run scans...");

    const child = spawn(process.execPath, ["main.js"], {
      cwd: __dirname,
      env: { ...process.env, CONFLUX_NO_OPEN: "1" },
      stdio: "pipe",
    });

    let stdoutBuf = "";
    const handleLine = (line) => {
      const lower = line.toLowerCase();
      if (line.includes("PHASE 1") || line.includes("Launching Chartink")) {
        progressPercent = 10;
        statusText = "Logging in... (10%)";
      } else if (/Found\s+\d+\s+saved scans/i.test(line)) {
        const m = line.match(/Found\s+(\d+)\s+saved scans/i);
        if (m) totalScans = parseInt(m[1], 10) || 8;
        progressPercent = 15;
        statusText = "Starting Scans (15%)";
      } else if (/Scan\s+\d+\/\d+/i.test(line)) {
        const m = line.match(/Scan\s+(\d+)\/(\d+)/i);
        if (m) {
          const cur = parseInt(m[1], 10);
          const tot = parseInt(m[2], 10) || 1;
          totalScans = tot;
          progressPercent = Math.min(80, Math.round(15 + (cur / tot) * 65));
          statusText = `Scan ${cur}/${tot} (${progressPercent}%)`;
        }
      } else if (lower.includes("candle") || lower.includes("candle_fetcher")) {
        progressPercent = 85;
        statusText = "Candles (85%)";
      } else if (lower.includes("tradingview") || lower.includes("watchlists")) {
        progressPercent = 92;
        statusText = "Watchlists (92%)";
      } else if (lower.includes("dashboard")) {
        progressPercent = 98;
        statusText = "Finalizing (98%)";
      }
    };

    child.stdout.on("data", (data) => {
      const text = data.toString();
      process.stdout.write(text);
      stdoutBuf += text;
      const lines = stdoutBuf.split(/\r?\n/);
      stdoutBuf = lines.pop() || "";
      lines.forEach(handleLine);
    });

    child.stderr.on("data", (data) => {
      process.stderr.write(data.toString());
    });

    child.on("error", (err) => {
      isRunning = false;
      lastRunError = true;
      progressPercent = 0;
      statusText = `Failed: ${err.message}`;
      console.error("[Server] Failed to start main.js:", err.message);
    });

    child.on("close", (code) => {
      if (stdoutBuf) handleLine(stdoutBuf);
      isRunning = false;
      lastRunTime = new Date().toLocaleTimeString("en-IN");
      if (code === 0) {
        lastRunError = false;
        progressPercent = 100;
        statusText = "Complete! (100%)";
      } else {
        lastRunError = true;
        progressPercent = 0;
        statusText = `Scan failed (exit ${code})`;
      }
      console.log(`[Server] main.js finished with code ${code}`);
    });

    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ started: true, running: true, percent: progressPercent, text: statusText }));
    return;
  }

  // Serve only explicit allowlisted public ConfluX assets
  if (reqPath === "/") reqPath = "/index.html";
  const relPath = reqPath.replace(/^\/+/, "");
  if (PUBLIC_FILES.has(relPath)) {
    const fullPath = path.resolve(__dirname, relPath);
    if (fullPath.startsWith(__dirname + path.sep) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`⚠️ Port ${PORT} is already in use. Close the existing server before starting a new one.`);
    process.exitCode = 1;
    return;
  }
  console.error("[Server] Fatal error:", err.message);
  process.exitCode = 1;
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`⚡ ConfluX Local Runner & Dashboard active on http://127.0.0.1:${PORT}`);
});
