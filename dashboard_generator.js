// ============================================================
//  dashboard_generator.js — ConfluX Pro Trading Dashboard
//  - Thin, crisp EMA 9 & EMA 21 (lineWidth: 1, axisLabelVisible: false)
//  - Zero-lag GPU Canvas for Order Block Blue Box & BOS/CHoCH
//  - Clean Right Price Axis: Only pure Stock Price shown, no indicator interference
//  - 6-Bar Right Offset: Candles never collide with the right edge
//  - Compact RSI Subpane (20% height) with 0 baseline and tinted bg
//  - 100% Stock Load Guarantee (realistic fallback candles for ETFs)
//  - Topbar Button to Run RUN.bat / node main.js with live progress
//  - ConfluX Lightning Favicon in Chrome Tab
// ============================================================

const fs = require("fs");
const path = require("path");

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/<\//g, "<\\/");
}

function generateDashboardHtml(results, summary, candleMap = {}, signalTrackerData = null, marketContext = null) {
  const jsonResults = safeJsonForScript(results);
  const jsonMarketContext = safeJsonForScript(marketContext || null);
  const safeSignalTracker = signalTrackerData || {
    updatedAt: null,
    signals: [],
    scannerReport: {
      overall: {
        scanName: "All Scanners",
        totalSignals: 0,
        pending5D: 0,
        activeWithData: 0,
        hit5PctCount: 0,
        hit5PctRate: null,
        latestWinRate: null,
        latestAvgReturnPct: null,
        d5: { completed: 0, wins: 0, losses: 0, winRate: null, avgReturnPct: null },
        d10: { completed: 0, wins: 0, losses: 0, winRate: null, avgReturnPct: null },
        d15: { completed: 0, wins: 0, losses: 0, winRate: null, avgReturnPct: null },
      },
      scanners: []
    }
  };
  const jsonSignalStub = safeJsonForScript({
    updatedAt: safeSignalTracker.updatedAt || null,
    signals: [],
    scannerReport: safeSignalTracker.scannerReport || { overall: {}, scanners: [] }
  });
  const scanNow = new Date();
  const scanId = (summary && summary.scanId) ? String(summary.scanId) : String(scanNow.getTime());
  const scanDate = (summary && summary.scanDate)
    ? String(summary.scanDate)
    : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(scanNow);
  const scanDateDisplay = (summary && summary.scanDateDisplay)
    ? String(summary.scanDateDisplay)
    : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(scanNow);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="color-scheme" content="dark light">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <script>
    try {
      var savedScheme = localStorage.getItem("conflux_theme");
      if (savedScheme === "light" || savedScheme === "dark") {
        document.querySelector('meta[name="color-scheme"]').content = savedScheme;
      }
    } catch (_) {}
  </script>
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <meta name="theme-color" content="#070b14">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="ConfluX">
  <title>ConfluX</title>
  <!-- PWA Manifest & App Icons -->
  <link rel="manifest" href="manifest.json">
  <link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
  <link rel="icon" type="image/png" sizes="512x512" href="icon-512.png">
  <link rel="icon" type="image/svg+xml" href="favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
  <link rel="shortcut icon" href="favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <!-- Official TradingView Lightweight Charts Library & Official TV Widget -->
  <script src="https://unpkg.com/lightweight-charts@4.1.3/dist/lightweight-charts.standalone.production.js" integrity="sha384-JZigAjwiaZtkUbA44CWkPaT3iBb/mU5pO6QOANp+OqHd4q+1+7MG1kzp2OOP9ZfP" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
  <script src="https://s3.tradingview.com/tv.js" referrerpolicy="no-referrer"></script>
  <!-- Register Service Worker for PWA Offline & Native App Install -->
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }
  </script>
  <style>
    :root {
      color-scheme: light dark;
      --green: #089981;
      --red: #f23645;
      --transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
    }
    :root:has(> head > meta[name="color-scheme"][content="dark"]) {
      color-scheme: dark;
    }
    :root:has(> head > meta[name="color-scheme"][content="light"]) {
      color-scheme: light;
    }

    /* ─── DEEP NAVY BLUE THEME (Default) ─── */
    body[data-theme="dark"] {
      --bg: #070b14;
      --card-bg: #0d1527;
      --sidebar-bg: #09101f;
      --border: #1a2744;
      --text: #f1f5f9;
      --text-muted: #8da2c0;
      --accent: #38bdf8;
      --accent-hover: #0ea5e9;
      --accent-btn-bg: #2563eb;
      --accent-btn-hover: #1d4ed8;
      --accent-pill: rgba(56, 189, 248, 0.12);
      --accent-pill-text: #38bdf8;
      --active-scan: #15223f;
      --row-border: rgba(255, 255, 255, 0.06);
      --hover-bg: rgba(56, 189, 248, 0.05);
      --vol-bg: rgba(255, 255, 255, 0.05);
      --vol-color: #cbd5e1;
      --floating-bg: #0d1424;
      --chart-bg: #131722;
      --rsi-bg: #090d1a;
      --shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
    }

    /* ─── CRISP LIGHT MODE ─── */
    body[data-theme="light"] {
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --sidebar-bg: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --text-muted: #64748b;
      --accent: #2563eb;
      --accent-hover: #1d4ed8;
      --accent-btn-bg: #2563eb;
      --accent-btn-hover: #1d4ed8;
      --accent-pill: #eff6ff;
      --accent-pill-text: #1d4ed8;
      --active-scan: #f1f5f9;
      --row-border: #f1f5f9;
      --hover-bg: #f8fafc;
      --vol-bg: #f1f5f9;
      --vol-color: #475569;
      --floating-bg: #ffffff;
      --chart-bg: #ffffff;
      --rsi-bg: #f1f5f9;
      --shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
    }

    * { 
      box-sizing: border-box; 
      margin: 0; 
      padding: 0; 
      -webkit-tap-highlight-color: transparent; 
      scrollbar-width: thin;
      scrollbar-color: rgba(56, 189, 248, 0.28) transparent;
    }

    /* ═══════════════════════════════════════════════════════════
       MODERN ULTRA-SLEEK SCROLLBARS (Universal Dark UI)
       Completely eliminates the old 90s OS grey/white scrollbars with
       sleek, thin, rounded, transparent-track pills with glow hover
       ═══════════════════════════════════════════════════════════ */
    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.25);
      border-radius: 999px;
      transition: background 0.2s ease;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(56, 189, 248, 0.6);
      box-shadow: 0 0 8px rgba(56, 189, 248, 0.4);
    }
    ::-webkit-scrollbar-corner {
      background: transparent;
    }
    ::-webkit-scrollbar-button {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      height: 100dvh;
      overflow: hidden;
      transition: background 0.22s ease, color 0.22s ease;
    }
    h1, h2, h3 {
      text-wrap: balance;
    }
    :is(button, a, input, select, textarea, [tabindex="0"]):focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    /* ─── COLLAPSIBLE SIDEBAR ─── */
    .sidebar {
      width: 290px;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: width 0.25s cubic-bezier(0.4, 0, 0.2, 1), padding 0.25s ease;
      z-index: 20;
      overflow: hidden;
    }
    body.sidebar-collapsed .sidebar {
      width: 0 !important;
      border-right: none;
      padding: 0 !important;
    }
    .sidebar-header {
      padding: 16px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-width: 290px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-icon {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
      box-shadow: 0 2px 10px rgba(8, 119, 245, 0.4);
    }
    .brand-icon img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .brand-text {
      font-size: 1.15rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      background: linear-gradient(135deg, var(--text), var(--accent));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .collapse-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      width: 28px;
      height: 28px;
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: var(--transition);
    }
    .collapse-btn:hover {
      background: var(--hover-bg);
      color: var(--accent);
      border-color: rgba(56, 189, 248, 0.28);
    }

    .scan-list {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 290px;
    }
    .scan-list::-webkit-scrollbar {
      width: 5px;
    }
    .scan-list::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.12);
      border-radius: 999px;
    }
    .scan-list::-webkit-scrollbar-thumb {
      background: rgba(56, 189, 248, 0.3);
      border-radius: 999px;
    }
    .scan-list::-webkit-scrollbar-thumb:hover {
      background: rgba(56, 189, 248, 0.65);
      box-shadow: 0 0 8px rgba(56, 189, 248, 0.5);
    }
    .scan-item {
      padding: 8px 10px;
      border-radius: 8px;
      background: transparent;
      border: 1px solid transparent;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      transition: var(--transition);
    }
    .scan-item.dragging {
      opacity: 0.45;
      border: 1px dashed var(--accent);
    }
    .scan-item.drag-over {
      border-top: 2px solid var(--accent);
      background: var(--hover-bg);
    }
    .scan-drag-handle {
      color: var(--text-muted);
      opacity: 0;
      font-size: 0.72rem;
      cursor: grab;
      flex-shrink: 0;
      user-select: none;
      transition: opacity 0.15s ease;
    }
    .scan-item:hover .scan-drag-handle,
    .scan-list.reorder-active .scan-drag-handle {
      opacity: 0.9;
      color: var(--accent);
    }
    .sidebar-section-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 6px 3px;
    }
    .sidebar-reorder-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      font-size: 0.66rem;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 5px;
      cursor: pointer;
      transition: var(--transition);
    }
    .sidebar-reorder-btn:hover,
    .sidebar-reorder-btn.active {
      color: var(--accent);
      border-color: rgba(56, 189, 248, 0.3);
      background: var(--accent-pill);
    }
    .scan-item:hover { background: var(--hover-bg); }
    .scan-item.active {
      background: var(--active-scan);
      border-color: var(--accent);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }
    .scan-item.confluence-special {
      border: 1px dashed var(--accent);
      background: var(--accent-pill);
      margin-bottom: 2px;
    }
    .scan-item.favourites-special {
      border: 1px dashed rgba(250, 204, 21, 0.5);
      background: rgba(250, 204, 21, 0.08);
    }
    .scan-item.favourites-special.active {
      border: 1px solid #facc15;
      background: rgba(250, 204, 21, 0.16);
      box-shadow: 0 2px 10px rgba(250, 204, 21, 0.18);
    }
    .scan-item.watchlist-special {
      border: 1px dashed rgba(16, 185, 129, 0.5);
      background: rgba(16, 185, 129, 0.08);
    }
    .scan-item.watchlist-special.active {
      border: 1px solid #10b981;
      background: rgba(16, 185, 129, 0.16);
      box-shadow: 0 2px 10px rgba(16, 185, 129, 0.18);
    }
    .sidebar-section-label {
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      padding: 8px 6px 2px;
      opacity: 0.75;
    }
    .scan-name {
      font-size: 0.82rem;
      font-weight: 400;
      max-width: 175px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
      min-width: 0;
    }
    .scan-item.active .scan-name {
      font-weight: 600;
    }
    .scan-count {
      font-size: 0.7rem;
      padding: 2px 7px;
      border-radius: 10px;
      font-weight: 600;
      background: var(--border);
      color: var(--text-muted);
    }
    .scan-item.has-stocks .scan-count {
      color: var(--green);
      background: rgba(16, 185, 129, 0.14);
    }
    .scan-item.active .scan-count {
      background: var(--accent-btn-bg);
      color: #fff;
    }

    /* ─── MAIN WORKSPACE ─── */
    .main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: var(--transition);
      position: relative;
      width: 100%;
    }
    .topbar {
      padding: 10px 16px;
      border-bottom: 1px solid var(--border);
      background: var(--card-bg);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      transition: var(--transition);
      gap: 8px;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1 1 200px;
    }
    .sidebar-expand-btn {
      display: none;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 0.85rem;
      cursor: pointer;
      align-items: center;
      gap: 6px;
      font-weight: 600;
      transition: var(--transition);
    }
    body.sidebar-collapsed .sidebar-expand-btn { display: inline-flex; }
    .sidebar-expand-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    .topbar-left h2 {
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      line-height: 1.25;
      overflow-wrap: break-word;
    }
    .topbar-left p {
      font-size: 0.72rem;
      color: var(--text-muted);
      margin-top: 2px;
      overflow-wrap: break-word;
    }
    /* ─── SLIM HORIZONTAL FILTER STRIP (WHEN SIDEBAR COLLAPSED) ─── */
    .h-filter-strip-wrap {
      display: none;
      align-items: center;
      gap: 6px;
      height: 40px;
      padding: 0 12px;
      background: rgba(8, 13, 24, 0.92);
      border-bottom: 1px solid var(--border);
      box-shadow: inset 0 -1px 0 rgba(56, 189, 248, 0.06);
      flex-shrink: 0;
      width: 100%;
    }
    body.sidebar-collapsed .h-filter-strip-wrap {
      display: flex;
    }
    body[data-theme="light"] .h-filter-strip-wrap {
      background: rgba(248, 250, 252, 0.96);
    }
    .h-filter-arrow {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: 1px solid rgba(148, 163, 184, 0.18);
      background: rgba(15, 23, 42, 0.72);
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      font-size: 0.95rem;
      line-height: 1;
      transition: all 0.16s ease;
    }
    .h-filter-arrow:hover {
      border-color: rgba(56, 189, 248, 0.55);
      color: #38bdf8;
      background: rgba(14, 165, 233, 0.12);
    }
    body[data-theme="light"] .h-filter-arrow {
      background: #ffffff;
      border-color: #cbd5e1;
      color: #475569;
    }
    .h-filter-strip-scroll {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      overflow-y: hidden;
      scroll-behavior: smooth;
      scrollbar-width: none;
      -ms-overflow-style: none;
      padding: 2px 0;
    }
    .h-filter-strip-scroll::-webkit-scrollbar {
      display: none;
    }
    .h-filter-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 28px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid rgba(148, 163, 184, 0.16);
      background: rgba(15, 23, 42, 0.65);
      color: var(--text-muted);
      font-size: 0.74rem;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
      transition: all 0.18s ease;
      user-select: none;
    }
    .h-filter-chip:hover {
      border-color: rgba(56, 189, 248, 0.42);
      color: var(--text);
      background: rgba(30, 41, 59, 0.85);
    }
    .h-filter-chip.is-empty {
      opacity: 0.72;
    }
    .h-filter-chip.is-empty:hover,
    .h-filter-chip.is-empty.active {
      opacity: 1;
    }
    .h-filter-chip.active {
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(56, 189, 248, 0.08));
      border-color: #38bdf8;
      color: #f8fafc;
      font-weight: 700;
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.22), inset 0 0 0 1px rgba(56, 189, 248, 0.2);
    }
    body[data-theme="light"] .h-filter-chip {
      background: #ffffff;
      border-color: #cbd5e1;
      color: #475569;
    }
    body[data-theme="light"] .h-filter-chip:hover {
      border-color: #0284c7;
      color: #0f172a;
      background: #f0f9ff;
    }
    body[data-theme="light"] .h-filter-chip.active {
      background: rgba(14, 165, 233, 0.12);
      border-color: #0284c7;
      color: #0f172a;
      box-shadow: 0 0 0 1px rgba(2, 132, 199, 0.22);
    }
    .h-filter-cnt {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.64rem;
      font-weight: 700;
      min-width: 18px;
      height: 17px;
      padding: 0 5px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(148, 163, 184, 0.18);
      color: #94a3b8;
      line-height: 1;
    }
    .h-filter-chip.has-stocks .h-filter-cnt {
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
    }
    .h-filter-chip.is-confluence .h-filter-cnt {
      background: rgba(249, 115, 22, 0.88);
      color: #ffffff;
    }
    .h-filter-chip.active:not(.is-confluence) .h-filter-cnt {
      background: rgba(56, 189, 248, 0.26);
      color: #38bdf8;
    }
    .topbar-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 5px;
      flex-shrink: 1;
      max-width: 100%;
    }
    .topbar-actions .btn {
      padding: 5px 9px;
      font-size: 0.74rem;
    }
    .btn-group { display: flex; gap: 5px; }
    .action-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }

    /* Search Box */
    .search-box-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }
    .search-form {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
      margin: 0;
    }
    .search-input {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 5px 28px 5px 26px;
      border-radius: 8px;
      font-size: 0.76rem;
      min-height: 32px;
      width: 182px;
      outline: none;
      transition: var(--transition);
    }
    .search-input::-webkit-search-cancel-button,
    .search-input::-webkit-search-decoration,
    .search-input::-webkit-search-results-button,
    .search-input::-webkit-search-results-decoration {
      -webkit-appearance: none;
      appearance: none;
    }
    .search-input:focus {
      border-color: var(--accent);
      width: 210px;
    }
    .search-icon {
      position: absolute;
      left: 9px;
      font-size: 0.75rem;
      color: var(--text-muted);
      pointer-events: none;
    }
    .search-clear-btn {
      position: absolute;
      right: 5px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 0.72rem;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: var(--transition);
      padding: 0;
    }
    .search-clear-btn[hidden] {
      display: none;
    }
    .search-clear-btn:hover {
      color: var(--text);
      background: var(--hover-bg);
    }

    /* ─── ANIMATED TOGGLE SWITCH (Light/Dark) ─── */
    .theme-toggle-switch {
      position: relative;
      width: 52px;
      height: 28px;
      cursor: pointer;
      user-select: none;
    }
    .theme-toggle-switch input { opacity: 0; width: 0; height: 0; }
    .toggle-slider {
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      background: #15223c;
      border: 1px solid var(--border);
      border-radius: 20px;
      transition: var(--transition);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 6px;
      font-size: 0.75rem;
    }
    .toggle-slider .icon-sun { opacity: 0.4; transition: var(--transition); }
    .toggle-slider .icon-moon { opacity: 1; transition: var(--transition); color: #f59e0b; }
    .toggle-knob {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }
    input:checked + .toggle-slider { background: #e2e8f0; }
    input:checked + .toggle-slider .icon-sun { opacity: 1; color: #f59e0b; }
    input:checked + .toggle-slider .icon-moon { opacity: 0.4; }
    input:checked + .toggle-slider .toggle-knob {
      transform: translateX(24px);
      background: #ffffff;
    }

    .btn-group { display: flex; gap: 6px; }
    .btn {
      padding: 7px 13px;
      border-radius: 7px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      border: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: var(--transition);
    }
    .btn-accent { background: var(--accent-btn-bg); color: #fff; }
    .btn-accent:hover { background: var(--accent-btn-hover); }
    .btn-secondary {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-secondary:hover { background: var(--hover-bg); border-color: var(--accent); }

    /* ─── HEADER QUICK LIST BUTTONS (FAVOURITES & WATCHLIST) ─── */
    .header-quick-lists {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .btn-hdr-fav {
      background: rgba(250, 204, 21, 0.1);
      color: #fde047;
      border: 1px solid rgba(250, 204, 21, 0.35);
      white-space: nowrap;
    }
    .btn-hdr-fav:hover {
      background: rgba(250, 204, 21, 0.2);
      border-color: #facc15;
      transform: translateY(-1px);
    }
    .btn-hdr-fav.active {
      background: linear-gradient(135deg, #eab308, #ca8a04);
      color: #070b14;
      border-color: #facc15;
      box-shadow: 0 2px 12px rgba(250, 204, 21, 0.45);
      font-weight: 800;
    }
    .btn-hdr-watch {
      background: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.35);
      white-space: nowrap;
    }
    .btn-hdr-watch:hover {
      background: rgba(16, 185, 129, 0.2);
      border-color: #10b981;
      transform: translateY(-1px);
    }
    .btn-hdr-watch.active {
      background: linear-gradient(135deg, #10b981, #059669);
      color: #ffffff;
      border-color: #34d399;
      box-shadow: 0 2px 12px rgba(16, 185, 129, 0.45);
      font-weight: 800;
    }
    .btn-hdr-signals {
      background: rgba(168, 85, 247, 0.12);
      color: #d8b4fe;
      border: 1px solid rgba(168, 85, 247, 0.38);
      white-space: nowrap;
    }
    .btn-hdr-signals:hover {
      background: rgba(168, 85, 247, 0.22);
      border-color: #a855f7;
      transform: translateY(-1px);
    }
    .btn-hdr-signals.active {
      background: linear-gradient(135deg, #8b5cf6, #6366f1);
      color: #ffffff;
      border-color: #c084fc;
      box-shadow: 0 2px 12px rgba(139, 92, 246, 0.45);
      font-weight: 800;
    }
    .hdr-list-count {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.72rem;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.28);
      font-weight: 700;
    }
    .btn-hdr-aplus {
      background: rgba(249, 115, 22, 0.12);
      color: #fdba74;
      border: 1px solid rgba(249, 115, 22, 0.38);
      white-space: nowrap;
    }
    .btn-hdr-aplus:hover {
      background: rgba(249, 115, 22, 0.22);
      border-color: #f97316;
      transform: translateY(-1px);
    }
    .btn-hdr-aplus.active {
      background: linear-gradient(135deg, #f97316, #ea580c);
      color: #ffffff;
      border-color: #fb923c;
      box-shadow: 0 2px 12px rgba(249, 115, 22, 0.45);
      font-weight: 800;
    }
    body[data-theme="light"] .btn-hdr-aplus {
      background: rgba(234, 88, 12, 0.1);
      color: #c2410c;
      border-color: rgba(234, 88, 12, 0.35);
    }
    body[data-theme="light"] .btn-hdr-aplus:hover {
      background: rgba(234, 88, 12, 0.18);
      border-color: #ea580c;
    }
    body[data-theme="light"] .btn-hdr-aplus.active {
      color: #ffffff;
    }
    .market-indices-strip {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      flex-wrap: wrap;
      gap: 4px 11px;
      margin-bottom: 4px;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.08);
    }
    .market-idx-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-variant-numeric: tabular-nums;
      font-size: 0.79rem;
      font-weight: 600;
      cursor: pointer;
      color: rgba(148, 163, 184, 0.88);
      transition: var(--transition);
    }
    .market-idx-item:hover {
      opacity: 1;
    }
    .market-idx-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .market-idx-item.bull .market-idx-dot { background: rgba(52, 211, 153, 0.85); }
    .market-idx-item.choppy .market-idx-dot { background: rgba(251, 191, 36, 0.85); }
    .market-idx-item.bear .market-idx-dot { background: rgba(248, 113, 113, 0.85); }
    .market-idx-name { color: rgba(203, 213, 225, 0.8); font-weight: 700; }
    .market-idx-val { color: rgba(148, 163, 184, 0.88); font-weight: 500; }
    .market-idx-item.bull .market-idx-trend { color: rgba(52, 211, 153, 0.82); font-weight: 700; }
    .market-idx-item.choppy .market-idx-trend { color: rgba(251, 191, 36, 0.82); font-weight: 700; }
    .market-idx-item.bear .market-idx-trend { color: rgba(248, 113, 113, 0.82); font-weight: 700; }
    body[data-theme="light"] .market-idx-name { color: #334155; }
    body[data-theme="light"] .market-idx-val { color: #64748b; }
    body[data-theme="light"] .market-idx-item.bull .market-idx-trend { color: #059669; }
    body[data-theme="light"] .market-idx-item.choppy .market-idx-trend { color: #d97706; }
    body[data-theme="light"] .market-idx-item.bear .market-idx-trend { color: #dc2626; }
    .setup-score-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      margin-left: 5px;
      padding: 1px 6px;
      border-radius: 5px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.65rem;
      font-weight: 800;
      white-space: nowrap;
      cursor: help;
    }
    .setup-score-badge.aplus {
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.4);
    }
    .setup-score-badge.good {
      background: rgba(56, 189, 248, 0.12);
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.32);
    }
    .setup-score-badge.weak {
      background: rgba(148, 163, 184, 0.1);
      color: var(--text-muted);
      border: 1px solid rgba(148, 163, 184, 0.22);
    }
    body[data-theme="light"] .setup-score-badge.aplus {
      background: rgba(16, 185, 129, 0.14);
      color: #047857;
      border-color: rgba(16, 185, 129, 0.38);
    }
    body[data-theme="light"] .setup-score-badge.good {
      background: rgba(14, 165, 233, 0.12);
      color: #0369a1;
      border-color: rgba(14, 165, 233, 0.34);
    }
    .setup-warn-tag {
      display: inline-block;
      margin-top: 2px;
      padding: 1px 5px;
      border-radius: 4px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.6rem;
      font-weight: 700;
      color: #fbbf24;
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .pos-calc-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px 10px;
      padding: 4px 14px;
      background: rgba(8, 13, 25, 0.78);
      border-bottom: 1px solid var(--border);
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      flex-shrink: 0;
    }
    body[data-theme="light"] .pos-calc-bar {
      background: #f1f5f9;
    }
    .pos-calc-inputs {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--text-muted);
    }
    .pos-calc-input {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 4px;
      color: var(--text);
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      font-weight: 700;
      padding: 1px 5px;
      outline: none;
    }
    .pos-calc-input:focus {
      border-color: var(--accent);
    }
    .pos-calc-metrics {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-weight: 700;
    }
    body[data-theme="light"] .btn-hdr-fav {
      background: #fef9c3;
      color: #a16207;
      border-color: #fde047;
    }
    body[data-theme="light"] .btn-hdr-fav.active {
      background: #eab308;
      color: #ffffff;
    }
    body[data-theme="light"] .btn-hdr-watch {
      background: #d1fae5;
      color: #047857;
      border-color: #6ee7b7;
    }
    body[data-theme="light"] .btn-hdr-watch.active {
      background: #059669;
      color: #ffffff;
    }
    body[data-theme="light"] .btn-hdr-signals {
      background: #f3e8ff;
      color: #7e22ce;
      border-color: #d8b4fe;
    }
    body[data-theme="light"] .btn-hdr-signals.active {
      background: #7c3aed;
      color: #ffffff;
    }
    body[data-theme="light"] .hdr-list-count {
      background: rgba(0, 0, 0, 0.1);
    }

    /* ─── RUN SCANS BUTTON (RUN.bat TRIGGER) ─── */
    .btn-run {
      background: linear-gradient(135deg, #10b981, #059669);
      color: #ffffff;
      font-weight: 700;
      box-shadow: 0 2px 8px rgba(16, 185, 129, 0.35);
      position: relative;
      overflow: hidden;
      min-width: 108px;
      justify-content: center;
    }
    .btn-run:hover {
      background: linear-gradient(135deg, #059669, #047857);
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
      transform: translateY(-1px);
    }
    .btn-run.running {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #ffffff;
      pointer-events: none;
      box-shadow: 0 2px 10px rgba(245, 158, 11, 0.5);
      border: none;
    }
    .btn-run-progress {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      background: rgba(0, 0, 0, 0.2);
      width: 0%;
      transition: width 0.35s ease;
      z-index: 1;
      pointer-events: none;
    }
    .btn-run > * { position: relative; z-index: 2; }
    .spinner-icon {
      display: inline-block;
      width: 12px;
      height: 12px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ─── FULL-WIDTH TABLE ─── */
    .table-container {
      flex: 1;
      overflow-y: auto;
      overflow-x: auto;
      scrollbar-gutter: stable;
      padding: 14px 18px;
      width: 100%;
    }
    td { font-variant-numeric: tabular-nums; }
    .table-container::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .table-container::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.12);
      border-radius: 999px;
    }
    .table-container::-webkit-scrollbar-thumb {
      background: rgba(56, 189, 248, 0.3);
      border-radius: 999px;
    }
    .table-container::-webkit-scrollbar-thumb:hover {
      background: rgba(56, 189, 248, 0.65);
      box-shadow: 0 0 8px rgba(56, 189, 248, 0.5);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.86rem;
    }
    th {
      text-align: left;
      padding: 10px 8px;
      color: var(--text-muted);
      font-weight: 600;
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      background: var(--bg);
      transition: var(--transition);
      z-index: 10;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
    }
    th:hover { color: var(--accent); }
    th .sort-arrow { margin-left: 3px; font-size: 0.7rem; opacity: 0.4; }
    th.sorted .sort-arrow { opacity: 1; color: var(--accent); }
    td {
      padding: 10px 8px;
      border-bottom: 1px solid var(--row-border);
      transition: var(--transition);
      vertical-align: middle;
    }
    .table-container.watchlist-mode {
      padding: 12px 14px;
    }
    .table-container.watchlist-mode th {
      padding: 9px 5px;
      font-size: 0.67rem;
    }
    .table-container.watchlist-mode td {
      padding: 8px 5px;
      font-size: 0.79rem;
    }
    .table-container.watchlist-mode .volume-pill,
    .table-container.watchlist-mode .delivery-pill,
    .table-container.watchlist-mode .live-pill {
      padding: 3px 6px;
      font-size: 0.75rem;
    }
    .table-container.watchlist-mode .open-chart-btn {
      width: 28px;
      height: 26px;
      padding: 0;
    }
    .table-container.watchlist-mode .movement-pill {
      padding: 3px 6px;
      font-size: 0.76rem;
    }
    .company-name-cell {
      font-weight: 400;
      min-width: 245px;
      max-width: 360px;
      line-height: 1.3;
    }
    .company-title {
      font-size: 0.77rem;
      font-weight: 400;
      color: var(--text);
      line-height: 1.3;
    }
    .table-container.watchlist-mode .company-name-cell {
      min-width: 195px;
      max-width: 280px;
      font-size: 0.75rem;
    }
    .tbl-pat-row {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
    }
    .pat-text-line {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.66rem;
      font-weight: 400;
      line-height: 1.35;
      color: var(--text-muted);
      opacity: 0.92;
    }
    .pat-txt-bull { color: rgba(52, 211, 153, 0.72); }
    .pat-txt-bear { color: rgba(248, 113, 113, 0.72); }
    .pat-txt-neut { color: rgba(148, 163, 184, 0.72); }
    .pat-txt-chart { color: rgba(192, 132, 252, 0.74); }
    .pat-arrow { color: var(--text-muted); opacity: 0.45; }
    body[data-theme="light"] .pat-txt-bull { color: rgba(5, 150, 105, 0.78); }
    body[data-theme="light"] .pat-txt-bear { color: rgba(220, 38, 38, 0.78); }
    body[data-theme="light"] .pat-txt-neut { color: rgba(71, 85, 105, 0.78); }
    body[data-theme="light"] .pat-txt-chart { color: rgba(126, 34, 206, 0.78); }

    .pat-bull { color: rgba(52, 211, 153, 0.78); }
    .pat-bear { color: rgba(248, 113, 113, 0.78); }
    .pat-neut { color: rgba(148, 163, 184, 0.78); }
    .pat-chart { color: rgba(192, 132, 252, 0.8); }
    body[data-theme="light"] .pat-bull { color: rgba(5, 150, 105, 0.82); }
    body[data-theme="light"] .pat-bear { color: rgba(220, 38, 38, 0.82); }
    body[data-theme="light"] .pat-neut { color: rgba(71, 85, 105, 0.82); }
    body[data-theme="light"] .pat-chart { color: rgba(126, 34, 206, 0.82); }

    /* ─── CHART POPUP PATTERN STRIP ─── */
    .pattern-strip {
      padding: 7px 14px;
      background: rgba(15, 23, 42, 0.72);
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 5px;
      flex-shrink: 0;
    }
    body[data-theme="light"] .pattern-strip {
      background: #f8fafc;
    }
    .pat-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
      font-size: 0.7rem;
    }
    .pat-lbl {
      font-weight: 700;
      color: var(--text-muted);
      min-width: 108px;
      font-size: 0.66rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .candle-step {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 0;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.69rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .step-day {
      opacity: 0.78;
      font-weight: 500;
      font-size: 0.63rem;
    }
    .arrow-sep {
      color: var(--text-muted);
      font-weight: 800;
      font-size: 0.72rem;
    }
    .pat-learn-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 15px;
      height: 15px;
      margin-left: 3px;
      border-radius: 4px;
      background: rgba(192, 132, 252, 0.14);
      border: 1px solid rgba(192, 132, 252, 0.3);
      color: #c084fc;
      font-size: 0.62rem;
      font-weight: 800;
      text-decoration: none;
      line-height: 1;
      transition: var(--transition);
      vertical-align: middle;
    }
    .pat-learn-link:hover {
      background: rgba(192, 132, 252, 0.3);
      border-color: #c084fc;
      color: #f3e8ff;
      transform: translateY(-1px);
    }
    body[data-theme="light"] .pat-learn-link {
      background: rgba(126, 34, 206, 0.1);
      border-color: rgba(126, 34, 206, 0.28);
      color: #7e22ce;
    }
    .stock-actions-row {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 4px;
    }
    .stock-actions-row .stock-fav-btn,
    .stock-actions-row .stock-watch-btn,
    .stock-actions-row .stock-delete-btn,
    .stock-actions-row .stock-analyze-btn,
    .stock-actions-row .stock-copy-btn {
      margin-left: 0;
    }
    tr.stock-row:hover td { background: var(--hover-bg); }

    /* ─── SYMBOL PILL (HOVER TARGET) ─── */
    .symbol-pill {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      color: var(--accent-pill-text);
      background: var(--accent-pill);
      padding: 5px 10px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.9rem;
      cursor: pointer;
      border: 1px solid transparent;
      user-select: none;
      transition: var(--transition);
    }
    .symbol-pill:hover {
      background: var(--accent-btn-bg);
      color: #ffffff;
      border-color: var(--accent);
      box-shadow: 0 0 14px rgba(56, 189, 248, 0.5);
      transform: translateY(-1px) scale(1.02);
    }
    .symbol-pill.active-preview {
      border-color: #38bdf8;
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.4);
    }

    .price {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 0.87rem;
    }
    .volume-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.79rem;
      font-weight: 400;
      color: var(--vol-color);
      background: var(--vol-bg);
      padding: 3px 7px;
      border-radius: 4px;
      display: inline-block;
    }
    .delivery-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.82rem;
      padding: 4px 8px;
      border-radius: 4px;
      display: inline-block;
      font-weight: 600;
      letter-spacing: 0.2px;
    }
    .delivery-high {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .delivery-mid {
      background: rgba(56, 189, 248, 0.12);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.25);
    }
    .delivery-low {
      background: var(--vol-bg);
      color: var(--vol-color);
      border: 1px solid transparent;
    }
    .positive { color: var(--green); font-weight: 600; }
    .negative { color: var(--red); font-weight: 600; }

    .confluence-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.78rem;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 800;
      color: #f59e0b;
      background: transparent;
      padding: 0;
      border-radius: 0;
      margin-left: 6px;
      letter-spacing: 0.02em;
      box-shadow: none;
    }
    body[data-theme="light"] .confluence-badge {
      color: #ea580c;
    }
    .filter-tags {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
    }
    .filter-tag {
      font-size: 0.69rem;
      font-weight: 400;
      padding: 0;
      border-radius: 0;
      background: transparent;
      border: none;
      color: var(--text-muted);
      line-height: 1.35;
      display: flex;
      align-items: flex-start;
      gap: 5px;
    }
    .filter-tag::before {
      content: "•";
      color: var(--accent);
      opacity: 0.8;
      flex-shrink: 0;
      line-height: 1.35;
    }

    .open-chart-btn {
      width: 30px;
      height: 28px;
      padding: 0;
      background: rgba(41, 98, 255, 0.12);
      color: #38bdf8;
      border: 1px solid rgba(41, 98, 255, 0.28);
      border-radius: 7px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: var(--transition);
      user-select: none;
    }
    
    .stock-analyze-btn {
      width: 19px;
      height: 19px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.68rem;
      background: transparent;
      border: none;
      color: #c084fc;
      opacity: 0.68;
      cursor: pointer;
      margin-left: 2px;
      transition: var(--transition);
      padding: 0;
      vertical-align: middle;
      line-height: 1;
      flex-shrink: 0;
    }
    .stock-analyze-btn:hover {
      opacity: 1;
      background: rgba(168, 85, 247, 0.14);
      transform: scale(1.1);
    }
    .stock-copy-btn {
      width: 19px;
      height: 19px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: #38bdf8;
      opacity: 0.68;
      cursor: pointer;
      margin-left: 2px;
      transition: var(--transition);
      padding: 0;
      vertical-align: middle;
      line-height: 1;
      flex-shrink: 0;
    }
    .stock-copy-btn:hover {
      opacity: 1;
      background: rgba(56, 189, 248, 0.14);
      transform: scale(1.1);
    }
    .stock-copy-btn.copied {
      opacity: 1;
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
    }
    .stock-fav-btn, .stock-watch-btn, .stock-delete-btn {
      width: 19px;
      height: 19px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: var(--text-muted);
      opacity: 0.65;
      cursor: pointer;
      margin-left: 2px;
      transition: var(--transition);
      padding: 0;
      vertical-align: middle;
      line-height: 1;
      flex-shrink: 0;
      font-size: 0.72rem;
    }
    .stock-fav-btn:hover {
      opacity: 1;
      background: rgba(250, 204, 21, 0.14);
      color: #facc15;
      transform: scale(1.1);
    }
    .stock-fav-btn.active {
      opacity: 1;
      color: #facc15;
      text-shadow: 0 0 8px rgba(250, 204, 21, 0.45);
    }
    .stock-watch-btn:hover {
      opacity: 1;
      background: rgba(16, 185, 129, 0.14);
      color: #34d399;
      transform: scale(1.1);
    }
    .stock-watch-btn.active {
      opacity: 1;
      color: #34d399;
      text-shadow: 0 0 8px rgba(16, 185, 129, 0.45);
    }
    .stock-delete-btn {
      color: #f87171;
    }
    .stock-delete-btn:hover {
      opacity: 1;
      background: rgba(239, 68, 68, 0.16);
      color: #ef4444;
      transform: scale(1.1);
    }

    /* ─── FAVOURITES & WATCHLIST CONTEXT BAR & PILLS ─── */
    .list-context-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 14px;
      margin-bottom: 12px;
      border-radius: 10px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      font-size: 0.78rem;
    }
    .list-context-bar.fav-bar {
      border-color: rgba(250, 204, 21, 0.35);
      background: rgba(250, 204, 21, 0.06);
    }
    .list-context-bar.watch-bar {
      border-color: rgba(16, 185, 129, 0.35);
      background: rgba(16, 185, 129, 0.06);
    }
    .list-context-bar.signals-bar {
      border-color: rgba(168, 85, 247, 0.35);
      background: rgba(139, 92, 246, 0.07);
    }

    /* ─── AUTO-SIGNAL TRACKER & ACCURACY REPORT PANEL ─── */
    .signal-report-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 14px;
    }
    .signal-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
    }
    .signal-kpi-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: var(--transition);
    }
    .signal-kpi-card.clickable-kpi {
      cursor: pointer;
    }
    .signal-kpi-card.clickable-kpi:hover {
      border-color: rgba(251, 191, 36, 0.55);
      background: rgba(251, 191, 36, 0.06);
      transform: translateY(-1px);
    }
    .token-modal-card.hit5-modal-card {
      max-width: 820px;
      width: 94vw;
      max-height: 82vh;
      display: flex;
      flex-direction: column;
    }
    .hit5-list-wrap {
      overflow: auto;
      border: 1px solid var(--border);
      border-radius: 8px;
      max-height: 56vh;
    }
    .hit5-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.76rem;
    }
    .hit5-table th {
      position: sticky;
      top: 0;
      background: var(--bg);
      color: var(--text-muted);
      text-align: left;
      padding: 8px 10px;
      font-size: 0.67rem;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      border-bottom: 1px solid var(--border);
      z-index: 1;
    }
    .hit5-table td {
      padding: 7px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      color: var(--text);
      vertical-align: middle;
    }
    .hit5-table tr:hover td {
      background: rgba(56, 189, 248, 0.05);
    }
    .signal-kpi-label {
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--text-muted);
    }
    .signal-kpi-value {
      font-family: 'JetBrains Mono', monospace;
      font-size: 1.12rem;
      font-weight: 800;
      color: var(--text);
    }
    .signal-kpi-sub {
      font-size: 0.71rem;
      color: var(--text-muted);
    }
    .scanner-report-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .scanner-report-header {
      padding: 10px 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .scanner-report-title {
      font-size: 0.84rem;
      font-weight: 800;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .scanner-report-hint {
      font-size: 0.71rem;
      color: var(--text-muted);
    }
    .scanner-report-table-wrap {
      overflow-x: auto;
    }
    .scanner-report-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.78rem;
    }
    .scanner-report-table th {
      text-align: left;
      padding: 8px 12px;
      font-size: 0.69rem;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border);
      background: rgba(0, 0, 0, 0.12);
      cursor: default;
      white-space: nowrap;
    }
    .scanner-report-table td {
      padding: 9px 12px;
      border-bottom: 1px solid var(--row-border);
      white-space: nowrap;
    }
    .scanner-report-table tr.scanner-report-row {
      cursor: pointer;
      transition: var(--transition);
    }
    .scanner-report-table tr.scanner-report-row:hover {
      background: var(--hover-bg);
    }
    .scanner-report-table tr.scanner-report-row.active-filter {
      background: rgba(139, 92, 246, 0.14);
    }
    .horizon-metric {
      display: inline-flex;
      flex-direction: column;
      gap: 1px;
      font-family: 'JetBrains Mono', monospace;
    }
    .horizon-wr {
      font-weight: 800;
      font-size: 0.78rem;
    }
    .horizon-sub {
      font-size: 0.67rem;
      color: var(--text-muted);
    }
    .horizon-pill {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 1px;
      padding: 3px 8px;
      border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.75rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .horizon-pill.win {
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
      border: 1px solid rgba(16, 185, 129, 0.38);
    }
    .horizon-pill.loss {
      background: rgba(239, 68, 68, 0.15);
      color: #ef4444;
      border: 1px solid rgba(239, 68, 68, 0.38);
    }
    .horizon-pill.pending {
      background: var(--vol-bg);
      color: var(--text-muted);
      border: 1px solid var(--border);
      font-weight: 600;
      font-size: 0.7rem;
    }
    .peak-hit-badge {
      display: inline-block;
      margin-top: 2px;
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 0.64rem;
      font-weight: 800;
      background: rgba(245, 158, 11, 0.18);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.35);
    }
    .signal-filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .signal-filter-chips {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .signal-filter-chip {
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--card-bg);
      color: var(--text-muted);
      transition: var(--transition);
    }
    .signal-filter-chip:hover {
      border-color: var(--accent);
      color: var(--text);
    }
    .signal-filter-chip.active {
      background: linear-gradient(135deg, #8b5cf6, #6366f1);
      color: #ffffff;
      border-color: #a855f7;
    }
    .table-container.signals-mode th,
    .table-container.signals-mode td {
      padding: 8px 6px;
    }
    /* Clean numbers-only display in Signal Tracker (no outer boxes) */
    .table-container.signals-mode .movement-pill,
    .table-container.signals-mode .horizon-pill,
    .table-container.signals-mode .peak-hit-badge {
      background: transparent !important;
      border: none !important;
      padding: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
    .table-container.signals-mode .horizon-pill.pending {
      font-size: 0.74rem;
    }
    .pat-compare-block {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 4px;
    }
    .pat-ver-row {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .pat-ver-row.prev-row {
      opacity: 0.72;
    }
    .pat-ver-row.upd-row {
      padding-left: 6px;
      border-left: 2px solid rgba(56, 189, 248, 0.58);
    }
    .pat-ver-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.6rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--text-muted);
    }
    .pat-ver-row.upd-row .pat-ver-tag {
      color: #38bdf8;
    }
    @media (max-width: 768px) {
      .signal-kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    .context-info {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      color: var(--text-muted);
    }
    .context-stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.74rem;
      font-weight: 700;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .mini-action-btn {
      padding: 5px 10px;
      border-radius: 6px;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: var(--transition);
    }
    .mini-action-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .mini-action-btn.danger:hover {
      border-color: #ef4444;
      color: #f87171;
      background: rgba(239, 68, 68, 0.12);
    }
    .mini-action-btn.pat-refresh-btn {
      background: rgba(168, 85, 247, 0.14);
      border-color: rgba(192, 132, 252, 0.42);
      color: #d8b4fe;
    }
    .mini-action-btn.pat-refresh-btn:hover {
      background: rgba(168, 85, 247, 0.25);
      border-color: #c084fc;
      color: #f3e8ff;
    }
    .mini-action-btn.pat-refresh-btn.loading {
      opacity: 0.65;
      pointer-events: none;
    }

    .filter-date-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
      max-width: 155px;
    }
    .filter-name-badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 5px;
      background: var(--accent-pill);
      color: var(--accent-pill-text);
      border: 1px solid rgba(56, 189, 248, 0.25);
      max-width: 210px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .filter-date-sub {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.7rem;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .entry-price-sub {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      color: var(--text-muted);
      margin-top: 2px;
      display: block;
    }
    .movement-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.82rem;
      padding: 4px 8px;
      border-radius: 6px;
      display: inline-flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 1px;
      font-weight: 700;
      white-space: nowrap;
    }
    .movement-pos {
      background: rgba(16, 185, 129, 0.16);
      color: #10b981;
      border: 1px solid rgba(16, 185, 129, 0.4);
    }
    .movement-neg {
      background: rgba(239, 68, 68, 0.16);
      color: #ef4444;
      border: 1px solid rgba(239, 68, 68, 0.4);
    }
    .movement-flat {
      background: var(--vol-bg);
      color: var(--text-muted);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .movement-abs-sub {
      font-size: 0.67rem;
      font-weight: 600;
      opacity: 0.85;
    }
    .card-btn.fav-active {
      background: rgba(250, 204, 21, 0.2);
      border-color: #facc15;
      color: #facc15;
    }
    .card-btn.watch-active {
      background: rgba(16, 185, 129, 0.2);
      border-color: #10b981;
      color: #34d399;
    }

    .btn-live {
      background: linear-gradient(135deg, #0ea5e9, #0284c7);
      color: #ffffff;
      border: 1px solid rgba(14, 165, 233, 0.4);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.82rem;
      transition: var(--transition);
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(14, 165, 233, 0.25);
    }
    .btn-live:hover {
      background: linear-gradient(135deg, #38bdf8, #0ea5e9);
      box-shadow: 0 0 14px rgba(56, 189, 248, 0.45);
      transform: translateY(-1px);
    }
    .btn-live.loading {
      opacity: 0.8;
      pointer-events: none;
    }
    .btn-live.loading #liveBtnIcon {
      display: inline-block;
      animation: spinLive 0.9s linear infinite;
    }
    @keyframes spinLive {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .live-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.82rem;
      padding: 4px 8px;
      border-radius: 4px;
      display: inline-block;
      font-weight: 700;
      letter-spacing: 0.2px;
      transition: all 0.25s ease;
      white-space: nowrap;
    }
    .live-positive {
      background: rgba(16, 185, 129, 0.16);
      color: #10b981;
      border: 1px solid rgba(16, 185, 129, 0.4);
      box-shadow: 0 0 8px rgba(16, 185, 129, 0.15);
    }
    .live-negative {
      background: rgba(239, 68, 68, 0.16);
      color: #ef4444;
      border: 1px solid rgba(239, 68, 68, 0.4);
      box-shadow: 0 0 8px rgba(239, 68, 68, 0.15);
    }
    .live-neutral {
      background: var(--vol-bg);
      color: var(--text-muted);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .open-chart-btn:hover {
      background: #2563eb;
      color: #ffffff;
      border-color: #2563eb;
      box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45);
    }
    .tv-logo-svg {
      flex-shrink: 0;
      display: inline-block;
      vertical-align: middle;
    }

    /* ─── NATIVE TOP-LAYER DIALOG MODALS ─── */
    dialog.native-modal-dialog {
      margin: auto;
      padding: 0;
      border: none;
      background: transparent;
      max-width: min(94vw, 420px);
      width: 100%;
      color: var(--text);
      overflow: visible;
    }
    dialog.native-modal-dialog.hit5-dialog {
      max-width: min(94vw, 780px);
    }
    dialog.native-modal-dialog:modal {
      overscroll-behavior: contain;
    }
    dialog.native-modal-dialog::backdrop {
      background: rgba(4, 7, 14, 0.78);
      backdrop-filter: blur(5px);
      -webkit-backdrop-filter: blur(5px);
      overflow: hidden;
      overscroll-behavior: contain;
    }
    dialog.native-modal-dialog[open] .token-modal-card {
      animation: modalPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes modalPopIn {
      from { opacity: 0; transform: translateY(6px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @media (prefers-reduced-motion: reduce) {
      dialog.native-modal-dialog[open] .token-modal-card { animation: none; }
    }
    .token-modal-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      max-width: 100%;
      width: 100%;
      max-height: 90dvh;
      overflow-y: auto;
      box-shadow: var(--shadow);
    }

    /* ─── ENLARGED FLOATING HOVER CHART CARD (880px x 600px) ─── */
    .hover-chart-card {
      position: fixed;
      width: 880px;
      height: 600px;
      max-width: 95dvw;
      max-height: 90dvh;
      background: var(--floating-bg);
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      z-index: 1000;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
      transform: scale(0.96) translateY(8px);
      transition: opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .hover-chart-card.visible {
      opacity: 1;
      pointer-events: auto;
      transform: scale(1) translateY(0);
    }
    .hover-chart-card.pinned {
      border: 2px solid var(--accent);
      box-shadow: 0 24px 64px rgba(56, 189, 248, 0.35);
    }

    .chart-mode-tabs {
      display: inline-flex;
      align-items: center;
      background: rgba(15, 23, 42, 0.65);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      gap: 2px;
    }
    body[data-theme="light"] .chart-mode-tabs {
      background: #f1f5f9;
      border-color: #cbd5e1;
    }
    body[data-theme="light"] .chart-tab-btn:hover {
      background: rgba(15, 23, 42, 0.06);
    }
    .chart-tab-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      font-size: 0.78rem;
      font-weight: 700;
      padding: 3px 7px;
      height: 23px;
      border-radius: 6px;
      cursor: pointer;
      transition: var(--transition);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      line-height: 1;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .chart-tab-btn:hover {
      color: var(--text);
      background: rgba(255, 255, 255, 0.05);
    }
    .chart-tab-btn.active {
      background: var(--accent-pill);
      color: var(--accent);
      border-color: rgba(56, 189, 248, 0.35);
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
    }

    .card-topbar {
      padding: 8px 14px;
      background: var(--card-bg);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px 10px;
      user-select: none;
      flex-shrink: 0;
    }
    .card-title-group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 3px 8px;
      min-width: 0;
      flex: 1 1 auto;
    }
    .card-symbol {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 800;
      font-size: 0.94rem;
      color: var(--accent);
      display: flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .card-ohlc {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .card-actions {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .card-btn {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-muted);
      border-radius: 6px;
      padding: 4px 8px;
      height: 27px;
      font-size: 0.72rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      text-decoration: none;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      transition: var(--transition);
    }
    .ind-toggle-btn {
      padding: 3px 6px;
      gap: 5px;
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .ind-switch-track {
      position: relative;
      width: 24px;
      height: 13px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.28);
      border: 1px solid rgba(148, 163, 184, 0.35);
      transition: var(--transition);
      display: inline-block;
      flex-shrink: 0;
    }
    .ind-switch-thumb {
      position: absolute;
      top: 1px;
      left: 1px;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: var(--text-muted);
      transition: transform 0.18s ease, background 0.18s ease;
    }
    .card-btn.ind-active {
      background: rgba(56, 189, 248, 0.12);
      border-color: rgba(56, 189, 248, 0.4);
      color: var(--accent);
    }
    .card-btn.ind-active .ind-switch-track {
      background: rgba(56, 189, 248, 0.35);
      border-color: var(--accent);
    }
    .card-btn.ind-active .ind-switch-thumb {
      transform: translateX(11px);
      background: var(--accent);
    }
    .card-btn:hover {
      color: var(--text);
      border-color: var(--accent);
    }
    .card-btn.pin-btn.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }

    /* PineScript 1 & 2 Indicator Legend Bar */
    .indicator-legend-bar {
      padding: 6px 16px;
      background: rgba(0, 0, 0, 0.24);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.72rem;
      font-family: 'JetBrains Mono', monospace;
      flex-shrink: 0;
    }
    body[data-theme="light"] .indicator-legend-bar {
      background: #f8fafc;
      color: #334155;
    }
    .legend-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .legend-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 600;
    }
    .legend-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .smc-badge-pill {
      background: rgba(245, 158, 11, 0.16);
      color: #fbbf24;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
      border: 1px solid rgba(245, 158, 11, 0.3);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    body[data-theme="light"] .smc-badge-pill {
      background: rgba(217, 119, 6, 0.12);
      color: #b45309;
      border-color: rgba(217, 119, 6, 0.35);
    }

    .chart-body-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      position: relative;
      background: var(--chart-bg);
      overflow: hidden;
    }
    
    /* Main Candle Chart (70% Height - Reverted) */
    #mainCandleChart {
      width: 100%;
      height: 70%;
      position: relative;
    }
    /* GPU Zero-Lag Canvas Overlay */
    #smcCanvas {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 5;
    }

    /* RSI Subpane (30% Height - Reverted to previous height) */
    #subPaneRsiMfi {
      width: 100%;
      height: 30%;
      background: var(--rsi-bg);
      border-top: 1px solid var(--border);
      position: relative;
    }

    /* Sub-pane floating live readout */
    .subpane-header-readout {
      position: absolute;
      top: 6px;
      left: 10px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      z-index: 6;
      pointer-events: none;
      display: flex;
      gap: 10px;
      background: var(--card-bg);
      color: var(--text);
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid var(--border);
    }
    .hit5-modal-title {
      font-size: 1.02rem;
      font-weight: 800;
      color: #fbbf24;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    body[data-theme="light"] .hit5-modal-title {
      color: #b45309;
    }

    /* ─── TOAST ─── */
    .toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #10b981;
      color: #fff;
      padding: 10px 18px;
      border-radius: 6px;
      font-size: 0.85rem;
      font-weight: 600;
      opacity: 0;
      transition: opacity 0.3s;
      pointer-events: none;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 2000;
    }
    .toast.show { opacity: 1; }

    /* ─── CARD BACKDROP FOR MOBILE BOTTOM SHEET ─── */
    .card-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(4, 7, 14, 0.7);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      z-index: 999;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease;
    }
    .card-backdrop.visible {
      opacity: 1;
      pointer-events: auto;
    }

    /* ─── DESKTOP ACTION ROWS ─── */
    .topbar-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 6px;
      flex-shrink: 1;
      max-width: 100%;
    }
    .action-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* ─── MOBILE RESPONSIVENESS (Samsung S23 6.1" & Handhelds) ─── */
    @media (max-width: 768px) {
      body {
        flex-direction: column;
        height: 100dvh;
        overflow: hidden;
      }
      .sidebar {
        width: 100% !important;
        height: auto;
        border-right: none;
        border-bottom: 1px solid var(--border);
        flex-shrink: 0;
      }
      .collapse-btn { display: none !important; }
      .sidebar-section-row { display: none !important; }
      body.sidebar-collapsed .h-filter-strip-wrap { display: flex; }
      .brand-text { font-size: 1.05rem; }

      .scan-list {
        flex-direction: row;
        overflow-x: auto;
        padding: 6px 10px;
        gap: 6px;
        min-width: 100%;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      .scan-list::-webkit-scrollbar { display: none; }

      .scan-item {
        flex-shrink: 0;
        min-height: 38px;
        padding: 7px 12px;
        border-radius: 20px;
        background: var(--card-bg);
        border: 1px solid var(--border);
      }
      .scan-name { max-width: 130px; font-size: 0.78rem; }
      .scan-count { font-size: 0.7rem; }
      .sidebar-section-label { display: none; }
      .list-context-bar {
        padding: 8px 10px;
        margin-bottom: 8px;
        font-size: 0.72rem;
      }
      .stock-actions-row {
        gap: 8px;
      }
      .stock-fav-btn, .stock-watch-btn, .stock-delete-btn, .stock-analyze-btn, .stock-copy-btn {
        position: relative;
        width: 28px;
        height: 28px;
        margin-left: 2px;
      }
      .stock-fav-btn::after, .stock-watch-btn::after, .stock-delete-btn::after, .stock-analyze-btn::after, .stock-copy-btn::after {
        content: "";
        position: absolute;
        inset: -8px;
      }

      /* Topbar Mobile Multi-Row Layout */
      .topbar {
        padding: 8px 12px;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        flex-shrink: 0;
      }
      .topbar-left {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
      }
      .topbar-left h2 {
        font-size: 0.96rem;
        max-width: 100%;
      }
      .topbar-left p {
        font-size: 0.72rem;
      }

      .topbar-actions {
        margin-left: 0;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        width: 100%;
      }

      /* Row 1: Theme Switch + Copy / Top 30 */
      .action-row-tools {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
      }
      .theme-toggle-switch {
        width: 48px;
        height: 26px;
      }
      .toggle-knob {
        width: 18px;
        height: 18px;
      }
      input:checked + .toggle-slider .toggle-knob {
        transform: translateX(22px);
      }
      .btn-group {
        display: flex;
        gap: 6px;
      }
      .btn-group .btn {
        min-height: 40px;
        padding: 6px 12px;
        font-size: 0.76rem;
      }
      .sidebar-expand-btn {
        min-height: 40px;
      }
      .header-quick-lists {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .header-quick-lists .btn {
        flex: 1 1 auto;
        min-height: 40px;
        justify-content: center;
        padding: 6px 8px;
        font-size: 0.74rem;
      }

      /* Row 2: Search input + Run Scans button */
      .action-row-main {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        width: 100%;
      }
      .search-box-wrapper {
        flex: 1 1 100%;
        min-width: 0;
      }
      .search-input {
        width: 100% !important;
        min-height: 44px;
        font-size: max(1rem, 1em);
        padding: 8px 36px 8px 32px;
      }
      .search-input:focus {
        width: 100% !important;
      }
      .search-clear-btn {
        width: 32px;
        height: 32px;
        right: 6px;
        font-size: 0.85rem;
      }
      .search-clear-btn::after {
        content: "";
        position: absolute;
        inset: -6px;
      }
      .btn-live, .btn-run {
        flex: 1 1 0;
        min-height: 44px;
        justify-content: center;
        padding: 8px 11px;
        font-size: 0.8rem;
      }
      .btn-run {
        min-width: 115px;
      }
      #ghTokenInput {
        min-height: 44px;
        font-size: max(1rem, 1em) !important;
      }

      /* Table Container Mobile */
      .market-indices-strip {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 8px;
      }
      .market-idx-item {
        font-size: 0.71rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .table-container {
        padding: 6px 8px;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }
      table {
        min-width: 540px;
      }
      table:not(.hit5-table) thead th:nth-child(2),
      table:not(.hit5-table) tbody td:nth-child(2) {
        position: sticky;
        left: 0;
        z-index: 3;
        background: var(--bg);
      }
      table:not(.hit5-table) thead th:nth-child(2) {
        z-index: 5;
        background: var(--card-bg);
      }
      table:not(.hit5-table) tbody tr:hover td:nth-child(2) {
        background: var(--active-scan);
      }
      th, td {
        padding: 8px 6px;
        font-size: 0.78rem;
      }
      .company-name-cell {
        min-width: 160px;
        max-width: 240px;
      }
      .symbol-pill {
        padding: 6px 10px;
        min-height: 36px;
        font-size: 0.82rem;
      }
      .open-chart-btn {
        position: relative;
        width: 34px;
        height: 32px;
        padding: 0;
      }
      .open-chart-btn::after {
        content: "";
        position: absolute;
        inset: -6px;
      }

      /* Floating Chart Bottom Sheet on Mobile */
      .hover-chart-card {
        position: fixed !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        top: auto !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: 84dvh !important;
        max-height: 88dvh !important;
        padding-bottom: env(safe-area-inset-bottom, 0px);
        border-radius: 20px 20px 0 0 !important;
        border: none !important;
        border-top: 2px solid var(--accent) !important;
        box-shadow: 0 -12px 50px rgba(0, 0, 0, 0.9) !important;
        transform: translateY(100%);
        transition: transform 0.28s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.2s ease;
        z-index: 1000;
      }
      .hover-chart-card.visible {
        transform: translateY(0) !important;
        opacity: 1 !important;
      }

      .card-topbar {
        padding: 8px 12px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .card-title-group {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .card-symbol {
        font-size: 0.95rem;
      }
      .card-ohlc {
        font-size: 0.68rem;
      }
      .card-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .card-btn.pin-btn {
        display: none !important;
      }
      .card-close-btn {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--bg);
        border: 1px solid var(--border);
        color: var(--text);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        cursor: pointer;
      }
      #cardTvAccountBtn {
        font-size: 0.72rem;
        padding: 5px 8px;
      }

      .indicator-legend-bar {
        padding: 5px 10px;
        font-size: 0.65rem;
        flex-wrap: wrap;
        gap: 4px 8px;
      }
      .legend-group {
        gap: 8px;
        flex-wrap: wrap;
      }
      .smc-badge-pill {
        font-size: 0.64rem;
        padding: 1px 5px;
      }
      .pattern-strip {
        padding: 5px 10px;
        gap: 4px;
      }
      .pat-lbl {
        min-width: auto;
        font-size: 0.6rem;
      }
      .candle-step {
        font-size: 0.61rem;
        padding: 2px 5px;
      }

      #mainCandleChart {
        height: 72%;
      }
      #subPaneRsiMfi {
        height: 28%;
      }
    }
  </style>
</head>
<body data-theme="dark">

  <!-- Collapsible Sidebar (Left) -->
  <div class="sidebar" id="sidebar">
    <div class="sidebar-header">
      <div class="brand">
        <div class="brand-icon"><img src="icon-192.png" alt="ConfluX Logo"></div>
        <span class="brand-text">ConfluX</span>
      </div>
      <button class="collapse-btn" onclick="toggleSidebar()" title="Collapse Sidebar for extra space">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2"></rect>
          <path d="M9 3v18"></path>
          <path d="m16 15-3-3 3-3"></path>
        </svg>
      </button>
    </div>
    <div class="scan-list" id="scanList"></div>
  </div>

  <!-- Main View -->
  <div class="main">
    <div class="topbar">
      <div id="niftyMoodContainer" style="width:100%;"></div>
      <div class="topbar-left">
        <button class="sidebar-expand-btn" onclick="toggleSidebar()" title="Show Sidebar Scans">
          ☰ Scans
        </button>
        <div class="topbar-title-meta">
          <h2 id="activeScanName">Select a Scan</h2>
          <p id="activeScanDesc">Tap on any SYMBOL to inspect 30-Day PineScript Chart</p>
        </div>
      </div>

      <div class="topbar-actions">
        <!-- PWA Install Button (shown only when installable) -->
        <div id="installBanner" style="display:none; width:100%; background:linear-gradient(90deg,#1e40af,#0ea5e9); border-radius:10px; padding:8px 14px; margin-bottom:6px; align-items:center; justify-content:space-between; gap:10px; cursor:pointer;" onclick="triggerInstall()">
          <div style="display:flex; align-items:center; gap:8px;">
            <img src="icon-192.png" style="width:28px; height:28px; border-radius:6px; flex-shrink:0;">
            <div>
              <div style="font-size:0.82rem; font-weight:800; color:#fff;">Install ConfluX App</div>
              <div style="font-size:0.68rem; color:rgba(255,255,255,0.8);">Home screen-ல் add பண்ண tap பண்ணு</div>
            </div>
          </div>
          <button style="background:#facc15; color:#1e3a8a; border:none; border-radius:7px; padding:6px 14px; font-size:0.78rem; font-weight:800; cursor:pointer; flex-shrink:0;">Install ↓</button>
        </div>

        <!-- Action Row 1: Tools (Theme Switch + Copy + Top 30) -->
        <div class="action-row action-row-tools">
          <!-- Animated iOS Dark / Light Toggle Switch -->
          <label class="theme-toggle-switch" title="Toggle Light / Dark Mode">
            <input type="checkbox" id="themeCheckbox" onchange="toggleTheme()">
            <span class="toggle-slider">
              <span class="icon-sun">☀️</span>
              <span class="icon-moon">🌙</span>
              <span class="toggle-knob"></span>
            </span>
          </label>

          <div class="btn-group">
            <button class="btn btn-accent" id="copyScanBtn" onclick="copyActiveScan()">
              📋 Copy
            </button>
          </div>
        </div>

        <!-- Quick Header Access: Favourites, Watchlist, Signals & A+ Filter -->
        <div class="header-quick-lists">
          <button type="button" class="btn btn-hdr-aplus" id="hdrAplusBtn" onclick="toggleAplusFilter()" title="Show ONLY Top A+ Pullback Setups (Score >= 75)">
            <span>🔥 A+</span>
            <span class="hdr-list-count" id="hdrAplusCount">0</span>
          </button>
          <button type="button" class="btn btn-hdr-fav" id="hdrFavBtn" onclick="selectFavourites()" title="Scan Favourites (Auto-resets on next scan)">
            <span>⭐ Favourites</span>
            <span class="hdr-list-count" id="hdrFavCount">0</span>
          </button>
          <button type="button" class="btn btn-hdr-watch" id="hdrWatchBtn" onclick="selectWatchlist()" title="Long-Term Watchlist (Persistent until manual delete)">
            <span>👁️ Watchlist</span>
            <span class="hdr-list-count" id="hdrWatchCount">0</span>
          </button>
          <button type="button" class="btn btn-hdr-signals" id="hdrSignalsBtn" onclick="selectSignals()" title="Auto-Signal Tracker & 5/10/15D Scanner Accuracy Report">
            <span>🎯 Signals</span>
            <span class="hdr-list-count" id="hdrSignalCount">0</span>
          </button>
        </div>

        <!-- Action Row 2: Main Search & Run Scans -->
        <div class="action-row action-row-main">
          <!-- Search Box -->
          <search class="search-box-wrapper">
            <form autocomplete="off" onsubmit="return false" class="search-form">
              <span class="search-icon" aria-hidden="true">🔍</span>
              <input type="search" class="search-input" id="searchInput" name="conflux_stock_search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" aria-label="Search symbol or company name" placeholder="Search symbol or name..." oninput="onSearchChange(this.value)">
              <button type="button" class="search-clear-btn" id="searchClearBtn" aria-label="Clear search" onclick="clearSearchInput()" hidden>✕</button>
            </form>
          </search>

          <!-- UPDATE LIVE % BUTTON -->
          <button class="btn btn-live" id="updateLiveBtn" onclick="updateLivePercentage()" title="Fetch today's real-time live % change for all stocks">
            <span id="liveBtnIcon">🔄</span>
            <span id="liveBtnText">Live %</span>
          </button>

          <!-- RUN SCANS (RUN.bat) BUTTON WITH LIVE PROGRESS -->
          <button class="btn btn-run" id="runScanBtn" onclick="runScanNow()" title="Trigger Chartink Scans & Update Watchlists (RUN.bat)">
            <div class="btn-run-progress" id="runScanProgressBar"></div>
            <span id="runScanIcon">⚡</span>
            <span id="runScanText">Run Scans</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Slim Horizontal Filter Strip (visible when Sidebar is collapsed) -->
    <div class="h-filter-strip-wrap" id="hFilterStripBar" aria-label="Collapsed Filter Switcher">
      <button class="h-filter-arrow" id="hFilterScrollLeft" type="button" onclick="scrollHFilterStrip(-240)" title="Scroll filters left">&#8249;</button>
      <div class="h-filter-strip-scroll" id="hFilterStripScroll"></div>
      <button class="h-filter-arrow" id="hFilterScrollRight" type="button" onclick="scrollHFilterStrip(240)" title="Scroll filters right">&#8250;</button>
    </div>

    <!-- Full-Width Table Workspace -->
    <div class="table-container" id="tableContainer" tabindex="0" role="region" aria-label="Stocks table">
      <div class="list-context-bar" id="listContextBar" style="display:none;"></div>
      <div class="signal-report-panel" id="signalReportPanel" style="display:none;"></div>
      <table>
        <thead>
          <tr id="tableHeaderRow">
            <th style="width: 35px;">#</th>
            <th onclick="sortTable('symbol')">Symbol <span class="sort-arrow" id="sort-symbol">↕</span></th>
            <th onclick="sortTable('name')">Company Name <span class="sort-arrow" id="sort-name">↕</span></th>
            <th onclick="sortTable('price')">LTP (₹) <span class="sort-arrow" id="sort-price">↕</span></th>
            <th onclick="sortTable('change')">Change % <span class="sort-arrow" id="sort-change">↕</span></th>
            <th onclick="sortTable('volume')">Volume <span class="sort-arrow" id="sort-volume">↕</span></th>
            <th onclick="sortTable('delivery')">Delivery % <span class="sort-arrow" id="sort-delivery">↕</span></th>
            <th>Your TradingView</th>
            <th onclick="sortTable('liveChange')">Live % Change <span class="sort-arrow" id="sort-liveChange">↕</span></th>
          </tr>
        </thead>
        <tbody id="stocksTable"></tbody>
      </table>
      <div id="emptyNotice" class="empty-state" style="display:none; text-align:center; padding:40px 10px; color:var(--text-muted);">
        <p id="emptyNoticeText">No stocks matched your search/filter.</p>
      </div>
    </div>
  </div>

  <!-- ─── FLOATING HOVER CHART CARD (840px x 600px / Mobile Bottom Sheet) ─── -->
  <div class="card-backdrop" id="cardBackdrop" onclick="hideCard(true)"></div>
  <div class="hover-chart-card" id="hoverCard">
    <div class="card-topbar">
      <div class="card-title-group">
        <span class="card-symbol" id="cardSymbolText">NSE:SELECT</span>
        <span class="card-ohlc" id="cardOhlcDisplay">O: - H: - L: - C: -</span>
      </div>
      <div class="card-actions">
        <!-- Dual Chart Mode Switcher: 2-Chart LuxAlgo SMC & TradingView (Logo-only) -->
        <div class="chart-mode-tabs" id="chartModeTabs">
          <button type="button" class="chart-tab-btn active" id="tabSmcChart" onclick="event.stopPropagation(); setChartMode('smc')" title="LuxAlgo SMC Engine (Candlesticks + SMC & RSI/MFI)">
            <span style="font-size:0.86rem; line-height:1;">⚡</span>
          </button>
          <button type="button" class="chart-tab-btn" id="tabTvChart" onclick="event.stopPropagation(); setChartMode('tv')" title="Official TradingView Real-Time Chart">
            <svg class="tv-logo-svg" role="img" viewBox="0 0 24 24" width="15" height="14" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M15.8654 8.2789c0 1.3541 -1.0978 2.4519 -2.452 2.4519 -1.354 0 -2.4519 -1.0978 -2.4519 -2.452 0 -1.354 1.0978 -2.4518 2.452 -2.4518 1.3541 0 2.4519 1.0977 2.4519 2.4519zM9.75 6H0v4.9038h4.8462v7.2692H9.75Zm8.5962 0H24l-5.1058 12.173h-5.6538z"/>
            </svg>
          </button>
        </div>

        <a href="#" target="_blank" class="card-btn" id="cardTvAccountBtn" title="Open full chart on TradingView.com">
          <span>↗ TV</span>
        </a>
        <button type="button" class="card-btn ind-toggle-btn ind-active" id="toggleIndicatorsBtn" onclick="event.stopPropagation(); toggleChartIndicators()" title="Toggle Chart Indicators (EMA, SMC, RSI/MFI)" aria-pressed="true">
          <span>Ind</span>
          <span class="ind-switch-track"><span class="ind-switch-thumb"></span></span>
        </button>
        <button type="button" class="card-btn" id="cardFavBtn" onclick="event.stopPropagation(); toggleFavourite(currentHoverSymbol)" title="Add/Remove from Scan Favourites (resets on next scan)">
          <span>☆</span>
        </button>
        <button type="button" class="card-btn" id="cardWatchBtn" onclick="event.stopPropagation(); toggleWatchlist(currentHoverSymbol)" title="Add/Remove from Long-Term Watchlist">
          <span>👁️</span>
        </button>
        <button type="button" class="card-btn" id="cardAnalyzeBtn" onclick="analyzeStockAuto(currentHoverSymbol)" style="color:#c084fc; border-color:rgba(168,85,247,0.35); cursor:pointer;" title="Auto-analyze chart in Patternlytics">
          <span>✨ AI</span>
        </button>
        <button class="card-btn pin-btn" id="pinBtn" onclick="togglePinCard()" title="Pin this chart open while moving mouse">
          📌 Pin
        </button>
        <button class="card-btn card-close-btn" onclick="hideCard(true)" title="Close popup">
          ✕
        </button>
      </div>
    </div>

    <!-- Unified Chart Body Wrapper -->
    <div class="chart-body-container" style="flex: 1; min-height: 0; position: relative;">
      <!-- 1. Official TradingView Real-Time Chart Widget Container -->
      <div id="tvWidgetContainer" style="display: none; width: 100%; height: 100%; position: relative; overflow: hidden;">
        <div id="tvWidgetInner" style="width: 100%; height: 100%;"></div>
      </div>

      <!-- 2. ConfluX PineScript 1 & 2 Engine (Candles + SMC + Subpane RSI/MFI) -->
      <div id="smcChartWrapper" style="display: flex; flex-direction: column; width: 100%; height: 100%;">
        <!-- PineScript 1 & 2 Indicator Legend -->
        <div class="indicator-legend-bar" id="indicatorLegendBar">
          <div class="legend-group">
            <!-- PineScript 1: ONLY EMA 9 & EMA 21 (Thin 1px) -->
            <span class="legend-tag" style="color:#38bdf8;" id="ema9Legend"><span class="legend-dot" style="background:#2962ff;"></span>EMA 9</span>
            <span class="legend-tag" style="color:#fb923c;" id="ema21Legend"><span class="legend-dot" style="background:#ff9800;"></span>EMA 21</span>
            <!-- PineScript 2: LuxAlgo SMC -->
            <span class="smc-badge-pill">⚡ LuxAlgo SMC</span>
          </div>
          <div class="legend-group">
            <!-- Sub-Pane: RSI & MFI -->
            <span class="legend-tag" style="color:#b39ddb;">RSI 14</span>
            <span class="legend-tag" style="color:#ffd600;">RSI MA 14</span>
            <span class="legend-tag" style="color:#00e676;">MFI 14</span>
          </div>
        </div>

        <!-- Last 3 Candles (Day-2 -> Day-1 -> Today) & Chart Pattern Strip -->
        <div class="pattern-strip" id="patternStrip" style="display:none;"></div>

        <!-- Auto Position Sizing & Risk-Reward Strip -->
        <div class="pos-calc-bar" id="posCalcBar" style="display:none;">
          <div class="pos-calc-inputs">
            <span>Cap ₹</span>
            <input type="number" class="pos-calc-input" id="riskCapInput" style="width:68px;" min="1000" step="5000" oninput="onRiskSettingsChange()">
            <span>Risk%</span>
            <input type="number" class="pos-calc-input" id="riskPctInput" style="width:44px;" min="0.25" max="10" step="0.25" oninput="onRiskSettingsChange()">
          </div>
          <div class="pos-calc-metrics" id="posCalcMetrics"></div>
        </div>

        <div id="mainCandleChart" style="width: 100%; flex: 7; min-height: 0; position: relative;">
          <!-- GPU Zero-Lag Canvas Overlay -->
          <canvas id="smcCanvas"></canvas>
        </div>
        <div id="subPaneRsiMfi" style="width: 100%; flex: 3; min-height: 0; position: relative; background: var(--rsi-bg);">
          <div class="subpane-header-readout" id="subpaneReadout">
            <span style="color:#b39ddb;">RSI: --</span>
            <span style="color:#ffd600;">MA: --</span>
            <span style="color:#00e676;">MFI: --</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="toast" id="toast">Copied to Clipboard!</div>

  <!-- Native Top-Layer Modal to setup 1-Click Mobile Cloud Run -->
  <dialog class="native-modal-dialog" id="tokenModalBackdrop" closedby="any" aria-labelledby="tokenModalTitle">
    <div class="token-modal-card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 id="tokenModalTitle" style="font-size:1.05rem; font-weight:800; color:var(--text); display:flex; align-items:center; gap:6px;">
          <span>⚡</span> Run Scans from Mobile
        </h3>
        <button type="button" aria-label="Close" style="background:none; border:none; color:var(--text-muted); font-size:1.2rem; cursor:pointer;" onclick="closeGhTokenModal()">✕</button>
      </div>

      <p style="font-size:0.76rem; color:var(--text-muted); line-height:1.4; margin-bottom:8px;">
        GitHub Classic Token (ghp_... with <b>☑ repo + ☑ workflow</b>) உள்ளிட்டு Save செய்:
      </p>
      <div id="tokenErrorMsg" style="display:none; color:#f87171; font-size:0.75rem; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); border-radius:8px; padding:8px 10px; margin-bottom:10px; line-height:1.4;"></div>
      <form autocomplete="off" onsubmit="event.preventDefault(); saveTokenAndRun();">
        <input type="password" id="ghTokenInput" name="gh_pat_token" autocomplete="one-time-code" autocorrect="off" autocapitalize="none" spellcheck="false" autofocus class="search-input" style="width:100% !important; padding:8px 12px; margin-bottom:10px; font-size:0.82rem;" placeholder="ghp_xxxxxxxxxxxx...">
        <button type="submit" class="btn btn-accent" style="width:100%; justify-content:center; padding:9px; font-size:0.8rem;">
          💾 Save Token & Run Here
        </button>
      </form>
      <div style="text-align:center; margin-top:8px;">
        <a href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=ConfluX+Mobile+Runner" target="_blank" style="font-size:0.75rem; color:var(--accent); text-decoration:none; font-weight:700;">
          🔑 Generate Token (Tick ☑ repo) ↗
        </a>
      </div>
    </div>
  </dialog>

  <!-- Native Top-Layer Confirmation Modal (for Watchlist Delete / Clear Favourites) -->
  <dialog class="native-modal-dialog" id="confirmModalBackdrop" closedby="any" aria-labelledby="confirmModalTitle" style="max-width:min(94vw,340px);">
    <div class="token-modal-card">
      <h3 id="confirmModalTitle" style="font-size:1rem; font-weight:800; color:var(--text); margin-bottom:8px;">Confirm Action</h3>
      <p id="confirmModalMessage" style="font-size:0.8rem; color:var(--text-muted); line-height:1.45; margin-bottom:16px;"></p>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" class="btn btn-secondary" autofocus onclick="closeConfirmModal()">Cancel</button>
        <button type="button" class="btn" id="confirmModalOkBtn" style="background:#ef4444; color:#fff;">Delete</button>
      </div>
    </div>
  </dialog>

  <!-- Native Top-Layer +5% Peak Hit Stocks Modal -->
  <dialog class="native-modal-dialog hit5-dialog" id="hit5ModalBackdrop" closedby="any" aria-labelledby="hit5ModalTitle">
    <div class="token-modal-card hit5-modal-card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
        <div>
          <h3 id="hit5ModalTitle" class="hit5-modal-title">
            <span>🎯</span> +5% Peak Hit Stocks (15D)
          </h3>
          <p id="hit5ModalSubtitle" style="font-size:0.74rem; color:var(--text-muted); margin-top:2px;"></p>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
          <button type="button" class="mini-action-btn" style="white-space:nowrap;" onclick="applyHit5TableFilter()">Filter in Table</button>
          <button type="button" aria-label="Close" style="background:none; border:none; color:var(--text-muted); font-size:1.2rem; cursor:pointer;" onclick="closeHit5Modal()">✕</button>
        </div>
      </div>
      <div class="hit5-list-wrap" id="hit5ModalBody"></div>
    </div>
  </dialog>

  <script>
    const data = ${jsonResults};
    let candleStore = {};
    let signalTrackerData = ${jsonSignalStub};
    let externalDataLoaded = false;
    let externalDataPromise = null;

    function ensureExternalDataLoaded() {
      if (externalDataLoaded) return Promise.resolve();
      if (externalDataPromise) return externalDataPromise;
      externalDataPromise = Promise.all([
        fetch("cached_candles.json").then(r => (r.ok ? r.json() : {})).catch(() => ({})),
        fetch("signal_history.json").then(r => (r.ok ? r.json() : null)).catch(() => null)
      ]).then(([candlesJson, signalsJson]) => {
        if (candlesJson && typeof candlesJson === "object") {
          candleStore = candlesJson;
        }
        if (signalsJson && Array.isArray(signalsJson.signals)) {
          signalTrackerData = signalsJson;
        }
        externalDataLoaded = true;
        Object.keys(patternCache).forEach(k => delete patternCache[k]);
        Object.keys(setupScoreCache).forEach(k => delete setupScoreCache[k]);
        if (typeof renderSidebar === "function") renderSidebar();
        if (typeof renderContent === "function") renderContent();
      });
      return externalDataPromise;
    }
    ensureExternalDataLoaded();
    const currentScanId = "${scanId}";
    const currentScanDate = "${scanDate}";
    const currentScanDateDisplay = "${scanDateDisplay}";
    const marketContext = ${jsonMarketContext};
    const SCAN_ORDER_STORAGE_KEY = "conflux_scan_order_v1";
    const defaultScanNames = Object.keys(data);

    function getOrderedScanNames(rawNames) {
      try {
        const saved = JSON.parse(localStorage.getItem(SCAN_ORDER_STORAGE_KEY) || "null");
        if (Array.isArray(saved) && saved.length > 0) {
          const ordered = saved.filter(n => rawNames.includes(n));
          rawNames.forEach(n => {
            if (!ordered.includes(n)) ordered.push(n);
          });
          return ordered;
        }
      } catch (_) {}
      return [...rawNames];
    }

    function saveScanOrder() {
      try {
        localStorage.setItem(SCAN_ORDER_STORAGE_KEY, JSON.stringify(scanNames));
      } catch (_) {}
    }

    let scanNames = getOrderedScanNames(defaultScanNames);
    let isScanReorderMode = false;
    let draggedScanIndex = null;
    let activeMode = "scan";
    let signalFilterScanner = "ALL";
    let signalFilterStatus = "ALL";
    let firstNonEmptyScan = scanNames.findIndex(k => (data[k] || []).length > 0);
    let activeIndex = firstNonEmptyScan >= 0 ? firstNonEmptyScan : 0;
    let searchQuery = "";
    let sortColumn = null;
    let sortDirection = "desc";
    let isCardPinned = false;
    let hoverTimeout = null;
    let leaveTimeout = null;
    let currentHoverSymbol = "";
    let isSyncingRange = false;
    let currentSmcData = null;
    let currentPatternData = null;
    let smcAnimFrame = null;
    const patternCache = {};
    const setupScoreCache = {};
    let onlyAplusFilter = false;
    let liveMarketContext = marketContext || null;

    let riskCapital = (function() {
      try { return Math.max(1000, parseFloat(localStorage.getItem("conflux_risk_capital")) || 100000); } catch (_) { return 100000; }
    })();
    let riskPct = (function() {
      try { return Math.max(0.25, Math.min(10, parseFloat(localStorage.getItem("conflux_risk_pct")) || 1)); } catch (_) { return 1; }
    })();

    // Real-Time Live Market Quotes Store (TradingView Scanner Engine)
    let liveQuotesMap = {};
    try {
      const savedLive = sessionStorage.getItem("conflux_live_quotes");
      if (savedLive) liveQuotesMap = JSON.parse(savedLive);
    } catch (_) {}

    // TradingView Lightweight Charts Instances
    let mainChart = null;
    let subChart = null;
    let candleSeries = null;
    let volumeSeries = null;
    let ema9Series = null;
    let ema21Series = null;
    let rsiSeries = null;
    let rsiMaSeries = null;
    let mfiSeries = null;
    let subTimeAnchorSeries = null;

    // ── Build Confluence Map ──────────────────────────────────
    const confluenceMap = {};
    for (const [scanName, stocks] of Object.entries(data)) {
      if (!Array.isArray(stocks)) continue;
      for (const stock of stocks) {
        if (!confluenceMap[stock.symbol]) {
          confluenceMap[stock.symbol] = {
            ...stock,
            scans: [scanName],
            count: 1
          };
        } else {
          if (!confluenceMap[stock.symbol].scans.includes(scanName)) {
            confluenceMap[stock.symbol].scans.push(scanName);
            confluenceMap[stock.symbol].count++;
          }
        }
      }
    }

    const confluenceStocks = Object.values(confluenceMap)
      .filter(s => s.count > 1)
      .sort((a, b) => b.count - a.count);

    // ── Favourites (Auto-Reset on New Scan) & Watchlist (Long-Term) ──
    const FAV_STORAGE_KEY = "conflux_favourites_v1";
    const FAV_SCAN_ID_KEY = "conflux_favourites_scan_id_v1";
    const WATCHLIST_STORAGE_KEY = "conflux_watchlist_v1";

    function loadFavourites() {
      try {
        const lastScanId = localStorage.getItem(FAV_SCAN_ID_KEY);
        if (lastScanId && lastScanId !== currentScanId) {
          localStorage.removeItem(FAV_STORAGE_KEY);
          localStorage.setItem(FAV_SCAN_ID_KEY, currentScanId);
          return [];
        }
        if (!lastScanId) {
          localStorage.setItem(FAV_SCAN_ID_KEY, currentScanId);
        }
        const parsed = JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    function saveFavourites() {
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favourites));
        localStorage.setItem(FAV_SCAN_ID_KEY, currentScanId);
      } catch (_) {}
    }

    function loadWatchlist() {
      try {
        const parsed = JSON.parse(localStorage.getItem(WATCHLIST_STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    function saveWatchlist() {
      try {
        localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlist));
      } catch (_) {}
    }

    let favourites = loadFavourites();
    let watchlist = loadWatchlist();
    let confirmModalCallback = null;

    function isFavourite(symbol) {
      const sym = (symbol || "").toUpperCase();
      return favourites.some(f => (f.symbol || "").toUpperCase() === sym);
    }

    function isInWatchlist(symbol) {
      const sym = (symbol || "").toUpperCase();
      return watchlist.some(w => (w.symbol || "").toUpperCase() === sym);
    }

    function openConfirmModal(title, message, okLabel, onConfirm) {
      const backdrop = document.getElementById("confirmModalBackdrop");
      const titleEl = document.getElementById("confirmModalTitle");
      const msgEl = document.getElementById("confirmModalMessage");
      const okBtn = document.getElementById("confirmModalOkBtn");
      if (!backdrop || !okBtn) {
        if (window.confirm(message)) onConfirm();
        return;
      }
      if (titleEl) titleEl.innerText = title;
      if (msgEl) msgEl.innerText = message;
      okBtn.innerText = okLabel || "Delete";
      confirmModalCallback = onConfirm;
      okBtn.onclick = () => {
        const cb = confirmModalCallback;
        closeConfirmModal();
        if (cb) cb();
      };
      if (typeof backdrop.showModal === "function") {
        if (!backdrop.open) backdrop.showModal();
      } else {
        backdrop.setAttribute("open", "");
      }
    }

    function closeConfirmModal() {
      const backdrop = document.getElementById("confirmModalBackdrop");
      if (backdrop) {
        if (typeof backdrop.close === "function" && backdrop.open) backdrop.close();
        else backdrop.removeAttribute("open");
      }
      confirmModalCallback = null;
    }

    // Fallback for browsers without native dialog closedby="any"
    if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e, dlg) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      document.querySelectorAll('dialog[closedby="any"]').forEach(dlg => {
        let pressedOutside = false;
        dlg.addEventListener("pointerdown", e => { pressedOutside = outside(e, dlg); });
        dlg.addEventListener("pointerup", e => { if (pressedOutside && outside(e, dlg)) dlg.close(); });
      });
    }

    function formatInrNum(num) {
      if (num === null || num === undefined || isNaN(num)) return "-";
      return Number(num).toLocaleString("en-IN", { maximumFractionDigits: 2 });
    }

    function findStockSnapshot(symbol) {
      const sym = (symbol || "").toUpperCase();
      // Prefer active scan row if currently viewing a specific scan
      if (activeMode === "scan") {
        const scanName = scanNames[activeIndex];
        const match = (data[scanName] || []).find(s => (s.symbol || "").toUpperCase() === sym);
        if (match) {
          const conf = confluenceMap[match.symbol];
          return {
            stock: match,
            filterName: scanName,
            matchedFilters: conf ? [...conf.scans] : [scanName]
          };
        }
      }
      // Check confluenceMap
      const confMatch = Object.values(confluenceMap).find(s => (s.symbol || "").toUpperCase() === sym);
      if (confMatch) {
        const fName = activeMode === "confluence" && confMatch.count > 1
          ? "Confluence (" + confMatch.count + "x)"
          : (confMatch.scans[0] || "Scan");
        return {
          stock: confMatch,
          filterName: fName,
          matchedFilters: [...confMatch.scans]
        };
      }
      // Check favourites
      const favMatch = favourites.find(f => (f.symbol || "").toUpperCase() === sym);
      if (favMatch) {
        return {
          stock: favMatch,
          filterName: favMatch.sourceFilter || "Favourites",
          matchedFilters: favMatch.matchedFilters || [favMatch.sourceFilter || "Favourites"]
        };
      }
      // Check watchlist
      const wMatch = watchlist.find(w => (w.symbol || "").toUpperCase() === sym);
      if (wMatch) {
        return {
          stock: {
            symbol: wMatch.symbol,
            name: wMatch.name,
            price: wMatch.lastPriceFormatted || wMatch.entryPriceFormatted,
            change: wMatch.lastChange || wMatch.entryChange,
            volume: wMatch.lastVolume || wMatch.entryVolume,
            delivery: wMatch.lastDelivery || wMatch.entryDelivery
          },
          filterName: wMatch.filterName || "Watchlist",
          matchedFilters: wMatch.matchedFilters || [wMatch.filterName || "Watchlist"]
        };
      }
      // Check tracked signals
      const sigMatch = (signalTrackerData.signals || []).find(sig => (sig.symbol || "").toUpperCase() === sym);
      if (sigMatch) {
        return {
          stock: {
            symbol: sigMatch.symbol,
            name: sigMatch.name,
            price: (sigMatch.latest && sigMatch.latest.currentPriceFormatted) || sigMatch.entryPriceFormatted,
            change: sigMatch.entryChange || "-",
            volume: sigMatch.entryVolume || "-",
            delivery: sigMatch.entryDelivery || "-"
          },
          filterName: sigMatch.scanName || "Signal Tracker",
          matchedFilters: [sigMatch.scanName || "Signal Tracker"]
        };
      }
      return null;
    }

    function updateHoverCardActionButtons(symbol) {
      const favBtn = document.getElementById("cardFavBtn");
      const watchBtn = document.getElementById("cardWatchBtn");
      if (favBtn) {
        const fav = isFavourite(symbol);
        favBtn.classList.toggle("fav-active", fav);
        favBtn.innerHTML = fav ? "<span>★</span>" : "<span>☆</span>";
      }
      if (watchBtn) {
        const watched = isInWatchlist(symbol);
        watchBtn.classList.toggle("watch-active", watched);
        watchBtn.innerHTML = watched ? "<span>👁️✓</span>" : "<span>👁️</span>";
      }
    }

    function toggleFavourite(symbol) {
      if (!symbol) return;
      const sym = symbol.toUpperCase();
      const idx = favourites.findIndex(f => (f.symbol || "").toUpperCase() === sym);
      const tc = document.getElementById("tableContainer");
      const prevScroll = tc ? tc.scrollTop : 0;

      if (idx !== -1) {
        favourites.splice(idx, 1);
        saveFavourites();
        showToast("☆ Removed " + symbol + " from Favourites");
      } else {
        const snap = findStockSnapshot(symbol);
        if (!snap) return;
        const s = snap.stock;
        favourites.push({
          symbol: s.symbol,
          name: s.name || s.symbol,
          price: s.price || "-",
          change: s.change || "-",
          volume: s.volume || "-",
          delivery: s.delivery || "-",
          sourceFilter: snap.filterName,
          matchedFilters: snap.matchedFilters,
          prevPatterns: capturePatternSnapshot(s.symbol, currentScanDateDisplay),
          updatedPatterns: null,
          addedAt: Date.now()
        });
        saveFavourites();
        showToast("⭐ Added " + s.symbol + " to Favourites (resets next scan)");
      }

      renderSidebar();
      renderContent();
      updateHoverCardActionButtons(symbol);
      if (tc) tc.scrollTop = prevScroll;
    }

    function clearFavourites() {
      if (favourites.length === 0) return;
      openConfirmModal(
        "Clear Favourites?",
        "This will remove all " + favourites.length + " stocks from your current scan Favourites.",
        "Clear All",
        () => {
          favourites = [];
          saveFavourites();
          renderSidebar();
          renderContent();
          if (currentHoverSymbol) updateHoverCardActionButtons(currentHoverSymbol);
          showToast("🧹 Favourites cleared");
        }
      );
    }

    function toggleWatchlist(symbol) {
      if (!symbol) return;
      const sym = symbol.toUpperCase();
      const idx = watchlist.findIndex(w => (w.symbol || "").toUpperCase() === sym);
      if (idx !== -1) {
        removeFromWatchlist(symbol);
        return;
      }

      const snap = findStockSnapshot(symbol);
      if (!snap) return;
      const s = snap.stock;
      const tc = document.getElementById("tableContainer");
      const prevScroll = tc ? tc.scrollTop : 0;

      const entryNum = parseNumeric(s.price);
      const liveInfo = liveQuotesMap[sym];
      const latestNum = (liveInfo && typeof liveInfo.price === "number") ? liveInfo.price : entryNum;

      watchlist.unshift({
        symbol: s.symbol,
        name: s.name || s.symbol,
        entryPrice: entryNum,
        entryPriceFormatted: s.price || formatInrNum(entryNum),
        entryChange: s.change || "-",
        entryVolume: s.volume || "-",
        entryDelivery: s.delivery || "-",
        filterName: snap.filterName,
        matchedFilters: snap.matchedFilters,
        addedDate: currentScanDate,
        addedDateDisplay: currentScanDateDisplay,
        addedTimestamp: Date.now(),
        lastPrice: latestNum,
        lastPriceFormatted: (liveInfo && typeof liveInfo.price === "number") ? formatInrNum(liveInfo.price) : (s.price || "-"),
        lastChange: (liveInfo && typeof liveInfo.change === "number") ? ((liveInfo.change >= 0 ? "+" : "") + liveInfo.change.toFixed(2) + "%") : (s.change || "-"),
        lastVolume: (liveInfo && liveInfo.volume) ? formatInrNum(liveInfo.volume) : (s.volume || "-"),
        lastDelivery: s.delivery || "-",
        prevPatterns: capturePatternSnapshot(s.symbol, currentScanDateDisplay),
        updatedPatterns: null
      });
      saveWatchlist();
      showToast("👁️ Added " + s.symbol + " to Long-Term Watchlist");

      renderSidebar();
      renderContent();
      updateHoverCardActionButtons(symbol);
      if (tc) tc.scrollTop = prevScroll;
    }

    function removeFromWatchlist(symbol) {
      const sym = (symbol || "").toUpperCase();
      const idx = watchlist.findIndex(w => (w.symbol || "").toUpperCase() === sym);
      if (idx === -1) return;
      openConfirmModal(
        "Delete from Watchlist?",
        "Remove " + watchlist[idx].symbol + " (added on " + (watchlist[idx].addedDateDisplay || watchlist[idx].addedDate) + ") from your long-term Watchlist?",
        "Delete",
        () => {
          const tc = document.getElementById("tableContainer");
          const prevScroll = tc ? tc.scrollTop : 0;
          const removedSym = watchlist[idx].symbol;
          watchlist.splice(idx, 1);
          saveWatchlist();
          renderSidebar();
          renderContent();
          updateHoverCardActionButtons(removedSym);
          if (tc) tc.scrollTop = prevScroll;
          showToast("🗑️ Removed " + removedSym + " from Watchlist");
        }
      );
    }

    function getWatchlistMetrics(w) {
      const sym = (w.symbol || "").toUpperCase();
      const liveInfo = liveQuotesMap[sym];
      const activeScanMatch = Object.values(confluenceMap).find(s => (s.symbol || "").toUpperCase() === sym);
      const entryPrice = parseNumeric(w.entryPrice || w.entryPriceFormatted);

      let currentPrice = parseNumeric(w.lastPrice || entryPrice);
      let currentPriceFormatted = w.lastPriceFormatted || w.entryPriceFormatted || "-";
      let dayChange = w.lastChange || w.entryChange || "-";
      let volume = w.lastVolume || w.entryVolume || "-";
      let delivery = w.lastDelivery || w.entryDelivery || "-";
      let isLive = false;

      if (activeScanMatch) {
        const scanPrice = parseNumeric(activeScanMatch.price);
        if (scanPrice > 0) {
          currentPrice = scanPrice;
          currentPriceFormatted = activeScanMatch.price;
        }
        dayChange = activeScanMatch.change || dayChange;
        volume = activeScanMatch.volume || volume;
        delivery = activeScanMatch.delivery || delivery;
      }

      if (liveInfo && typeof liveInfo.price === "number" && liveInfo.price > 0) {
        currentPrice = liveInfo.price;
        currentPriceFormatted = formatInrNum(liveInfo.price);
        if (typeof liveInfo.change === "number") {
          dayChange = (liveInfo.change >= 0 ? "+" : "") + liveInfo.change.toFixed(2) + "%";
        }
        if (liveInfo.volume) {
          volume = formatInrNum(liveInfo.volume);
        }
        isLive = true;
      }

      const movementAbs = (entryPrice > 0 && currentPrice > 0) ? (currentPrice - entryPrice) : 0;
      const movementPct = (entryPrice > 0 && currentPrice > 0) ? ((currentPrice - entryPrice) / entryPrice) * 100 : 0;

      return {
        entryPrice,
        entryPriceFormatted: w.entryPriceFormatted || formatInrNum(entryPrice),
        currentPrice,
        currentPriceFormatted,
        dayChange,
        volume,
        delivery,
        movementAbs,
        movementPct,
        isLive,
        activeScanMatch
      };
    }

    // Sync watchlist cached metrics if any watched stock appears in latest scan data
    (function syncWatchlistOnBoot() {
      if (!watchlist.length) return;
      let changed = false;
      watchlist.forEach(w => {
        const sym = (w.symbol || "").toUpperCase();
        const match = Object.values(confluenceMap).find(s => (s.symbol || "").toUpperCase() === sym);
        if (match) {
          const p = parseNumeric(match.price);
          if (p > 0) {
            w.lastPrice = p;
            w.lastPriceFormatted = match.price;
          }
          if (match.change) w.lastChange = match.change;
          if (match.volume) w.lastVolume = match.volume;
          if (match.delivery && match.delivery !== "-") w.lastDelivery = match.delivery;
          changed = true;
        }
      });
      if (changed) saveWatchlist();
    })();

    // ── Real Historical Candles Lookup (No Synthetic Random Data) ──
    function getCandlesForSymbol(symbol) {
      if (candleStore[symbol] && Array.isArray(candleStore[symbol]) && candleStore[symbol].length > 0) {
        return candleStore[symbol];
      }
      return [];
    }

    // ── Run Scans via Local Server (RUN.bat) with Live Percentage Tracking ──
    let pollInterval = null;

    async function checkRunnerStatus() {
      try {
        const sRes = await fetch("http://127.0.0.1:3847/status");
        const sData = await sRes.json();
        const btn = document.getElementById("runScanBtn");
        const icon = document.getElementById("runScanIcon");
        const text = document.getElementById("runScanText");
        const bar = document.getElementById("runScanProgressBar");

        if (!btn || !text) return;

        if (sData.running) {
          btn.disabled = true;
          btn.classList.add("running");
          if (icon) icon.innerHTML = '<span class="spinner-icon"></span>';
          if (bar) bar.style.width = (sData.percent || 10) + "%";
          text.innerText = sData.text || ("Running (" + sData.percent + "%)");
          if (!pollInterval) {
            pollInterval = setInterval(checkRunnerStatus, 1000);
          }
        } else if (btn.classList.contains("running")) {
          if (pollInterval) {
            clearInterval(pollInterval);
            pollInterval = null;
          }
          btn.disabled = false;
          btn.classList.remove("running");
          if (sData.error) {
            if (bar) bar.style.width = "0%";
            if (icon) icon.innerText = "❌";
            text.innerText = "Run Scans";
            showToast("❌ " + (sData.text || "Scan failed! Check logs."));
          } else {
            if (bar) bar.style.width = "100%";
            if (icon) icon.innerText = "✅";
            text.innerText = "100% Done!";
            try { localStorage.removeItem(FAV_STORAGE_KEY); } catch (_) {}
            showToast("🎉 Scans completed & Watchlists updated! Reloading dashboard...");
            setTimeout(() => window.location.reload(), 1400);
          }
        }
      } catch (_) {}
    }

    // ── 1-Click Mobile Cloud Runner via GitHub Actions API ──
    function openGhTokenModal() {
      const modal = document.getElementById("tokenModalBackdrop");
      if (modal) {
        if (typeof modal.showModal === "function") { if (!modal.open) modal.showModal(); }
        else modal.setAttribute("open", "");
      }
    }

    function closeGhTokenModal() {
      const modal = document.getElementById("tokenModalBackdrop");
      if (modal) {
        if (typeof modal.close === "function" && modal.open) modal.close();
        else modal.removeAttribute("open");
      }
    }

    function saveTokenAndRun() {
      const input = document.getElementById("ghTokenInput");
      const errBox = document.getElementById("tokenErrorMsg");
      if (errBox) errBox.style.display = "none";
      const val = input ? input.value.trim() : "";
      if (!val) {
        showToast("⚠️ Please paste your GitHub Token");
        return;
      }
      localStorage.setItem("conflux_gh_token", val);
      closeGhTokenModal();
      triggerGhWorkflow(val);
    }

    async function triggerGhWorkflow(token) {
      const btn = document.getElementById("runScanBtn");
      const icon = document.getElementById("runScanIcon");
      const text = document.getElementById("runScanText");
      const bar = document.getElementById("runScanProgressBar");

      btn.disabled = true;
      btn.classList.add("running");
      if (icon) icon.innerHTML = '<span class="spinner-icon"></span>';
      text.innerText = "Triggering Cloud Scan...";
      if (bar) bar.style.width = "15%";
      showToast("🚀 Dispatching Chartink Scans on GitHub Actions...");

      const repoOwner = "karthi8749";
      const repoName = "ConfluX";
      const workflowFile = "run-scans.yml";

      try {
        const dispatchUrl = "https://api.github.com/repos/" + repoOwner + "/" + repoName + "/actions/workflows/" + workflowFile + "/dispatches";
        const dispatchRes = await fetch(dispatchUrl, {
          method: "POST",
          headers: {
            "Accept": "application/vnd.github+json",
            "Authorization": "Bearer " + token.trim(),
            "X-GitHub-Api-Version": "2022-11-28"
          },
          body: JSON.stringify({ ref: "main" })
        });

        if (dispatchRes.status === 401 || dispatchRes.status === 403) {
          localStorage.removeItem("conflux_gh_token");
          btn.disabled = false;
          btn.classList.remove("running");
          if (icon) icon.innerText = "⚡";
          text.innerText = "Run Scans";
          if (bar) bar.style.width = "0%";
          const errBox = document.getElementById("tokenErrorMsg");
          if (errBox) {
            errBox.innerHTML = "❌ <b>Permission Error (403):</b> இந்த Token-ல் 'Actions: Write' அனுமதி இல்லை. கீழே உள்ள <b>'Create Token (1-Click)'</b> லிங்க்கை கிளிக் செய்து Classic Token (ghp_...) எடுத்து போடவும்.";
            errBox.style.display = "block";
          }
          openGhTokenModal();
          return;
        }

        if (!dispatchRes.ok && dispatchRes.status !== 204) {
          throw new Error("Dispatch status: " + dispatchRes.status);
        }

        text.innerText = "Scans Running (30%)...";
        if (bar) bar.style.width = "30%";
        showToast("⚡ Cloud runner started! Fetching Chartink scans...");

        let attempts = 0;
        const maxAttempts = 60; // Up to 3 mins
        const runsUrl = "https://api.github.com/repos/" + repoOwner + "/" + repoName + "/actions/runs?per_page=1";
        const checkInterval = setInterval(async () => {
          attempts++;
          try {
            const runsRes = await fetch(runsUrl, {
              headers: { "Accept": "application/vnd.github+json" }
            });
            const runsData = await runsRes.json();
            const latestRun = runsData.workflow_runs && runsData.workflow_runs[0];

            if (latestRun) {
              if (latestRun.status === "in_progress") {
                const currentPct = Math.min(85, 30 + attempts * 3);
                text.innerText = "Running (" + currentPct + "%)...";
                if (bar) bar.style.width = currentPct + "%";
              } else if (latestRun.status === "completed") {
                clearInterval(checkInterval);
                btn.disabled = false;
                btn.classList.remove("running");
                if (bar) bar.style.width = "100%";
                if (icon) icon.innerText = "✅";
                text.innerText = "100% Done!";
                showToast("🎉 Scans completed & Watchlists updated! Reloading...");
                setTimeout(() => {
                  window.location.reload();
                }, 2200);
              }
            }
          } catch (_) {}

          if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            btn.disabled = false;
            btn.classList.remove("running");
            if (icon) icon.innerText = "⚡";
            text.innerText = "Run Scans";
            if (bar) bar.style.width = "0%";
            showToast("⌛ Scan still running. Refreshing in a moment...");
            setTimeout(() => window.location.reload(), 3000);
          }
        }, 3000);

      } catch (err) {
        btn.disabled = false;
        btn.classList.remove("running");
        if (icon) icon.innerText = "⚡";
        text.innerText = "Run Scans";
        if (bar) bar.style.width = "0%";
        showToast("⚠️ Could not trigger automatically. Opening Actions tab...");
        setTimeout(() => {
          window.open("https://github.com/" + repoOwner + "/" + repoName + "/actions/workflows/" + workflowFile, "_blank");
        }, 1200);
      }
    }

    async function runScanNow() {
      const isOnline = window.location.protocol === "https:" || window.location.hostname.includes("github.io");

      if (isOnline) {
        const token = localStorage.getItem("conflux_gh_token");
        if (!token) {
          openGhTokenModal();
          return;
        }
        await triggerGhWorkflow(token);
        return;
      }

      // Local desktop mode
      const btn = document.getElementById("runScanBtn");
      const icon = document.getElementById("runScanIcon");
      const text = document.getElementById("runScanText");
      const bar = document.getElementById("runScanProgressBar");

      btn.disabled = true;
      btn.classList.add("running");
      if (icon) icon.innerHTML = '<span class="spinner-icon"></span>';
      text.innerText = "Starting... (5%)";
      if (bar) bar.style.width = "5%";
      showToast("🚀 Scan started via local runner! Tracking progress...");

      try {
        const res = await fetch("http://127.0.0.1:3847/run", { method: "POST" });
        if (!res.ok) throw new Error("Runner HTTP " + res.status);
        const resData = await res.json();

        if (pollInterval) clearInterval(pollInterval);
        pollInterval = setInterval(checkRunnerStatus, 1000);
      } catch (err) {
        btn.disabled = false;
        btn.classList.remove("running");
        if (icon) icon.innerText = "⚡";
        text.innerText = "Run Scans";
        if (bar) bar.style.width = "0%";
        showToast("💡 Double-click RUN.bat in the project folder to run manually.");
      }
    }

    // Check status on dashboard load
    setTimeout(checkRunnerStatus, 500);

    // ── Sidebar Collapse / Expand ────────────────────────────
    function initSidebar() {
      const saved = localStorage.getItem("conflux_sidebar_collapsed");
      if (saved === "true") {
        document.body.classList.add("sidebar-collapsed");
      }
    }

    function toggleSidebar() {
      const isCollapsed = document.body.classList.toggle("sidebar-collapsed");
      localStorage.setItem("conflux_sidebar_collapsed", isCollapsed ? "true" : "false");
      renderHorizontalFilterStrip(true);
    }

    initSidebar();

    // ── Dark / Light Mode Toggle ─────────────────────────────
    function initTheme() {
      const savedTheme = localStorage.getItem("conflux_theme") || "dark";
      setTheme(savedTheme);
    }

    function toggleTheme() {
      const isChecked = document.getElementById("themeCheckbox").checked;
      const newTheme = isChecked ? "light" : "dark";
      setTheme(newTheme);
    }

    function setTheme(theme) {
      document.body.setAttribute("data-theme", theme);
      const schemeMeta = document.querySelector('meta[name="color-scheme"]');
      if (schemeMeta) schemeMeta.content = theme;
      localStorage.setItem("conflux_theme", theme);
      const checkbox = document.getElementById("themeCheckbox");
      if (checkbox) checkbox.checked = (theme === "light");
      
      // Update chart theme colors
      if (mainChart && subChart) {
        const isDark = theme === "dark";
        const chartBg = isDark ? "#131722" : "#ffffff";
        const rsiBg = isDark ? "#090d1a" : "#f1f5f9";
        const gridColor = isDark ? "#1e222d" : "#f1f5f9";
        const textColor = isDark ? "#8da2c0" : "#64748b";

        mainChart.applyOptions({
          layout: { background: { color: chartBg }, textColor },
          grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } }
        });
        subChart.applyOptions({
          layout: { background: { color: rsiBg }, textColor },
          grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } }
        });
        scheduleSmcUpdate();
      }
    }

    // ── SYMBOL-ONLY HOVER TRIGGER LOGIC ──────────────────────
    function onSymbolEnter(mouseEvent, symbol) {
      if (window.innerWidth <= 768) return; // Touch only on mobile
      if (isCardPinned) return;
      clearTimeout(leaveTimeout);
      clearTimeout(hoverTimeout);

      document.querySelectorAll('.symbol-pill').forEach(el => el.classList.remove('active-preview'));
      if (mouseEvent.currentTarget) {
        mouseEvent.currentTarget.classList.add('active-preview');
      }

      hoverTimeout = setTimeout(() => {
        showCardForSymbol(symbol, mouseEvent);
      }, 90);
    }

    function onSymbolLeave() {
      if (window.innerWidth <= 768) return; // Keep modal open on mobile until user closes
      if (isCardPinned) return;
      clearTimeout(hoverTimeout);
      leaveTimeout = setTimeout(() => {
        hideCard();
      }, 260);
    }

    function onSymbolClick(mouseEvent, symbol) {
      if (mouseEvent) mouseEvent.stopPropagation();
      const isMobile = window.innerWidth <= 768;
      showCardForSymbol(symbol, mouseEvent);
      if (!isMobile) {
        togglePinCard();
      }
    }

    function togglePinCard() {
      isCardPinned = !isCardPinned;
      const btn = document.getElementById("pinBtn");
      const card = document.getElementById("hoverCard");
      if (isCardPinned) {
        if (btn) btn.classList.add("active");
        if (card) card.classList.add("pinned");
        showToast("Chart Pinned! Click 'Pin' again or '✕' to close.");
      } else {
        if (btn) btn.classList.remove("active");
        if (card) card.classList.remove("pinned");
        showToast("Chart Unpinned");
      }
    }

    function hideCard(force = false) {
      if (isCardPinned && !force) return;
      isCardPinned = false;
      const card = document.getElementById("hoverCard");
      const backdrop = document.getElementById("cardBackdrop");
      if (card) card.classList.remove("visible", "pinned");
      if (backdrop) backdrop.classList.remove("visible");
      const pin = document.getElementById("pinBtn");
      if (pin) pin.classList.remove("active");
      document.querySelectorAll('.symbol-pill').forEach(el => el.classList.remove('active-preview'));
    }

    let currentChartMode = (function() {
      try {
        return localStorage.getItem("conflux_chart_mode") || "smc";
      } catch (_) {
        return "smc";
      }
    })();
    let currentTvLoadedSymbol = "";

    let showChartIndicators = (function() {
      try {
        return localStorage.getItem("conflux_show_indicators") !== "false";
      } catch (_) {
        return true;
      }
    })();

    function applyIndicatorsVisibility() {
      const btn = document.getElementById("toggleIndicatorsBtn");
      const legend = document.getElementById("indicatorLegendBar");
      const subPane = document.getElementById("subPaneRsiMfi");
      const mainPane = document.getElementById("mainCandleChart");

      if (btn) {
        btn.classList.toggle("ind-active", showChartIndicators);
        btn.setAttribute("aria-pressed", showChartIndicators ? "true" : "false");
        btn.title = showChartIndicators ? "Indicators ON (Click to hide)" : "Indicators OFF (Click to show)";
        btn.style.display = currentChartMode === "tv" ? "none" : "inline-flex";
      }
      if (legend) legend.style.display = showChartIndicators ? "flex" : "none";
      if (subPane) subPane.style.display = showChartIndicators ? "block" : "none";
      if (mainPane) mainPane.style.flex = showChartIndicators ? "7" : "1";

      if (ema9Series) ema9Series.applyOptions({ visible: showChartIndicators });
      if (ema21Series) ema21Series.applyOptions({ visible: showChartIndicators });

      requestAnimationFrame(() => {
        if (mainChart && mainPane && mainPane.clientHeight > 0) {
          mainChart.applyOptions({ width: mainPane.clientWidth, height: mainPane.clientHeight });
        }
        if (showChartIndicators && subChart && subPane && subPane.clientHeight > 0) {
          subChart.applyOptions({ width: subPane.clientWidth, height: subPane.clientHeight });
        }
        scheduleSmcUpdate();
      });
    }

    function toggleChartIndicators() {
      showChartIndicators = !showChartIndicators;
      try {
        localStorage.setItem("conflux_show_indicators", showChartIndicators ? "true" : "false");
      } catch (_) {}
      applyIndicatorsVisibility();
      showToast(showChartIndicators ? "📊 Chart Indicators Shown" : "🕯️ Pure Price Action Mode (Indicators Hidden)");
    }

    function setChartMode(mode) {
      currentChartMode = mode;
      try {
        localStorage.setItem("conflux_chart_mode", mode);
      } catch (_) {}

      const tabTv = document.getElementById("tabTvChart");
      const tabSmc = document.getElementById("tabSmcChart");
      const tvContainer = document.getElementById("tvWidgetContainer");
      const smcWrapper = document.getElementById("smcChartWrapper");
      const ohlcDisplay = document.getElementById("cardOhlcDisplay");
      const indBtn = document.getElementById("toggleIndicatorsBtn");

      if (mode === "tv") {
        if (tabTv) tabTv.classList.add("active");
        if (tabSmc) tabSmc.classList.remove("active");
        if (tvContainer) tvContainer.style.display = "block";
        if (smcWrapper) smcWrapper.style.display = "none";
        if (ohlcDisplay) ohlcDisplay.style.display = "none";
        if (indBtn) indBtn.style.display = "none";
        renderTradingViewWidget(currentHoverSymbol);
      } else {
        if (tabTv) tabTv.classList.remove("active");
        if (tabSmc) tabSmc.classList.add("active");
        if (tvContainer) tvContainer.style.display = "none";
        if (smcWrapper) smcWrapper.style.display = "flex";
        if (ohlcDisplay) ohlcDisplay.style.display = "inline-block";
        if (indBtn) indBtn.style.display = "inline-flex";
        renderPineScriptChart(currentHoverSymbol);
        setTimeout(() => {
          applyIndicatorsVisibility();
          if (mainChart && subChart) {
            const mc = document.getElementById("mainCandleChart");
            const sc = document.getElementById("subPaneRsiMfi");
            if (mc && sc) {
              mainChart.applyOptions({ width: mc.clientWidth, height: mc.clientHeight });
              if (showChartIndicators) subChart.applyOptions({ width: sc.clientWidth, height: sc.clientHeight });
              mainChart.timeScale().fitContent();
              if (showChartIndicators) subChart.timeScale().fitContent();
              scheduleSmcUpdate();
            }
          }
        }, 60);
      }
    }

    function renderActiveChart(symbol) {
      if (!symbol) return;
      currentHoverSymbol = symbol;
      const symEl = document.getElementById("cardSymbolText");
      if (symEl) symEl.innerText = "NSE:" + symbol;
      const tvBtn = document.getElementById("cardTvAccountBtn");
      if (tvBtn) tvBtn.href = "https://www.tradingview.com/chart/?symbol=NSE:" + encodeURIComponent(symbol);
      updateHoverCardActionButtons(symbol);

      const tabTv = document.getElementById("tabTvChart");
      const tabSmc = document.getElementById("tabSmcChart");
      const tvContainer = document.getElementById("tvWidgetContainer");
      const smcWrapper = document.getElementById("smcChartWrapper");
      const ohlcDisplay = document.getElementById("cardOhlcDisplay");
      const indBtn = document.getElementById("toggleIndicatorsBtn");

      if (currentChartMode === "tv") {
        if (tabTv) tabTv.classList.add("active");
        if (tabSmc) tabSmc.classList.remove("active");
        if (tvContainer) tvContainer.style.display = "block";
        if (smcWrapper) smcWrapper.style.display = "none";
        if (ohlcDisplay) ohlcDisplay.style.display = "none";
        if (indBtn) indBtn.style.display = "none";
        renderTradingViewWidget(symbol);
      } else {
        if (tabTv) tabTv.classList.remove("active");
        if (tabSmc) tabSmc.classList.add("active");
        if (tvContainer) tvContainer.style.display = "none";
        if (smcWrapper) smcWrapper.style.display = "flex";
        if (ohlcDisplay) ohlcDisplay.style.display = "inline-block";
        if (indBtn) indBtn.style.display = "inline-flex";
        renderPineScriptChart(symbol);
      }
    }

    function renderTradingViewWidget(symbol) {
      if (!symbol) return;
      const tvContainer = document.getElementById("tvWidgetContainer");
      if (!tvContainer) return;

      if (currentTvLoadedSymbol === symbol && tvContainer.querySelector("iframe")) {
        return;
      }
      currentTvLoadedSymbol = symbol;

      const boxId = "tv_chart_inner_" + Date.now();
      tvContainer.innerHTML = '<div id="' + boxId + '" style="width:100%; height:100%;"></div>';

      if (typeof TradingView !== "undefined" && TradingView.widget) {
        new TradingView.widget({
          autosize: true,
          symbol: "NSE:" + symbol,
          interval: "D",
          timezone: "Asia/Kolkata",
          theme: "dark",
          style: "1",
          locale: "en",
          toolbar_bg: "#131722",
          enable_publishing: false,
          hide_side_toolbar: false,
          allow_symbol_change: true,
          studies: [
            { id: "MAExp@tv-basicstudies", inputs: { length: 9 } },
            { id: "MASimple@tv-basicstudies", inputs: { length: 21 } },
            { id: "RSI@tv-basicstudies", inputs: { length: 14 } },
            { id: "MF@tv-basicstudies", inputs: { length: 14 } }
          ],
          studies_overrides: {
            "moving average exponential.ma.color": "#2962ff",
            "moving average exponential.ma.linewidth": 2,
            "moving average.ma.color": "#ff9800",
            "moving average.ma.linewidth": 2,
            "relative strength index.rsi.color": "#b39ddb",
            "relative strength index.rsi.linewidth": 2,
            "relative strength index.smoothed ma.color": "#ffd600",
            "relative strength index.smoothed ma.linewidth": 2,
            "relative strength index.smoothed ma.display": 1,
            "money flow index.mfi.color": "#00e676",
            "money flow index.mfi.linewidth": 2
          },
          container_id: boxId
        });
      } else {
        tvContainer.innerHTML = '<div style="display:flex; align-items:center; justify-content:center; height:100%; color:var(--text-muted); font-size:0.85rem;">Connecting to TradingView...</div>';
      }
    }

    function showCardForSymbol(symbol, mouseEvent) {
      if (!symbol) return;
      const card = document.getElementById("hoverCard");
      const backdrop = document.getElementById("cardBackdrop");
      currentHoverSymbol = symbol;

      // Smart Positioning (Desktop)
      if (mouseEvent && window.innerWidth > 768) {
        const mouseX = mouseEvent.clientX;
        const mouseY = mouseEvent.clientY;
        const cardW = 880;
        const cardH = 600;

        let left = mouseX + 28;
        let top = mouseY - 150;

        if (left + cardW > window.innerWidth - 20) {
          left = mouseX - cardW - 28;
        }
        if (left < 15) left = 15;
        if (top < 65) top = 65;
        if (top + cardH > window.innerHeight - 15) {
          top = window.innerHeight - cardH - 15;
        }

        card.style.left = left + "px";
        card.style.top = top + "px";
      } else {
        // Mobile Bottom Sheet mode
        card.style.left = "";
        card.style.top = "";
        if (backdrop) backdrop.classList.add("visible");
      }

      document.getElementById("cardSymbolText").innerText = "NSE:" + symbol;
      document.getElementById("cardTvAccountBtn").href = "https://www.tradingview.com/chart/?symbol=NSE:" + symbol;

      card.classList.add("visible");
      renderActiveChart(symbol);

      if (window.innerWidth <= 768) {
        setTimeout(() => {
          if (mainChart && subChart) {
            const mc = document.getElementById("mainCandleChart");
            const sc = document.getElementById("subPaneRsiMfi");
            if (mc && sc) {
              mainChart.applyOptions({ width: mc.clientWidth, height: mc.clientHeight });
              subChart.applyOptions({ width: sc.clientWidth, height: sc.clientHeight });
              scheduleSmcUpdate();
            }
          }
        }, 120);
      }

      card.onmouseenter = () => {
        if (window.innerWidth > 768) {
          clearTimeout(leaveTimeout);
          clearTimeout(hoverTimeout);
        }
      };
      card.onmouseleave = () => {
        if (window.innerWidth > 768 && !isCardPinned) {
          leaveTimeout = setTimeout(() => hideCard(), 250);
        }
      };
    }

    // ── PINESCRIPT MATH & LIGHTWEIGHT CHARTS ENGINE ───────────

    function calcEMA(candles, period) {
      if (!candles || candles.length < period) return [];
      const k = 2 / (period + 1);
      const ema = [];
      let sum = 0;
      for (let i = 0; i < period; i++) {
        sum += candles[i].close;
      }
      let prev = sum / period;
      ema.push({ time: candles[period - 1].time, value: Math.round(prev * 100) / 100 });
      for (let i = period; i < candles.length; i++) {
        const val = candles[i].close * k + prev * (1 - k);
        prev = val;
        ema.push({ time: candles[i].time, value: Math.round(val * 100) / 100 });
      }
      return ema;
    }

    function calcRSI(candles, period = 14) {
      if (!candles || candles.length <= period) return [];
      const rsi = [];
      let gains = 0, losses = 0;
      for (let i = 1; i <= period; i++) {
        const diff = candles[i].close - candles[i - 1].close;
        if (diff >= 0) gains += diff; else losses -= diff;
      }
      let avgGain = gains / period;
      let avgLoss = losses / period;
      const calcVal = (ag, al) => {
        if (ag === 0 && al === 0) return 50;
        if (al === 0) return 100;
        const rs = ag / al;
        return 100 - (100 / (1 + rs));
      };
      rsi.push({ time: candles[period].time, value: Math.round(calcVal(avgGain, avgLoss) * 10) / 10 });

      for (let i = period + 1; i < candles.length; i++) {
        const diff = candles[i].close - candles[i - 1].close;
        avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
        avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
        rsi.push({ time: candles[i].time, value: Math.round(calcVal(avgGain, avgLoss) * 10) / 10 });
      }
      return rsi;
    }

    function calcSMA(series, period = 14) {
      if (!series || series.length < period) return [];
      const sma = [];
      for (let i = period - 1; i < series.length; i++) {
        let sum = 0;
        for (let j = 0; j < period; j++) {
          sum += series[i - j].value;
        }
        sma.push({ time: series[i].time, value: Math.round((sum / period) * 10) / 10 });
      }
      return sma;
    }

    function calcMFI(candles, period = 14) {
      if (!candles || candles.length <= period) return [];
      const mfi = [];
      const tp = candles.map(c => (c.high + c.low + c.close) / 3);
      const rmf = candles.map((c, i) => tp[i] * c.volume);

      for (let i = period; i < candles.length; i++) {
        let posFlow = 0;
        let negFlow = 0;
        for (let j = 0; j < period; j++) {
          const idx = i - j;
          if (tp[idx] > tp[idx - 1]) posFlow += rmf[idx];
          else if (tp[idx] < tp[idx - 1]) negFlow += rmf[idx];
        }
        const mfiVal = negFlow === 0 ? 100 : 100 - (100 / (1 + (posFlow / negFlow)));
        mfi.push({ time: candles[i].time, value: Math.round(mfiVal * 10) / 10 });
      }
      return mfi;
    }

    // ── PineScript 2: Smart Money Concepts (SMC) [LuxAlgo] 1-to-1 Port ──
    function detectSmartMoneyConcepts(candles) {
      if (!candles || candles.length < 8) {
        return { orderBlocks: [], structures: [], equalHighLows: [], trailingHigh: null, trailingLow: null };
      }

      const n = candles.length;

      // 1. LuxAlgo Volatility Measure: ATR(14)
      const atrPeriod = Math.min(14, n - 1);
      const tr = [];
      for (let i = 0; i < n; i++) {
        if (i === 0) {
          tr.push(candles[i].high - candles[i].low);
        } else {
          const hl = candles[i].high - candles[i].low;
          const hc = Math.abs(candles[i].high - candles[i - 1].close);
          const lc = Math.abs(candles[i].low - candles[i - 1].close);
          tr.push(Math.max(hl, hc, lc));
        }
      }
      let atr = tr.slice(0, atrPeriod).reduce((a, b) => a + b, 0) / atrPeriod;
      const atrValues = [atr];
      for (let i = atrPeriod; i < n; i++) {
        atr = (atr * (atrPeriod - 1) + tr[i]) / atrPeriod;
        atrValues.push(atr);
      }
      const currentAtr = atrValues[atrValues.length - 1] || 1;

      // 2. High Volatility Filtering -> parsedHighs, parsedLows
      const parsedHighs = [];
      const parsedLows = [];
      for (let i = 0; i < n; i++) {
        const barAtr = i >= atrPeriod ? atrValues[i - atrPeriod] : currentAtr;
        const isHighVol = (candles[i].high - candles[i].low) >= (2 * barAtr);
        parsedHighs.push(isHighVol ? candles[i].low : candles[i].high);
        parsedLows.push(isHighVol ? candles[i].high : candles[i].low);
      }

      // 3. Structure Engine implementing LuxAlgo leg(size) & breakout logic
      function runStructureEngine(size, isInternal) {
        let leg = 0;
        let prevLeg = 0;
        let trend = 0; // -1: BEARISH, 1: BULLISH

        let pivotHigh = { currentLevel: null, crossed: false, barIndex: null, time: null };
        let pivotLow = { currentLevel: null, crossed: false, barIndex: null, time: null };

        const detectedStructures = [];
        const activeOrderBlocks = [];

        for (let i = size; i < n; i++) {
          const candSizeHigh = candles[i - size].high;
          const candSizeLow = candles[i - size].low;

          let highestRecent = -Infinity;
          let lowestRecent = Infinity;
          for (let j = i - size + 1; j <= i; j++) {
            if (candles[j].high > highestRecent) highestRecent = candles[j].high;
            if (candles[j].low < lowestRecent) lowestRecent = candles[j].low;
          }

          const newLegHigh = candSizeHigh > highestRecent;
          const newLegLow = candSizeLow < lowestRecent;

          prevLeg = leg;
          if (newLegHigh) leg = 0; // BEARISH_LEG
          else if (newLegLow) leg = 1; // BULLISH_LEG

          const startOfBearishLeg = (prevLeg !== 0 && leg === 0);
          const startOfBullishLeg = (prevLeg !== 1 && leg === 1);

          if (startOfBearishLeg) {
            pivotHigh = {
              currentLevel: candles[i - size].high,
              crossed: false,
              barIndex: i - size,
              time: candles[i - size].time
            };
          }
          if (startOfBullishLeg) {
            pivotLow = {
              currentLevel: candles[i - size].low,
              crossed: false,
              barIndex: i - size,
              time: candles[i - size].time
            };
          }

          // Bullish Breakout (Crossover)
          if (pivotHigh.currentLevel !== null && !pivotHigh.crossed && candles[i].close > pivotHigh.currentLevel) {
            const tag = (trend === -1) ? "CHoCH" : "BOS";
            pivotHigh.crossed = true;
            trend = 1;

            detectedStructures.push({
              type: tag,
              bias: "BULLISH",
              isInternal: isInternal,
              price: pivotHigh.currentLevel,
              swingTime: pivotHigh.time,
              breakoutTime: candles[i].time,
              swingIndex: pivotHigh.barIndex,
              breakoutIndex: i
            });

            // Bullish OB: find min parsedLow between pivotHigh and breakout bar
            let minVal = Infinity;
            let minIdx = pivotHigh.barIndex;
            for (let k = pivotHigh.barIndex; k <= i; k++) {
              if (parsedLows[k] < minVal) {
                minVal = parsedLows[k];
                minIdx = k;
              }
            }
            activeOrderBlocks.unshift({
              barHigh: parsedHighs[minIdx],
              barLow: parsedLows[minIdx],
              time: candles[minIdx].time,
              barTime: candles[minIdx].time,
              bias: 1,
              index: minIdx
            });
          }

          // Bearish Breakout (Crossunder)
          if (pivotLow.currentLevel !== null && !pivotLow.crossed && candles[i].close < pivotLow.currentLevel) {
            const tag = (trend === 1) ? "CHoCH" : "BOS";
            pivotLow.crossed = true;
            trend = -1;

            detectedStructures.push({
              type: tag,
              bias: "BEARISH",
              isInternal: isInternal,
              price: pivotLow.currentLevel,
              swingTime: pivotLow.time,
              breakoutTime: candles[i].time,
              swingIndex: pivotLow.barIndex,
              breakoutIndex: i
            });

            // Bearish OB: find max parsedHigh between pivotLow and breakout bar
            let maxVal = -Infinity;
            let maxIdx = pivotLow.barIndex;
            for (let k = pivotLow.barIndex; k <= i; k++) {
              if (parsedHighs[k] > maxVal) {
                maxVal = parsedHighs[k];
                maxIdx = k;
              }
            }
            activeOrderBlocks.unshift({
              barHigh: parsedHighs[maxIdx],
              barLow: parsedLows[maxIdx],
              time: candles[maxIdx].time,
              barTime: candles[maxIdx].time,
              bias: -1,
              index: maxIdx
            });
          }

          // Mitigation: remove crossed OBs
          for (let m = activeOrderBlocks.length - 1; m >= 0; m--) {
            const ob = activeOrderBlocks[m];
            if (ob.index < i) {
              if (ob.bias === 1 && candles[i].low < ob.barLow) {
                activeOrderBlocks.splice(m, 1);
              } else if (ob.bias === -1 && candles[i].high > ob.barHigh) {
                activeOrderBlocks.splice(m, 1);
              }
            }
          }
        }

        return { detectedStructures: detectedStructures, activeOrderBlocks: activeOrderBlocks, trend: trend };
      }

      const internal = runStructureEngine(5, true);
      const swingSize = Math.max(8, Math.min(25, Math.floor(n / 4)));
      const swing = runStructureEngine(swingSize, false);

      // 4. Equal Highs / Lows (EQH / EQL)
      const equalHighLows = [];
      const eqThreshold = 0.15 * currentAtr;
      const recentHighs = [];
      const recentLows = [];
      const startLook = Math.max(0, n - 45);
      for (let i = startLook + 2; i < n - 1; i++) {
        if (candles[i].high > candles[i - 1].high && candles[i].high > candles[i + 1].high) {
          recentHighs.push({ index: i, high: candles[i].high, time: candles[i].time });
        }
        if (candles[i].low < candles[i - 1].low && candles[i].low < candles[i + 1].low) {
          recentLows.push({ index: i, low: candles[i].low, time: candles[i].time });
        }
      }
      for (let i = 1; i < recentHighs.length; i++) {
        const prev = recentHighs[i - 1];
        const curr = recentHighs[i];
        if (Math.abs(curr.high - prev.high) <= eqThreshold) {
          equalHighLows.push({ type: "EQH", price: (curr.high + prev.high) / 2, startTime: prev.time, endTime: curr.time });
        }
      }
      for (let i = 1; i < recentLows.length; i++) {
        const prev = recentLows[i - 1];
        const curr = recentLows[i];
        if (Math.abs(curr.low - prev.low) <= eqThreshold) {
          equalHighLows.push({ type: "EQL", price: (curr.low + prev.low) / 2, startTime: prev.time, endTime: curr.time });
        }
      }

      // 5. Strong / Weak High & Low
      let highestHigh = -Infinity;
      let highestTime = null;
      let lowestLow = Infinity;
      let lowestTime = null;

      const lookbackBars = Math.min(40, n);
      for (let i = n - lookbackBars; i < n; i++) {
        if (candles[i].high > highestHigh) {
          highestHigh = candles[i].high;
          highestTime = candles[i].time;
        }
        if (candles[i].low < lowestLow) {
          lowestLow = candles[i].low;
          lowestTime = candles[i].time;
        }
      }

      const trailingHigh = {
        price: highestHigh,
        time: highestTime,
        label: swing.trend === -1 ? "Strong High" : "Weak High"
      };
      const trailingLow = {
        price: lowestLow,
        time: lowestTime,
        label: swing.trend === 1 ? "Strong Low" : "Weak Low"
      };

      // De-duplicate & select top unmitigated Order Blocks
      const allOrderBlocks = [...internal.activeOrderBlocks, ...swing.activeOrderBlocks]
        .filter((v, idx, arr) => arr.findIndex(t => t.barTime === v.barTime && t.bias === v.bias) === idx)
        .slice(0, 3);

      const allStructures = [...swing.detectedStructures, ...internal.detectedStructures];

      return {
        orderBlocks: allOrderBlocks,
        structures: allStructures,
        equalHighLows: equalHighLows,
        trailingHigh: trailingHigh,
        trailingLow: trailingLow
      };
    }

    // ── GPU ZERO-LAG CANVAS RENDERER ──────────────────────────
    function scheduleSmcUpdate() {
      if (smcAnimFrame) return;
      smcAnimFrame = requestAnimationFrame(() => {
        smcAnimFrame = null;
        renderSmcCanvas();
      });
    }

    function renderSmcCanvas() {
      const canvas = document.getElementById("smcCanvas");
      if (!canvas || !mainChart || !candleSeries || !currentSmcData) return;

      const container = document.getElementById("mainCandleChart");
      const w = container.clientWidth || 780;
      const h = container.clientHeight || 350;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";

      const ctx = canvas.getContext("2d");
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Stop 68px before right edge so shapes NEVER interfere with right price axis
      const endX = w - 68;

      if (showChartIndicators) {
      // 1. Order Blocks (LuxAlgo Unmitigated Active OBs)
      if (currentSmcData.orderBlocks && currentSmcData.orderBlocks.length > 0) {
        currentSmcData.orderBlocks.forEach(ob => {
          const obTime = ob.time || ob.barTime;
          if (!obTime) return;
          let xCoord = null;
          try { xCoord = mainChart.timeScale().timeToCoordinate(obTime); } catch(_) {}
          const yTop = candleSeries.priceToCoordinate(ob.barHigh);
          const yBottom = candleSeries.priceToCoordinate(ob.barLow);

          if (yTop !== null && yBottom !== null) {
            const rectX = Math.max(0, xCoord !== null ? xCoord : 0);
            const rectW = Math.max(15, endX - rectX);
            const rectY = Math.min(yTop, yBottom);
            const rectH = Math.max(4, Math.abs(yBottom - yTop));

            if (ob.bias === 1) {
              // Bullish OB: Translucent blue fill (#3179f5) & crisp border
              ctx.fillStyle = "rgba(49, 121, 245, 0.22)";
              ctx.fillRect(rectX, rectY, rectW, rectH);
              ctx.strokeStyle = "rgba(49, 121, 245, 0.75)";
              ctx.lineWidth = 1;
              ctx.strokeRect(rectX, rectY, rectW, rectH);
            } else {
              // Bearish OB: Translucent red fill (#f77c80) & border
              ctx.fillStyle = "rgba(247, 124, 128, 0.22)";
              ctx.fillRect(rectX, rectY, rectW, rectH);
              ctx.strokeStyle = "rgba(242, 54, 69, 0.75)";
              ctx.lineWidth = 1;
              ctx.strokeRect(rectX, rectY, rectW, rectH);
            }
          }
        });
      }

      // 2. BOS & CHoCH (Structure Breakouts)
      if (currentSmcData.structures && currentSmcData.structures.length > 0) {
        currentSmcData.structures.slice(-3).forEach(ev => {
          const y = candleSeries.priceToCoordinate(ev.price);
          const xCoord = mainChart.timeScale().timeToCoordinate(ev.swingTime);
          if (y !== null) {
            const startX = Math.max(0, xCoord !== null ? xCoord : 0);
            const isBull = ev.bias === "BULLISH";
            const isChoch = ev.type === "CHoCH";

            const strokeColor = isBull
              ? (isChoch ? "#00e676" : "#089981")
              : (isChoch ? "#fb923c" : "#f23645");

            // Dashed horizontal line
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(endX, y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Label badge with clean background so it NEVER collides
            const labelX = startX + 16;
            const labelY = y - 4;
            const tagText = ev.type;
            const tagW = isChoch ? 44 : 32;

            ctx.fillStyle = isBull ? "rgba(8, 153, 129, 0.24)" : "rgba(242, 54, 69, 0.24)";
            ctx.fillRect(labelX - 3, labelY - 10, tagW, 13);

            ctx.fillStyle = strokeColor;
            ctx.font = "bold 9px 'JetBrains Mono', monospace";
            ctx.fillText(tagText, labelX, labelY);
          }
        });
      }

      // 3. Trailing Strong / Weak High (Exact LuxAlgo topLine 1:1 - Clean Solid Line, NO DOTS)
      if (currentSmcData.trailingHigh && currentSmcData.trailingHigh.price) {
        const th = currentSmcData.trailingHigh;
        const y = candleSeries.priceToCoordinate(th.price);
        const xCoord = mainChart.timeScale().timeToCoordinate(th.time);
        if (y !== null) {
          const startX = Math.max(0, xCoord !== null ? xCoord : 0);
          const lineColor = "#f23645"; // LuxAlgo RED

          // Clean solid horizontal line from the swing high bar (No dots)
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(startX, y);
          ctx.lineTo(endX, y);
          ctx.stroke();

          // Label above line (Zero dots!)
          const labelX = Math.max(startX + 12, Math.min(startX + 80, endX - 80));
          const labelY = y - 5;

          ctx.fillStyle = "rgba(242, 54, 69, 0.2)";
          ctx.fillRect(labelX - 3, labelY - 10, 72, 13);

          ctx.fillStyle = lineColor;
          ctx.font = "bold 9px 'JetBrains Mono', monospace";
          ctx.fillText(th.label, labelX, labelY);
        }
      }

      // 3b. Trailing Strong / Weak Low (LuxAlgo bottomLine)
      if (currentSmcData.trailingLow && currentSmcData.trailingLow.price) {
        const tl = currentSmcData.trailingLow;
        const y = candleSeries.priceToCoordinate(tl.price);
        const xCoord = mainChart.timeScale().timeToCoordinate(tl.time);
        if (y !== null) {
          const startX = Math.max(0, xCoord !== null ? xCoord : 0);
          const lineColor = "#089981"; // LuxAlgo GREEN

          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(startX, y);
          ctx.lineTo(endX, y);
          ctx.stroke();

          const labelX = Math.max(startX + 12, Math.min(startX + 80, endX - 80));
          const labelY = y + 11;

          ctx.fillStyle = "rgba(8, 153, 129, 0.2)";
          ctx.fillRect(labelX - 3, labelY - 10, 72, 13);

          ctx.fillStyle = lineColor;
          ctx.font = "bold 9px 'JetBrains Mono', monospace";
          ctx.fillText(tl.label, labelX, labelY);
        }
      }

      // 4. Equal Highs / Lows (EQH / EQL)
      if (currentSmcData.equalHighLows && currentSmcData.equalHighLows.length > 0) {
        currentSmcData.equalHighLows.slice(-2).forEach(eq => {
          const y = candleSeries.priceToCoordinate(eq.price);
          const xStart = mainChart.timeScale().timeToCoordinate(eq.startTime);
          const xEnd = mainChart.timeScale().timeToCoordinate(eq.endTime);
          if (y !== null && xStart !== null && xEnd !== null) {
            const isHigh = eq.type === "EQH";
            const color = isHigh ? "#f23645" : "#089981";

            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(xStart, y);
            ctx.lineTo(Math.min(endX, xEnd + 20), y);
            ctx.stroke();
            ctx.setLineDash([]);

            const midX = (xStart + xEnd) / 2;
            ctx.fillStyle = color;
            ctx.font = "bold 8px 'JetBrains Mono', monospace";
            ctx.fillText(eq.type, midX, isHigh ? y - 4 : y + 9);
          }
        });
      }
      } // end if (showChartIndicators)

      // 5. Chart Pattern Geometric Drawing (W, M, Cup & Handle, H&S, Triangles, Wedges, Channels, Boxes + Last 3 Box)
      if (currentPatternData) {
        const cp = currentPatternData.chartPattern && currentPatternData.chartPattern.primary;
        const candlesRef = currentPatternData.candles || [];
        const visRange = mainChart.timeScale().getVisibleLogicalRange();

        function mapPointXY(pt) {
          if (!pt || pt.price === undefined || pt.price === null) return null;
          const y = candleSeries.priceToCoordinate(pt.price);
          if (y === null) return null;
          let x = null;
          try { x = mainChart.timeScale().timeToCoordinate(pt.time); } catch (_) {}
          if (x === null && visRange && candlesRef.length > 0) {
            const cIdx = pt.idx !== undefined ? pt.idx : candlesRef.findIndex(c => c.time === pt.time);
            if (cIdx >= 0 && visRange.to > visRange.from) {
              x = ((cIdx - visRange.from) / (visRange.to - visRange.from)) * w;
            }
          }
          if (x === null || isNaN(x) || isNaN(y)) return null;
          return { x, y };
        }

        if (cp && cp.shapes && cp.shapes.length > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, endX, h);
          ctx.clip();

          let badgeAnchor = null;

          cp.shapes.forEach(shape => {
            const strokeCol = shape.color || "rgba(192, 132, 252, 0.9)";

            if (shape.type === "polyline" && shape.points && shape.points.length >= 2) {
              const pts = shape.points.map(mapPointXY).filter(Boolean);
              if (pts.length >= 2) {
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = shape.lineWidth || 2;
                ctx.setLineDash(shape.dashed ? [5, 4] : []);
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
                ctx.stroke();
                ctx.setLineDash([]);

                if (shape.dots) {
                  pts.forEach((p, idx) => {
                    if (idx === 0 || idx === pts.length - 1) return;
                    ctx.fillStyle = strokeCol;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                  });
                }
                if (!badgeAnchor) badgeAnchor = pts[Math.floor(pts.length / 2)];
              }
            } else if (shape.type === "cupCurve" && shape.rim1 && shape.trough && shape.rim2) {
              const r1 = mapPointXY(shape.rim1);
              const tr = mapPointXY(shape.trough);
              const r2 = mapPointXY(shape.rim2);
              if (r1 && tr && r2) {
                // Quadratic bezier control point so curve passes nicely near trough
                const ctrlX = tr.x;
                const ctrlY = tr.y * 2 - (r1.y + r2.y) / 2;
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 3]);
                ctx.beginPath();
                ctx.moveTo(r1.x, r1.y);
                ctx.quadraticCurveTo(ctrlX, ctrlY, r2.x, r2.y);
                ctx.stroke();
                ctx.setLineDash([]);

                // Handle downward/sideways channel line
                if (shape.handlePts && shape.handlePts.length >= 2) {
                  const hPts = shape.handlePts.map(mapPointXY).filter(Boolean);
                  if (hPts.length >= 2) {
                    ctx.strokeStyle = "#38bdf8";
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(hPts[0].x, hPts[0].y);
                    for (let k = 1; k < hPts.length; k++) ctx.lineTo(hPts[k].x, hPts[k].y);
                    ctx.stroke();
                  }
                }
                badgeAnchor = { x: tr.x, y: Math.min(r1.y, r2.y) - 6 };
              }
            } else if (shape.type === "channel" && shape.topStart && shape.topEnd && shape.botStart && shape.botEnd) {
              const t1 = mapPointXY(shape.topStart);
              const t2 = mapPointXY(shape.topEnd);
              const b1 = mapPointXY(shape.botStart);
              const b2 = mapPointXY(shape.botEnd);
              if (t1 && t2 && b1 && b2) {
                // Shaded pattern zone
                ctx.fillStyle = shape.fillColor || "rgba(168, 85, 247, 0.08)";
                ctx.beginPath();
                ctx.moveTo(t1.x, t1.y);
                ctx.lineTo(t2.x, t2.y);
                ctx.lineTo(b2.x, b2.y);
                ctx.lineTo(b1.x, b1.y);
                ctx.closePath();
                ctx.fill();

                // Top & bottom boundary lines
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 1.7;
                ctx.setLineDash([5, 3]);
                ctx.beginPath();
                ctx.moveTo(t1.x, t1.y);
                ctx.lineTo(t2.x, t2.y);
                ctx.moveTo(b1.x, b1.y);
                ctx.lineTo(b2.x, b2.y);
                ctx.stroke();
                ctx.setLineDash([]);

                badgeAnchor = { x: (t1.x + t2.x) / 2, y: Math.min(t1.y, t2.y) - 6 };
              }
            } else if (shape.type === "box") {
              const p1 = mapPointXY({ time: shape.startTime, idx: shape.startIdx, price: shape.high });
              const p2 = mapPointXY({ time: shape.endTime, idx: shape.endIdx, price: shape.low });
              if (p1 && p2) {
                const bx = Math.min(p1.x, p2.x);
                const bw = Math.max(12, Math.abs(p2.x - p1.x));
                const by = Math.min(p1.y, p2.y);
                const bh = Math.max(8, Math.abs(p2.y - p1.y));
                ctx.fillStyle = shape.fillColor || "rgba(168, 85, 247, 0.09)";
                ctx.fillRect(bx, by, bw, bh);
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 1.5;
                ctx.setLineDash([4, 3]);
                ctx.strokeRect(bx, by, bw, bh);
                ctx.setLineDash([]);
                badgeAnchor = { x: bx + bw / 2, y: by - 6 };
              }
            }
          });

          // Draw compact short neckline if present & pattern tag
          let drewPatternLabel = false;
          if (cp.level) {
            const yLvl = candleSeries.priceToCoordinate(cp.level);
            if (yLvl !== null && yLvl > 6 && yLvl < h - 8) {
              const shortEndX = endX - 6;
              const shortStartX = Math.max(20, shortEndX - 115);
              ctx.strokeStyle = "rgba(192, 132, 252, 0.72)";
              ctx.lineWidth = 1.2;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(shortStartX, yLvl);
              ctx.lineTo(shortEndX, yLvl);
              ctx.stroke();
              ctx.setLineDash([]);

              const lbl = cp.name + (cp.levelLabel ? " " + cp.levelLabel : "");
              const lblW = Math.min(205, lbl.length * 5.8 + 10);
              const lblX = Math.max(8, shortStartX - lblW - 6);
              const lblY = Math.max(15, yLvl > 20 ? yLvl + 3 : yLvl + 13);
              ctx.fillStyle = "rgba(168, 85, 247, 0.24)";
              ctx.fillRect(lblX - 4, lblY - 10, lblW, 13);
              ctx.fillStyle = "#d8b4fe";
              ctx.font = "bold 9px 'JetBrains Mono', monospace";
              ctx.fillText(lbl, lblX, lblY);
              drewPatternLabel = true;
            }
          }
          if (!drewPatternLabel && badgeAnchor) {
            const lbl = cp.name + (cp.levelLabel ? " " + cp.levelLabel : "");
            const lblW = Math.min(205, lbl.length * 5.8 + 10);
            const lblX = Math.max(8, Math.min(endX - lblW - 8, badgeAnchor.x - lblW / 2));
            const lblY = Math.max(15, Math.min(h - 14, badgeAnchor.y));
            ctx.fillStyle = "rgba(168, 85, 247, 0.24)";
            ctx.fillRect(lblX - 4, lblY - 10, lblW, 13);
            ctx.fillStyle = "#d8b4fe";
            ctx.font = "bold 9px 'JetBrains Mono', monospace";
            ctx.fillText(lbl, lblX, lblY);
          }

          // Light, non-intrusive Pattern Target (TP) & Stop Loss (SL) guide lines
          const drawLightLevel = (priceVal, tagPrefix, lineCol, textCol, bgCol, isTarget) => {
            if (!priceVal || isNaN(priceVal)) return;
            const yPos = candleSeries.priceToCoordinate(priceVal);
            if (yPos === null || isNaN(yPos)) return;
            const lblText = tagPrefix + " ₹" + priceVal;
            const textW = lblText.length * 5.3 + 8;
            ctx.font = "600 8.5px 'JetBrains Mono', monospace";

            if (yPos > 8 && yPos < h - 8) {
              const x0 = Math.max(20, endX - 165);
              ctx.strokeStyle = lineCol;
              ctx.lineWidth = 1;
              ctx.setLineDash([3, 4]);
              ctx.beginPath();
              ctx.moveTo(x0, yPos);
              ctx.lineTo(endX - 4, yPos);
              ctx.stroke();
              ctx.setLineDash([]);

              const tx = Math.max(8, x0 - textW - 4);
              const ty = yPos > 16 ? yPos + 3 : yPos + 10;
              ctx.fillStyle = bgCol;
              ctx.fillRect(tx - 3, ty - 8, textW, 11);
              ctx.fillStyle = textCol;
              ctx.fillText(lblText, tx, ty);
            } else {
              // Off current Y-scale: show a subtle pinned hint near top or bottom edge left of "Last 3"
              const atTop = yPos <= 8;
              const edgeY = atTop ? (isTarget ? 28 : 42) : (isTarget ? h - 10 : h - 24);
              const arrow = atTop ? "▲ " : "▼ ";
              const edgeLbl = arrow + lblText;
              const edgeW = edgeLbl.length * 5.3 + 10;
              const edgeX = Math.max(8, endX - edgeW - 10);
              ctx.fillStyle = "rgba(9, 13, 26, 0.86)";
              ctx.fillRect(edgeX - 4, edgeY - 9, edgeW, 12);
              ctx.strokeStyle = bgCol;
              ctx.lineWidth = 0.9;
              ctx.strokeRect(edgeX - 4, edgeY - 9, edgeW, 12);
              ctx.fillStyle = textCol;
              ctx.fillText(edgeLbl, edgeX, edgeY);
            }
          };

          if (cp.target) {
            drawLightLevel(cp.target, "TP", "rgba(52, 211, 153, 0.34)", "rgba(52, 211, 153, 0.72)", "rgba(16, 185, 129, 0.10)", true);
          }
          if (cp.sl) {
            drawLightLevel(cp.sl, "SL", "rgba(248, 113, 113, 0.32)", "rgba(248, 113, 113, 0.70)", "rgba(239, 68, 68, 0.10)", false);
          }

          ctx.restore();
        }

        // Highlight Last 3 Candles window
        const l3 = currentPatternData.last3Candles;
        if (l3 && l3.length === 3 && currentPatternData.last3Window) {
          const win = currentPatternData.last3Window;
          let x1 = null, x2 = null;
          try {
            x1 = mainChart.timeScale().timeToCoordinate(win.startTime);
            x2 = mainChart.timeScale().timeToCoordinate(win.endTime);
          } catch (_) {}
          const yHi = candleSeries.priceToCoordinate(win.high);
          const yLo = candleSeries.priceToCoordinate(win.low);
          if (x1 !== null && x2 !== null && yHi !== null && yLo !== null) {
            const bx = Math.max(0, Math.min(x1, x2) - 10);
            const bw = Math.min(endX - bx, Math.abs(x2 - x1) + 20);
            const by = Math.max(4, Math.min(yHi, yLo) - 6);
            const bh = Math.max(16, Math.abs(yLo - yHi) + 12);
            if (bw > 10 && bx < endX) {
              ctx.fillStyle = "rgba(250, 204, 21, 0.06)";
              ctx.fillRect(bx, by, bw, bh);
              ctx.strokeStyle = "rgba(250, 204, 21, 0.7)";
              ctx.lineWidth = 1.1;
              ctx.setLineDash([3, 3]);
              ctx.strokeRect(bx, by, bw, bh);
              ctx.setLineDash([]);
              ctx.fillStyle = "#fde047";
              ctx.font = "bold 8px 'JetBrains Mono', monospace";
              ctx.fillText("Last 3", bx + 2, by > 14 ? by - 3 : by + bh + 9);
            }
          }
        }
      }
      ctx.restore();
    }

    function initChartsOnce() {
      if (mainChart) return;

      window.addEventListener("resize", () => {
        if (mainChart && subChart) {
          const mc = document.getElementById("mainCandleChart");
          const sc = document.getElementById("subPaneRsiMfi");
          if (mc && sc) {
            mainChart.applyOptions({ width: mc.clientWidth, height: mc.clientHeight });
            subChart.applyOptions({ width: sc.clientWidth, height: sc.clientHeight });
            scheduleSmcUpdate();
          }
        }
      });

      const isDark = document.body.getAttribute("data-theme") !== "light";
      const chartBg = isDark ? "#131722" : "#ffffff";
      const rsiBg = isDark ? "#090d1a" : "#f1f5f9";
      const gridColor = isDark ? "#1e222d" : "#f1f5f9";
      const textColor = isDark ? "#8da2c0" : "#64748b";

      const commonOptions = {
        autoSize: true,
        layout: { background: { color: chartBg }, textColor },
        grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } },
        crosshair: { mode: 1 },
        timeScale: {
          borderColor: gridColor,
          timeVisible: true,
          rightOffset: 6, // 6 bars of clear breathing space before price scale
          barSpacing: 20,
          minBarSpacing: 6
        }
      };

      // 1. Main Candlestick Chart (70% height)
      const mainContainer = document.getElementById("mainCandleChart");
      mainChart = LightweightCharts.createChart(mainContainer, {
        ...commonOptions,
        rightPriceScale: {
          borderColor: gridColor,
          minimumWidth: 68,
          scaleMargins: {
            top: 0.08,
            bottom: 0.28 // Keeps candles well above bottom 28% so volume NEVER mixes!
          }
        }
      });

      // Candlestick Series
      candleSeries = mainChart.addCandlestickSeries({
        upColor: '#089981',
        downColor: '#f23645',
        borderVisible: true,
        borderUpColor: '#089981',
        borderDownColor: '#f23645',
        wickUpColor: '#089981',
        wickDownColor: '#f23645'
      });

      // Volume Series (Confined strictly to bottom 16%)
      volumeSeries = mainChart.addHistogramSeries({
        priceScaleId: 'volume_scale',
        priceFormat: { type: 'volume' }
      });

      mainChart.priceScale('volume_scale').applyOptions({
        scaleMargins: {
          top: 0.84,
          bottom: 0
        },
        visible: false
      });

      // PineScript 1: THIN EMA 9 & EMA 21 (lineWidth: 1, cleanly hidden from right price scale)
      ema9Series  = mainChart.addLineSeries({
        color: '#2962ff',
        lineWidth: 1,
        title: '',
        lastValueVisible: false,
        priceLineVisible: false
      });
      ema21Series = mainChart.addLineSeries({
        color: '#ff9800',
        lineWidth: 1,
        title: '',
        lastValueVisible: false,
        priceLineVisible: false
      });

      // 2. Subpane: RSI 14, RSI MA 14 & MFI 14 (30% height)
      const subContainer = document.getElementById("subPaneRsiMfi");
      subChart = LightweightCharts.createChart(subContainer, {
        ...commonOptions,
        layout: { background: { color: rsiBg }, textColor },
        rightPriceScale: {
          borderColor: gridColor,
          minimumWidth: 68,
          scaleMargins: { top: 0.1, bottom: 0.1 }
        }
      });

      
      // Anchor series to guarantee subChart has the EXACT same 100% time scale and bar count as mainChart
      subTimeAnchorSeries = subChart.addLineSeries({
        color: 'transparent',
        lineWidth: 0,
        lastValueVisible: false,
        priceLineVisible: false,
        crosshairMarkerVisible: false,
        autoscaleInfoProvider: () => null
      });
      rsiSeries   = subChart.addLineSeries({ color: '#b39ddb', lineWidth: 1.2, title: '', lastValueVisible: true, priceLineVisible: false });
      rsiMaSeries = subChart.addLineSeries({ color: '#ffd600', lineWidth: 1,   title: '', lastValueVisible: true, priceLineVisible: false });
      mfiSeries   = subChart.addLineSeries({ color: '#00e676', lineWidth: 1.2, title: '', lastValueVisible: true, priceLineVisible: false });

      // Reference lines for RSI / MFI: Includes 0 Baseline, 70, 50, 30
      const rsiBands = subChart.addLineSeries({ color: 'transparent', lineWidth: 0, lastValueVisible: false, priceLineVisible: false });
      rsiBands.createPriceLine({ price: 0,  color: 'rgba(148, 163, 184, 0.65)', lineWidth: 1.5, lineStyle: 0, title: '0' });
      rsiBands.createPriceLine({ price: 70, color: 'rgba(148, 163, 184, 0.45)', lineWidth: 1, lineStyle: 2, title: '70' });
      rsiBands.createPriceLine({ price: 50, color: 'rgba(148, 163, 184, 0.25)', lineWidth: 1, lineStyle: 3, title: '50' });
      rsiBands.createPriceLine({ price: 30, color: 'rgba(148, 163, 184, 0.45)', lineWidth: 1, lineStyle: 2, title: '30' });

      // Synchronize time scales and 60fps canvas updates
      mainChart.timeScale().subscribeVisibleLogicalRangeChange(range => {
        scheduleSmcUpdate();
        if (isSyncingRange || !range || range.from === null || range.to === null) return;
        isSyncingRange = true;
        try {
          subChart.timeScale().setVisibleLogicalRange(range);
        } catch (_) {}
        isSyncingRange = false;
      });

      subChart.timeScale().subscribeVisibleLogicalRangeChange(range => {
        if (isSyncingRange || !range || range.from === null || range.to === null) return;
        isSyncingRange = true;
        try {
          mainChart.timeScale().setVisibleLogicalRange(range);
        } catch (_) {}
        isSyncingRange = false;
      });

      // Crosshair OHLC & EMA live readout (Lightweight Charts v4 seriesData API)
      const getSeriesScalar = (entry) => (entry && typeof entry === "object" ? entry.value : entry);
      mainChart.subscribeCrosshairMove(param => {
        if (!param || !param.time || !param.seriesData) return;
        const ohlc = param.seriesData.get(candleSeries);
        const e9 = getSeriesScalar(param.seriesData.get(ema9Series));
        const e21 = getSeriesScalar(param.seriesData.get(ema21Series));
        if (ohlc) {
          document.getElementById("cardOhlcDisplay").innerText = \`O: \${ohlc.open} H: \${ohlc.high} L: \${ohlc.low} C: \${ohlc.close}\`;
        }
        if (typeof e9 === "number" && Number.isFinite(e9)) {
          document.getElementById("ema9Legend").innerHTML = \`<span class="legend-dot" style="background:#2962ff;"></span>EMA 9: \${e9.toFixed(1)}\`;
        }
        if (typeof e21 === "number" && Number.isFinite(e21)) {
          document.getElementById("ema21Legend").innerHTML = \`<span class="legend-dot" style="background:#ff9800;"></span>EMA 21: \${e21.toFixed(1)}\`;
        }
      });

      // Subpane Crosshair RSI / MFI live readout
      subChart.subscribeCrosshairMove(param => {
        if (!param || !param.time || !param.seriesData) return;
        const rVal = getSeriesScalar(param.seriesData.get(rsiSeries));
        const rmaVal = getSeriesScalar(param.seriesData.get(rsiMaSeries));
        const mVal = getSeriesScalar(param.seriesData.get(mfiSeries));
        if (typeof rVal === "number" || typeof mVal === "number") {
          document.getElementById("subpaneReadout").innerHTML = \`
            <span style="color:#b39ddb;">RSI: \${typeof rVal === "number" && Number.isFinite(rVal) ? rVal.toFixed(1) : '--'}</span>
            <span style="color:#ffd600;">MA: \${typeof rmaVal === "number" && Number.isFinite(rmaVal) ? rmaVal.toFixed(1) : '--'}</span>
            <span style="color:#00e676;">MFI: \${typeof mVal === "number" && Number.isFinite(mVal) ? mVal.toFixed(1) : '--'}</span>
          \`;
        }
      });
    }

    
    // ── Auto Chart Capture & Next-Tab Patternlytics Integration ───────────
        // ── Auto Chart Capture & Next-Tab Patternlytics Integration ───────────
        // ── Auto Chart Capture & Next-Tab Patternlytics Integration ───────────
    function analyzeStockAuto(symbol) {
      if (!symbol) return;

      const activeScanEl = document.getElementById("activeScanName");
      const filterName = activeScanEl ? activeScanEl.innerText : "Confluence";

      const isOnline = window.location.protocol === "https:" || window.location.hostname.includes("github.io");
      const savedUrl = localStorage.getItem("conflux_patternlytics_url");
      let baseUrl = isOnline ? "https://karthi8749.github.io/patternlytics" : "http://localhost:3000";
      if (savedUrl && savedUrl.trim()) {
        baseUrl = savedUrl.trim().endsWith("/") ? savedUrl.trim().slice(0, -1) : savedUrl.trim();
      }
      const targetUrl = baseUrl + "/?symbol=" + encodeURIComponent(symbol) + "&filter=" + encodeURIComponent(filterName);

      // Open new tab IMMEDIATELY on user click (prevents Chrome popup blocker & about:blank hang)
      const pWin = window.open(targetUrl, "_blank");

      showToast("📸 Auto-capturing " + symbol + " chart for Patternlytics...");

      // Render chart to ensure fresh data
      currentHoverSymbol = symbol;
      renderPineScriptChart(symbol);

      setTimeout(() => {
        try {
          if (!mainChart || !subChart || !pWin) return;

          const mainCanvas = mainChart.takeScreenshot();
          const subCanvas = subChart.takeScreenshot();
          const smcCanvas = document.getElementById("smcCanvas");

          const width = Math.max(mainCanvas.width, subCanvas.width);
          const height = mainCanvas.height + subCanvas.height;

          const combined = document.createElement("canvas");
          combined.width = width;
          combined.height = height;
          const ctx = combined.getContext("2d");

          // Background
          ctx.fillStyle = "#070b14";
          ctx.fillRect(0, 0, width, height);

          // Draw Main Candlestick Chart
          ctx.drawImage(mainCanvas, 0, 0);

          // Draw SMC Overlays (Order Blocks & BOS) if visible
          if (smcCanvas && smcCanvas.width > 0 && smcCanvas.height > 0) {
            ctx.drawImage(smcCanvas, 0, 0, mainCanvas.width, mainCanvas.height);
          }

          // Draw RSI / MFI Subchart below
          ctx.drawImage(subCanvas, 0, mainCanvas.height);

          const imageBase64 = combined.toDataURL("image/png");

          const payload = {
            type: "INJECT_CONFLUX_CHART",
            symbol: symbol,
            filter: filterName,
            imageBase64: imageBase64,
            timestamp: Date.now()
          };

          // Save to shared localStorage (instant across GitHub Pages on mobile & desktop!)
          try {
            localStorage.setItem("conflux_active_chart", JSON.stringify(payload));
          } catch (_) {}

          // Transmit payload repeatedly during initial handshake
          let count = 0;
          const interval = setInterval(() => {
            count++;
            try {
              pWin.postMessage(payload, "*");
            } catch (_) {}
            if (count > 25 || pWin.closed) clearInterval(interval);
          }, 150);

          const onReady = (e) => {
            if (e.data && e.data.type === "PATTERNLYTICS_READY") {
              try { pWin.postMessage(payload, "*"); } catch(_) {}
              clearInterval(interval);
              window.removeEventListener("message", onReady);
            }
          };
          window.addEventListener("message", onReady);

          showToast("🚀 " + symbol + " chart sent to Patternlytics!");
        } catch (err) {
          console.error("Auto capture error:", err);
        }
      }, 120);
    }

    function openPatternlyticsFallback(symbol) {
      const isOnline = window.location.protocol === "https:" || window.location.hostname.includes("github.io");
      const savedUrl = localStorage.getItem("conflux_patternlytics_url");
      let baseUrl = isOnline ? "https://karthi8749.github.io/patternlytics" : "http://localhost:3000";
      if (savedUrl && savedUrl.trim()) {
        baseUrl = savedUrl.trim().endsWith("/") ? savedUrl.trim().slice(0, -1) : savedUrl.trim();
      }
      const targetUrl = baseUrl + "/?symbol=" + encodeURIComponent(symbol);
      window.open(targetUrl, "_blank");
    }

    async function renderPineScriptChart(symbol) {
      if (!externalDataLoaded && (!candleStore[symbol] || candleStore[symbol].length === 0)) {
        await ensureExternalDataLoaded();
      }
      initChartsOnce();

      // Retrieve real historical candles (no synthetic fallback)
      const candles = getCandlesForSymbol(symbol);

      if (candles.length === 0) {
        document.getElementById("cardOhlcDisplay").innerText = "No Historical Candles Available";
        document.getElementById("ema9Legend").innerHTML = '<span class="legend-dot" style="background:#2962ff;"></span>EMA 9: --';
        document.getElementById("ema21Legend").innerHTML = '<span class="legend-dot" style="background:#ff9800;"></span>EMA 21: --';
        document.getElementById("subpaneReadout").innerHTML = '<span style="color:var(--text-muted);">No candle data</span>';
        if (subTimeAnchorSeries) subTimeAnchorSeries.setData([]);
        candleSeries.setData([]);
        volumeSeries.setData([]);
        ema9Series.setData([]);
        ema21Series.setData([]);
        rsiSeries.setData([]);
        rsiMaSeries.setData([]);
        mfiSeries.setData([]);
        currentSmcData = { orderBlocks: [], structures: [], equalHighLows: [], trailingHigh: null, trailingLow: null };
        currentPatternData = null;
        renderPatternStrip(symbol, null);
        updatePositionCalcDisplay(symbol, null);
        scheduleSmcUpdate();
        return;
      }

      // Update OHLC display with latest candle
      const latest = candles[candles.length - 1];
      document.getElementById("cardOhlcDisplay").innerText = \`O: \${latest.open} H: \${latest.high} L: \${latest.low} C: \${latest.close}\`;

      
      // 0. Synchronize subChart time scale with exact candle timestamps
      if (subTimeAnchorSeries) {
        subTimeAnchorSeries.setData(candles.map(c => ({ time: c.time, value: 50 })));
      }
      // 1. Candlestick Data
      candleSeries.setData(candles.map(c => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close
      })));

      // 2. Isolated Volume Data (Strictly bottom 16%)
      volumeSeries.setData(candles.map(c => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(8, 153, 129, 0.4)' : 'rgba(242, 54, 69, 0.4)'
      })));

      // 3. PineScript 1: THIN EMA 9 & EMA 21
      const ema9Data = calcEMA(candles, 9);
      ema9Series.setData(ema9Data);

      const ema21Data = calcEMA(candles, 21);
      ema21Series.setData(ema21Data);

      // Initial EMA legend text
      if (ema9Data.length) {
        document.getElementById("ema9Legend").innerHTML = \`<span class="legend-dot" style="background:#2962ff;"></span>EMA 9: \${ema9Data[ema9Data.length - 1].value}\`;
      }
      if (ema21Data.length) {
        document.getElementById("ema21Legend").innerHTML = \`<span class="legend-dot" style="background:#ff9800;"></span>EMA 21: \${ema21Data[ema21Data.length - 1].value}\`;
      }

      // 4. PineScript 1: RSI 14, RSI MA 14 & MFI 14
      const rsiData = calcRSI(candles, 14);
      rsiSeries.setData(rsiData);

      const rsiMaData = calcSMA(rsiData, 14);
      rsiMaSeries.setData(rsiMaData);

      const mfiData = calcMFI(candles, 14);
      mfiSeries.setData(mfiData);

      // Subpane live readout
      const lastRsi = rsiData.length ? rsiData[rsiData.length - 1].value : '--';
      const lastRsiMa = rsiMaData.length ? rsiMaData[rsiMaData.length - 1].value : '--';
      const lastMfi = mfiData.length ? mfiData[mfiData.length - 1].value : '--';
      document.getElementById("subpaneReadout").innerHTML = \`
        <span style="color:#b39ddb;">RSI: \${lastRsi}</span>
        <span style="color:#ffd600;">MA: \${lastRsiMa}</span>
        <span style="color:#00e676;">MFI: \${lastMfi}</span>
      \`;

      // 5. PineScript 2: LuxAlgo SMC (Order Block & BOS)
      currentSmcData = detectSmartMoneyConcepts(candles);

      // 5b. Last 3 Candles & Classical Chart Pattern Analysis
      currentPatternData = getPatternsForSymbol(symbol);
      renderPatternStrip(symbol, currentPatternData);
      updatePositionCalcDisplay(symbol, currentPatternData);
      applyIndicatorsVisibility();

      // 6. AUTO-FRAME TO SHOW FULL PATTERN + LAST 48 BARS WITH 5.5 BARS RIGHT PADDING
      const totalCandles = candles.length;
      if (totalCandles > 0) {
        let startBar = Math.max(0, totalCandles - 48);
        const cpPrimary = currentPatternData && currentPatternData.chartPattern && currentPatternData.chartPattern.primary;
        if (cpPrimary && typeof cpPrimary.minIdx === "number") {
          const earliestAllowed = Math.max(0, totalCandles - 95);
          startBar = Math.max(earliestAllowed, Math.min(startBar, cpPrimary.minIdx - 3));
        }
        const range = { from: startBar - 0.5, to: totalCandles + 5.5 };
        
        try {
          mainChart.timeScale().setVisibleLogicalRange(range);
          subChart.timeScale().setVisibleLogicalRange(range);
        } catch (_) {}

        requestAnimationFrame(() => {
          try {
            mainChart.timeScale().setVisibleLogicalRange(range);
            subChart.timeScale().setVisibleLogicalRange(range);
          } catch (_) {}
          scheduleSmcUpdate();
        });
      }
    }

    // ── Header Quick List Badges & Active State ──────────────
    function updateHeaderQuickLists() {
      const favBtn = document.getElementById("hdrFavBtn");
      const watchBtn = document.getElementById("hdrWatchBtn");
      const sigBtn = document.getElementById("hdrSignalsBtn");
      const aplusBtn = document.getElementById("hdrAplusBtn");
      const favCountEl = document.getElementById("hdrFavCount");
      const watchCountEl = document.getElementById("hdrWatchCount");
      const sigCountEl = document.getElementById("hdrSignalCount");

      const sigList = (signalTrackerData && Array.isArray(signalTrackerData.signals)) ? signalTrackerData.signals : [];
      const uniqueSigKeys = new Set(sigList.map(sig => (sig.scanDate || "") + "__" + (sig.symbol || "").toUpperCase()));
      const totalSigCount = uniqueSigKeys.size;
      if (favCountEl) favCountEl.innerText = String(favourites.length);
      if (watchCountEl) watchCountEl.innerText = String(watchlist.length);
      if (sigCountEl) sigCountEl.innerText = String(totalSigCount);
      if (favBtn) favBtn.classList.toggle("active", activeMode === "favourites");
      if (watchBtn) watchBtn.classList.toggle("active", activeMode === "watchlist");
      if (sigBtn) sigBtn.classList.toggle("active", activeMode === "signals");
      if (aplusBtn) aplusBtn.classList.toggle("active", onlyAplusFilter);
    }

    function renderMarketMoodPill() {
      const box = document.getElementById("niftyMoodContainer");
      if (!box) return;
      const mc = liveMarketContext;
      const list = (mc && Array.isArray(mc.indices) && mc.indices.length)
        ? mc.indices
        : ((mc && mc.close) ? [mc] : []);
      if (list.length === 0) {
        box.replaceChildren();
        return;
      }

      const itemsHtml = list.map(idx => {
        const cls = idx.mood === "BULLISH" ? "bull" : (idx.mood === "BEARISH" ? "bear" : "choppy");
        const trendWord = idx.mood === "BULLISH" ? "Uptrend" : (idx.mood === "BEARISH" ? "Risk-Off" : "Mixed");
        const sign = idx.changePct > 0 ? "+" : "";
        const chgStr = (idx.changePct != null && !isNaN(idx.changePct)) ? (" (" + sign + Number(idx.changePct).toFixed(2) + "%)") : "";
        const emaTxt = (idx.ema20 && idx.ema50) ? (" • 20E:" + Math.round(idx.ema20) + " / 50E:" + Math.round(idx.ema50)) : "";
        const tip = (idx.advice || idx.symbol) + emaTxt + (idx.date ? " (" + idx.date + ")" : "");
        return '<span class="market-idx-item ' + cls + '" title="' + tip.replace(/"/g, "&quot;") + '" onclick="showToast(this.title)">' +
          '<span class="market-idx-dot"></span>' +
          '<span class="market-idx-name">' + idx.symbol + '</span>' +
          '<span class="market-idx-val">' + formatInrNum(idx.close) + chgStr + '</span>' +
          '<span class="market-idx-trend">' + trendWord + '</span>' +
        '</span>';
      }).join("");

      box.innerHTML = '<div class="market-indices-strip">' + itemsHtml + '</div>';
    }

    function computeSetupScore(symbol, rowObj) {
      const sym = (symbol || "").toUpperCase();
      const cacheKey = sym + "__" + (rowObj && rowObj.delivery ? rowObj.delivery : "-");
      if (setupScoreCache[cacheKey]) return setupScoreCache[cacheKey];

      const candles = getCandlesForSymbol(sym);
      const pd = getPatternsForSymbol(sym);
      if (!candles || candles.length < 22) {
        return { score: 45, grade: "WEAK", warnings: [], breakdown: "Insufficient candles" };
      }

      const last = candles[candles.length - 1];
      const c = last.close || 0;
      const ema9Arr = calcEMA(candles, 9);
      const ema21Arr = calcEMA(candles, 21);
      const rsiArr = calcRSI(candles, 14);
      const mfiArr = calcMFI(candles, 14);
      const e9 = ema9Arr.length ? ema9Arr[ema9Arr.length - 1].value : c;
      const e21 = ema21Arr.length ? ema21Arr[ema21Arr.length - 1].value : c;
      const rsi = rsiArr.length ? rsiArr[rsiArr.length - 1].value : 50;
      const mfi = mfiArr.length ? mfiArr[mfiArr.length - 1].value : 50;

      const warnings = [];
      const parts = [];
      let score = 0;

      // 1. Trend Alignment (25)
      if (c > e21 && e9 > e21) {
        score += 25;
        parts.push("Trend +25");
      } else if (c > e21) {
        score += 14;
        parts.push("Above21 +14");
      } else if (c > e9) {
        score += 6;
        parts.push("Bounce +6");
      } else {
        parts.push("Trend +0");
        warnings.push("⚠️ Below EMA21");
      }

      // 2. Institutional Delivery % (20)
      const deliv = parseNumeric(rowObj && rowObj.delivery ? rowObj.delivery : 0);
      if (deliv >= 55) { score += 20; parts.push("Deliv +20"); }
      else if (deliv >= 45) { score += 15; parts.push("Deliv +15"); }
      else if (deliv >= 35) { score += 8; parts.push("Deliv +8"); }
      else { score += 2; parts.push("Deliv +2"); }

      // 3. Pullback Proximity / Anti-Chasing (20)
      const dist21 = e21 > 0 ? ((c - e21) / e21) * 100 : 0;
      const prev3Close = candles.length >= 4 ? candles[candles.length - 4].close : c;
      const gain3d = prev3Close > 0 ? ((c - prev3Close) / prev3Close) * 100 : 0;
      if (dist21 >= -1.5 && dist21 <= 4.0 && gain3d <= 7.0) {
        score += 20;
        parts.push("Pullback +20");
      } else if (dist21 > 4.0 && dist21 <= 7.0 && gain3d <= 8.0) {
        score += 10;
        parts.push("MidDist +10");
      } else if (dist21 > 7.5 || gain3d > 7.5) {
        parts.push("Extended +0");
        warnings.push("⚠️ Extended +" + Math.max(dist21, gain3d).toFixed(1) + "%");
      } else {
        score += 5;
        parts.push("Deep +5");
      }

      // 4. Momentum Sweet Spot (15)
      if (rsi >= 48 && rsi <= 70 && mfi >= 50) {
        score += 15;
        parts.push("Mom +15");
      } else if (rsi >= 44 && rsi <= 74) {
        score += 9;
        parts.push("Mom +9");
      } else if (rsi >= 78) {
        parts.push("OB +0");
        warnings.push("⚠️ RSI Overbought (" + rsi.toFixed(0) + ")");
      } else {
        score += 4;
        parts.push("Mom +4");
      }

      // 5. Pattern & Historical Scanner Edge (20)
      const cp = pd && pd.chartPattern && pd.chartPattern.primary;
      const conf = confluenceMap[sym];
      const patPts = ((cp && cp.bias === "bullish") || (conf && conf.count >= 2)) ? 10 : 4;
      score += patPts;

      let bestWr = null, maxCompleted = 0;
      const scanNamesForSym = (conf && conf.scans) ? conf.scans : (rowObj && rowObj.matchedFilters ? rowObj.matchedFilters : []);
      const reportScanners = (signalTrackerData && signalTrackerData.scannerReport && signalTrackerData.scannerReport.scanners) || [];
      scanNamesForSym.forEach(sn => {
        const rep = reportScanners.find(r => r.scanName === sn);
        if (rep && rep.d5 && rep.d5.completed >= 2 && typeof rep.d5.winRate === "number") {
          maxCompleted = Math.max(maxCompleted, rep.d5.completed);
          if (bestWr === null || rep.d5.winRate > bestWr) bestWr = rep.d5.winRate;
        }
      });
      let edgePts = 5;
      if (bestWr !== null) {
        if (bestWr >= 55) edgePts = 10;
        else if (bestWr >= 42) edgePts = 6;
        else if (bestWr < 25 && maxCompleted >= 5) {
          edgePts = 0;
          warnings.push("⚠️ Low 5D WR (" + bestWr.toFixed(0) + "%)");
        } else edgePts = 3;
      }
      score += edgePts;
      parts.push("Edge +" + (patPts + edgePts));

      const finalScore = Math.max(0, Math.min(100, Math.round(score)));
      const grade = finalScore >= 75 ? "A+" : (finalScore >= 58 ? "B" : "LOW");
      const out = {
        score: finalScore,
        grade,
        warnings,
        breakdown: "Score " + finalScore + "/100: " + parts.join(" | ") + " | RSI " + rsi.toFixed(0) + " | MFI " + mfi.toFixed(0)
      };
      setupScoreCache[cacheKey] = out;
      return out;
    }

    function toggleAplusFilter() {
      if (activeMode === "signals") {
        activeMode = "confluence";
      }
      onlyAplusFilter = !onlyAplusFilter;
      renderSidebar();
      renderContent();
      showToast(onlyAplusFilter ? "🔥 Showing ONLY A+ High-Probability Setups (Score >= 75)" : "Showing all stocks in view");
    }

    function onRiskSettingsChange() {
      const capEl = document.getElementById("riskCapInput");
      const pctEl = document.getElementById("riskPctInput");
      if (capEl) riskCapital = Math.max(1000, parseFloat(capEl.value) || 100000);
      if (pctEl) riskPct = Math.max(0.25, Math.min(10, parseFloat(pctEl.value) || 1));
      try {
        localStorage.setItem("conflux_risk_capital", String(riskCapital));
        localStorage.setItem("conflux_risk_pct", String(riskPct));
      } catch (_) {}
      if (currentHoverSymbol) updatePositionCalcDisplay(currentHoverSymbol, currentPatternData);
    }

    function updatePositionCalcDisplay(symbol, patData) {
      const bar = document.getElementById("posCalcBar");
      const metricsEl = document.getElementById("posCalcMetrics");
      const capEl = document.getElementById("riskCapInput");
      const pctEl = document.getElementById("riskPctInput");
      if (!bar || !metricsEl || !symbol) return;

      if (capEl && document.activeElement !== capEl) capEl.value = String(riskCapital);
      if (pctEl && document.activeElement !== pctEl) pctEl.value = String(riskPct);

      const pd = patData || getPatternsForSymbol(symbol);
      const candles = (pd && pd.candles && pd.candles.length) ? pd.candles : getCandlesForSymbol(symbol);
      if (!candles || candles.length === 0) {
        bar.style.display = "none";
        return;
      }

      const last = candles[candles.length - 1];
      const entry = last.close || 0;
      if (entry <= 0) {
        bar.style.display = "none";
        return;
      }

      const ema21Arr = calcEMA(candles, 21);
      const e21 = ema21Arr.length ? ema21Arr[ema21Arr.length - 1].value : entry * 0.96;
      const cp = pd && pd.chartPattern && pd.chartPattern.primary;
      const snap = findStockSnapshot(symbol);
      const sc = computeSetupScore(symbol, snap ? snap.stock : {});
      const scCls = sc.grade === "A+" ? "#34d399" : (sc.grade === "B" ? "#7dd3fc" : "#94a3b8");
      const scoreSpan = '<span style="color:' + scCls + ';" title="' + sc.breakdown.replace(/"/g, "&quot;") + '">🎯 ' + sc.score + ' ' + sc.grade + '</span>';

      if (cp && cp.bias === "bearish") {
        if (cp.sl && cp.sl > entry && cp.target && cp.target < entry) {
          const shortRisk = Math.max(0.05, cp.sl - entry);
          const shortSlPct = (shortRisk / entry) * 100;
          const shortTpPct = ((entry - cp.target) / entry) * 100;
          const shortRr = shortTpPct / Math.max(0.1, shortSlPct);
          const riskBudget = riskCapital * (riskPct / 100);
          const shortQty = Math.max(0, Math.floor(riskBudget / shortRisk));
          const shortPosVal = Math.round(shortQty * entry);
          metricsEl.innerHTML =
            scoreSpan +
            '<span style="color:#fbbf24;">SHORT Qty: <b>' + shortQty + '</b> <span style="color:var(--text-muted); font-weight:500;">(₹' + formatInrNum(shortPosVal) + ')</span></span>' +
            '<span style="color:#f87171;">SL: ₹' + cp.sl + ' (+' + shortSlPct.toFixed(1) + '% | Risk ₹' + Math.round(shortQty * shortRisk).toLocaleString("en-IN") + ')</span>' +
            '<span style="color:#34d399;">R:R 1:' + shortRr.toFixed(1) + ' (-' + shortTpPct.toFixed(1) + '%)</span>';
        } else {
          metricsEl.innerHTML =
            scoreSpan +
            '<span style="color:#fbbf24; font-weight:700;">⚠️ Bearish Pattern (' + cp.name + ') — Long Sizing Disabled</span>';
        }
        bar.style.display = "flex";
        return;
      }

      let sl = (cp && cp.sl && cp.bias !== "bearish" && cp.sl < entry)
        ? cp.sl
        : Math.round(Math.min(e21 * 0.992, entry * 0.96) * 100) / 100;
      if (sl >= entry * 0.995) sl = Math.round(entry * 0.965 * 100) / 100;

      const riskPerShare = Math.max(0.05, entry - sl);
      const slPct = (riskPerShare / entry) * 100;

      let tp = (cp && cp.target && cp.bias !== "bearish" && cp.target > entry)
        ? cp.target
        : Math.round((entry + riskPerShare * 2.5) * 100) / 100;
      const tpPct = ((tp - entry) / entry) * 100;
      const rr = tpPct / Math.max(0.1, slPct);

      const riskBudget = riskCapital * (riskPct / 100);
      const qty = Math.max(0, Math.floor(riskBudget / riskPerShare));
      const posVal = Math.round(qty * entry);

      metricsEl.innerHTML =
        scoreSpan +
        '<span style="color:var(--text);">Qty: <b style="color:#38bdf8;">' + qty + '</b> <span style="color:var(--text-muted); font-weight:500;">(₹' + formatInrNum(posVal) + ')</span></span>' +
        '<span style="color:#f87171;">SL: ₹' + sl + ' (-' + slPct.toFixed(1) + '% | Risk ₹' + Math.round(qty * riskPerShare).toLocaleString("en-IN") + ')</span>' +
        '<span style="color:#34d399;">R:R 1:' + rr.toFixed(1) + ' (+' + tpPct.toFixed(1) + '%)</span>';
      bar.style.display = "flex";
    }

    // ── CANDLESTICK (LAST 3 DAYS) & CHART PATTERN ENGINE ─────
    function formatPatternDate(isoStr) {
      if (!isoStr) return "";
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const parts = String(isoStr).split("-");
      if (parts.length !== 3) return isoStr;
      const mIdx = parseInt(parts[1], 10) - 1;
      return parts[2] + " " + (months[mIdx] || parts[1]);
    }

    function classifyCandleAt(candles, i, dayLabel) {
      const c = candles[i];
      const o = c.open, h = c.high, l = c.low, cl = c.close;
      const range = h - l;
      const dateLabel = formatPatternDate(c.time);

      if (!range || range <= 0) {
        return { dayLabel, dateLabel, name: "Flat Doji", shortName: "Doji", bias: "neutral" };
      }

      const body = Math.abs(cl - o);
      const bodyRatio = body / range;
      const upperWick = h - Math.max(o, cl);
      const lowerWick = Math.min(o, cl) - l;
      const upperRatio = upperWick / range;
      const lowerRatio = lowerWick / range;
      const isBull = cl > o;
      const isBear = cl < o;

      // Prior 5-bar trend context
      const prevIdx = Math.max(0, i - 1);
      const lookIdx = Math.max(0, i - 6);
      let priorTrend = "flat";
      if (i >= 2) {
        const refClose = candles[lookIdx].close || o;
        if (candles[prevIdx].close < refClose * 0.992) priorTrend = "down";
        else if (candles[prevIdx].close > refClose * 1.008) priorTrend = "up";
      }

      // 1. Check 3-Candle Patterns
      if (i >= 2) {
        const c2 = candles[i - 2];
        const c1 = candles[i - 1];
        const r2 = (c2.high - c2.low) || 1;
        const b2 = Math.abs(c2.close - c2.open);
        const r1 = (c1.high - c1.low) || 1;
        const b1 = Math.abs(c1.close - c1.open);

        // Morning Star
        if (c2.close < c2.open && (b2 / r2) >= 0.45 && (b1 / r1) <= 0.35 && isBull && bodyRatio >= 0.45 && cl > (c2.open + c2.close) / 2) {
          return { dayLabel, dateLabel, name: "Morning Star", shortName: "Morning Star", bias: "bullish" };
        }
        // Evening Star
        if (c2.close > c2.open && (b2 / r2) >= 0.45 && (b1 / r1) <= 0.35 && isBear && bodyRatio >= 0.45 && cl < (c2.open + c2.close) / 2) {
          return { dayLabel, dateLabel, name: "Evening Star", shortName: "Evening Star", bias: "bearish" };
        }
        // Three White Soldiers
        if (c2.close > c2.open && c1.close > c1.open && isBull &&
            (b2 / r2) >= 0.48 && (b1 / r1) >= 0.48 && bodyRatio >= 0.48 &&
            c1.close > c2.close && cl > c1.close) {
          return { dayLabel, dateLabel, name: "3 White Soldiers", shortName: "3 Soldiers", bias: "bullish" };
        }
        // Three Black Crows
        if (c2.close < c2.open && c1.close < c1.open && isBear &&
            (b2 / r2) >= 0.48 && (b1 / r1) >= 0.48 && bodyRatio >= 0.48 &&
            c1.close < c2.close && cl < c1.close) {
          return { dayLabel, dateLabel, name: "3 Black Crows", shortName: "3 Crows", bias: "bearish" };
        }
      }

      // 2. Check 2-Candle Patterns
      if (i >= 1) {
        const p = candles[i - 1];
        const pRange = (p.high - p.low) || 1;
        const pBody = Math.abs(p.close - p.open);
        const pBodyRatio = pBody / pRange;
        const pMid = (p.open + p.close) / 2;

        // Bullish Engulfing
        if (p.close < p.open && isBull && body > pBody * 1.05 && o <= p.close * 1.003 && cl >= p.open * 0.997) {
          return { dayLabel, dateLabel, name: "Bullish Engulfing", shortName: "Bull Engulf", bias: "bullish" };
        }
        // Bearish Engulfing
        if (p.close > p.open && isBear && body > pBody * 1.05 && o >= p.close * 0.997 && cl <= p.open * 1.003) {
          return { dayLabel, dateLabel, name: "Bearish Engulfing", shortName: "Bear Engulf", bias: "bearish" };
        }
        // Piercing Line
        if (p.close < p.open && pBodyRatio >= 0.5 && isBull && o < p.close && cl > pMid && cl < p.open) {
          return { dayLabel, dateLabel, name: "Piercing Line", shortName: "Piercing", bias: "bullish" };
        }
        // Dark Cloud Cover
        if (p.close > p.open && pBodyRatio >= 0.5 && isBear && o > p.close && cl < pMid && cl > p.open) {
          return { dayLabel, dateLabel, name: "Dark Cloud Cover", shortName: "Dark Cloud", bias: "bearish" };
        }
        // Bullish Harami
        if (p.close < p.open && pBodyRatio >= 0.52 && isBull && bodyRatio <= 0.45 && o >= p.close && cl <= p.open && body < pBody * 0.6) {
          return { dayLabel, dateLabel, name: "Bullish Harami", shortName: "Bull Harami", bias: "bullish" };
        }
        // Bearish Harami
        if (p.close > p.open && pBodyRatio >= 0.52 && isBear && bodyRatio <= 0.45 && o <= p.close && cl >= p.open && body < pBody * 0.6) {
          return { dayLabel, dateLabel, name: "Bearish Harami", shortName: "Bear Harami", bias: "bearish" };
        }
        // Tweezer Bottom
        if (priorTrend === "down" && p.close < p.open && isBull && Math.abs(l - p.low) / p.low <= 0.0025) {
          return { dayLabel, dateLabel, name: "Tweezer Bottom", shortName: "Tweezer Btm", bias: "bullish" };
        }
        // Tweezer Top
        if (priorTrend === "up" && p.close > p.open && isBear && Math.abs(h - p.high) / p.high <= 0.0025) {
          return { dayLabel, dateLabel, name: "Tweezer Top", shortName: "Tweezer Top", bias: "bearish" };
        }
      }

      // 3. Single-Candle Patterns (Every day gets an exact pattern/candle type)
      if (bodyRatio <= 0.12) {
        if (lowerRatio >= 0.58 && upperRatio <= 0.2) {
          return { dayLabel, dateLabel, name: "Dragonfly Doji", shortName: "Dragonfly Doji", bias: "bullish" };
        }
        if (upperRatio >= 0.58 && lowerRatio <= 0.2) {
          return { dayLabel, dateLabel, name: "Gravestone Doji", shortName: "Gravestone Doji", bias: "bearish" };
        }
        return { dayLabel, dateLabel, name: "Doji", shortName: "Doji", bias: "neutral" };
      }

      if (bodyRatio >= 0.78) {
        return isBull
          ? { dayLabel, dateLabel, name: "Bullish Marubozu", shortName: "Marubozu", bias: "bullish" }
          : { dayLabel, dateLabel, name: "Bearish Marubozu", shortName: "Bear Marubozu", bias: "bearish" };
      }

      if (lowerRatio >= 0.52 && bodyRatio <= 0.36 && upperRatio <= 0.18) {
        if (priorTrend === "up") {
          return { dayLabel, dateLabel, name: "Hanging Man", shortName: "Hanging Man", bias: "bearish" };
        }
        return { dayLabel, dateLabel, name: "Hammer", shortName: "Hammer", bias: "bullish" };
      }

      if (upperRatio >= 0.52 && bodyRatio <= 0.36 && lowerRatio <= 0.18) {
        if (priorTrend === "up") {
          return { dayLabel, dateLabel, name: "Shooting Star", shortName: "Shooting Star", bias: "bearish" };
        }
        return { dayLabel, dateLabel, name: "Inverted Hammer", shortName: "Inv Hammer", bias: "bullish" };
      }

      if (bodyRatio <= 0.32 && upperRatio >= 0.22 && lowerRatio >= 0.22) {
        return { dayLabel, dateLabel, name: "Spinning Top", shortName: "Spinning Top", bias: "neutral" };
      }

      if (isBull) {
        return bodyRatio >= 0.52
          ? { dayLabel, dateLabel, name: "Strong Bullish", shortName: "Strong Bull", bias: "bullish" }
          : { dayLabel, dateLabel, name: "Bullish Candle", shortName: "Bull Candle", bias: "bullish" };
      }
      if (isBear) {
        return bodyRatio >= 0.52
          ? { dayLabel, dateLabel, name: "Strong Bearish", shortName: "Strong Bear", bias: "bearish" }
          : { dayLabel, dateLabel, name: "Bearish Candle", shortName: "Bear Candle", bias: "bearish" };
      }

      return { dayLabel, dateLabel, name: "Doji", shortName: "Doji", bias: "neutral" };
    }

    function analyzeLast3Candles(candles) {
      if (!candles || candles.length === 0) return { list: [], window: null };
      const n = candles.length;
      const start = Math.max(0, n - 3);
      const sliceCount = n - start;
      const labels = sliceCount === 3 ? ["Day-2", "Day-1", "Today"] : (sliceCount === 2 ? ["Day-1", "Today"] : ["Today"]);
      const list = [];
      let hi = -Infinity, lo = Infinity;
      for (let k = 0; k < sliceCount; k++) {
        const idx = start + k;
        const c = candles[idx];
        if (c.high > hi) hi = c.high;
        if (c.low < lo) lo = c.low;
        list.push(classifyCandleAt(candles, idx, labels[k]));
      }
      return {
        list,
        window: { startTime: candles[start].time, endTime: candles[n - 1].time, high: hi, low: lo }
      };
    }

    function findChartPivots(candles, lb = 4) {
      const highs = [], lows = [];
      for (let i = lb; i < candles.length - lb; i++) {
        let isH = true, isL = true;
        for (let j = i - lb; j <= i + lb; j++) {
          if (j === i) continue;
          if (candles[j].high >= candles[i].high) isH = false;
          if (candles[j].low <= candles[i].low) isL = false;
        }
        if (isH) highs.push({ idx: i, price: candles[i].high, time: candles[i].time });
        if (isL) lows.push({ idx: i, price: candles[i].low, time: candles[i].time });
      }
      return { highs, lows };
    }

    function calcPivotSlopePct(pts) {
      if (!pts || pts.length < 2) return 0;
      const n = pts.length;
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      const base = pts[0].price || 1;
      for (let i = 0; i < n; i++) {
        sumX += pts[i].idx;
        sumY += pts[i].price;
        sumXY += pts[i].idx * pts[i].price;
        sumXX += pts[i].idx * pts[i].idx;
      }
      const denom = n * sumXX - sumX * sumX;
      if (Math.abs(denom) < 1e-6) return 0;
      const slope = (n * sumXY - sumX * sumY) / denom;
      return (slope / base) * 100; // % change per bar
    }

    function fitLinearChannel(bars) {
      const m = bars.length;
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      for (let i = 0; i < m; i++) {
        const mid = (bars[i].high + bars[i].low) / 2;
        sumX += i; sumY += mid; sumXY += i * mid; sumXX += i * i;
      }
      const denom = m * sumXX - sumX * sumX;
      const slope = Math.abs(denom) > 1e-6 ? (m * sumXY - sumX * sumY) / denom : 0;
      const intercept = (sumY - slope * sumX) / m;
      const upDevs = [], dnDevs = [];
      let hi = -Infinity, lo = Infinity;
      for (let i = 0; i < m; i++) {
        const reg = intercept + slope * i;
        upDevs.push(bars[i].high - reg);
        dnDevs.push(reg - bars[i].low);
        if (bars[i].high > hi) hi = bars[i].high;
        if (bars[i].low < lo) lo = bars[i].low;
      }
      upDevs.sort((a, b) => a - b);
      dnDevs.sort((a, b) => a - b);
      const upDev = upDevs[Math.min(upDevs.length - 1, Math.floor(upDevs.length * 0.9))];
      const dnDev = dnDevs[Math.min(dnDevs.length - 1, Math.floor(dnDevs.length * 0.9))];
      const basePrice = bars[0].close || intercept || 1;
      return {
        slope,
        slopePct: (slope / basePrice) * 100,
        topStartY: intercept + upDev,
        topEndY: intercept + slope * (m - 1) + upDev,
        botStartY: intercept - dnDev,
        botEndY: intercept + slope * (m - 1) - dnDev,
        hi: Math.round(hi * 100) / 100,
        lo: Math.round(lo * 100) / 100
      };
    }

    function detectChartPatterns(candles) {
      if (!candles || candles.length < 25) {
        return { primary: { name: "Insufficient Data", bias: "neutral", status: "", level: null, startTime: null }, all: [] };
      }

      const sub = candles.slice(-130);
      const offset = candles.length - sub.length;
      const n = sub.length;
      const latest = sub[n - 1];
      const latestClose = latest.close;
      const { highs, lows } = findChartPivots(sub, 4);
      const found = [];
      const r2 = (v) => Math.round(v * 100) / 100;

      // 1. Cup & Handle (multi-window with strict rim, U-shape & handle integrity)
      if (n >= 40) {
        let bestCup = null;
        for (const winLen of [n, Math.min(n, 85), Math.min(n, 55)]) {
          if (winLen < 35) continue;
          const wStart = n - winLen;
          const leftEnd = wStart + Math.floor(winLen * 0.42);
          let p1Idx = wStart + 2;
          for (let i = wStart + 2; i < leftEnd; i++) {
            if (sub[i].high > sub[p1Idx].high) p1Idx = i;
          }
          const p1 = sub[p1Idx].high;

          let troughIdx = p1Idx + 5;
          if (troughIdx >= n - 9) continue;
          for (let i = p1Idx + 4; i < n - 8; i++) {
            if (sub[i].low < sub[troughIdx].low) troughIdx = i;
          }
          const tLow = sub[troughIdx].low;
          const depthPct = (p1 - tLow) / p1;
          if (depthPct < 0.08 || depthPct > 0.36 || troughIdx - p1Idx < 5) continue;

          let p2Idx = troughIdx + 5;
          if (p2Idx >= n - 3) continue;
          for (let i = troughIdx + 4; i < n - 3; i++) {
            if (sub[i].high > sub[p2Idx].high) p2Idx = i;
          }
          const cupWidth = p2Idx - p1Idx;
          const p2 = sub[p2Idx].high;
          const rimMax = Math.max(p1, p2);
          const rimDiff = Math.abs(p2 - p1) / p1;
          const troughRatio = (troughIdx - p1Idx) / (cupWidth || 1);
          if (cupWidth < 16 || rimDiff > 0.055 || p2Idx - troughIdx < 5 || troughRatio < 0.20 || troughRatio > 0.80) continue;

          // Verify no higher middle spike breaks the cup interior & check U-shape body
          let rimBroken = false, midSum = 0, midCnt = 0;
          const midStart = p1Idx + Math.floor(cupWidth * 0.25);
          const midEnd = p1Idx + Math.floor(cupWidth * 0.75);
          for (let i = p1Idx + 2; i <= p2Idx - 2; i++) {
            if (sub[i].high > rimMax * 1.015) { rimBroken = true; break; }
            if (i >= midStart && i <= midEnd) { midSum += sub[i].close; midCnt++; }
          }
          if (rimBroken || midCnt === 0) continue;
          const avgMidDepth = (rimMax - (midSum / midCnt)) / Math.max(1e-6, rimMax - tLow);
          if (avgMidDepth < 0.32) continue;

          const handleSlice = sub.slice(p2Idx);
          if (handleSlice.length < 3 || handleSlice.length > 22) continue;
          let hLowIdxRel = 0;
          for (let k = 1; k < handleSlice.length; k++) {
            if (handleSlice[k].low < handleSlice[hLowIdxRel].low) hLowIdxRel = k;
          }
          const handleLow = handleSlice[hLowIdxRel].low;
          const handlePullback = (p2 - handleLow) / Math.max(1e-6, p1 - tLow);
          if (handlePullback < 0.04 || handlePullback > 0.45) continue;

          const neckline = Math.round(rimMax * 100) / 100;
          if (latestClose < handleLow * 0.99 || latestClose > neckline * 1.07) continue;

          const dist = (neckline - latestClose) / neckline;
          const status = latestClose > neckline ? "Breakout" : (dist <= 0.04 ? "Near Breakout" : "Forming");
          const cupDepth = Math.max(0.01, rimMax - tLow);
          const cand = {
            name: "Cup & Handle",
            bias: "bullish",
            status,
            level: neckline,
            levelLabel: "@ ₹" + neckline,
            target: r2(neckline + cupDepth * 0.8),
            sl: r2(handleLow * 0.992),
            startTime: sub[p1Idx].time,
            minIdx: offset + p1Idx,
            shapes: [{
              type: "cupCurve",
              color: "#c084fc",
              rim1: { time: sub[p1Idx].time, idx: offset + p1Idx, price: p1 },
              trough: { time: sub[troughIdx].time, idx: offset + troughIdx, price: tLow },
              rim2: { time: sub[p2Idx].time, idx: offset + p2Idx, price: p2 },
              handlePts: [
                { time: sub[p2Idx].time, idx: offset + p2Idx, price: p2 },
                { time: handleSlice[hLowIdxRel].time, idx: offset + p2Idx + hLowIdxRel, price: handleLow },
                { time: latest.time, idx: offset + n - 1, price: latestClose }
              ]
            }],
            score: 88 - Math.abs(dist) * 80 + Math.min(5, cupWidth / 12)
          };
          if (!bestCup || cand.score > bestCup.score) bestCup = cand;
        }
        if (bestCup) found.push(bestCup);
      }

      // 2. Double Bottom (W) — strict bottom integrity & active breakout window
      if (lows.length >= 2) {
        for (let a = lows.length - 2; a >= 0; a--) {
          const l1 = lows[a];
          const l2 = lows[lows.length - 1];
          if (l2.idx - l1.idx < 10 || l2.idx - l1.idx > 55 || l2.idx < n - 35) continue;
          const diff = Math.abs(l2.price - l1.price) / l1.price;
          if (diff <= 0.028) {
            const minBottom = Math.min(l1.price, l2.price);
            let peak = -Infinity, peakIdx = l1.idx + 1, midMinLow = Infinity;
            for (let k = l1.idx + 1; k < l2.idx; k++) {
              if (sub[k].high > peak) { peak = sub[k].high; peakIdx = k; }
              if (sub[k].low < midMinLow) midMinLow = sub[k].low;
            }
            let postMinLow = Infinity;
            for (let k = l2.idx + 1; k < n; k++) {
              if (sub[k].low < postMinLow) postMinLow = sub[k].low;
            }
            if (peakIdx - l1.idx < 3 || l2.idx - peakIdx < 3) continue;
            if (midMinLow < minBottom * 0.992 || postMinLow < minBottom * 0.985) continue;

            const bounce = (peak - minBottom) / minBottom;
            const neckline = Math.round(peak * 100) / 100;
            if (bounce >= 0.045 && latestClose >= minBottom * 0.985 && latestClose <= neckline * 1.08) {
              let preIdx = Math.max(0, l1.idx - 8);
              for (let k = Math.max(0, l1.idx - 12); k < l1.idx; k++) {
                if (sub[k].high > sub[preIdx].high) preIdx = k;
              }
              if ((sub[preIdx].high - l1.price) / l1.price < 0.035) continue;
              const dist = (neckline - latestClose) / neckline;
              const status = latestClose > neckline ? "Breakout" : (dist <= 0.035 ? "Near Neckline" : "Support Hold");
              found.push({
                name: "Double Bottom",
                bias: "bullish",
                status,
                level: neckline,
                levelLabel: "@ ₹" + neckline,
                target: r2(neckline + (peak - minBottom) * 0.9),
                sl: r2(minBottom * 0.992),
                startTime: l1.time,
                minIdx: offset + preIdx,
                shapes: [{
                  type: "polyline",
                  color: "#38bdf8",
                  lineWidth: 2,
                  dots: true,
                  points: [
                    { time: sub[preIdx].time, idx: offset + preIdx, price: sub[preIdx].high },
                    { time: l1.time, idx: offset + l1.idx, price: l1.price },
                    { time: sub[peakIdx].time, idx: offset + peakIdx, price: peak },
                    { time: l2.time, idx: offset + l2.idx, price: l2.price },
                    { time: latest.time, idx: offset + n - 1, price: Math.max(latestClose, l2.price) }
                  ]
                }],
                score: 91 - diff * 100
              });
              break;
            }
          }
        }
      }

      // 3. Double Top (M) — strict top integrity & real rejection off H2
      if (highs.length >= 2) {
        for (let a = highs.length - 2; a >= 0; a--) {
          const h1 = highs[a];
          const h2 = highs[highs.length - 1];
          if (h2.idx - h1.idx < 10 || h2.idx - h1.idx > 50 || h2.idx < n - 32) continue;
          const diff = Math.abs(h2.price - h1.price) / h1.price;
          if (diff <= 0.028) {
            const maxTop = Math.max(h1.price, h2.price);
            let valley = Infinity, valIdx = h1.idx + 1, midMaxHigh = -Infinity;
            for (let k = h1.idx + 1; k < h2.idx; k++) {
              if (sub[k].low < valley) { valley = sub[k].low; valIdx = k; }
              if (sub[k].high > midMaxHigh) midMaxHigh = sub[k].high;
            }
            let postMaxHigh = -Infinity;
            for (let k = h2.idx + 1; k < n; k++) {
              if (sub[k].high > postMaxHigh) postMaxHigh = sub[k].high;
            }
            if (valIdx - h1.idx < 3 || h2.idx - valIdx < 3) continue;
            if (midMaxHigh > maxTop * 1.008 || postMaxHigh > maxTop * 1.01) continue;

            const drop = (maxTop - valley) / maxTop;
            const retracement = (maxTop - latestClose) / Math.max(1e-6, maxTop - valley);
            const neckline = Math.round(valley * 100) / 100;
            if (drop >= 0.045 && retracement >= 0.35 && latestClose < maxTop * 0.985 && latestClose >= neckline * 0.92) {
              let preIdx = Math.max(0, h1.idx - 8);
              for (let k = Math.max(0, h1.idx - 12); k < h1.idx; k++) {
                if (sub[k].low < sub[preIdx].low) preIdx = k;
              }
              if ((h1.price - sub[preIdx].low) / h1.price < 0.035) continue;
              const status = latestClose < neckline ? "Breakdown" : "Resistance Test";
              found.push({
                name: "Double Top",
                bias: "bearish",
                status,
                level: neckline,
                levelLabel: "@ ₹" + neckline,
                target: r2(Math.max(1, neckline - (maxTop - valley) * 0.9)),
                sl: r2(maxTop * 1.008),
                startTime: h1.time,
                minIdx: offset + preIdx,
                shapes: [{
                  type: "polyline",
                  color: "#f87171",
                  lineWidth: 2,
                  dots: true,
                  points: [
                    { time: sub[preIdx].time, idx: offset + preIdx, price: sub[preIdx].low },
                    { time: h1.time, idx: offset + h1.idx, price: h1.price },
                    { time: sub[valIdx].time, idx: offset + valIdx, price: valley },
                    { time: h2.time, idx: offset + h2.idx, price: h2.price },
                    { time: latest.time, idx: offset + n - 1, price: Math.min(latestClose, h2.price) }
                  ]
                }],
                score: 86
              });
              break;
            }
          }
        }
      }

      // 4. Inverse Head & Shoulders / Head & Shoulders — strict shoulder & head integrity
      if (lows.length >= 3) {
        for (let kStart = lows.length - 3; kStart >= Math.max(0, lows.length - 5); kStart--) {
          const ls = lows[kStart], hd = lows[kStart + 1], rs = lows[kStart + 2];
          if (rs.idx < n - 32 || rs.idx - ls.idx > 80) continue;
          if (hd.idx - ls.idx < 5 || rs.idx - hd.idx < 5) continue;
          if (hd.price >= ls.price * 0.97 || hd.price >= rs.price * 0.97) continue;
          if (Math.abs(ls.price - rs.price) / ls.price > 0.05) continue;

          let minInSpan = Infinity, minPostRs = Infinity;
          for (let k = ls.idx; k < n; k++) {
            if (sub[k].low < minInSpan) minInSpan = sub[k].low;
            if (k > rs.idx && sub[k].low < minPostRs) minPostRs = sub[k].low;
          }
          if (minInSpan < hd.price * 0.995 || minPostRs < rs.price * 0.985) continue;

          let pA = -Infinity, pAIdx = ls.idx, pB = -Infinity, pBIdx = hd.idx;
          for (let k = ls.idx; k <= hd.idx; k++) if (sub[k].high > pA) { pA = sub[k].high; pAIdx = k; }
          for (let k = hd.idx; k <= rs.idx; k++) if (sub[k].high > pB) { pB = sub[k].high; pBIdx = k; }
          if (Math.abs(pA - pB) / Math.max(pA, pB) > 0.07) continue;
          if (pA < ls.price * 1.02 || pB < rs.price * 1.02) continue;

          const neck = Math.round(((pA + pB) / 2) * 100) / 100;
          if (latestClose > neck * 1.08) continue;
          const preIdx = Math.max(0, ls.idx - 6);
          found.push({
            name: "Inv Head & Shoulders",
            bias: "bullish",
            status: latestClose > neck ? "Breakout" : "Near Neckline",
            level: neck,
            levelLabel: "@ ₹" + neck,
            target: r2(neck + Math.max(0.01, neck - hd.price) * 0.9),
            sl: r2(rs.price * 0.992),
            startTime: ls.time,
            minIdx: offset + preIdx,
            shapes: [{
              type: "polyline",
              color: "#38bdf8",
              lineWidth: 2,
              dots: true,
              points: [
                { time: sub[preIdx].time, idx: offset + preIdx, price: sub[preIdx].high },
                { time: ls.time, idx: offset + ls.idx, price: ls.price },
                { time: sub[pAIdx].time, idx: offset + pAIdx, price: pA },
                { time: hd.time, idx: offset + hd.idx, price: hd.price },
                { time: sub[pBIdx].time, idx: offset + pBIdx, price: pB },
                { time: rs.time, idx: offset + rs.idx, price: rs.price },
                { time: latest.time, idx: offset + n - 1, price: latestClose }
              ]
            }],
            score: 89
          });
          break;
        }
      }
      if (highs.length >= 3) {
        for (let kStart = highs.length - 3; kStart >= Math.max(0, highs.length - 5); kStart--) {
          const ls = highs[kStart], hd = highs[kStart + 1], rs = highs[kStart + 2];
          if (rs.idx < n - 32 || rs.idx - ls.idx > 80) continue;
          if (hd.idx - ls.idx < 5 || rs.idx - hd.idx < 5) continue;
          if (hd.price <= ls.price * 1.03 || hd.price <= rs.price * 1.03) continue;
          if (Math.abs(ls.price - rs.price) / ls.price > 0.05) continue;

          let maxInSpan = -Infinity, maxPostRs = -Infinity;
          for (let k = ls.idx; k < n; k++) {
            if (sub[k].high > maxInSpan) maxInSpan = sub[k].high;
            if (k > rs.idx && sub[k].high > maxPostRs) maxPostRs = sub[k].high;
          }
          if (maxInSpan > hd.price * 1.005 || maxPostRs > rs.price * 1.015) continue;

          let vA = Infinity, vAIdx = ls.idx, vB = Infinity, vBIdx = hd.idx;
          for (let k = ls.idx; k <= hd.idx; k++) if (sub[k].low < vA) { vA = sub[k].low; vAIdx = k; }
          for (let k = hd.idx; k <= rs.idx; k++) if (sub[k].low < vB) { vB = sub[k].low; vBIdx = k; }
          if (Math.abs(vA - vB) / Math.max(vA, vB) > 0.07) continue;
          if (vA > ls.price * 0.98 || vB > rs.price * 0.98) continue;

          const neck = Math.round(((vA + vB) / 2) * 100) / 100;
          if (latestClose < neck * 0.92 || latestClose >= hd.price * 0.98) continue;
          const preIdx = Math.max(0, ls.idx - 6);
          found.push({
            name: "Head & Shoulders",
            bias: "bearish",
            status: latestClose < neck ? "Breakdown" : "Forming",
            level: neck,
            levelLabel: "@ ₹" + neck,
            target: r2(Math.max(1, neck - Math.max(0.01, hd.price - neck) * 0.9)),
            sl: r2(rs.price * 1.008),
            startTime: ls.time,
            minIdx: offset + preIdx,
            shapes: [{
              type: "polyline",
              color: "#f87171",
              lineWidth: 2,
              dots: true,
              points: [
                { time: sub[preIdx].time, idx: offset + preIdx, price: sub[preIdx].low },
                { time: ls.time, idx: offset + ls.idx, price: ls.price },
                { time: sub[vAIdx].time, idx: offset + vAIdx, price: vA },
                { time: hd.time, idx: offset + hd.idx, price: hd.price },
                { time: sub[vBIdx].time, idx: offset + vBIdx, price: vB },
                { time: rs.time, idx: offset + rs.idx, price: rs.price },
                { time: latest.time, idx: offset + n - 1, price: latestClose }
              ]
            }],
            score: 85
          });
          break;
        }
      }

      // 5. Triangles & Wedges (strict convergence, candle containment & active proximity)
      const rHighs = highs.filter(p => p.idx >= n - 62);
      const rLows = lows.filter(p => p.idx >= n - 62);
      if (rHighs.length >= 2 && rLows.length >= 2) {
        const hFirst = rHighs[0], hLast = rHighs[rHighs.length - 1];
        const lFirst = rLows[0], lLast = rLows[rLows.length - 1];
        const triStartIdx = Math.min(hFirst.idx, lFirst.idx);
        if ((n - 1) - triStartIdx >= 14 && hLast.idx - hFirst.idx >= 6 && lLast.idx - lFirst.idx >= 6) {
          const hSlope = calcPivotSlopePct(rHighs.slice(-3));
          const lSlope = calcPivotSlopePct(rLows.slice(-3));
          const hPerBar = (hLast.price - hFirst.price) / (hLast.idx - hFirst.idx);
          const lPerBar = (lLast.price - lFirst.price) / (lLast.idx - lFirst.idx);
          const topAtTriStart = hFirst.price + hPerBar * (triStartIdx - hFirst.idx);
          const botAtTriStart = lFirst.price + lPerBar * (triStartIdx - lFirst.idx);
          const projTopEnd = hLast.price + hPerBar * ((n - 1) - hLast.idx);
          const projBotEnd = lLast.price + lPerBar * ((n - 1) - lLast.idx);
          const startW = topAtTriStart - botAtTriStart;
          const endW = projTopEnd - projBotEnd;

          if (startW > 0 && endW > 0 && endW < startW * 0.85 && latestClose >= projBotEnd * 0.96 && latestClose <= projTopEnd * 1.05) {
            let insideCnt = 0, totalCnt = 0;
            for (let k = triStartIdx; k < n - 1; k++) {
              const tLine = hFirst.price + hPerBar * (k - hFirst.idx);
              const bLine = lFirst.price + lPerBar * (k - lFirst.idx);
              if (sub[k].close <= tLine * 1.018 && sub[k].close >= bLine * 0.982) insideCnt++;
              totalCnt++;
            }
            if (totalCnt > 0 && insideCnt / totalCnt >= 0.78) {
              const resLvl = Math.round(projTopEnd * 100) / 100;
              const supLvl = Math.round(projBotEnd * 100) / 100;
              const triStart = sub[triStartIdx].time;
              const triShape = {
                type: "channel",
                color: "#c084fc",
                fillColor: "rgba(168, 85, 247, 0.08)",
                topStart: { time: hFirst.time, idx: offset + hFirst.idx, price: hFirst.price },
                topEnd: { time: latest.time, idx: offset + n - 1, price: projTopEnd },
                botStart: { time: lFirst.time, idx: offset + lFirst.idx, price: lFirst.price },
                botEnd: { time: latest.time, idx: offset + n - 1, price: projBotEnd }
              };

              const triBullTp = r2(resLvl + startW * 0.75);
              const triBullSl = r2(supLvl * 0.994);
              const triBearTp = r2(Math.max(1, supLvl - startW * 0.75));
              const triBearSl = r2(resLvl * 1.006);

              if (Math.abs(hSlope) <= 0.07 && lSlope > 0.07) {
                found.push({ name: "Ascending Triangle", bias: "bullish", status: latestClose > resLvl ? "Breakout" : "Coiling", level: resLvl, levelLabel: "@ ₹" + resLvl, target: triBullTp, sl: triBullSl, startTime: triStart, minIdx: offset + triStartIdx, shapes: [triShape], score: 85 });
              } else if (Math.abs(lSlope) <= 0.07 && hSlope < -0.07) {
                found.push({ name: "Descending Triangle", bias: "bearish", status: latestClose < supLvl ? "Breakdown" : "Coiling", level: supLvl, levelLabel: "@ ₹" + supLvl, target: triBearTp, sl: triBearSl, startTime: triStart, minIdx: offset + triStartIdx, shapes: [triShape], score: 83 });
              } else if (hSlope < -0.05 && lSlope > 0.05) {
                found.push({ name: "Symmetrical Triangle", bias: "neutral", status: latestClose > resLvl ? "Breakout" : "Squeeze", level: resLvl, levelLabel: "@ ₹" + resLvl, target: triBullTp, sl: triBullSl, startTime: triStart, minIdx: offset + triStartIdx, shapes: [triShape], score: 80 });
              } else if (hSlope < -0.06 && lSlope < -0.02 && hSlope < lSlope * 1.15) {
                found.push({ name: "Falling Wedge", bias: "bullish", status: latestClose > resLvl ? "Breakout" : "Reversal Watch", level: resLvl, levelLabel: "@ ₹" + resLvl, target: triBullTp, sl: triBullSl, startTime: triStart, minIdx: offset + triStartIdx, shapes: [triShape], score: 82 });
              } else if (hSlope > 0.02 && lSlope > 0.06 && lSlope > hSlope * 1.15) {
                found.push({ name: "Rising Wedge", bias: "bearish", status: latestClose < supLvl ? "Breakdown" : "Caution", level: supLvl, levelLabel: "@ ₹" + supLvl, target: triBearTp, sl: triBearSl, startTime: triStart, minIdx: offset + triStartIdx, shapes: [triShape], score: 79 });
              }
            }
          }
        }
      }

      // 6. Dynamic Bull Flag (find real impulse peak + pullback flag channel)
      if (n >= 24) {
        let bestFlag = null;
        for (let fStart = n - 18; fStart <= n - 4; fStart++) {
          let pLowIdx = Math.max(0, fStart - 16);
          for (let k = Math.max(0, fStart - 16); k < fStart - 3; k++) {
            if (sub[k].low < sub[pLowIdx].low) pLowIdx = k;
          }
          const poleLow = sub[pLowIdx].low;
          const poleHigh = sub[fStart].high;
          if (fStart - pLowIdx < 3) continue;
          const poleMove = (poleHigh - poleLow) / poleLow;
          if (poleMove < 0.08) continue;

          const flagBars = sub.slice(fStart);
          const fCh = fitLinearChannel(flagBars);
          const flagRange = (fCh.hi - fCh.lo) / fCh.hi;
          if (flagRange <= 0.10 && fCh.lo >= poleLow + (poleHigh - poleLow) * 0.45 && fCh.hi <= poleHigh * 1.02 && fCh.slopePct <= 0.12) {
            const brk = Math.round(fCh.hi * 100) / 100;
            const cand = {
              name: "Bull Flag",
              bias: "bullish",
              status: latestClose >= brk * 0.992 ? "Breakout" : "Flagging",
              level: brk,
              levelLabel: "@ ₹" + brk,
              target: r2(brk + (poleHigh - poleLow) * 0.75),
              sl: r2(fCh.lo * 0.992),
              startTime: flagBars[0].time,
              minIdx: offset + pLowIdx,
              shapes: [
                {
                  type: "polyline",
                  color: "#38bdf8",
                  lineWidth: 2,
                  dots: false,
                  points: [
                    { time: sub[pLowIdx].time, idx: offset + pLowIdx, price: poleLow },
                    { time: sub[fStart].time, idx: offset + fStart, price: poleHigh }
                  ]
                },
                {
                  type: "channel",
                  color: "#c084fc",
                  fillColor: "rgba(168, 85, 247, 0.09)",
                  topStart: { time: flagBars[0].time, idx: offset + fStart, price: fCh.topStartY },
                  topEnd: { time: latest.time, idx: offset + n - 1, price: fCh.topEndY },
                  botStart: { time: flagBars[0].time, idx: offset + fStart, price: fCh.botStartY },
                  botEnd: { time: latest.time, idx: offset + n - 1, price: fCh.botEndY }
                }
              ],
              score: 81 + Math.min(5, poleMove * 20)
            };
            if (!bestFlag || cand.score > bestFlag.score) bestFlag = cand;
          }
        }
        if (bestFlag) found.push(bestFlag);
      }

      // 7. Tight Box Range or Parallel Regression Channel Fallback
      if (found.length === 0) {
        const chLen = Math.min(20, n);
        const chStart = n - chLen;
        const recent = sub.slice(chStart);
        const ch = fitLinearChannel(recent);
        const rngPct = (ch.hi - ch.lo) / ch.hi;

        if (rngPct <= 0.068 && Math.abs(ch.slopePct) <= 0.10) {
          const boxH = Math.max(0.01, ch.hi - ch.lo);
          found.push({
            name: "Tight Box Range",
            bias: "neutral",
            status: latestClose >= ch.hi * 0.992 ? "Near High" : "Consolidation",
            level: ch.hi,
            levelLabel: "@ ₹" + ch.hi,
            target: r2(ch.hi + boxH),
            sl: r2(ch.lo * 0.994),
            startTime: recent[0].time,
            minIdx: offset + chStart,
            shapes: [{
              type: "box",
              color: "#c084fc",
              fillColor: "rgba(168, 85, 247, 0.08)",
              startTime: recent[0].time,
              startIdx: offset + chStart,
              endTime: latest.time,
              endIdx: offset + n - 1,
              high: ch.hi,
              low: ch.lo
            }],
            score: 70
          });
        } else {
          const pctFromLow = (latestClose - ch.lo) / (ch.hi - ch.lo || 1);
          const isSideways = Math.abs(ch.slopePct) < 0.06;
          const isUp = ch.slopePct >= 0.06;
          const chColor = isUp ? "rgba(16, 185, 129, 0.85)" : (isSideways ? "rgba(192, 132, 252, 0.85)" : "rgba(248, 113, 113, 0.85)");
          const chFill = isUp ? "rgba(16, 185, 129, 0.06)" : (isSideways ? "rgba(168, 85, 247, 0.06)" : "rgba(248, 113, 113, 0.06)");
          const name = isSideways ? "Sideways Channel" : (isUp ? (pctFromLow < 0.72 ? "Pullback in Uptrend" : "Uptrend Channel") : "Downtrend Channel");
          const lvl = isUp || isSideways ? ch.hi : ch.lo;
          const chSpan = Math.max(0.01, ch.hi - ch.lo);
          const chTarget = (!isSideways && !isUp) ? r2(Math.max(1, ch.lo - chSpan * 0.6)) : r2(ch.hi + chSpan * 0.6);
          const chSl = (!isSideways && !isUp) ? r2(ch.hi * 1.005) : r2((isUp ? Math.max(ch.lo, Math.min(ch.botEndY, latestClose * 0.97)) : ch.lo) * 0.994);

          found.push({
            name,
            bias: isSideways ? "neutral" : (isUp ? "bullish" : "bearish"),
            status: pctFromLow >= 0.88 ? "Near Resistance" : (pctFromLow <= 0.25 ? "At Support" : "Active"),
            level: lvl,
            levelLabel: "@ ₹" + lvl,
            target: chTarget,
            sl: chSl,
            startTime: recent[0].time,
            minIdx: offset + chStart,
            shapes: [{
              type: "channel",
              color: chColor,
              fillColor: chFill,
              topStart: { time: recent[0].time, idx: offset + chStart, price: ch.topStartY },
              topEnd: { time: latest.time, idx: offset + n - 1, price: ch.topEndY },
              botStart: { time: recent[0].time, idx: offset + chStart, price: ch.botStartY },
              botEnd: { time: latest.time, idx: offset + n - 1, price: ch.botEndY }
            }],
            score: 50
          });
        }
      }

      found.sort((a, b) => (b.score || 0) - (a.score || 0));
      const deduped = [];
      const seenNames = new Set();
      for (const item of found) {
        if (!seenNames.has(item.name)) {
          seenNames.add(item.name);
          deduped.push(item);
        }
      }
      return { primary: deduped[0], all: deduped.slice(0, 2) };
    }

    function getPatternsForSymbol(symbol) {
      const sym = (symbol || "").toUpperCase();
      if (patternCache[sym]) return patternCache[sym];
      const candles = getCandlesForSymbol(symbol);
      const candleRes = analyzeLast3Candles(candles);
      const chartPattern = detectChartPatterns(candles);
      const res = {
        last3Candles: candleRes.list,
        last3Window: candleRes.window,
        chartPattern,
        candles
      };
      patternCache[sym] = res;
      return res;
    }

    function capturePatternSnapshot(symbol, dateLabel, timeLabel) {
      const pd = getPatternsForSymbol(symbol);
      if (!pd) return null;
      const cp = pd.chartPattern && pd.chartPattern.primary;
      return {
        date: dateLabel || currentScanDateDisplay || "-",
        updatedAt: timeLabel || null,
        candles: Array.isArray(pd.last3Candles)
          ? pd.last3Candles.map(c => ({
              shortName: c.shortName || c.name,
              name: c.name,
              bias: c.bias,
              dayLabel: c.dayLabel,
              dateLabel: c.dateLabel
            }))
          : [],
        chartPattern: cp ? {
          name: cp.name,
          bias: cp.bias,
          status: cp.status || "",
          levelLabel: cp.levelLabel || ""
        } : null
      };
    }

    (function syncSavedListPrevPatternsOnBoot() {
      let favChanged = false;
      favourites.forEach(f => {
        if (f && f.symbol && !f.prevPatterns) {
          f.prevPatterns = capturePatternSnapshot(f.symbol, currentScanDateDisplay);
          favChanged = true;
        }
      });
      if (favChanged) saveFavourites();

      let watchChanged = false;
      watchlist.forEach(w => {
        if (w && w.symbol && !w.prevPatterns) {
          w.prevPatterns = capturePatternSnapshot(w.symbol, w.addedDateDisplay || currentScanDateDisplay);
          watchChanged = true;
        }
      });
      if (watchChanged) saveWatchlist();
    })();

    function getSavedPatternItem(symbol) {
      const sym = (symbol || "").toUpperCase();
      if (activeMode === "favourites") {
        return favourites.find(f => (f.symbol || "").toUpperCase() === sym) || watchlist.find(w => (w.symbol || "").toUpperCase() === sym) || null;
      }
      if (activeMode === "watchlist") {
        return watchlist.find(w => (w.symbol || "").toUpperCase() === sym) || favourites.find(f => (f.symbol || "").toUpperCase() === sym) || null;
      }
      return watchlist.find(w => (w.symbol || "").toUpperCase() === sym) || favourites.find(f => (f.symbol || "").toUpperCase() === sym) || null;
    }

    function buildSnapshotTableLines(snap) {
      if (!snap || !Array.isArray(snap.candles) || snap.candles.length === 0) return "";
      const chainTitle = snap.candles.map(c => (c.dayLabel || "") + " (" + (c.dateLabel || "") + "): " + (c.name || "")).join(" | ");
      const chainTextHtml = snap.candles.map(c => {
        const cls = c.bias === "bullish" ? "pat-txt-bull" : (c.bias === "bearish" ? "pat-txt-bear" : "pat-txt-neut");
        return '<span class="' + cls + '">' + (c.shortName || c.name) + '</span>';
      }).join(' <span class="pat-arrow">→</span> ');
      const cp = snap.chartPattern;
      const cpTitle = cp ? (cp.name + (cp.status ? " (" + cp.status + ")" : "") + " " + (cp.levelLabel || "")) : "";
      const cpLine = cp
        ? '<div class="pat-text-line" title="' + cpTitle.replace(/"/g, "&quot;") + '">📐 <span class="pat-txt-chart">' + cp.name + '</span></div>'
        : "";
      return '<div class="pat-text-line" title="' + chainTitle.replace(/"/g, "&quot;") + '">🕯️ ' + chainTextHtml + '</div>' + cpLine;
    }

    function biasToClass(bias) {
      if (bias === "bullish") return "pat-bull";
      if (bias === "bearish") return "pat-bear";
      return "pat-neut";
    }

    function renderPatternStrip(symbol, patData) {
      const strip = document.getElementById("patternStrip");
      if (!strip) return;
      const pd = patData || getPatternsForSymbol(symbol);
      if (!pd || !pd.last3Candles || pd.last3Candles.length === 0) {
        strip.style.display = "none";
        return;
      }

      const stepsHtml = pd.last3Candles.map((c, idx) => {
        const cls = biasToClass(c.bias);
        const arrow = idx < pd.last3Candles.length - 1 ? '<span class="arrow-sep">→</span>' : '';
        return '<span class="candle-step ' + cls + '"><span class="step-day">' + c.dayLabel + ' (' + c.dateLabel + '):</span> ' + c.name + '</span>' + arrow;
      }).join("");

      const cpAll = (pd.chartPattern && pd.chartPattern.all && pd.chartPattern.all.length) ? pd.chartPattern.all : [];
      const cpHtml = cpAll.map((cp, idx) => {
        const cls = idx === 0 ? "pat-chart" : biasToClass(cp.bias);
        const statusPart = cp.status ? " • " + cp.status : "";
        const lvlPart = cp.levelLabel ? " " + cp.levelLabel : "";
        const q = encodeURIComponent((cp.name || "") + " chart pattern trading");
        const safeName = String(cp.name || "").replace(/"/g, "&quot;");
        const learnLink = '<a class="pat-learn-link" href="https://www.google.com/search?q=' + q + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Learn &quot;' + safeName + '&quot; on Google">↗</a>';
        return '<span class="candle-step ' + cls + '">' + cp.name + statusPart + lvlPart + learnLink + '</span>';
      }).join(' <span class="pat-arrow">|</span> ');

      let prevStripHtml = "";
      const savedItem = getSavedPatternItem(symbol);
      if (savedItem && savedItem.prevPatterns && savedItem.updatedPatterns) {
        const prev = savedItem.prevPatterns;
        const prevCandles = (prev.candles || []).map(c => c.shortName || c.name).join(" → ");
        const prevCp = prev.chartPattern ? (prev.chartPattern.name + (prev.chartPattern.levelLabel ? " " + prev.chartPattern.levelLabel : "")) : "-";
        prevStripHtml = '<div class="pat-line" style="opacity:0.74;"><span class="pat-lbl">🕒 Prev (' + (prev.date || "-") + ')</span>' +
          '<span class="candle-step pat-neut">🕯️ ' + prevCandles + '</span>' +
          '<span class="pat-arrow">|</span>' +
          '<span class="candle-step pat-chart">📐 ' + prevCp + '</span></div>';
      }

      const cpFinalHtml = cpHtml || '<span class="candle-step pat-neut">Insufficient History (&lt;25 bars)</span>';
      strip.innerHTML =
        '<div class="pat-line"><span class="pat-lbl">🕯️ Last 3 Candles</span>' + stepsHtml + '</div>' +
        '<div class="pat-line"><span class="pat-lbl">📐 Chart Pattern</span>' + cpFinalHtml + '</div>' +
        prevStripHtml;
      strip.style.display = "flex";
    }

    function toggleScanReorderMode() {
      isScanReorderMode = !isScanReorderMode;
      renderSidebar();
      if (isScanReorderMode) {
        showToast("⇅ Drag filters using the ⋮⋮ dots to reorder");
      }
    }

    function resetScanOrder() {
      const activeName = scanNames[activeIndex];
      scanNames = [...defaultScanNames];
      try { localStorage.removeItem(SCAN_ORDER_STORAGE_KEY); } catch (_) {}
      if (activeMode === "scan" && activeName) {
        const newIdx = scanNames.indexOf(activeName);
        if (newIdx >= 0) activeIndex = newIdx;
      }
      renderSidebar();
      showToast("↺ Filter order reset to default");
    }

    function moveScanOrder(idx, delta) {
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= scanNames.length) return;
      const activeName = scanNames[activeIndex];
      const moved = scanNames.splice(idx, 1)[0];
      scanNames.splice(targetIdx, 0, moved);
      saveScanOrder();
      if (activeMode === "scan" && activeName) {
        const newIdx = scanNames.indexOf(activeName);
        if (newIdx >= 0) activeIndex = newIdx;
      }
      renderSidebar();
    }

    function reorderScanTo(fromIdx, toIdx) {
      if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
      if (fromIdx < 0 || fromIdx >= scanNames.length || toIdx < 0 || toIdx >= scanNames.length) return;
      const activeName = scanNames[activeIndex];
      const moved = scanNames.splice(fromIdx, 1)[0];
      scanNames.splice(toIdx, 0, moved);
      saveScanOrder();
      if (activeMode === "scan" && activeName) {
        const newIdx = scanNames.indexOf(activeName);
        if (newIdx >= 0) activeIndex = newIdx;
      }
      renderSidebar();
    }

    // ── Slim Horizontal Filter Strip (when Sidebar is Collapsed) ──
    function getHorizontalFilterList() {
      const list = [{ type: "confluence", idx: -1, name: "Confluence Strong", count: confluenceStocks.length }];
      scanNames.forEach((name, idx) => {
        list.push({ type: "scan", idx, name, count: (data[name] || []).length });
      });
      return list;
    }

    function selectHorizontalFilter(type, idx) {
      if (type === "confluence") {
        if (activeMode !== "confluence") selectConfluence();
      } else {
        if (activeMode !== "scan" || activeIndex !== idx) selectScan(idx);
      }
    }

    function scrollHFilterStrip(deltaPx) {
      const scrollEl = document.getElementById("hFilterStripScroll");
      if (!scrollEl) return;
      scrollEl.scrollBy({ left: deltaPx, behavior: "smooth" });
    }

    function bindHorizontalFilterStripEvents(scrollEl) {
      if (!scrollEl || scrollEl.dataset.bound === "true") return;
      scrollEl.dataset.bound = "true";

      scrollEl.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && Math.abs(e.deltaY) > 0) {
          e.preventDefault();
          scrollEl.scrollLeft += e.deltaY;
        }
      }, { passive: false });
    }

    function renderHorizontalFilterStrip(scrollToActive = false) {
      const scrollEl = document.getElementById("hFilterStripScroll");
      if (!scrollEl) return;

      bindHorizontalFilterStripEvents(scrollEl);
      const list = getHorizontalFilterList();
      const sig = list.map(it => it.name + ":" + it.count).join("|");

      if (scrollEl.dataset.stripSig !== sig) {
        scrollEl.dataset.stripSig = sig;
        scrollEl.innerHTML = list.map(it => {
          const isConf = it.type === "confluence";
          const cls = [
            "h-filter-chip",
            isConf ? "is-confluence" : "",
            it.count > 0 ? "has-stocks" : "is-empty"
          ].filter(Boolean).join(" ");
          const safeTitle = String(it.name).replace(/"/g, "&quot;");
          const clickArg = isConf ? "'confluence', -1" : "'scan', " + it.idx;
          return '<button type="button" class="' + cls + '" data-htype="' + it.type + '" data-hidx="' + it.idx + '" title="' + safeTitle + '" onclick="selectHorizontalFilter(' + clickArg + ')">' +
            '<span>' + it.name + '</span>' +
            '<span class="h-filter-cnt">' + it.count + '</span>' +
          '</button>';
        }).join("");
      }

      let activeChip = null;
      scrollEl.querySelectorAll(".h-filter-chip").forEach(chip => {
        const type = chip.dataset.htype;
        const idx = Number(chip.dataset.hidx);
        const isActive = (type === "confluence" && activeMode === "confluence") ||
          (type === "scan" && activeMode === "scan" && activeIndex === idx);
        chip.classList.toggle("active", isActive);
        if (isActive) activeChip = chip;
      });

      if (scrollToActive && activeChip && document.body.classList.contains("sidebar-collapsed")) {
        requestAnimationFrame(() => {
          activeChip.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        });
      }
    }

    // ── Sidebar Render ───────────────────────────────────────
    function renderSidebar() {
      updateHeaderQuickLists();
      renderHorizontalFilterStrip(true);
      const container = document.getElementById("scanList");
      container.replaceChildren();
      container.classList.toggle("reorder-active", isScanReorderMode);

      // 1. Confluence Tab (Always First)
      const confDiv = document.createElement("div");
      confDiv.className = "scan-item confluence-special" + (activeMode === "confluence" ? " active" : "");
      confDiv.onclick = () => selectConfluence();
      confDiv.innerHTML =
        '<span class="scan-name" style="font-weight:600; color:var(--accent);">Confluence Strong</span>' +
        '<span class="scan-count" style="background:linear-gradient(135deg, #f59e0b, #ef4444); color:#fff;">' + confluenceStocks.length + '</span>';
      container.appendChild(confDiv);

      // Section Header with Reorder Controls
      let hasCustomOrder = false;
      try { hasCustomOrder = Boolean(localStorage.getItem(SCAN_ORDER_STORAGE_KEY)); } catch (_) {}
      const secRow = document.createElement("div");
      secRow.className = "sidebar-section-row";
      secRow.innerHTML =
        '<span class="sidebar-section-label" style="padding:0;">Filters (' + scanNames.length + ')</span>' +
        '<div style="display:flex; align-items:center; gap:4px;">' +
          (hasCustomOrder ? '<button type="button" class="sidebar-reorder-btn" onclick="resetScanOrder()" title="Reset to default filter order">↺</button>' : '') +
          '<button type="button" class="sidebar-reorder-btn' + (isScanReorderMode ? ' active' : '') + '" onclick="toggleScanReorderMode()" title="Reorder filters in UI">' + (isScanReorderMode ? '✓ Done' : '⇅ Order') + '</button>' +
        '</div>';
      container.appendChild(secRow);

      // 2. Individual Scans (Draggable + Arrow Reorderable)
      scanNames.forEach((name, idx) => {
        const stocks = data[name] || [];
        const count = stocks.length;
        const div = document.createElement("div");
        div.className = "scan-item" + (activeMode === "scan" && idx === activeIndex ? " active" : "") + (count > 0 ? " has-stocks" : "");
        div.draggable = true;
        div.onclick = () => selectScan(idx);
        div.ondragstart = (e) => {
          draggedScanIndex = idx;
          div.classList.add("dragging");
          if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
        };
        div.ondragover = (e) => {
          e.preventDefault();
          if (draggedScanIndex !== null && draggedScanIndex !== idx) {
            div.classList.add("drag-over");
          }
        };
        div.ondragleave = () => div.classList.remove("drag-over");
        div.ondrop = (e) => {
          e.preventDefault();
          div.classList.remove("drag-over");
          if (draggedScanIndex !== null && draggedScanIndex !== idx) {
            reorderScanTo(draggedScanIndex, idx);
          }
        };
        div.ondragend = () => {
          draggedScanIndex = null;
          document.querySelectorAll(".scan-item").forEach(el => el.classList.remove("dragging", "drag-over"));
        };

        const safeTitle = String(name).replace(/"/g, "&quot;");
        div.innerHTML =
          '<span class="scan-drag-handle" title="Drag to reorder">⋮⋮</span>' +
          '<span class="scan-name" title="' + safeTitle + '">' + name + '</span>' +
          '<span class="scan-count">' + count + '</span>';
        container.appendChild(div);
      });
    }

    function selectConfluence() {
      activeMode = "confluence";
      resetSearchInput();
      renderSidebar();
      renderContent();
    }

    function selectFavourites() {
      activeMode = "favourites";
      resetSearchInput();
      renderSidebar();
      renderContent();
    }

    function selectWatchlist() {
      activeMode = "watchlist";
      resetSearchInput();
      renderSidebar();
      renderContent();
      // Auto-fetch live quotes if any watchlist stock doesn't have a live quote in this session
      const needsLive = watchlist.some(w => !liveQuotesMap[(w.symbol || "").toUpperCase()]);
      if (needsLive && watchlist.length > 0) {
        updateLivePercentage(true);
      }
    }

    function selectSignals() {
      activeMode = "signals";
      resetSearchInput();
      renderSidebar();
      renderContent();
    }

    function setSignalScannerFilter(scannerName) {
      signalFilterScanner = (signalFilterScanner === scannerName) ? "ALL" : scannerName;
      renderContent();
    }

    function setSignalScannerFilterByIdx(idx) {
      const scanners = (signalTrackerData && signalTrackerData.scannerReport && Array.isArray(signalTrackerData.scannerReport.scanners))
        ? signalTrackerData.scannerReport.scanners
        : [];
      const target = scanners[idx];
      if (!target) return;
      setSignalScannerFilter(target.scanName);
    }

    function setSignalStatusFilter(statusKey) {
      signalFilterStatus = statusKey;
      renderContent();
    }

    function getHit5SignalsSummary() {
      const list = (signalTrackerData && Array.isArray(signalTrackerData.signals)) ? signalTrackerData.signals : [];
      const activeUnique = new Map();
      const hitUnique = new Map();

      list.forEach(sig => {
        const lm = getSignalLiveMetrics(sig);
        const hasData = (sig.daysElapsed || 0) >= 1 || (sig.latest && typeof sig.latest.peakPct === "number");
        if (!hasData) return;
        const key = (sig.scanDate || "") + "__" + (sig.symbol || "").toUpperCase();
        if (!activeUnique.has(key)) activeUnique.set(key, true);
        if (lm.peakPct >= 5) {
          if (!hitUnique.has(key)) {
            hitUnique.set(key, {
              sig,
              lm,
              matchedScanners: sig.scanName ? [sig.scanName] : []
            });
          } else {
            const existing = hitUnique.get(key);
            if (sig.scanName && !existing.matchedScanners.includes(sig.scanName)) {
              existing.matchedScanners.push(sig.scanName);
            }
            if (lm.peakPct > existing.lm.peakPct) existing.lm = lm;
          }
        }
      });

      const hits = Array.from(hitUnique.values())
        .sort((a, b) => (b.lm.peakPct - a.lm.peakPct) || String(b.sig.scanDate || "").localeCompare(String(a.sig.scanDate || "")));
      const activeCount = activeUnique.size;
      const rate = activeCount > 0 ? (hits.length / activeCount) * 100 : null;
      return { hits, activeCount, rate };
    }

    function openHit5Modal() {
      const backdrop = document.getElementById("hit5ModalBackdrop");
      const sub = document.getElementById("hit5ModalSubtitle");
      const body = document.getElementById("hit5ModalBody");
      if (!backdrop || !body) return;

      const summary = getHit5SignalsSummary();
      const hits = summary.hits;
      const activeTotal = summary.activeCount;
      if (sub) {
        sub.innerText = hits.length + " unique setup" + (hits.length === 1 ? "" : "s") + (activeTotal ? " out of " + activeTotal + " tracked" : "") + " hit +5% or higher within 15D";
      }

      if (hits.length === 0) {
        body.innerHTML = '<div style="padding:26px; text-align:center; color:var(--text-muted); font-size:0.82rem;">No signals have reached +5% peak gain within 15D yet.</div>';
      } else {
        const rowsHtml = hits.map(({ sig, lm, matchedScanners }, idx) => {
          const symAttr = String(sig.symbol || "").replace(/"/g, "&quot;");
          const scanLabel = matchedScanners.length > 1
            ? (matchedScanners[0] + " (+" + (matchedScanners.length - 1) + ")")
            : (sig.scanName || "-");
          const safeScanTitle = matchedScanners.join(", ") || "-";
          const curColor = lm.currentReturnPct > 0 ? "#10b981" : (lm.currentReturnPct < 0 ? "#ef4444" : "var(--text-muted)");
          return '<tr>' +
            '<td style="color:var(--text-muted); font-family:JetBrains Mono,monospace;">' + (idx + 1) + '</td>' +
            '<td><button type="button" class="symbol-pill" style="cursor:pointer; border:none;" data-sym="' + symAttr + '" onclick="openHit5StockChart(this.dataset.sym)" title="View Chart & Patterns">' + sig.symbol + '</button></td>' +
            '<td style="max-width:210px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + safeScanTitle.replace(/"/g, "&quot;") + '">' + scanLabel + '</td>' +
            '<td style="font-family:JetBrains Mono,monospace; color:var(--text-muted);">' + (sig.scanDateDisplay || sig.scanDate || "-") + '</td>' +
            '<td style="font-family:JetBrains Mono,monospace;">₹' + (sig.entryPriceFormatted || lm.entryPrice) + '</td>' +
            '<td style="font-family:JetBrains Mono,monospace; font-weight:800; color:#fbbf24;">+' + lm.peakPct.toFixed(2) + '%</td>' +
            '<td style="font-family:JetBrains Mono,monospace; font-weight:700; color:' + curColor + ';">' + fmtSignedPct(lm.currentReturnPct) + '</td>' +
            '<td style="text-align:center;"><a href="https://www.tradingview.com/chart/?symbol=NSE:' + encodeURIComponent(sig.symbol || "") + '" target="_blank" style="color:var(--accent); text-decoration:none; font-weight:700;">↗</a></td>' +
          '</tr>';
        }).join("");

        body.innerHTML = '<table class="hit5-table"><thead><tr>' +
          '<th>#</th><th>Stock</th><th>Scanner</th><th>Date</th><th>Entry</th><th>15D Peak</th><th>Latest %</th><th style="text-align:center;">TV</th>' +
          '</tr></thead><tbody>' + rowsHtml + '</tbody></table>';
      }
      if (typeof backdrop.showModal === "function") {
        if (!backdrop.open) backdrop.showModal();
      } else {
        backdrop.setAttribute("open", "");
      }
    }

    function closeHit5Modal() {
      const backdrop = document.getElementById("hit5ModalBackdrop");
      if (backdrop) {
        if (typeof backdrop.close === "function" && backdrop.open) backdrop.close();
        else backdrop.removeAttribute("open");
      }
    }

    function applyHit5TableFilter() {
      closeHit5Modal();
      signalFilterStatus = "HIT5";
      renderContent();
    }

    function openHit5StockChart(symbol) {
      closeHit5Modal();
      showCardForSymbol(symbol, null);
    }

    function fmtSignedPct(val) {
      if (val === null || val === undefined || isNaN(val)) return "-";
      const n = Number(val);
      return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
    }

    function getSignalLiveMetrics(sig) {
      const sym = (sig.symbol || "").toUpperCase();
      const liveInfo = liveQuotesMap[sym];
      const entry = parseNumeric(sig.entryPrice || sig.entryPriceFormatted);
      const baseLatest = sig.latest || {};
      let currentPrice = parseNumeric(baseLatest.currentPrice || entry);
      let currentReturnPct = typeof baseLatest.currentReturnPct === "number" ? baseLatest.currentReturnPct : 0;
      let isLive = false;

      if (liveInfo && typeof liveInfo.price === "number" && liveInfo.price > 0 && entry > 0) {
        currentPrice = liveInfo.price;
        currentReturnPct = ((liveInfo.price - entry) / entry) * 100;
        isLive = true;
      }

      const peakPct = Math.max(typeof baseLatest.peakPct === "number" ? baseLatest.peakPct : 0, currentReturnPct);
      return {
        entryPrice: entry,
        currentPrice,
        currentPriceFormatted: formatInrNum(currentPrice),
        currentReturnPct,
        peakPct,
        maxDrawdownPct: typeof baseLatest.maxDrawdownPct === "number" ? baseLatest.maxDrawdownPct : 0,
        isLive
      };
    }

    function formatHorizonCell(h) {
      if (!h || h.status !== "done") {
        const done = h ? (h.daysCompleted || 0) : 0;
        const req = h ? (h.daysRequired || 5) : 5;
        return '<span class="horizon-pill pending" title="Waiting for ' + req + ' trading days after signal date">⏳ ' + done + '/' + req + 'd</span>';
      }
      const r = h.returnPct || 0;
      const cls = r > 0 ? "win" : (r < 0 ? "loss" : "pending");
      const sign = r > 0 ? "▲ +" : (r < 0 ? "▼ " : "");
      const maxTxt = h.maxHighPct != null ? "Max +" + h.maxHighPct.toFixed(1) + "%" : "";
      const tip = "Close on " + (h.date || "-") + ": ₹" + (h.close || "-") + " | High: " + (h.maxHighPct != null ? fmtSignedPct(h.maxHighPct) : "-") + " | Low: " + (h.minLowPct != null ? fmtSignedPct(h.minLowPct) : "-");
      return '<span class="horizon-pill ' + cls + '" title="' + tip + '"><span>' + sign + Math.abs(r).toFixed(2) + '%</span>' + (maxTxt ? '<span class="horizon-sub">' + maxTxt + '</span>' : '') + '</span>';
    }

    function renderHorizonSummaryCell(hStat, pendingCount) {
      if (!hStat || !hStat.completed) {
        return '<div class="horizon-metric"><span class="horizon-wr" style="color:var(--text-muted);">Pending</span><span class="horizon-sub">' + (pendingCount || 0) + ' awaiting</span></div>';
      }
      const wrColor = hStat.winRate >= 60 ? "#10b981" : (hStat.winRate >= 45 ? "#f59e0b" : "#ef4444");
      const avgColor = (hStat.avgReturnPct || 0) >= 0 ? "#10b981" : "#ef4444";
      return '<div class="horizon-metric">' +
        '<span class="horizon-wr" style="color:' + wrColor + ';">' + hStat.winRate.toFixed(1) + '% <span style="font-weight:600; font-size:0.68rem; color:var(--text-muted);">(' + hStat.wins + '/' + hStat.completed + ')</span></span>' +
        '<span class="horizon-sub" style="color:' + avgColor + ';">Avg ' + fmtSignedPct(hStat.avgReturnPct) + '</span>' +
      '</div>';
    }

    function exportSignalsCsv() {
      const list = (signalTrackerData && Array.isArray(signalTrackerData.signals)) ? signalTrackerData.signals : [];
      if (!list.length) {
        showToast("No tracked signals to export yet.");
        return;
      }
      const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const header = ["SignalDate", "Scanner", "Symbol", "Company", "EntryPrice", "DaysElapsed", "LatestPrice", "LatestReturnPct", "5D_ReturnPct", "10D_ReturnPct", "15D_ReturnPct", "Peak15D_Pct", "MaxDrawdown_Pct"];
      const rows = list.map(s => {
        const lm = getSignalLiveMetrics(s);
        return [
          s.scanDate,
          s.scanName,
          s.symbol,
          s.name,
          lm.entryPrice,
          s.daysElapsed || 0,
          lm.currentPrice,
          lm.currentReturnPct != null ? lm.currentReturnPct.toFixed(2) : "",
          s.d5 && s.d5.status === "done" ? s.d5.returnPct : "Pending",
          s.d10 && s.d10.status === "done" ? s.d10.returnPct : "Pending",
          s.d15 && s.d15.status === "done" ? s.d15.returnPct : "Pending",
          lm.peakPct != null ? lm.peakPct.toFixed(2) : "",
          lm.maxDrawdownPct != null ? lm.maxDrawdownPct.toFixed(2) : ""
        ].map(esc).join(",");
      });
      const csv = [header.join(","), ...rows].join("\\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "conflux_signal_tracker_" + currentScanDate + ".csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("📥 Exported " + list.length + " signals to CSV!");
    }

    function renderSignalReportPanel() {
      const panel = document.getElementById("signalReportPanel");
      if (!panel) return;
      if (activeMode !== "signals") {
        panel.style.display = "none";
        return;
      }
      panel.style.display = "flex";

      const report = (signalTrackerData && signalTrackerData.scannerReport) || { overall: {}, scanners: [] };
      const ov = report.overall || {};
      const scanners = Array.isArray(report.scanners) ? report.scanners : [];
      const d5 = ov.d5 || {};
      const d10 = ov.d10 || {};
      const d15 = ov.d15 || {};

      const kpiHtml = '<div class="signal-kpi-grid">' +
        '<div class="signal-kpi-card">' +
          '<div class="signal-kpi-label">Total Logged Signals</div>' +
          '<div class="signal-kpi-value" style="color:#c084fc;">' + (ov.totalSignals || 0) + '</div>' +
          '<div class="signal-kpi-sub">' + (ov.pending5D || 0) + ' awaiting 5D close</div>' +
        '</div>' +
        '<div class="signal-kpi-card">' +
          '<div class="signal-kpi-label">5D Win Rate</div>' +
          '<div class="signal-kpi-value" style="color:' + (d5.completed ? (d5.winRate >= 50 ? '#10b981' : '#ef4444') : 'var(--text-muted)') + ';">' + (d5.completed ? d5.winRate.toFixed(1) + '%' : 'Pending') + '</div>' +
          '<div class="signal-kpi-sub">' + (d5.completed ? (d5.wins + '/' + d5.completed + ' wins • Avg ' + fmtSignedPct(d5.avgReturnPct)) : 'Unlocks after 5 trading days') + '</div>' +
        '</div>' +
        '<div class="signal-kpi-card">' +
          '<div class="signal-kpi-label">10D Win Rate</div>' +
          '<div class="signal-kpi-value" style="color:' + (d10.completed ? (d10.winRate >= 50 ? '#10b981' : '#ef4444') : 'var(--text-muted)') + ';">' + (d10.completed ? d10.winRate.toFixed(1) + '%' : 'Pending') + '</div>' +
          '<div class="signal-kpi-sub">' + (d10.completed ? (d10.wins + '/' + d10.completed + ' wins • Avg ' + fmtSignedPct(d10.avgReturnPct)) : 'Unlocks after 10 trading days') + '</div>' +
        '</div>' +
        '<div class="signal-kpi-card">' +
          '<div class="signal-kpi-label">15D Win Rate</div>' +
          '<div class="signal-kpi-value" style="color:' + (d15.completed ? (d15.winRate >= 50 ? '#10b981' : '#ef4444') : 'var(--text-muted)') + ';">' + (d15.completed ? d15.winRate.toFixed(1) + '%' : 'Pending') + '</div>' +
          '<div class="signal-kpi-sub">' + (d15.completed ? (d15.wins + '/' + d15.completed + ' wins • Avg ' + fmtSignedPct(d15.avgReturnPct)) : 'Unlocks after 15 trading days') + '</div>' +
        '</div>' +
        (() => {
          const h5 = getHit5SignalsSummary();
          return '<div class="signal-kpi-card clickable-kpi" onclick="openHit5Modal()" title="Click to view all unique stocks that hit +5% peak within 15D">' +
            '<div class="signal-kpi-label" style="display:flex; justify-content:space-between; align-items:center;"><span>+5% Peak Hit Rate</span><span style="color:#fbbf24; font-size:0.66rem;">View ↗</span></div>' +
            '<div class="signal-kpi-value" style="color:#fbbf24;">' + (h5.rate != null ? h5.rate.toFixed(1) + '%' : 'Pending') + '</div>' +
            '<div class="signal-kpi-sub">' + (h5.activeCount ? (h5.hits.length + '/' + h5.activeCount + ' unique hit +5% in 15D • Click list') : 'Starts next trading day') + '</div>' +
          '</div>';
        })() +
      '</div>';

      let scannerRowsHtml = "";
      if (scanners.length === 0) {
        scannerRowsHtml = '<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:16px;">Run a scan to start logging signals automatically.</td></tr>';
      } else {
        scannerRowsHtml = scanners.map((sc, scIdx) => {
          const isActive = signalFilterScanner === sc.scanName;
          const hitRateTxt = sc.hit5PctRate != null ? sc.hit5PctRate.toFixed(1) + '% (' + sc.hit5PctCount + ')' : 'Pending';
          const latestTxt = sc.latestAvgReturnPct != null ? fmtSignedPct(sc.latestAvgReturnPct) + ' (' + (sc.latestWinRate != null ? sc.latestWinRate.toFixed(0) + '% W' : '-') + ')' : 'Day 0';
          const latestColor = sc.latestAvgReturnPct != null ? (sc.latestAvgReturnPct >= 0 ? '#10b981' : '#ef4444') : 'var(--text-muted)';
          return '<tr class="scanner-report-row' + (isActive ? ' active-filter' : '') + '" onclick="setSignalScannerFilterByIdx(' + scIdx + ')" title="Click to filter signals">' +
            '<td><span style="font-weight:700; color:var(--text);">' + sc.scanName + '</span></td>' +
            '<td style="font-family:JetBrains Mono,monospace; font-weight:700;">' + sc.totalSignals + '</td>' +
            '<td>' + renderHorizonSummaryCell(sc.d5, sc.pending5D) + '</td>' +
            '<td>' + renderHorizonSummaryCell(sc.d10, sc.totalSignals - (sc.d10 ? sc.d10.completed : 0)) + '</td>' +
            '<td>' + renderHorizonSummaryCell(sc.d15, sc.totalSignals - (sc.d15 ? sc.d15.completed : 0)) + '</td>' +
            '<td style="font-family:JetBrains Mono,monospace; color:#fbbf24; font-weight:700;">' + hitRateTxt + '</td>' +
            '<td style="font-family:JetBrains Mono,monospace; color:' + latestColor + '; font-weight:700;">' + latestTxt + '</td>' +
          '</tr>';
        }).join("");
      }

      const reportCardHtml = '<div class="scanner-report-card">' +
        '<div class="scanner-report-header">' +
          '<div class="scanner-report-title">📊 Scanner-Wise Accuracy Report (5D / 10D / 15D)</div>' +
          '<div class="scanner-report-hint">Click any scanner row to filter the signal log below</div>' +
        '</div>' +
        '<div class="scanner-report-table-wrap">' +
          '<table class="scanner-report-table">' +
            '<thead><tr>' +
              '<th>Scanner</th>' +
              '<th>Signals</th>' +
              '<th>5D Accuracy</th>' +
              '<th>10D Accuracy</th>' +
              '<th>15D Accuracy</th>' +
              '<th>+5% Hit Rate</th>' +
              '<th>Latest Avg</th>' +
            '</tr></thead>' +
            '<tbody>' + scannerRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

      const statusOptions = [
        { key: "ALL", label: "All Signals" },
        { key: "HIT5", label: "🎯 +5% Peak Hit" },
        { key: "PENDING", label: "⏳ Pending (<5D)" },
        { key: "D5", label: "5D Done" },
        { key: "D10", label: "10D Done" },
        { key: "D15", label: "15D Done" },
        { key: "WINNERS", label: "✅ Winners" },
        { key: "LOSERS", label: "❌ Losers" }
      ];

      const statusChipsHtml = statusOptions.map(opt =>
        '<button type="button" class="signal-filter-chip' + (signalFilterStatus === opt.key ? ' active' : '') + '" onclick="setSignalStatusFilter(&quot;' + opt.key + '&quot;)">' + opt.label + '</button>'
      ).join("");

      const activeScannerResetHtml = signalFilterScanner !== "ALL"
        ? '<button type="button" class="mini-action-btn" onclick="setSignalScannerFilter(&quot;ALL&quot;)">✕ Filter: ' + signalFilterScanner + '</button>'
        : '';

      const filterBarHtml = '<div class="signal-filter-bar">' +
        '<div class="signal-filter-chips">' + statusChipsHtml + activeScannerResetHtml + '</div>' +
        '<div style="display:flex; gap:6px; align-items:center;">' +
          '<button type="button" class="mini-action-btn" onclick="updateLivePercentage()">🔄 Refresh Live %</button>' +
          '<button type="button" class="mini-action-btn" onclick="exportSignalsCsv()">📥 Export CSV</button>' +
        '</div>' +
      '</div>';

      panel.innerHTML = kpiHtml + reportCardHtml + filterBarHtml;
    }

    function selectScan(idx) {
      activeMode = "scan";
      activeIndex = idx;
      resetSearchInput();
      renderSidebar();
      renderContent();
    }

    let _searchUserFocused = false;
    function syncSearchClearBtn(val) {
      const btn = document.getElementById("searchClearBtn");
      if (btn) btn.hidden = !(val && String(val).length > 0);
    }

    function resetSearchInput() {
      searchQuery = "";
      const el = document.getElementById("searchInput");
      if (el) el.value = "";
      syncSearchClearBtn("");
    }

    function clearSearchInput() {
      resetSearchInput();
      const el = document.getElementById("searchInput");
      if (el) el.focus();
      renderContent();
    }

    function guardSearchAutofill() {
      const el = document.getElementById("searchInput");
      if (!el) return;
      if (!_searchUserFocused && document.activeElement !== el && el.value) {
        resetSearchInput();
        renderContent();
      } else {
        syncSearchClearBtn(el.value);
      }
    }

    (function initSearchAutofillGuard() {
      const el = document.getElementById("searchInput");
      if (!el) return;
      el.addEventListener("focus", () => { _searchUserFocused = true; });
      el.addEventListener("pointerdown", () => { _searchUserFocused = true; });
      el.addEventListener("keydown", () => { _searchUserFocused = true; });
      window.addEventListener("pageshow", guardSearchAutofill);
      window.addEventListener("load", () => {
        guardSearchAutofill();
        setTimeout(guardSearchAutofill, 150);
        setTimeout(guardSearchAutofill, 500);
      });
      guardSearchAutofill();
    })();

    function onSearchChange(val) {
      const el = document.getElementById("searchInput");
      if (!_searchUserFocused && el && document.activeElement !== el && val) {
        resetSearchInput();
        return;
      }
      searchQuery = String(val || "").trim().toLowerCase();
      syncSearchClearBtn(val);
      renderContent();
    }

    // ── Dynamic Table Headers & Sorting Logic ────────────────
    function renderTableHeaders() {
      const headerRow = document.getElementById("tableHeaderRow");
      if (!headerRow) return;

      if (activeMode === "watchlist") {
        headerRow.innerHTML = \`
          <th style="width: 28px;">#</th>
          <th onclick="sortTable('symbol')">Symbol <span class="sort-arrow" id="sort-symbol">↕</span></th>
          <th onclick="sortTable('name')">Company <span class="sort-arrow" id="sort-name">↕</span></th>
          <th onclick="sortTable('filterDate')">Filter &amp; Date <span class="sort-arrow" id="sort-filterDate">↕</span></th>
          <th onclick="sortTable('price')">LTP (₹) <span class="sort-arrow" id="sort-price">↕</span></th>
          <th onclick="sortTable('sinceFilter')">Since Filter <span class="sort-arrow" id="sort-sinceFilter">↕</span></th>
          <th onclick="sortTable('change')">Chg % <span class="sort-arrow" id="sort-change">↕</span></th>
          <th onclick="sortTable('volume')">Volume <span class="sort-arrow" id="sort-volume">↕</span></th>
          <th onclick="sortTable('delivery')">Deliv % <span class="sort-arrow" id="sort-delivery">↕</span></th>
          <th style="width: 40px; text-align: center;">TV</th>
          <th onclick="sortTable('liveChange')">Live % <span class="sort-arrow" id="sort-liveChange">↕</span></th>
        \`;
      } else if (activeMode === "signals") {
        headerRow.innerHTML = \`
          <th style="width: 28px;">#</th>
          <th onclick="sortTable('symbol')">Symbol <span class="sort-arrow" id="sort-symbol">↕</span></th>
          <th onclick="sortTable('scanName')">Scanner &amp; Date <span class="sort-arrow" id="sort-scanName">↕</span></th>
          <th onclick="sortTable('entryPrice')">Entry ₹ <span class="sort-arrow" id="sort-entryPrice">↕</span></th>
          <th onclick="sortTable('latestPct')">Latest % <span class="sort-arrow" id="sort-latestPct">↕</span></th>
          <th onclick="sortTable('d5Pct')">5D % <span class="sort-arrow" id="sort-d5Pct">↕</span></th>
          <th onclick="sortTable('d10Pct')">10D % <span class="sort-arrow" id="sort-d10Pct">↕</span></th>
          <th onclick="sortTable('d15Pct')">15D % <span class="sort-arrow" id="sort-d15Pct">↕</span></th>
          <th onclick="sortTable('peakPct')">Peak (15D) <span class="sort-arrow" id="sort-peakPct">↕</span></th>
          <th style="width: 40px; text-align: center;">TV</th>
        \`;
      } else {
        headerRow.innerHTML = \`
          <th style="width: 35px;">#</th>
          <th onclick="sortTable('symbol')">Symbol <span class="sort-arrow" id="sort-symbol">↕</span></th>
          <th onclick="sortTable('name')">Company Name <span class="sort-arrow" id="sort-name">↕</span></th>
          <th onclick="sortTable('price')">LTP (₹) <span class="sort-arrow" id="sort-price">↕</span></th>
          <th onclick="sortTable('change')">Change % <span class="sort-arrow" id="sort-change">↕</span></th>
          <th onclick="sortTable('volume')">Volume <span class="sort-arrow" id="sort-volume">↕</span></th>
          <th onclick="sortTable('delivery')">Delivery % <span class="sort-arrow" id="sort-delivery">↕</span></th>
          <th style="width: 40px; text-align: center;">TV</th>
          <th onclick="sortTable('liveChange')">Live % Change <span class="sort-arrow" id="sort-liveChange">↕</span></th>
        \`;
      }
      updateSortHeaders();
    }

    function sortTable(column) {
      if (sortColumn === column) {
        sortDirection = sortDirection === "asc" ? "desc" : "asc";
      } else {
        sortColumn = column;
        sortDirection = (column === "change" || column === "volume" || column === "price" || column === "delivery" || column === "liveChange" || column === "sinceFilter" || column === "filterDate" || column === "entryPrice" || column === "latestPct" || column === "d5Pct" || column === "d10Pct" || column === "d15Pct" || column === "peakPct") ? "desc" : "asc";
      }
      updateSortHeaders();
      renderContent();
    }

    function updateSortHeaders() {
      ["symbol", "name", "filterDate", "price", "sinceFilter", "change", "volume", "delivery", "liveChange", "scanName", "entryPrice", "latestPct", "d5Pct", "d10Pct", "d15Pct", "peakPct"].forEach(col => {
        const th = document.getElementById("sort-" + col);
        if (!th) return;
        const parentTh = th.parentElement;
        if (sortColumn === col) {
          parentTh.classList.add("sorted");
          parentTh.setAttribute("aria-sort", sortDirection === "asc" ? "ascending" : "descending");
          th.innerText = sortDirection === "asc" ? "▲" : "▼";
        } else {
          parentTh.classList.remove("sorted");
          parentTh.removeAttribute("aria-sort");
          th.innerText = "↕";
        }
      });
    }

    function parseNumeric(val) {
      if (!val) return 0;
      const str = String(val).replace(/,/g, "").replace(/₹/g, "").replace(/%/g, "").trim();
      return parseFloat(str) || 0;
    }

    function getActiveNseTradingDateIst() {
      const now = new Date();
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
      const parts = {};
      fmt.formatToParts(now).forEach(p => { parts[p.type] = p.value; });
      const hh = parseInt(parts.hour, 10) || 0;
      const mm = parseInt(parts.minute, 10) || 0;
      const d = new Date(Date.UTC(parseInt(parts.year, 10), parseInt(parts.month, 10) - 1, parseInt(parts.day, 10)));
      const dayOfWeek = d.getUTCDay(); // 0=Sun, 6=Sat

      if (dayOfWeek === 6) {
        d.setUTCDate(d.getUTCDate() - 1);
      } else if (dayOfWeek === 0) {
        d.setUTCDate(d.getUTCDate() - 2);
      } else if (hh < 9 || (hh === 9 && mm < 15)) {
        d.setUTCDate(d.getUTCDate() - (dayOfWeek === 1 ? 3 : 1));
      }
      return d.toISOString().split("T")[0];
    }

    function applyLiveCandleUpdate(symbol, quote) {
      const sym = (symbol || "").toUpperCase();
      if (!sym || !quote) return;
      const o = Number(quote.open);
      const h = Number(quote.high);
      const l = Number(quote.low);
      const c = Number(quote.price);
      const v = Number(quote.volume) || 0;
      if (!(o > 0 && h > 0 && l > 0 && c > 0)) return;

      const candles = getCandlesForSymbol(sym);
      const liveDate = getActiveNseTradingDateIst();
      const last = candles[candles.length - 1];
      const sameOhlc = last &&
        Math.abs(last.open - o) <= 0.02 &&
        Math.abs(last.high - h) <= 0.02 &&
        Math.abs(last.low - l) <= 0.02 &&
        Math.abs(last.close - c) <= 0.02;

      if (sameOhlc) {
        if (v > 0) last.volume = v;
      } else if (last && last.time === liveDate) {
        last.open = Math.round(o * 100) / 100;
        last.high = Math.round(h * 100) / 100;
        last.low = Math.round(l * 100) / 100;
        last.close = Math.round(c * 100) / 100;
        if (v > 0) last.volume = v;
      } else if (!last || liveDate > last.time) {
        candles.push({
          time: liveDate,
          open: Math.round(o * 100) / 100,
          high: Math.round(h * 100) / 100,
          low: Math.round(l * 100) / 100,
          close: Math.round(c * 100) / 100,
          volume: v
        });
      }

      delete patternCache[sym];
      Object.keys(setupScoreCache).forEach(k => {
        if (k.startsWith(sym + "__")) delete setupScoreCache[k];
      });
    }

    function applyLiveQuoteToStockRow(s) {
      if (!s || !s.symbol) return s;
      const lq = liveQuotesMap[s.symbol.toUpperCase()];
      if (!lq || typeof lq.price !== "number" || lq.price <= 0) return s;
      return {
        ...s,
        _scanPrice: s.price,
        price: formatInrNum(lq.price),
        change: typeof lq.change === "number" ? ((lq.change >= 0 ? "+" : "") + lq.change.toFixed(2) + "%") : s.change,
        volume: lq.volume ? formatInrNum(lq.volume) : s.volume
      };
    }

    function getActiveStocksList() {
      if (activeMode === "confluence") {
        return confluenceStocks.map(applyLiveQuoteToStockRow);
      } else if (activeMode === "favourites") {
        return favourites.map(f => {
          const liveScan = confluenceMap[f.symbol];
          const merged = liveScan ? { ...f, ...liveScan, sourceFilter: f.sourceFilter, matchedFilters: f.matchedFilters } : { ...f };
          return applyLiveQuoteToStockRow(merged);
        });
      } else if (activeMode === "watchlist") {
        return watchlist.map(w => {
          const wm = getWatchlistMetrics(w);
          return {
            ...w,
            price: wm.currentPriceFormatted,
            change: wm.dayChange,
            volume: wm.volume,
            delivery: wm.delivery,
            _wm: wm
          };
        });
      } else if (activeMode === "signals") {
        let list = (signalTrackerData && Array.isArray(signalTrackerData.signals)) ? [...signalTrackerData.signals] : [];
        if (signalFilterScanner !== "ALL") {
          list = list.filter(sig => sig.scanName === signalFilterScanner);
        }
        if (signalFilterStatus === "HIT5") {
          list = list.filter(sig => {
            const lm = getSignalLiveMetrics(sig);
            const hasData = (sig.daysElapsed || 0) >= 1 || (sig.latest && typeof sig.latest.peakPct === "number");
            return hasData && lm.peakPct >= 5;
          });
        } else if (signalFilterStatus === "PENDING") {
          list = list.filter(sig => !sig.d5 || sig.d5.status !== "done");
        } else if (signalFilterStatus === "D5") {
          list = list.filter(sig => sig.d5 && sig.d5.status === "done");
        } else if (signalFilterStatus === "D10") {
          list = list.filter(sig => sig.d10 && sig.d10.status === "done");
        } else if (signalFilterStatus === "D15") {
          list = list.filter(sig => sig.d15 && sig.d15.status === "done");
        } else if (signalFilterStatus === "WINNERS") {
          list = list.filter(sig => {
            const lm = getSignalLiveMetrics(sig);
            const ref = (sig.d15 && sig.d15.status === "done") ? sig.d15.returnPct
              : ((sig.d10 && sig.d10.status === "done") ? sig.d10.returnPct
              : ((sig.d5 && sig.d5.status === "done") ? sig.d5.returnPct : lm.currentReturnPct));
            return ref > 0;
          });
        } else if (signalFilterStatus === "LOSERS") {
          list = list.filter(sig => {
            const lm = getSignalLiveMetrics(sig);
            const ref = (sig.d15 && sig.d15.status === "done") ? sig.d15.returnPct
              : ((sig.d10 && sig.d10.status === "done") ? sig.d10.returnPct
              : ((sig.d5 && sig.d5.status === "done") ? sig.d5.returnPct : lm.currentReturnPct));
            return ref < 0;
          });
        }
        // Deduplicate by (scanDate, symbol) so the same stock never repeats twice on the same date
        const dedupedMap = new Map();
        list.forEach(sig => {
          const sym = (sig.symbol || "").toUpperCase();
          const key = (sig.scanDate || "") + "__" + sym;
          if (!dedupedMap.has(key)) {
            dedupedMap.set(key, {
              ...sig,
              matchedScanners: sig.scanName ? [sig.scanName] : []
            });
          } else {
            const existing = dedupedMap.get(key);
            if (sig.scanName && !existing.matchedScanners.includes(sig.scanName)) {
              existing.matchedScanners.push(sig.scanName);
            }
          }
        });

        return Array.from(dedupedMap.values()).map(sig => ({
          ...sig,
          price: sig.entryPriceFormatted,
          change: sig.entryChange,
          volume: sig.entryVolume,
          delivery: sig.entryDelivery,
          _sm: getSignalLiveMetrics(sig)
        }));
      } else {
        const scanName = scanNames[activeIndex];
        return (data[scanName] || []).map(applyLiveQuoteToStockRow);
      }
    }

    // ── Content Render ───────────────────────────────────────
    const TRASH_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>';

    function renderContent() {
      if (activeMode !== "watchlist" && (sortColumn === "sinceFilter" || sortColumn === "filterDate")) {
        sortColumn = null;
      }
      if (activeMode !== "signals" && ["scanName", "entryPrice", "latestPct", "d5Pct", "d10Pct", "d15Pct", "peakPct"].includes(sortColumn)) {
        sortColumn = null;
      }
      const tcEl = document.getElementById("tableContainer");
      if (tcEl) {
        tcEl.classList.toggle("watchlist-mode", activeMode === "watchlist");
        tcEl.classList.toggle("signals-mode", activeMode === "signals");
      }
      renderTableHeaders();
      renderSignalReportPanel();
      let stocks = getActiveStocksList();
      let title = "";
      let desc = "";
      const ctxBar = document.getElementById("listContextBar");

      if (activeMode === "confluence") {
        title = "High Confluence Stocks";
        desc = \`\${confluenceStocks.length} stocks matched multiple filters simultaneously!\`;
        if (ctxBar) ctxBar.style.display = "none";
      } else if (activeMode === "favourites") {
        title = "⭐ Scan Favourites";
        desc = \`\${stocks.length} picked stock\${stocks.length === 1 ? '' : 's'} • Auto-resets when next scan runs\`;
        if (ctxBar) {
          ctxBar.className = "list-context-bar fav-bar";
          ctxBar.style.display = "flex";
          ctxBar.innerHTML = \`
            <div class="context-info">
              <span class="context-stat-pill" style="color:#facc15; border-color:rgba(250,204,21,0.3);">⭐ Session Picks: \${stocks.length}</span>
              <span>Scan Date: <b>\${currentScanDateDisplay}</b> • Automatically resets on next scan run</span>
            </div>
            \${stocks.length > 0 ? '<div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;"><button type="button" class="mini-action-btn pat-refresh-btn" id="updateSavedPatBtn" onclick="updateSavedListPatterns(&quot;favourites&quot;)" title="Refresh latest candles & detect updated patterns while keeping Prev patterns">🔄 Update Patterns</button><button type="button" class="mini-action-btn danger" onclick="clearFavourites()">' + TRASH_SVG + ' Clear Favourites</button></div>' : ''}
          \`;
        }
      } else if (activeMode === "watchlist") {
        title = "👁️ Long-Term Watchlist";
        desc = \`\${stocks.length} watched stock\${stocks.length === 1 ? '' : 's'} • Persistent until manually deleted\`;
        if (ctxBar) {
          let gainers = 0, losers = 0, totalMove = 0;
          stocks.forEach(item => {
            const pct = item._wm ? item._wm.movementPct : 0;
            if (pct > 0.001) gainers++;
            else if (pct < -0.001) losers++;
            totalMove += pct;
          });
          const avgMove = stocks.length > 0 ? (totalMove / stocks.length) : 0;
          const avgColor = avgMove >= 0 ? "#10b981" : "#ef4444";
          const avgSign = avgMove >= 0 ? "+" : "";
          ctxBar.className = "list-context-bar watch-bar";
          ctxBar.style.display = "flex";
          ctxBar.innerHTML = \`
            <div class="context-info">
              <span class="context-stat-pill" style="color:#34d399; border-color:rgba(16,185,129,0.3);">👁️ Tracking: \${stocks.length}</span>
              \${stocks.length > 0 ? \`
                <span class="context-stat-pill" style="color:#10b981;">▲ Gainers: \${gainers}</span>
                <span class="context-stat-pill" style="color:#ef4444;">▼ Losers: \${losers}</span>
                <span class="context-stat-pill" style="color:\${avgColor};">Avg Move: \${avgSign}\${avgMove.toFixed(2)}%</span>
              \` : '<span>Tap 👁️ on any stock row or chart popup to watch long-term</span>'}
            </div>
            \${stocks.length > 0 ? '<div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;"><button type="button" class="mini-action-btn pat-refresh-btn" id="updateSavedPatBtn" onclick="updateSavedListPatterns(&quot;watchlist&quot;)" title="Refresh latest candles & detect updated patterns while keeping Prev patterns">🔄 Update Patterns</button><button type="button" class="mini-action-btn" onclick="updateLivePercentage()">🔄 Refresh Live Movement</button></div>' : ''}
          \`;
        }
      } else if (activeMode === "signals") {
        title = "🎯 Auto-Signal Tracker";
        const totalAll = (signalTrackerData && Array.isArray(signalTrackerData.signals)) ? signalTrackerData.signals.length : 0;
        desc = "Auto-logged " + totalAll + " scan signals • 5D / 10D / 15D accuracy tracker";
        if (ctxBar) ctxBar.style.display = "none";
      } else {
        const scanName = scanNames[activeIndex];
        title = scanName;
        desc = \`\${stocks.length} stocks matched this scan (\${currentScanDateDisplay})\`;
        if (ctxBar) ctxBar.style.display = "none";
      }

      // Filter by Search Query
      if (searchQuery) {
        stocks = stocks.filter(s =>
          (s.symbol || "").toLowerCase().includes(searchQuery) ||
          (s.name || "").toLowerCase().includes(searchQuery) ||
          (s.filterName || "").toLowerCase().includes(searchQuery) ||
          (s.sourceFilter || "").toLowerCase().includes(searchQuery) ||
          (s.scanName || "").toLowerCase().includes(searchQuery) ||
          (s.scanDateDisplay || "").toLowerCase().includes(searchQuery)
        );
      }

      // Compute A+ Trade Quality Score for non-signal views
      let aplusCount = 0;
      if (activeMode !== "signals") {
        stocks.forEach(s => {
          s._setup = computeSetupScore(s.symbol, s);
          if (s._setup && s._setup.score >= 75) aplusCount++;
        });
      } else {
        // Count A+ across unique scan stocks when viewing Signal Tracker
        Object.values(confluenceMap).forEach(s => {
          const sc = computeSetupScore(s.symbol, s);
          if (sc && sc.score >= 75) aplusCount++;
        });
      }
      const aplusCountEl = document.getElementById("hdrAplusCount");
      if (aplusCountEl) aplusCountEl.innerText = String(aplusCount);
      const aplusBtnEl = document.getElementById("hdrAplusBtn");
      if (aplusBtnEl) aplusBtnEl.classList.toggle("active", onlyAplusFilter && activeMode !== "signals");

      if (onlyAplusFilter && activeMode !== "signals") {
        stocks = stocks.filter(s => s._setup && s._setup.score >= 75);
        desc = desc + " • 🔥 Filtered to " + stocks.length + " A+ Setup" + (stocks.length === 1 ? "" : "s") + " (Score ≥ 75)";
        if (!sortColumn) {
          stocks.sort((a, b) => (b._setup ? b._setup.score : 0) - (a._setup ? a._setup.score : 0));
        }
      }

      // Apply Sorting
      if (sortColumn) {
        stocks.sort((a, b) => {
          let aVal, bVal;
          if (sortColumn === "symbol" || sortColumn === "name" || sortColumn === "scanName") {
            aVal = (a[sortColumn] || "").toLowerCase();
            bVal = (b[sortColumn] || "").toLowerCase();
            return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          } else if (sortColumn === "sinceFilter") {
            aVal = a._wm ? a._wm.movementPct : 0;
            bVal = b._wm ? b._wm.movementPct : 0;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "filterDate") {
            aVal = a.addedTimestamp || 0;
            bVal = b.addedTimestamp || 0;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "entryPrice") {
            aVal = a._sm ? a._sm.entryPrice : parseNumeric(a.entryPrice);
            bVal = b._sm ? b._sm.entryPrice : parseNumeric(b.entryPrice);
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "latestPct") {
            aVal = a._sm ? a._sm.currentReturnPct : -99999;
            bVal = b._sm ? b._sm.currentReturnPct : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "d5Pct") {
            aVal = (a.d5 && a.d5.status === "done") ? a.d5.returnPct : -99999;
            bVal = (b.d5 && b.d5.status === "done") ? b.d5.returnPct : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "d10Pct") {
            aVal = (a.d10 && a.d10.status === "done") ? a.d10.returnPct : -99999;
            bVal = (b.d10 && b.d10.status === "done") ? b.d10.returnPct : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "d15Pct") {
            aVal = (a.d15 && a.d15.status === "done") ? a.d15.returnPct : -99999;
            bVal = (b.d15 && b.d15.status === "done") ? b.d15.returnPct : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "peakPct") {
            aVal = a._sm ? a._sm.peakPct : -99999;
            bVal = b._sm ? b._sm.peakPct : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else if (sortColumn === "liveChange") {
            const aLive = liveQuotesMap[(a.symbol || "").toUpperCase()];
            const bLive = liveQuotesMap[(b.symbol || "").toUpperCase()];
            aVal = (aLive && typeof aLive.change === "number") ? aLive.change : -99999;
            bVal = (bLive && typeof bLive.change === "number") ? bLive.change : -99999;
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          } else {
            aVal = parseNumeric(a[sortColumn]);
            bVal = parseNumeric(b[sortColumn]);
            return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
          }
        });
      }

      document.getElementById("activeScanName").innerText = title;
      document.getElementById("activeScanDesc").innerText = desc;

      const copyBtn = document.getElementById("copyScanBtn");
      copyBtn.innerText = \`📋 Copy (\${stocks.length})\`;

      const tbody = document.getElementById("stocksTable");
      const emptyNotice = document.getElementById("emptyNotice");
      const emptyText = document.getElementById("emptyNoticeText");
      tbody.replaceChildren();

      if (stocks.length === 0) {
        if (emptyText) {
          if (activeMode === "favourites" && !searchQuery) {
            emptyText.innerText = "No Favourites picked yet. Click ⭐ on any stock to save it for this scan session (auto-resets on next scan).";
          } else if (activeMode === "watchlist" && !searchQuery) {
            emptyText.innerText = "Your long-term Watchlist is empty. Click 👁️ on any stock to track its filter entry date and movement % over time.";
          } else if (activeMode === "signals" && !searchQuery) {
            emptyText.innerText = "No signals match the selected scanner/status filter yet.";
          } else {
            emptyText.innerText = "No stocks matched your search/filter.";
          }
        }
        emptyNotice.style.display = "block";
        return;
      }
      emptyNotice.style.display = "none";

      stocks.forEach((s, i) => {
        const tr = document.createElement("tr");
        tr.className = "stock-row";
        tr.setAttribute("data-symbol", s.symbol);

        const changeVal = parseNumeric(s.change);
        const changeClass = changeVal >= 0 ? "positive" : "negative";
        const tvUrl = "https://www.tradingview.com/chart/?symbol=NSE:" + encodeURIComponent(s.symbol || "");

        const confInfo = confluenceMap[s.symbol];
        let confluenceHtml = "";
        if (confInfo && confInfo.count > 1) {
          confluenceHtml = \`<span class="confluence-badge" title="Matched in: \${confInfo.scans.join(', ')}">\${confInfo.count}x</span>\`;
        }

        let extraTags = "";
        if (activeMode === "confluence" && confInfo && confInfo.scans) {
          extraTags = \`<div class="filter-tags">\${confInfo.scans.map(f => \`<span class="filter-tag">\${f}</span>\`).join('')}</div>\`;
        } else if (activeMode === "favourites") {
          const filters = (s.matchedFilters && s.matchedFilters.length) ? s.matchedFilters : (s.sourceFilter ? [s.sourceFilter] : []);
          if (filters.length) {
            extraTags = \`<div class="filter-tags">\${filters.map(f => \`<span class="filter-tag">\${f}</span>\`).join('')}</div>\`;
          }
        }

        const delivVal = parseNumeric(s.delivery);
        let delivClass = "delivery-low";
        if (delivVal >= 50) {
          delivClass = "delivery-high";
        } else if (delivVal >= 30) {
          delivClass = "delivery-mid";
        }

        const liveInfo = liveQuotesMap[(s.symbol || "").toUpperCase()];
        let liveHtml = "";
        if (liveInfo && typeof liveInfo.change === "number") {
          const isPos = liveInfo.change > 0;
          const isZero = Math.abs(liveInfo.change) < 0.001;
          const lClass = isZero ? "live-neutral" : (isPos ? "live-positive" : "live-negative");
          const sign = isPos ? "▲ +" : (isZero ? "" : "▼ ");
          const tip = "Live: ₹" + (liveInfo.price != null ? liveInfo.price : "-") + " | " + (liveInfo.change >= 0 ? "+" : "") + liveInfo.change.toFixed(2) + "% | Vol: " + (liveInfo.volume ? Number(liveInfo.volume).toLocaleString("en-IN") : "-") + (liveInfo.updatedAt ? " (" + liveInfo.updatedAt + ")" : "");
          liveHtml = '<span class="live-pill ' + lClass + '" title="' + tip + '">' + sign + Math.abs(liveInfo.change).toFixed(2) + '%</span>';
        } else {
          liveHtml = '<span class="live-pill live-neutral" style="opacity:0.6; cursor:pointer;" onclick="event.stopPropagation(); updateLivePercentage()" title="Click Live % button above to fetch live prices">—</span>';
        }

        const favActive = isFavourite(s.symbol);
        const watchActive = isInWatchlist(s.symbol);
        const favBtnHtml = \`<button type="button" class="stock-fav-btn\${favActive ? ' active' : ''}" onclick="event.stopPropagation(); toggleFavourite('\${s.symbol}')" title="\${favActive ? 'Remove from Favourites' : 'Add to Favourites (resets on next scan)'}">\${favActive ? '★' : '☆'}</button>\`;
        const watchOrDeleteBtnHtml = activeMode === "watchlist"
          ? \`<button type="button" class="stock-delete-btn" onclick="event.stopPropagation(); removeFromWatchlist('\${s.symbol}')" title="Delete \${s.symbol} from Watchlist">\${TRASH_SVG}</button>\`
          : \`<button type="button" class="stock-watch-btn\${watchActive ? ' active' : ''}" onclick="event.stopPropagation(); toggleWatchlist('\${s.symbol}')" title="\${watchActive ? 'In Long-Term Watchlist (Click to remove)' : 'Add to Long-Term Watchlist'}">👁️</button>\`;

        if (activeMode === "signals" && s._sm) {
          const sm = s._sm;
          const latRet = sm.currentReturnPct || 0;
          const latClass = (s.daysElapsed || 0) === 0 && !sm.isLive
            ? "movement-flat"
            : (latRet > 0.01 ? "movement-pos" : (latRet < -0.01 ? "movement-neg" : "movement-flat"));
          const latSign = latRet > 0 ? "▲ +" : (latRet < 0 ? "▼ " : "");
          const peakClass = sm.peakPct >= 5 ? "win" : (sm.peakPct > 0 ? "win" : "pending");
          const peakHtml = (s.daysElapsed || 0) === 0 && !sm.isLive
            ? '<span class="horizon-pill pending">Day 0</span>'
            : '<div style="display:flex; flex-direction:column; align-items:flex-start; gap:2px;">' +
                '<span class="horizon-pill ' + peakClass + '">+' + Math.max(0, sm.peakPct).toFixed(2) + '%</span>' +
                (sm.peakPct >= 5 ? '<span class="peak-hit-badge">🔥 +5% Hit</span>' : '') +
              '</div>';
          const sigScanners = (s.matchedScanners && s.matchedScanners.length) ? s.matchedScanners : [s.scanName || "-"];
          const sigBadgeHtml = sigScanners.length > 1
            ? '<span class="confluence-badge" title="Matched in: ' + sigScanners.join(', ') + '">' + sigScanners.length + 'x</span>'
            : confluenceHtml;
          const sigScannerBullets = sigScanners.map(fn => '<span class="filter-tag" title="' + fn + '">' + fn + '</span>').join('');

          tr.innerHTML =
            '<td style="color:var(--text-muted); font-size:0.74rem;">' + (i + 1) + '</td>' +
            '<td>' +
              '<div style="display:flex; align-items:center; flex-wrap:nowrap;">' +
                '<span class="symbol-pill" onmouseenter="onSymbolEnter(event, &quot;' + s.symbol + '&quot;)" onmouseleave="onSymbolLeave()" onclick="onSymbolClick(event, &quot;' + s.symbol + '&quot;)" title="Hover to view PineScript Chart | Click to Pin">' + s.symbol + '</span>' +
                sigBadgeHtml +
              '</div>' +
              '<div class="stock-actions-row">' +
                favBtnHtml +
                watchOrDeleteBtnHtml +
                '<button type="button" class="stock-analyze-btn" onclick="event.stopPropagation(); analyzeStockAuto(&quot;' + s.symbol + '&quot;)" title="Auto-capture & analyze ' + s.symbol + ' in Patternlytics">✨</button>' +
                '<button type="button" class="stock-copy-btn" onclick="event.stopPropagation(); copySymbolSingle(&quot;' + s.symbol + '&quot;, this)" title="Copy NSE:' + s.symbol + ' to clipboard for TradingView">' +
                  '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
                '</button>' +
              '</div>' +
            '</td>' +
            '<td>' +
              '<div class="filter-date-cell">' +
                '<span class="filter-date-sub">📅 ' + (s.scanDateDisplay || s.scanDate || "-") + ' • ' + (s.daysElapsed || 0) + 'd</span>' +
                '<div class="filter-tags">' + sigScannerBullets + '</div>' +
              '</div>' +
            '</td>' +
            '<td class="price">₹' + (s.entryPriceFormatted || "-") + '<span class="entry-price-sub" style="font-weight:400;">' + (s.name || "") + '</span></td>' +
            '<td>' +
              '<div class="movement-pill ' + latClass + '" title="Entry: ₹' + (s.entryPriceFormatted || "-") + ' → Latest: ₹' + sm.currentPriceFormatted + (sm.isLive ? ' (Live)' : '') + '">' +
                '<span>' + ((s.daysElapsed || 0) === 0 && !sm.isLive ? 'Day 0' : (latSign + Math.abs(latRet).toFixed(2) + '%')) + '</span>' +
                '<span class="movement-abs-sub">₹' + sm.currentPriceFormatted + (sm.isLive ? ' LIVE' : '') + '</span>' +
              '</div>' +
            '</td>' +
            '<td>' + formatHorizonCell(s.d5) + '</td>' +
            '<td>' + formatHorizonCell(s.d10) + '</td>' +
            '<td>' + formatHorizonCell(s.d15) + '</td>' +
            '<td>' + peakHtml + '</td>' +
            '<td style="text-align:center;">' +
              '<a href="' + tvUrl + '" target="_blank" class="open-chart-btn" onclick="event.stopPropagation()" title="Open ' + s.symbol + ' in TradingView">' +
                '<svg class="tv-logo-svg" role="img" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M15.8654 8.2789c0 1.3541 -1.0978 2.4519 -2.452 2.4519 -1.354 0 -2.4519 -1.0978 -2.4519 -2.452 0 -1.354 1.0978 -2.4518 2.452 -2.4518 1.3541 0 2.4519 1.0977 2.4519 2.4519zM9.75 6H0v4.9038h4.8462v7.2692H9.75Zm8.5962 0H24l-5.1058 12.173h-5.6538z"/></svg>' +
              '</a>' +
            '</td>';
          tbody.appendChild(tr);
          return;
        }

        let watchlistColsBeforePrice = "";
        let watchlistColsAfterPrice = "";
        let priceSubHtml = "";

        if (activeMode === "watchlist" && s._wm) {
          const wm = s._wm;
          const rawFilters = (s.matchedFilters && s.matchedFilters.length) ? s.matchedFilters : [s.filterName || "Scan"];
          const combinedFilters = [...new Set(s.filterName ? [s.filterName, ...rawFilters] : rawFilters)];
          const cleanedFilters = combinedFilters.filter(f => !String(f).toLowerCase().startsWith("confluence ("));
          const uniqueFilters = cleanedFilters.length > 0 ? cleanedFilters : combinedFilters;
          const normalFilterTagsHtml = uniqueFilters.slice(0, 5).map(f => \`<span class="filter-tag" title="\${f}">\${f}</span>\`).join('');

          watchlistColsBeforePrice = \`
            <td>
              <div class="filter-date-cell">
                <span class="filter-date-sub">📅 \${s.addedDateDisplay || s.addedDate || "-"}</span>
                <div class="filter-tags">\${normalFilterTagsHtml}</div>
              </div>
            </td>
          \`;

          priceSubHtml = \`<span class="entry-price-sub" title="Price when added from filter">Entry: ₹\${wm.entryPriceFormatted}</span>\`;

          const mPct = wm.movementPct;
          const mAbs = wm.movementAbs;
          const mClass = Math.abs(mPct) < 0.01 ? "movement-flat" : (mPct > 0 ? "movement-pos" : "movement-neg");
          const mSign = mPct > 0 ? "▲ +" : (mPct < 0 ? "▼ " : "");
          const absSign = mAbs >= 0 ? "+" : "-";
          watchlistColsAfterPrice = \`
            <td>
              <div class="movement-pill \${mClass}" title="From ₹\${wm.entryPriceFormatted} (\${s.addedDateDisplay || s.addedDate}) to ₹\${wm.currentPriceFormatted}\${wm.isLive ? ' (Live)' : ''}">
                <span>\${mSign}\${Math.abs(mPct).toFixed(2)}%</span>
                <span class="movement-abs-sub">\${absSign}₹\${Math.abs(mAbs).toFixed(2)}</span>
              </div>
            </td>
          \`;
        }

        const patData = getPatternsForSymbol(s.symbol);
        let rowPatternsHtml = "";
        if ((activeMode === "favourites" || activeMode === "watchlist") && s.updatedPatterns && s.prevPatterns) {
          const prevDateTag = s.prevPatterns.date || s.addedDateDisplay || currentScanDateDisplay;
          const updTag = s.updatedPatterns.date + (s.updatedPatterns.updatedAt ? " • " + s.updatedPatterns.updatedAt : "");
          const prevBody = buildSnapshotTableLines(s.prevPatterns);
          const updBody = buildSnapshotTableLines(s.updatedPatterns);
          rowPatternsHtml = '<div class="pat-compare-block">' +
            '<div class="pat-ver-row prev-row"><span class="pat-ver-tag">Prev (' + prevDateTag + ')</span>' + prevBody + '</div>' +
            '<div class="pat-ver-row upd-row"><span class="pat-ver-tag">Updated (' + updTag + ')</span>' + updBody + '</div>' +
          '</div>';
        } else if ((activeMode === "favourites" || activeMode === "watchlist") && s.prevPatterns) {
          rowPatternsHtml = '<div class="tbl-pat-row">' + buildSnapshotTableLines(s.prevPatterns) + '</div>';
        } else if (patData && patData.last3Candles && patData.last3Candles.length > 0) {
          const l3 = patData.last3Candles;
          const chainTitle = l3.map(c => c.dayLabel + " (" + c.dateLabel + "): " + c.name).join(" | ");
          const chainTextHtml = l3.map(c => {
            const cls = c.bias === "bullish" ? "pat-txt-bull" : (c.bias === "bearish" ? "pat-txt-bear" : "pat-txt-neut");
            return '<span class="' + cls + '">' + c.shortName + '</span>';
          }).join(' <span class="pat-arrow">→</span> ');
          const cp = patData.chartPattern && patData.chartPattern.primary;
          const cpLine = cp
            ? '<div class="pat-text-line" title="' + cp.name + (cp.status ? ' (' + cp.status + ')' : '') + ' ' + (cp.levelLabel || '') + '">📐 <span class="pat-txt-chart">' + cp.name + '</span></div>'
            : "";
          rowPatternsHtml = '<div class="tbl-pat-row"><div class="pat-text-line" title="' + chainTitle + '">🕯️ ' + chainTextHtml + '</div>' + cpLine + '</div>';
        }

        const sc = s._setup || computeSetupScore(s.symbol, s);
        const scCls = sc.grade === "A+" ? "aplus" : (sc.grade === "B" ? "good" : "weak");
        const scPrefix = sc.grade === "A+" ? "🔥 " : "";
        const scoreBadgeHtml = '<span class="setup-score-badge ' + scCls + '" title="' + sc.breakdown.replace(/"/g, "&quot;") + '">' + scPrefix + sc.score + (sc.grade !== "LOW" ? ' ' + sc.grade : '') + '</span>';
        const warnTagsHtml = (sc.warnings && sc.warnings.length > 0)
          ? '<div style="display:flex; flex-wrap:wrap; gap:3px; margin-top:2px;">' + sc.warnings.map(w => '<span class="setup-warn-tag">' + w + '</span>').join('') + '</div>'
          : '';

        tr.innerHTML = \`
          <td style="color:var(--text-muted); font-size:0.75rem;">\${i + 1}</td>
          <td>
            <div style="display:flex; align-items:center; flex-wrap:nowrap;">
              <span class="symbol-pill" 
                    onmouseenter="onSymbolEnter(event, '\${s.symbol}')"
                    onmouseleave="onSymbolLeave()"
                    onclick="onSymbolClick(event, '\${s.symbol}')"
                    title="Hover to view PineScript Chart | Click to Pin">\${s.symbol}</span>
              \${confluenceHtml}
              \${scoreBadgeHtml}
            </div>
            <div class="stock-actions-row">
              \${favBtnHtml}
              \${watchOrDeleteBtnHtml}
              <button type="button" class="stock-analyze-btn" onclick="event.stopPropagation(); analyzeStockAuto('\${s.symbol}')" title="Auto-capture & analyze \${s.symbol} in Patternlytics">✨</button>
              <button type="button" class="stock-copy-btn" onclick="event.stopPropagation(); copySymbolSingle('\${s.symbol}', this)" title="Copy NSE:\${s.symbol} to clipboard for TradingView">
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              </button>
            </div>
            \${warnTagsHtml}
            \${extraTags}
          </td>
          <td class="company-name-cell">
            <div class="company-title" title="\${s.name}">\${s.name}</div>
            \${rowPatternsHtml}
          </td>
          \${watchlistColsBeforePrice}
          <td class="price"\${s._scanPrice && s._scanPrice !== s.price ? \` title="Scan LTP: ₹\${s._scanPrice}"\` : ''}>₹\${s.price || "-"}\${priceSubHtml}</td>
          \${watchlistColsAfterPrice}
          <td class="\${changeClass}">\${s.change || "-"}</td>
          <td><span class="volume-pill">\${s.volume || "-"}</span></td>
          <td><span class="delivery-pill \${delivClass}" title="Delivery %: \${s.delivery || 'N/A'}">\${s.delivery || "-"}</span></td>
          <td style="text-align:center;">
            <a href="\${tvUrl}" target="_blank" class="open-chart-btn" onclick="event.stopPropagation()" title="Open \${s.symbol} chart in TradingView">
              <svg class="tv-logo-svg" role="img" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M15.8654 8.2789c0 1.3541 -1.0978 2.4519 -2.452 2.4519 -1.354 0 -2.4519 -1.0978 -2.4519 -2.452 0 -1.354 1.0978 -2.4518 2.452 -2.4518 1.3541 0 2.4519 1.0977 2.4519 2.4519zM9.75 6H0v4.9038h4.8462v7.2692H9.75Zm8.5962 0H24l-5.1058 12.173h-5.6538z"/>
              </svg>
            </a>
          </td>
          <td>\${liveHtml}</td>
        \`;
        tbody.appendChild(tr);
      });
    }

    function showToast(msg) {
      const t = document.getElementById("toast");
      t.innerText = msg;
      t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 2000);
    }

    // ── Copy Single Stock for TradingView ────────────────────
    function copySymbolSingle(symbol, btn) {
      const textToCopy = "NSE:" + symbol;
      const onSuccess = () => {
        showToast("📋 Copied " + textToCopy + " to clipboard!");
        if (btn) {
          const orig = btn.innerHTML;
          btn.innerHTML = '<span style="font-weight:800; font-size:0.75rem; color:#34d399;">✓</span>';
          btn.classList.add("copied");
          setTimeout(() => {
            btn.innerHTML = orig;
            btn.classList.remove("copied");
          }, 1200);
        }
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(onSuccess).catch(() => fallbackCopy(textToCopy, onSuccess));
      } else {
        fallbackCopy(textToCopy, onSuccess);
      }
    }

    function fallbackCopy(text, cb) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        if (cb) cb();
      } catch (_) {}
    }

    // ── Live Market Percentage Update (TradingView Scanner API) ─────────────
    async function fetchTvQuotes(tickers) {
      if (!tickers || tickers.length === 0) return [];
      const res = await fetch("https://scanner.tradingview.com/india/scan", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({
          symbols: { tickers },
          columns: ["open", "high", "low", "close", "change", "change_abs", "volume"]
        })
      });
      const json = await res.json();
      return (json && Array.isArray(json.data)) ? json.data : [];
    }

    async function updateLivePercentage(silent = false) {
      const btn = document.getElementById("updateLiveBtn");
      const text = document.getElementById("liveBtnText");
      if (btn) btn.classList.add("loading");
      if (text) text.innerText = "Updating...";

      try {
        const allSyms = new Set();
        for (const scanStocks of Object.values(data)) {
          if (Array.isArray(scanStocks)) {
            scanStocks.forEach(s => { if (s.symbol) allSyms.add(s.symbol.toUpperCase()); });
          }
        }
        favourites.forEach(f => { if (f.symbol) allSyms.add(f.symbol.toUpperCase()); });
        watchlist.forEach(w => { if (w.symbol) allSyms.add(w.symbol.toUpperCase()); });
        if (signalTrackerData && Array.isArray(signalTrackerData.signals)) {
          signalTrackerData.signals.forEach(sig => { if (sig.symbol) allSyms.add(sig.symbol.toUpperCase()); });
        }

        const symbolList = Array.from(allSyms);
        if (symbolList.length === 0) {
          if (!silent) showToast("No stocks found to update.");
          return;
        }

        const nseTickers = symbolList.map(s => "NSE:" + s);
        const tvRows = await fetchTvQuotes([...nseTickers, "NSE:NIFTY", "NSE:BANKNIFTY", "NSE:CNXIT"]);
        let updatedCount = 0;
        const touchedSymbols = [];
        const indexTickers = new Set(["NSE:NIFTY", "NSE:BANKNIFTY", "NSE:CNXIT"]);
        if (tvRows.length > 0) {
          tvRows.forEach(item => {
            if (indexTickers.has(item.s)) {
              const nClose = Number(item.d[3]);
              const nChg = Number(item.d[4]);
              if (nClose > 0 && liveMarketContext) {
                const list = Array.isArray(liveMarketContext.indices) ? liveMarketContext.indices : [liveMarketContext];
                const match = list.find(x => x.tvSymbol === item.s || (item.s === "NSE:NIFTY" && x.symbol && x.symbol.toUpperCase().includes("NIFTY 50")));
                if (match) {
                  match.close = Math.round(nClose * 100) / 100;
                  match.changePct = Math.round(nChg * 100) / 100;
                  match.date = "Live";
                  const e20 = match.ema20 || nClose;
                  const e50 = match.ema50 || nClose;
                  if (nClose > e20 && e20 >= e50) { match.mood = "BULLISH"; match.advice = match.symbol + ": Uptrend (Above 20 & 50 EMA)"; }
                  else if (nClose < e20 && nClose < e50) { match.mood = "BEARISH"; match.advice = match.symbol + ": Risk-Off (Below 20 & 50 EMA)"; }
                  else { match.mood = "CHOPPY"; match.advice = match.symbol + ": Mixed / Sideways"; }
                }
                renderMarketMoodPill();
              }
              return;
            }
            const clean = item.s.replace(/^NSE:/, "").replace(/^BSE:/, "");
            const quoteObj = {
              open: item.d[0],
              high: item.d[1],
              low: item.d[2],
              price: item.d[3],
              change: item.d[4],
              changeAbs: item.d[5],
              volume: item.d[6],
              updatedAt: new Date().toLocaleTimeString("en-IN")
            };
            liveQuotesMap[clean] = quoteObj;
            applyLiveCandleUpdate(clean, quoteObj);
            touchedSymbols.push(clean);
            updatedCount++;
          });
        }

        // Fallback for BSE-only symbols if any
        const missing = symbolList.filter(s => !liveQuotesMap[s]);
        if (missing.length > 0 && missing.length <= 50) {
          try {
            const bseTickers = missing.map(s => "BSE:" + s);
            const bseRes = await fetch("https://scanner.tradingview.com/india/scan", {
              method: "POST",
              headers: { "Content-Type": "text/plain" },
              body: JSON.stringify({
                symbols: { tickers: bseTickers },
                columns: ["open", "high", "low", "close", "change", "change_abs", "volume"]
              })
            });
            const bseJson = await bseRes.json();
            if (bseJson && bseJson.data) {
              bseJson.data.forEach(item => {
                const clean = item.s.replace(/^NSE:/, "").replace(/^BSE:/, "");
                const quoteObj = {
                  open: item.d[0],
                  high: item.d[1],
                  low: item.d[2],
                  price: item.d[3],
                  change: item.d[4],
                  changeAbs: item.d[5],
                  volume: item.d[6],
                  updatedAt: new Date().toLocaleTimeString("en-IN")
                };
                liveQuotesMap[clean] = quoteObj;
                applyLiveCandleUpdate(clean, quoteObj);
                touchedSymbols.push(clean);
                updatedCount++;
              });
            }
          } catch (_) {}
        }

        try {
          sessionStorage.setItem("conflux_live_quotes", JSON.stringify(liveQuotesMap));
        } catch (_) {}

        // Persist latest fetched price/change/volume into Watchlist so movement survives browser restart
        if (watchlist.length > 0) {
          let wUpdated = false;
          watchlist.forEach(w => {
            const liveQ = liveQuotesMap[(w.symbol || "").toUpperCase()];
            if (liveQ && typeof liveQ.price === "number" && liveQ.price > 0) {
              w.lastPrice = liveQ.price;
              w.lastPriceFormatted = formatInrNum(liveQ.price);
              if (typeof liveQ.change === "number") {
                w.lastChange = (liveQ.change >= 0 ? "+" : "") + liveQ.change.toFixed(2) + "%";
              }
              if (liveQ.volume) {
                w.lastVolume = formatInrNum(liveQ.volume);
              }
              wUpdated = true;
            }
          });
          if (wUpdated) saveWatchlist();
        }

        renderContent();
        const hoverCardEl = document.getElementById("hoverCard");
        if (hoverCardEl && hoverCardEl.classList.contains("visible") && currentHoverSymbol) {
          renderActiveChart(currentHoverSymbol);
        }
        if (!silent) showToast("⚡ Live price & candlestick patterns updated for " + updatedCount + " stocks!");
      } catch (err) {
        console.error("Live update error:", err);
        if (!silent) showToast("⚠️ Could not fetch live quotes. Check connection.");
      } finally {
        if (btn) btn.classList.remove("loading");
        if (text) text.innerText = "Live %";
      }
    }

    async function updateSavedListPatterns(listType) {
      const targetList = listType === "watchlist" ? watchlist : favourites;
      if (!targetList || targetList.length === 0) {
        showToast("No stocks in " + (listType === "watchlist" ? "Watchlist" : "Favourites") + " to update.");
        return;
      }

      const btn = document.getElementById("updateSavedPatBtn");
      if (btn) {
        btn.classList.add("loading");
        btn.innerText = "⏳ Updating...";
      }

      try {
        // Lock previous snapshot BEFORE updating candles so Prev patterns are always preserved
        targetList.forEach(item => {
          if (item && item.symbol && !item.prevPatterns) {
            item.prevPatterns = capturePatternSnapshot(item.symbol, item.addedDateDisplay || currentScanDateDisplay);
          }
        });

        const syms = [...new Set(targetList.map(item => (item.symbol || "").toUpperCase()).filter(Boolean))];
        const updatedLiveMap = {};

        // 1. Fetch latest TradingView OHLCV for live candle
        try {
          const tvRes = await fetch("https://scanner.tradingview.com/india/scan", {
            method: "POST",
            headers: { "Content-Type": "text/plain" },
            body: JSON.stringify({
              symbols: { tickers: syms.map(s => "NSE:" + s) },
              columns: ["open", "high", "low", "close", "change", "change_abs", "volume"]
            })
          });
          const tvJson = await tvRes.json();
          if (tvJson && tvJson.data) {
            tvJson.data.forEach(row => {
              const clean = row.s.replace(/^NSE:/, "").replace(/^BSE:/, "");
              const qObj = {
                open: row.d[0], high: row.d[1], low: row.d[2], price: row.d[3],
                change: row.d[4], changeAbs: row.d[5], volume: row.d[6],
                updatedAt: new Date().toLocaleTimeString("en-IN")
              };
              liveQuotesMap[clean] = qObj;
              updatedLiveMap[clean] = qObj;
            });
          }
          const missing = syms.filter(s => !updatedLiveMap[s]);
          if (missing.length > 0 && missing.length <= 50) {
            const bseRes = await fetch("https://scanner.tradingview.com/india/scan", {
              method: "POST",
              headers: { "Content-Type": "text/plain" },
              body: JSON.stringify({
                symbols: { tickers: missing.map(s => "BSE:" + s) },
                columns: ["open", "high", "low", "close", "change", "change_abs", "volume"]
              })
            });
            const bseJson = await bseRes.json();
            if (bseJson && bseJson.data) {
              bseJson.data.forEach(row => {
                const clean = row.s.replace(/^NSE:/, "").replace(/^BSE:/, "");
                const qObj = {
                  open: row.d[0], high: row.d[1], low: row.d[2], price: row.d[3],
                  change: row.d[4], changeAbs: row.d[5], volume: row.d[6],
                  updatedAt: new Date().toLocaleTimeString("en-IN")
                };
                liveQuotesMap[clean] = qObj;
                updatedLiveMap[clean] = qObj;
              });
            }
          }
        } catch (_) {}

        // 2. Apply live OHLC on top of stored candles and recompute patterns cleanly
        syms.forEach(sym => {
          if (updatedLiveMap[sym]) applyLiveCandleUpdate(sym, updatedLiveMap[sym]);
          delete patternCache[sym];
      Object.keys(setupScoreCache).forEach(k => {
        if (k.startsWith(sym + "__")) delete setupScoreCache[k];
      });
        });

        // 4. Recompute and save updated patterns (keeping item.prevPatterns untouched)
        const now = new Date();
        const updDateDisp = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(now);
        const updTimeDisp = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(now);

        targetList.forEach(item => {
          if (!item || !item.symbol) return;
          const sym = item.symbol.toUpperCase();
          item.updatedPatterns = capturePatternSnapshot(sym, updDateDisp, updTimeDisp);
          const lq = updatedLiveMap[sym];
          if (listType === "watchlist" && lq && typeof lq.price === "number" && lq.price > 0) {
            item.lastPrice = lq.price;
            item.lastPriceFormatted = formatInrNum(lq.price);
            if (typeof lq.change === "number") item.lastChange = (lq.change >= 0 ? "+" : "") + lq.change.toFixed(2) + "%";
            if (lq.volume) item.lastVolume = formatInrNum(lq.volume);
          }
        });

        try {
          sessionStorage.setItem("conflux_live_quotes", JSON.stringify(liveQuotesMap));
        } catch (_) {}

        if (listType === "watchlist") saveWatchlist();
        else saveFavourites();

        renderContent();
        const hoverCardEl = document.getElementById("hoverCard");
        if (hoverCardEl && hoverCardEl.classList.contains("visible") && currentHoverSymbol) {
          renderActiveChart(currentHoverSymbol);
        }
        showToast("🔄 Updated Candlestick & Chart Patterns for " + syms.length + " stocks (Prev + Updated kept)");
      } catch (err) {
        console.error("Pattern update error:", err);
        showToast("⚠️ Pattern update failed. Check internet connection.");
      } finally {
        const curBtn = document.getElementById("updateSavedPatBtn");
        if (curBtn) {
          curBtn.classList.remove("loading");
          curBtn.innerText = "🔄 Update Patterns";
        }
      }
    }

    function copyActiveScan() {
      const stocks = getActiveStocksList();
      if (stocks.length === 0) return;

      const uniqueSyms = [...new Set(stocks.map(s => "NSE:" + s.symbol))];
      navigator.clipboard.writeText(uniqueSyms.join(", ")).then(() => {
        showToast(\`Copied \${uniqueSyms.length} stocks for TradingView!\`);
      });
    }

    function copyTop30() {
      const allUnique = [];
      const seen = new Set();

      for (const s of confluenceStocks) {
        if (!seen.has(s.symbol)) {
          seen.add(s.symbol);
          allUnique.push("NSE:" + s.symbol);
        }
      }

      for (const k of scanNames) {
        const stocks = data[k] || [];
        for (const s of stocks) {
          if (!seen.has(s.symbol)) {
            seen.add(s.symbol);
            allUnique.push("NSE:" + s.symbol);
          }
        }
      }

      const top30 = allUnique.slice(0, 30);
      navigator.clipboard.writeText(top30.join(", ")).then(() => {
        showToast(\`Copied Top \${top30.length} stocks!\`);
      });
    }

    Object.entries(liveQuotesMap).forEach(([sym, quote]) => {
      applyLiveCandleUpdate(sym, quote);
    });

    initTheme();
    renderMarketMoodPill();
    renderSidebar();
    renderContent();

    // ── PWA Install Prompt ──────────────────────────────────────────────────
    let _deferredInstallPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      _deferredInstallPrompt = e;
      const banner = document.getElementById('installBanner');
      if (banner) banner.style.display = 'flex';
    });

    window.addEventListener('appinstalled', () => {
      _deferredInstallPrompt = null;
      const banner = document.getElementById('installBanner');
      if (banner) banner.style.display = 'none';
      showToast('✅ ConfluX App Installed! Home screen-ல் பாரு 🎉');
    });

    window.triggerInstall = async function() {
      if (!_deferredInstallPrompt) {
        showToast('📲 Already installed or not supported on this browser');
        return;
      }
      _deferredInstallPrompt.prompt();
      const { outcome } = await _deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('🎉 ConfluX installing...');
      }
      _deferredInstallPrompt = null;
      const banner = document.getElementById('installBanner');
      if (banner) banner.style.display = 'none';
    };
    // ───────────────────────────────────────────────────────────────────────
  </script>
</body>
</html>`;
}

module.exports = { generateDashboardHtml };
