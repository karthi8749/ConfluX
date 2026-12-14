// ============================================================
//  tradingview.js — Watchlists & Interactive Hub Manager
//  Fetches Candles and Generates Chartink + PineScripts Dashboard
// ============================================================

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { generateDashboardHtml } = require("./dashboard_generator");
const { fetchAllCandles, fetchNiftyMoodContext } = require("./candle_fetcher");
const { fetchLatestDeliveryMap, attachDeliveryToResults } = require("./delivery_fetcher");
const { getTrackedSymbolsForCandles, updateSignalTracker } = require("./signal_tracker");

class TradingViewManager {
  constructor(config) {
    this.config = config;
  }

  /**
   * Generates scan-wise watchlists and the interactive visual dashboard
   */
  async importSymbols(results) {
    const watchlistsDir = path.join(__dirname, "watchlists");
    if (!fs.existsSync(watchlistsDir)) {
      fs.mkdirSync(watchlistsDir, { recursive: true });
    } else {
      // Purge stale .txt watchlist files from previous runs
      for (const f of fs.readdirSync(watchlistsDir)) {
        if (f.endsWith(".txt")) {
          try { fs.unlinkSync(path.join(watchlistsDir, f)); } catch (_) {}
        }
      }
    }

    // Attach latest delivery percentages only if not already attached by main.js
    const hasDelivery = Object.values(results || {}).some(
      (arr) => Array.isArray(arr) && arr.some((s) => s && s.delivery && s.delivery !== "-")
    );
    if (!hasDelivery) {
      try {
        const deliveryMap = await fetchLatestDeliveryMap();
        attachDeliveryToResults(results, deliveryMap);
      } catch (e) {
        console.log("  [Delivery] Notice:", e.message);
      }
    }

    const allUnique = [];
    const seen = new Set();
    let index = 1;

    console.log("\n[TradingView] Creating filter-wise watchlists (Max 30 stocks per file for Basic Plan)...");

    // 1. Generate a separate watchlist .txt for each filter
    for (const [scanName, stocks] of Object.entries(results)) {
      if (!Array.isArray(stocks) || stocks.length === 0) continue;

      const sanitizedName = scanName.replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 30);
      const fileName = `${index}_${sanitizedName}.txt`;
      const filePath = path.join(watchlistsDir, fileName);

      // TradingView format
      const symbolsText = stocks.map((s) => `NSE:${s.symbol}`).join("\n");
      fs.writeFileSync(filePath, symbolsText, "utf-8");
      console.log(`  📁 [${stocks.length} stocks] ${fileName}`);

      // Collect unique symbols
      for (const s of stocks) {
        if (!seen.has(s.symbol)) {
          seen.add(s.symbol);
          allUnique.push(s.symbol);
        }
      }
      index++;
    }

    // 2. Generate Top 30 Unique stocks file (guaranteed to fit TradingView Basic 30 limit)
    const top30 = allUnique.slice(0, 30);
    const top30Path = path.join(watchlistsDir, "Top_30_Unique_Stocks.txt");
    fs.writeFileSync(top30Path, top30.map((s) => `NSE:${s}`).join("\n"), "utf-8");
    console.log(`  ⭐ [Top ${top30.length} stocks] Top_30_Unique_Stocks.txt (Safe for TV Basic Plan)`);

    // 3. Copy Top 30 to Windows Clipboard (local Windows only)
    if (process.platform === "win32" && !process.env.CI) {
      try {
        const clipboardText = top30.map((s) => `NSE:${s}`).join(", ");
        const escaped = clipboardText.replace(/"/g, '""');
        execSync(`powershell -command "Set-Clipboard -Value '${escaped}'"`, {
          stdio: "ignore",
        });
        console.log(`\n  ✅ Top ${top30.length} unique stocks copied to Clipboard!`);
      } catch (_) {}
    }

    // 4. Fetch 1-year daily candles for all current + active tracked signal stocks
    const symbolsForCandles = getTrackedSymbolsForCandles(allUnique);
    console.log(`[Candles] Fetching historical candlestick data for ${symbolsForCandles.length} stocks (${allUnique.length} scan + tracked signals)...`);
    let candleMap = {};
    try {
      candleMap = await fetchAllCandles(symbolsForCandles);
    } catch (e) {
      console.log("  [Candles] Notice:", e.message);
    }

    // 5. Auto-Log Scan Signals & Compute 5D/10D/15D Scanner Accuracy Report
    const now = new Date();
    const scanDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
    const scanDateDisplay = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(now);
    const signalTrackerData = updateSignalTracker(results, candleMap, { scanDate, scanDateDisplay });
    let marketContext = null;
    try {
      marketContext = await fetchNiftyMoodContext();
      if (marketContext) {
        console.log(`[Market] Nifty 50: ${marketContext.close} (${marketContext.changePct >= 0 ? "+" : ""}${marketContext.changePct}%) -> ${marketContext.mood}`);
      }
    } catch (_) {}

    // 6. Generate Interactive Visual Dashboard with PineScripts Engine
    const dashboardPath = path.join(__dirname, "dashboard.html");
    const indexPath = path.join(__dirname, "index.html");
    const htmlContent = generateDashboardHtml(results, {
      totalUnique: allUnique.length,
      scanId: String(now.getTime()),
      scanDate,
      scanDateDisplay
    }, candleMap, signalTrackerData, marketContext);
    const redirectHtml = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0; url=index.html"><title>ConfluX</title></head><body><script>window.location.replace("index.html");</script></body></html>';
    fs.writeFileSync(indexPath, htmlContent, "utf-8");
    fs.writeFileSync(dashboardPath, redirectHtml, "utf-8");
    fs.writeFileSync(path.join(__dirname, "cached_data.json"), JSON.stringify(results, null, 2), "utf-8");
    fs.writeFileSync(path.join(__dirname, "cached_candles.json"), JSON.stringify(candleMap), "utf-8");
    console.log(`\n[Dashboard] 🌐 ConfluX Dashboard created with your 2 PineScripts: ${dashboardPath}`);

    // 7. Automatically open Dashboard in default browser (local interactive Windows only)
    if (process.platform === "win32" && !process.env.CI && !process.env.CONFLUX_NO_OPEN) {
      try {
        execSync(`powershell -command "Start-Process '${dashboardPath}'"`, {
          stdio: "ignore",
        });
        console.log("  🚀 ConfluX Dashboard opened in your browser!");
      } catch (_) {}
    }
  }
}

module.exports = TradingViewManager;
