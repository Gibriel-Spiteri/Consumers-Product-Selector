// Live check of Admin > SmartAdd Sites (12/18/2026) with the real extension on the real vendor sites, in a throwaway
// Chromium profile: the site list the Product Selector sends is built by the app's own code (vendorSites and offDomains
// in artifacts/product-selector/src/lib) from the PROD product lines in vendor-sites.json and these settings:
// - kohler.com turned off: SmartAdd must not appear on a Kohler page.
// - totousa.com added for TOTO FIXTURES, with TOTO's PRD website taken away for the test: the panel offers TOTO's Types
//   and the pick is filed under TOTO only through the added site (productLineForPick with the settings).
// - dfcpro.com added with a brand map (Delta, Brizo): a Brizo page is filed under BRIZO. SmartAdd 1.6.3 does it by its
//   built-in rule (the pick says brizo.com); 1.6.4 and later by the brand map (the pick says dfcpro.com and BRIZO).
// - 1.6.4 and later: dfcpro.com turned off (built in, not added) must not show SmartAdd.
// Read-only for the vendors and NetSuite: picks stay in the throwaway profile.
//
// Run from the repo root:  node --import tsx browser-extension/test/live-site-settings.cjs [--headed]
//   Needs Playwright with its Chromium: PLAYWRIGHT=C:/Users/gspiteri1/Desktop/Git/Bundle63418/Projects/SrrUiTests
//   SMARTADD_EXT=<folder> checks another copy of the extension (the one PCs run, from main); before 1.6.3 there is no
//   dfcpro.com reader, so there only the line chooser (DELTA / BRIZO) is checked.
const path = require("path");
const fs = require("fs");
const os = require("os");

const PW = process.env.PLAYWRIGHT ? path.join(process.env.PLAYWRIGHT, "node_modules", "playwright") : "playwright";
const { chromium } = require(PW);
const { vendorSites, productLineForPick } = require("../../artifacts/product-selector/src/lib/vendor-picks.ts");
const { offDomains } = require("../../artifacts/product-selector/src/lib/smartadd-sites.ts");
const EXT = process.env.SMARTADD_EXT ? path.resolve(process.env.SMARTADD_EXT) : path.resolve(__dirname, "..", "consumers-quote-helper");
const SHOTS = path.join(__dirname, "live-shots");
const APP = "https://consumers-product-selector.replit.app/";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const HOST = "[data-consumers-quote-helper]";

// The PROD product lines (vendor-sites.json), as the Product Selector's API gives them; TOTO without its website.
const LINES = JSON.parse(fs.readFileSync(path.join(__dirname, "vendor-sites.json"), "utf8")).sites.map(s => ({
  id: s.productLineId, name: s.productLineName, netsuiteItemId: s.netsuiteItemId, sku: "", categories: [],
  websiteUrl: s.productLineId === "118" ? null : s.websiteUrl, costMultiplier: 1, retailMultiplier: 1, crdMultiplier: 1, types: s.types,
}));
const SETTINGS = {
  disabledDomains: ["kohler.com"],
  extraSites: [
    { domain: "totousa.com", enabled: true, productLineId: "118", brands: [], note: "" },
    { domain: "dfcpro.com", enabled: true, productLineId: "", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "Brizo", productLineId: "817" }], note: "" },
  ],
  updatedAt: null, updatedBy: null,
};
const DFC_OFF = { ...SETTINGS, extraSites: SETTINGS.extraSites.filter(s => s.domain !== "dfcpro.com"), disabledDomains: ["kohler.com", "dfcpro.com"] };

const KOHLER = "https://www.kohler.com/en/products/kitchen-sinks/shop-kitchen-sinks/cairn-27-1-2-x-18-5-16-x-9-1-2-neoroc-under-mount-single-bowl-kitchen-sink-with-sink-rack-28000";
const TOTO = "https://www.totousa.com/drake-two-piece-128-gpf-elongated-bowl";
const DFC_BRIZO = "https://www.dfcpro.com/product/65035lfpc/01tF0000004hpRfIAI";

const results = [];
function record(key, ok, detail) {
  results.push({ key, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${key.padEnd(10)} ${detail}`);
}
const newer = (v, than) => { const a = v.split(".").map(Number), b = than.split(".").map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return true; };

async function postSites(app, settings) {
  const sites = vendorSites(LINES, settings);
  await app.evaluate(m => window.postMessage({ source: "consumers-product-selector", type: "vendor-sites", ...m }, location.origin),
    { sites, offDomains: offDomains(settings) });
  await app.waitForTimeout(1500);
}

async function hasButton(page, url, settle) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(settle);
  return (await page.locator(HOST).locator(".fab").count()) > 0;
}

async function addFromPanel(page, url, settle, add = true) {
  await page.locator(HOST).locator(".x").click({ timeout: 2000 }).catch(() => {});
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(settle);
  const fab = page.locator(HOST).locator(".fab");
  const panel = page.locator(HOST).locator(".panel");
  await fab.waitFor({ state: "visible", timeout: 20000 });
  await fab.click();
  await panel.waitFor({ state: "visible", timeout: 10000 });
  await page.waitForTimeout(1500);
  const got = {
    model: await panel.locator(".model").inputValue(),
    type: await panel.locator(".type").evaluate(s => (s.value && s.selectedOptions[0] ? s.selectedOptions[0].textContent : "")),
    types: await panel.locator(".type option").evaluateAll(os => os.map(o => o.textContent).filter(Boolean)),
    lineShown: await panel.locator(".line-wrap").isVisible(),
    line: await panel.locator(".line").evaluate(s => [...s.options].map(o => o.textContent).filter(Boolean).join("/")),
  };
  if (!add) return got;
  await panel.locator(".add").click();
  await panel.locator(".msg.ok").waitFor({ timeout: 10000 });
  return got;
}

(async () => {
  const headed = process.argv.includes("--headed");
  fs.mkdirSync(SHOTS, { recursive: true });
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "cqh-sites-")), {
    channel: "chromium", headless: !headed, viewport: { width: 1400, height: 900 }, userAgent: UA, locale: "en-US",
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--disable-blink-features=AutomationControlled"],
  });
  await ctx.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => undefined }));
  try {
    const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", { timeout: 15000 });
    const version = await sw.evaluate(() => chrome.runtime.getManifest().version);
    const brandMaps = newer(version, "1.6.4");
    console.log(`Consumers SmartAdd ${version} (${brandMaps ? "reads the brand map" : newer(version, "1.6.3") ? "built-in dfcpro.com rule" : "no dfcpro.com reader"})\n`);

    const app = await ctx.newPage();
    await app.goto(APP, { waitUntil: "domcontentloaded", timeout: 60000 });
    await app.waitForTimeout(2000);
    await postSites(app, SETTINGS);
    const domains = await sw.evaluate(() => chrome.storage.local.get("vendorDomains").then(s => s.vendorDomains || []));
    record("setup", !domains.includes("kohler.com") && domains.includes("totousa.com") && domains.includes("dfcpro.com") && domains.includes("deltafaucet.com"),
      `the extension's sites: ${domains.length}, kohler.com ${domains.includes("kohler.com") ? "STILL THERE" : "gone"}, totousa.com and dfcpro.com ${domains.includes("totousa.com") && domains.includes("dfcpro.com") ? "added" : "MISSING"}`);

    const page = await ctx.newPage();
    const kohlerButton = await hasButton(page, KOHLER, 8000);
    record("kohler", !kohlerButton, `turned off: SmartAdd ${kohlerButton ? "STILL SHOWS" : "does not show"} on a Kohler page`);

    const toto = await addFromPanel(page, TOTO, 5000);
    await page.screenshot({ path: path.join(SHOTS, "sites-toto-added.png") });
    record("toto", !toto.lineShown && toto.type === "TOILET" && toto.types.includes("TOILET"),
      `added site: ${toto.model}, Type ${toto.type || "-"} of ${toto.types.length - 1} TOTO Types, ${toto.lineShown ? "LINE CHOOSER SHOWN" : "no line chooser"}`);

    const reader = newer(version, "1.6.3");
    const brizo = await addFromPanel(page, DFC_BRIZO, 9000, reader);
    await page.screenshot({ path: path.join(SHOTS, "sites-dfcpro-brizo-added.png") });
    if (reader) {
      record("dfcpro", !brizo.lineShown && brizo.types.includes("BATH - LAVATORY FAUCET"),
        `Brizo page: ${brizo.model}, Type ${brizo.type || "-"}, ${brizo.lineShown ? `LINE CHOOSER (${brizo.line})` : "Brizo's Types, no line chooser"}`);
    } else {
      record("dfcpro", brizo.lineShown && /DELTA/.test(brizo.line) && /BRIZO/.test(brizo.line),
        `before 1.6.3: the panel ${brizo.lineShown ? `asks for the line (${brizo.line})` : "DOES NOT ASK FOR THE LINE"}; model read: ${brizo.model || "none"}`);
    }

    // The picks as the Product Selector gets them, filed with the same settings.
    await app.bringToFront();
    await app.evaluate(() => {
      window.__fromExt = [];
      window.addEventListener("message", e => { if (e.data && e.data.source === "consumers-quote-helper") window.__fromExt.push(e.data); });
      window.postMessage({ source: "consumers-product-selector", type: "request-picks" }, location.origin);
    });
    await app.waitForTimeout(2000);
    const picks = ((await app.evaluate(() => window.__fromExt)).filter(m => m.type === "vendor-picks").pop() || { picks: [] }).picks;
    const tp = picks.find(p => p.model === toto.model);
    const tl = tp && productLineForPick(tp, LINES, SETTINGS);
    record("hand-off", !!tp && tp.vendorDomain === "totousa.com" && tl && tl.id === "118" && !productLineForPick(tp, LINES, null),
      `TOTO pick: site ${tp && tp.vendorDomain}, line ${tp && tp.productLineId}; filed under ${tl ? tl.name : "NOTHING"} (without the settings: ${tp && productLineForPick(tp, LINES, null) ? "filed" : "waits"})`);
    if (reader) {
      const bp = picks.find(p => p.model === brizo.model);
      const bl = bp && productLineForPick(bp, LINES, SETTINGS);
      const wantSite = brandMaps ? "dfcpro.com" : "brizo.com";
      record("hand-off", !!bp && bp.vendorDomain === wantSite && bl && bl.id === "817",
        `Brizo pick from dfcpro.com: site ${bp && bp.vendorDomain} (want ${wantSite}), line ${bp && bp.productLineId}; filed under ${bl ? bl.name : "NOTHING"}`);
    }

    // 1.6.4: a built-in site turned off in the admin page (offDomains) is off on the PC too.
    if (brandMaps) {
      await postSites(app, DFC_OFF);
      const on = await hasButton(page, DFC_BRIZO, 9000);
      record("dfcpro-off", !on, `built-in dfcpro.com turned off: SmartAdd ${on ? "STILL SHOWS" : "does not show"}`);
      await postSites(app, SETTINGS);
      const back = await hasButton(page, DFC_BRIZO, 9000);
      record("dfcpro-off", back, `added back with its brands: SmartAdd ${back ? "shows again" : "DOES NOT SHOW"}`);
    } else {
      console.log("SKIP  dfcpro-off  SmartAdd before 1.6.4 cannot turn its built-in dfcpro.com off");
    }
  } finally {
    await ctx.close();
  }
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  process.exitCode = failed.length ? 1 : 0;
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
