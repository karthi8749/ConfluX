// ============================================================
//  candle_fetcher.js — Fetches historical daily candles from Yahoo Finance
// ============================================================

const https = require("https");

function fetchYahooDailyCandlesRaw(yahooTicker, range = "1y") {
  return new Promise((resolve) => {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooTicker)}?range=${encodeURIComponent(range)}&interval=1d`;

    const req = https.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json"
      },
      timeout: 8000
    }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          const result = json.chart.result && json.chart.result[0];
          if (!result || !result.timestamp) {
            return resolve([]);
          }

          const quote = result.indicators.quote[0];
          const timestamps = result.timestamp;
          const candles = [];

          for (let i = 0; i < timestamps.length; i++) {
            const o = quote.open[i];
            const h = quote.high[i];
            const l = quote.low[i];
            const c = quote.close[i];
            const v = quote.volume[i] || 0;

            if (o != null && h != null && l != null && c != null) {
              const d = new Date(timestamps[i] * 1000 + 5.5 * 3600 * 1000);
              const dateStr = d.toISOString().split("T")[0];
              candles.push({
                time: dateStr,
                open: Math.round(o * 100) / 100,
                high: Math.round(h * 100) / 100,
                low: Math.round(l * 100) / 100,
                close: Math.round(c * 100) / 100,
                volume: v
              });
            }
          }
          resolve(candles);
        } catch (_) {
          resolve([]);
        }
      });
    });

    req.on("error", () => resolve([]));
    req.on("timeout", () => { req.destroy(); resolve([]); });
  });
}

function fetchSingleStockCandles(symbol) {
  return fetchYahooDailyCandlesRaw(`${symbol}.NS`, "1y").then((candles) => ({ symbol, candles }));
}

function computeLastEma(values, period) {
  if (!values || values.length === 0) return null;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return Math.round(ema * 100) / 100;
}

async function evaluateSingleIndexContext(label, yahooTicker, tvSymbol) {
  try {
    const candles = await fetchYahooDailyCandlesRaw(yahooTicker, "6mo");
    if (!candles || candles.length < 20) return null;
    const closes = candles.map((c) => c.close);
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2] || last;
    const ema20 = computeLastEma(closes, 20);
    const ema50 = computeLastEma(closes, Math.min(50, closes.length));
    const changePct = prev.close > 0 ? Math.round(((last.close - prev.close) / prev.close) * 10000) / 100 : 0;

    let mood = "CHOPPY";
    let advice = `${label}: Mixed / Sideways`;
    if (last.close > ema20 && ema20 >= ema50) {
      mood = "BULLISH";
      advice = `${label}: Uptrend (Above 20 & 50 EMA)`;
    } else if (last.close < ema20 && last.close < ema50) {
      mood = "BEARISH";
      advice = `${label}: Risk-Off (Below 20 & 50 EMA)`;
    }

    return {
      symbol: label,
      tvSymbol: tvSymbol || null,
      date: last.time,
      close: last.close,
      prevClose: prev.close,
      changePct,
      ema20,
      ema50,
      mood,
      advice
    };
  } catch (_) {
    return null;
  }
}

async function fetchNiftyMoodContext() {
  try {
    const specs = [
      { label: "Nifty 50", yahoo: "^NSEI", tv: "NSE:NIFTY" },
      { label: "Nifty Midcap 150", yahoo: "NIFTYMIDCAP150.NS", tv: null },
      { label: "Bank Nifty", yahoo: "^NSEBANK", tv: "NSE:BANKNIFTY" },
      { label: "Nifty IT", yahoo: "^CNXIT", tv: "NSE:CNXIT" }
    ];
    const settled = await Promise.all(specs.map(s => evaluateSingleIndexContext(s.label, s.yahoo, s.tv)));
    const indices = settled.filter(Boolean);
    if (indices.length === 0) return null;
    const primary = indices[0];
    return {
      ...primary,
      indices
    };
  } catch (_) {
    return null;
  }
}

/**
 * Fetches candle data for a list of symbols in parallel batches
 */
async function fetchAllCandles(symbols, batchSize = 10) {
  const uniqueSymbols = [...new Set(symbols)];
  console.log(`[Candles] Fetching 1-year historical candles for ${uniqueSymbols.length} stocks...`);
  const candleMap = {};

  for (let i = 0; i < uniqueSymbols.length; i += batchSize) {
    const batch = uniqueSymbols.slice(i, i + batchSize);
    const results = await Promise.all(batch.map(fetchSingleStockCandles));
    results.forEach(({ symbol, candles }) => {
      if (candles.length > 0) {
        candleMap[symbol] = candles;
      }
    });
  }

  console.log(`[Candles] Successfully loaded candles for ${Object.keys(candleMap).length}/${uniqueSymbols.length} stocks!`);
  return candleMap;
}

module.exports = { fetchAllCandles, fetchNiftyMoodContext };
