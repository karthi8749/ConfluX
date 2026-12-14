// ============================================================
//  signal_tracker.js — Auto-Signal Tracker & Scanner Accuracy Engine
//  - Auto-logs every stock emitted by every Chartink scanner
//  - Tracks 5D / 10D / 15D trading-day performance using daily candles
//  - Produces per-scanner Win-Rate & Avg Return accuracy reports
// ============================================================

const fs = require("fs");
const path = require("path");

const DEFAULT_HISTORY_FILE = path.join(__dirname, "signal_history.json");

function parseNumeric(val) {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/,/g, "").replace(/₹/g, "").replace(/%/g, "").trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function roundTo(val, decimals = 2) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function formatInrNum(num) {
  if (num === null || num === undefined || !Number.isFinite(num) || num <= 0) return "-";
  return Number(num).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function getIstDateInfo(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const scanDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
  const scanDateDisplay = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(d);
  return { scanDate, scanDateDisplay };
}

function loadSignalHistory(historyPath = DEFAULT_HISTORY_FILE) {
  try {
    if (fs.existsSync(historyPath)) {
      const raw = fs.readFileSync(historyPath, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.signals)) {
        return {
          version: parsed.version || 1,
          updatedAt: parsed.updatedAt || null,
          signals: parsed.signals,
        };
      }
    }
  } catch (err) {
    console.log("  [SignalTracker] Notice reading history:", err.message);
  }
  return { version: 1, updatedAt: null, signals: [] };
}

function saveSignalHistory(history, historyPath = DEFAULT_HISTORY_FILE) {
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    signals: Array.isArray(history.signals) ? history.signals : [],
  };
  fs.writeFileSync(historyPath, JSON.stringify(payload, null, 2), "utf-8");
  return payload;
}

function resolveEntryPrice(stock, symbolCandles, scanDate) {
  const direct = parseNumeric(stock && stock.price);
  if (direct > 0) return direct;
  if (Array.isArray(symbolCandles) && symbolCandles.length > 0) {
    const sorted = [...symbolCandles].sort((a, b) => String(a.time).localeCompare(String(b.time)));
    const onOrBefore = sorted.filter((c) => c.time <= scanDate);
    const ref = onOrBefore.length > 0 ? onOrBefore[onOrBefore.length - 1] : sorted[sorted.length - 1];
    if (ref && ref.close > 0) return ref.close;
  }
  return 0;
}

/**
 * Auto-logs all scan results for the given scanDate, deduplicating per (scanDate, scanName, symbol).
 */
function logScanResults(results, options = {}) {
  const historyPath = options.historyPath || DEFAULT_HISTORY_FILE;
  const candleMap = options.candleMap || {};
  const dateInfo = options.scanDate
    ? {
        scanDate: options.scanDate,
        scanDateDisplay: options.scanDateDisplay || getIstDateInfo(new Date(options.scanDate + "T09:15:00+05:30")).scanDateDisplay,
      }
    : getIstDateInfo();

  const history = loadSignalHistory(historyPath);
  const byId = new Map();
  for (const sig of history.signals) {
    if (sig && sig.id) byId.set(sig.id, sig);
  }

  let addedCount = 0;
  let updatedCount = 0;
  const nowIso = new Date().toISOString();

  for (const [scanName, stocks] of Object.entries(results || {})) {
    if (!Array.isArray(stocks) || stocks.length === 0) continue;

    for (const stock of stocks) {
      if (!stock || !stock.symbol) continue;
      const symbol = String(stock.symbol).trim().toUpperCase();
      const id = `${dateInfo.scanDate}__${scanName}__${symbol}`;
      const existing = byId.get(id);
      const entryPrice = resolveEntryPrice(stock, candleMap[symbol], dateInfo.scanDate);

      if (existing) {
        if (!existing.entryPrice && entryPrice > 0) {
          existing.entryPrice = entryPrice;
          existing.entryPriceFormatted = stock.price || formatInrNum(entryPrice);
        }
        if (stock.name) existing.name = stock.name;
        if (stock.change) existing.entryChange = stock.change;
        if (stock.volume) existing.entryVolume = stock.volume;
        if ((!existing.entryDelivery || existing.entryDelivery === "-") && stock.delivery && stock.delivery !== "-") {
          existing.entryDelivery = stock.delivery;
        }
        updatedCount++;
      } else {
        const record = {
          id,
          symbol,
          name: stock.name || symbol,
          scanName,
          scanDate: dateInfo.scanDate,
          scanDateDisplay: dateInfo.scanDateDisplay,
          entryPrice,
          entryPriceFormatted: stock.price || formatInrNum(entryPrice),
          entryChange: stock.change || "-",
          entryVolume: stock.volume || "-",
          entryDelivery: stock.delivery || "-",
          loggedAt: nowIso,
        };
        byId.set(id, record);
        addedCount++;
      }
    }
  }

  const mergedSignals = Array.from(byId.values()).sort((a, b) => {
    const dateCmp = String(b.scanDate || "").localeCompare(String(a.scanDate || ""));
    if (dateCmp !== 0) return dateCmp;
    return String(b.loggedAt || "").localeCompare(String(a.loggedAt || ""));
  });

  history.signals = mergedSignals;
  return { history, addedCount, updatedCount };
}

/**
 * Returns unique symbols that still need candle updates (active signals < 15 trading days + extraSymbols).
 */
function getTrackedSymbolsForCandles(extraSymbols = [], historyPath = DEFAULT_HISTORY_FILE) {
  const history = loadSignalHistory(historyPath);
  const set = new Set();

  for (const sym of extraSymbols) {
    if (sym) set.add(String(sym).trim().toUpperCase());
  }

  for (const sig of history.signals) {
    if (!sig || !sig.symbol) continue;
    const d15Done = sig.d15 && sig.d15.status === "done";
    if (!d15Done) {
      set.add(String(sig.symbol).trim().toUpperCase());
    }
  }

  return Array.from(set);
}

function buildHorizonSnapshot(futureCandles, entryPrice, horizonDays) {
  if (futureCandles.length < horizonDays || entryPrice <= 0) {
    return {
      status: "pending",
      daysCompleted: futureCandles.length,
      daysRequired: horizonDays,
      daysRemaining: Math.max(0, horizonDays - futureCandles.length),
      date: null,
      close: null,
      returnPct: null,
      maxHighPct: null,
      minLowPct: null,
      win: null,
    };
  }

  const slice = futureCandles.slice(0, horizonDays);
  const endCandle = slice[horizonDays - 1];
  const maxHigh = Math.max(...slice.map((c) => c.high));
  const minLow = Math.min(...slice.map((c) => c.low));
  const returnPct = ((endCandle.close - entryPrice) / entryPrice) * 100;
  const maxHighPct = ((maxHigh - entryPrice) / entryPrice) * 100;
  const minLowPct = ((minLow - entryPrice) / entryPrice) * 100;

  return {
    status: "done",
    daysCompleted: horizonDays,
    daysRequired: horizonDays,
    daysRemaining: 0,
    date: endCandle.time,
    close: roundTo(endCandle.close, 2),
    returnPct: roundTo(returnPct, 2),
    maxHighPct: roundTo(maxHighPct, 2),
    minLowPct: roundTo(minLowPct, 2),
    win: returnPct > 0,
  };
}

function evaluateSingleSignal(signal, rawCandles) {
  const candles = Array.isArray(rawCandles)
    ? [...rawCandles]
        .filter((c) => c && c.time && Number.isFinite(c.close))
        .sort((a, b) => String(a.time).localeCompare(String(b.time)))
    : [];

  let entryPrice = parseNumeric(signal.entryPrice || signal.entryPriceFormatted);
  if (entryPrice <= 0 && candles.length > 0) {
    const onOrBefore = candles.filter((c) => c.time <= signal.scanDate);
    const ref = onOrBefore.length > 0 ? onOrBefore[onOrBefore.length - 1] : candles[candles.length - 1];
    if (ref && ref.close > 0) entryPrice = ref.close;
  }

  const futureCandles = candles.filter((c) => c.time > signal.scanDate);
  const daysElapsed = futureCandles.length;

  // Preserve finalized snapshots if candles are temporarily missing for an older stock
  const d5 = futureCandles.length >= 5
    ? buildHorizonSnapshot(futureCandles, entryPrice, 5)
    : (signal.d5 && signal.d5.status === "done" ? signal.d5 : buildHorizonSnapshot(futureCandles, entryPrice, 5));

  const d10 = futureCandles.length >= 10
    ? buildHorizonSnapshot(futureCandles, entryPrice, 10)
    : (signal.d10 && signal.d10.status === "done" ? signal.d10 : buildHorizonSnapshot(futureCandles, entryPrice, 10));

  const d15 = futureCandles.length >= 15
    ? buildHorizonSnapshot(futureCandles, entryPrice, 15)
    : (signal.d15 && signal.d15.status === "done" ? signal.d15 : buildHorizonSnapshot(futureCandles, entryPrice, 15));

  let currentPrice = entryPrice;
  let currentDate = signal.scanDate;
  let currentReturnPct = 0;
  let peakPct = 0;
  let maxDrawdownPct = 0;

  if (futureCandles.length > 0 && entryPrice > 0) {
    const last = futureCandles[futureCandles.length - 1];
    const window15 = futureCandles.slice(0, 15);
    const highs = window15.map((c) => (Number.isFinite(c.high) ? c.high : c.close));
    const lows = window15.map((c) => (Number.isFinite(c.low) ? c.low : c.close));
    const maxHigh = Math.max(...highs);
    const minLow = Math.min(...lows);

    currentPrice = roundTo(last.close, 2);
    currentDate = last.time;
    currentReturnPct = roundTo(((last.close - entryPrice) / entryPrice) * 100, 2);
    peakPct = roundTo(((maxHigh - entryPrice) / entryPrice) * 100, 2);
    maxDrawdownPct = roundTo(((minLow - entryPrice) / entryPrice) * 100, 2);
  } else if (signal.latest && signal.latest.currentPrice > 0) {
    currentPrice = signal.latest.currentPrice;
    currentDate = signal.latest.currentDate || signal.scanDate;
    currentReturnPct = signal.latest.currentReturnPct || 0;
    peakPct = signal.latest.peakPct || 0;
    maxDrawdownPct = signal.latest.maxDrawdownPct || 0;
  }

  return {
    ...signal,
    entryPrice,
    entryPriceFormatted: signal.entryPriceFormatted && signal.entryPriceFormatted !== "-"
      ? signal.entryPriceFormatted
      : formatInrNum(entryPrice),
    daysElapsed: Math.max(daysElapsed, signal.daysElapsed || 0),
    d5,
    d10,
    d15,
    latest: {
      currentPrice,
      currentPriceFormatted: formatInrNum(currentPrice),
      currentDate,
      currentReturnPct,
      peakPct,
      maxDrawdownPct,
    },
  };
}

function aggregateHorizonStats(signals, key) {
  const completed = signals.filter((s) => s[key] && s[key].status === "done" && s[key].returnPct !== null);
  const count = completed.length;
  if (count === 0) {
    return {
      completed: 0,
      wins: 0,
      losses: 0,
      winRate: null,
      avgReturnPct: null,
      bestReturnPct: null,
      worstReturnPct: null,
    };
  }

  let wins = 0;
  let sum = 0;
  let best = -Infinity;
  let worst = Infinity;

  for (const s of completed) {
    const r = s[key].returnPct;
    if (r > 0) wins++;
    sum += r;
    if (r > best) best = r;
    if (r < worst) worst = r;
  }

  return {
    completed: count,
    wins,
    losses: count - wins,
    winRate: roundTo((wins / count) * 100, 1),
    avgReturnPct: roundTo(sum / count, 2),
    bestReturnPct: roundTo(best, 2),
    worstReturnPct: roundTo(worst, 2),
  };
}

function summarizeGroup(scanName, signals) {
  const totalSignals = signals.length;
  const pending5D = signals.filter((s) => !s.d5 || s.d5.status !== "done").length;
  const withFutureData = signals.filter((s) => (s.daysElapsed || 0) >= 1);
  const hit5PctCount = withFutureData.filter((s) => s.latest && s.latest.peakPct >= 5).length;

  let latestWins = 0;
  let latestSum = 0;
  for (const s of withFutureData) {
    const r = s.latest ? (s.latest.currentReturnPct || 0) : 0;
    if (r > 0) latestWins++;
    latestSum += r;
  }

  return {
    scanName,
    totalSignals,
    pending5D,
    activeWithData: withFutureData.length,
    hit5PctCount,
    hit5PctRate: withFutureData.length > 0 ? roundTo((hit5PctCount / withFutureData.length) * 100, 1) : null,
    latestWinRate: withFutureData.length > 0 ? roundTo((latestWins / withFutureData.length) * 100, 1) : null,
    latestAvgReturnPct: withFutureData.length > 0 ? roundTo(latestSum / withFutureData.length, 2) : null,
    d5: aggregateHorizonStats(signals, "d5"),
    d10: aggregateHorizonStats(signals, "d10"),
    d15: aggregateHorizonStats(signals, "d15"),
  };
}

function buildScannerAccuracyReport(evaluatedSignals, scanOrder = []) {
  const grouped = new Map();
  for (const name of scanOrder) {
    if (name) grouped.set(name, []);
  }
  for (const sig of evaluatedSignals) {
    if (!sig || !sig.scanName) continue;
    if (!grouped.has(sig.scanName)) grouped.set(sig.scanName, []);
    grouped.get(sig.scanName).push(sig);
  }

  const scanners = [];
  for (const [scanName, list] of grouped.entries()) {
    if (list.length === 0 && !scanOrder.includes(scanName)) continue;
    scanners.push(summarizeGroup(scanName, list));
  }

  // Sort scanners with highest 15D/5D winRate first, then by totalSignals
  scanners.sort((a, b) => {
    const aScore = a.d15.winRate ?? a.d10.winRate ?? a.d5.winRate ?? a.latestWinRate ?? -1;
    const bScore = b.d15.winRate ?? b.d10.winRate ?? b.d5.winRate ?? b.latestWinRate ?? -1;
    if (bScore !== aScore) return bScore - aScore;
    return b.totalSignals - a.totalSignals;
  });

  const overall = summarizeGroup("All Scanners", evaluatedSignals);
  return { overall, scanners };
}

/**
 * Full pipeline: auto-logs results, evaluates all signals against candleMap, saves signal_history.json,
 * and returns the compact payload ready to embed in the dashboard.
 */
function updateSignalTracker(results, candleMap = {}, options = {}) {
  const historyPath = options.historyPath || DEFAULT_HISTORY_FILE;
  const { history, addedCount, updatedCount } = logScanResults(results, {
    ...options,
    historyPath,
    candleMap,
  });

  const evaluatedSignals = history.signals.map((sig) =>
    evaluateSingleSignal(sig, candleMap[sig.symbol])
  );

  history.signals = evaluatedSignals;
  const saved = saveSignalHistory(history, historyPath);
  const scanOrder = Object.keys(results || {});
  const report = buildScannerAccuracyReport(evaluatedSignals, scanOrder);

  console.log(
    `[SignalTracker] Logged +${addedCount} new (${updatedCount} refreshed) | Total tracked signals: ${evaluatedSignals.length}`
  );

  return {
    updatedAt: saved.updatedAt,
    signals: evaluatedSignals,
    scannerReport: report,
  };
}

module.exports = {
  DEFAULT_HISTORY_FILE,
  loadSignalHistory,
  saveSignalHistory,
  logScanResults,
  getTrackedSymbolsForCandles,
  evaluateSingleSignal,
  buildScannerAccuracyReport,
  updateSignalTracker,
};
