const fs = require('fs');
const path = require('path');
const { generateDashboardHtml } = require('./dashboard_generator.js');
const { fetchLatestDeliveryMap, attachDeliveryToResults } = require('./delivery_fetcher.js');
const { fetchAllCandles, fetchNiftyMoodContext } = require('./candle_fetcher.js');
const { getTrackedSymbolsForCandles, updateSignalTracker } = require('./signal_tracker.js');

const REDIRECT_DASHBOARD_HTML = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0; url=index.html"><title>ConfluX</title></head><body><script>window.location.replace("index.html");</script></body></html>';

(async () => {
  const indexPath = path.join(__dirname, 'index.html');
  const dashboardPath = path.join(__dirname, 'dashboard.html');
  const cachedDataPath = path.join(__dirname, 'cached_data.json');
  const cachedCandlesPath = path.join(__dirname, 'cached_candles.json');

  const html = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
  let data = null;
  let candleStore = null;

  if (fs.existsSync(cachedDataPath) && fs.existsSync(cachedCandlesPath)) {
    data = JSON.parse(fs.readFileSync(cachedDataPath, 'utf8'));
    candleStore = JSON.parse(fs.readFileSync(cachedCandlesPath, 'utf8'));
  } else if (html) {
    const dataMatch = html.match(/const data = (\{[\s\S]*?\});\r?\n\s*(?:const|let) candleStore = (\{[\s\S]*?\});/);
    if (dataMatch) {
      data = JSON.parse(dataMatch[1]);
      candleStore = JSON.parse(dataMatch[2]);
    }
  }

  if (!data || !candleStore) {
    console.error('Failed to load cached_data.json / cached_candles.json');
    process.exit(1);
  }

  // Attach delivery percentages
  const deliveryMap = await fetchLatestDeliveryMap();
  attachDeliveryToResults(data, deliveryMap);

  let scanTime = new Date();
  let scanDate = null;
  let scanDateDisplay = null;
  const dateMatch = html.match(/const currentScanDate = "([^"]+)";[\s\S]*?const currentScanDateDisplay = "([^"]+)";/);
  if (dateMatch) {
    scanDate = dateMatch[1];
    scanDateDisplay = dateMatch[2];
    const idMatch = html.match(/const currentScanId = "([^"]+)";/);
    if (idMatch && /^\d+$/.test(idMatch[1])) {
      scanTime = new Date(Number(idMatch[1]));
    }
  } else {
    try {
      if (fs.existsSync(cachedDataPath)) {
        scanTime = fs.statSync(cachedDataPath).mtime;
      }
    } catch (_) {}
    scanDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(scanTime);
    scanDateDisplay = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(scanTime);
  }

  const uniqueSyms = new Set();
  Object.values(data).forEach(arr => {
    if (Array.isArray(arr)) arr.forEach(s => s && s.symbol && uniqueSyms.add(s.symbol));
  });

  // Fetch candles for any active tracked signals not already in candleStore
  const trackedSyms = getTrackedSymbolsForCandles([...uniqueSyms]);
  const missingSyms = trackedSyms.filter(sym => !candleStore[sym] || candleStore[sym].length === 0);
  if (missingSyms.length > 0) {
    try {
      const extraCandles = await fetchAllCandles(missingSyms);
      Object.assign(candleStore, extraCandles);
      fs.writeFileSync(cachedCandlesPath, JSON.stringify(candleStore), 'utf8');
    } catch (_) {}
  }

  const signalTrackerData = updateSignalTracker(data, candleStore, { scanDate, scanDateDisplay });
  let marketContext = null;
  try {
    marketContext = await fetchNiftyMoodContext();
    if (marketContext) {
      console.log(`[Market] Nifty 50: ${marketContext.close} (${marketContext.changePct >= 0 ? '+' : ''}${marketContext.changePct}%) -> ${marketContext.mood}`);
    }
  } catch (_) {}

  const newHtml = generateDashboardHtml(data, {
    totalUnique: uniqueSyms.size || 145,
    scanId: String(scanTime.getTime()),
    scanDate,
    scanDateDisplay
  }, candleStore, signalTrackerData, marketContext);

  fs.writeFileSync(indexPath, newHtml, 'utf8');
  fs.writeFileSync(dashboardPath, REDIRECT_DASHBOARD_HTML, 'utf8');
  fs.writeFileSync(cachedDataPath, JSON.stringify(data, null, 2), 'utf8');
  console.log('✅ Successfully regenerated slim index.html and redirect dashboard.html! Length:', newHtml.length);
})();
