// SmartAdd sites (Gib 12/18/2026: "Any way we can also control which sites the extension works on without modifying the
// PRD? Like an admin control panel"). The Consumers SmartAdd extension runs on the vendor websites the Product Selector
// sends it each time it opens (vendorSites in product-selector/src/lib/vendor-picks.ts). By default that is every
// special-order product line's PRD website (custrecord_pl_prd_website). Admin > SmartAdd Sites changes it here, in the
// app's own database, without touching NetSuite and without an extension release:
// - disabledDomains: PRD websites (and sites built into SmartAdd, such as dfcpro.com) SmartAdd is turned off on.
// - extraSites: more websites, each filed under a product line; a site selling several brands can map each brand to
//   its own line (the page's brand decides, SmartAdd 1.6.4 and later; older versions ask for the line).
// Kept as one JSON value in app_settings (key smartadd_sites), so no table or column is added.
import { eq } from "drizzle-orm";
import { db, appSettingsTable } from "@workspace/db";

export const SMARTADD_SITES_KEY = "smartadd_sites";

export interface SmartAddBrand {
  brand: string;
  productLineId: string;
}

export interface SmartAddExtraSite {
  domain: string;
  enabled: boolean;
  productLineId: string; // the line for the whole site; "" when only brands are mapped
  brands: SmartAddBrand[];
  note: string;
}

export interface SmartAddSiteSettings {
  disabledDomains: string[];
  extraSites: SmartAddExtraSite[];
  updatedAt: string | null;
  updatedBy: string | null;
}

export const EMPTY_SETTINGS: SmartAddSiteSettings = { disabledDomains: [], extraSites: [], updatedAt: null, updatedBy: null };

export class SmartAddSitesError extends Error {}

const MAX_DISABLED = 500;
const MAX_SITES = 100;
const MAX_BRANDS = 20;

// Never a vendor site: the Product Selector's own addresses (the extension talks to them as the app), and Replit's
// shared domains, which would put SmartAdd on every Replit app.
const NOT_VENDOR_SITES = new Set(["consumersstore.com", "replit.app", "replit.dev", "repl.co"]);

// The vendor's main domain, so us.kohler.com and www.kohler.com both count as kohler.com. Same rule as the extension
// (extract.js registrableDomain) and the page (vendor-picks.ts).
export function registrableDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const twoPartTld = /^(co|com|net|org|gov|ac)\.[a-z]{2}$/.test(parts.slice(-2).join("."));
  return parts.slice(twoPartTld ? -3 : -2).join(".");
}

// "https://www.dfcpro.com/product/x", "www.dfcpro.com" or "dfcpro.com" -> "dfcpro.com"; "" for anything else.
export function siteDomain(input: unknown): string {
  const raw = String(input ?? "").trim().toLowerCase();
  if (!raw || raw.length > 300) return "";
  let host = "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return "";
    host = url.hostname;
  } catch {
    return "";
  }
  if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(host)) return "";
  const domain = registrableDomain(host);
  if (!domain.includes(".") || NOT_VENDOR_SITES.has(domain)) return "";
  return domain;
}

const lineId = (v: unknown) => (typeof v === "string" && /^[1-9]\d{0,17}$/.test(v) ? v : "");
const plain = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
// How SmartAdd compares brands: case, spacing and (R)/(TM) marks do not matter ("Delta®" is "delta").
export const brandKey = (v: unknown) => plain(v, 60).replace(/[®™]/g, "").trim().toLowerCase();

// A settings value as saved, read back leniently: whatever does not fit is dropped, never thrown.
export function readSettings(raw: unknown): SmartAddSiteSettings {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const disabledDomains = [...new Set((Array.isArray(v.disabledDomains) ? v.disabledDomains : []).map(siteDomain).filter(Boolean))]
    .sort().slice(0, MAX_DISABLED);
  const seen = new Set<string>();
  const extraSites: SmartAddExtraSite[] = [];
  for (const s of Array.isArray(v.extraSites) ? v.extraSites.slice(0, MAX_SITES) : []) {
    const site = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const domain = siteDomain(site.domain);
    if (!domain || seen.has(domain)) continue;
    const brands: SmartAddBrand[] = [];
    const brandSeen = new Set<string>();
    for (const b of Array.isArray(site.brands) ? site.brands.slice(0, MAX_BRANDS) : []) {
      const brand = plain((b as Record<string, unknown>)?.brand, 60);
      const id = lineId((b as Record<string, unknown>)?.productLineId);
      if (!brand || !id || brandSeen.has(brandKey(brand))) continue;
      brandSeen.add(brandKey(brand));
      brands.push({ brand, productLineId: id });
    }
    const productLineId = lineId(site.productLineId);
    if (!productLineId && !brands.length) continue;
    seen.add(domain);
    extraSites.push({ domain, enabled: site.enabled !== false, productLineId, brands, note: plain(site.note, 200) });
  }
  return {
    disabledDomains, extraSites,
    updatedAt: typeof v.updatedAt === "string" ? v.updatedAt.slice(0, 40) : null,
    updatedBy: typeof v.updatedBy === "string" ? plain(v.updatedBy, 120) : null,
  };
}

// The settings an admin sends, checked strictly: an entry that does not fit is refused with the reason, so nothing is
// dropped without the admin seeing it. knownLineIds: the current special-order product lines.
export function validateSettings(raw: unknown, knownLineIds: Set<string>): Pick<SmartAddSiteSettings, "disabledDomains" | "extraSites"> {
  const v = (raw && typeof raw === "object" ? raw : null) as Record<string, unknown> | null;
  if (!v || !Array.isArray(v.disabledDomains) || !Array.isArray(v.extraSites)) {
    throw new SmartAddSitesError("Send disabledDomains and extraSites.");
  }
  if (v.disabledDomains.length > MAX_DISABLED) throw new SmartAddSitesError(`At most ${MAX_DISABLED} sites can be turned off.`);
  if (v.extraSites.length > MAX_SITES) throw new SmartAddSitesError(`At most ${MAX_SITES} sites can be added.`);
  const disabledDomains: string[] = [];
  for (const d of v.disabledDomains) {
    const domain = siteDomain(d);
    if (!domain) throw new SmartAddSitesError(`"${plain(d, 80)}" is not a website address.`);
    if (!disabledDomains.includes(domain)) disabledDomains.push(domain);
  }
  const checkLine = (id: unknown, where: string) => {
    const ok = lineId(id);
    if (!ok) throw new SmartAddSitesError(`Choose a product line for ${where}.`);
    if (!knownLineIds.has(ok)) throw new SmartAddSitesError(`The product line for ${where} is not a special-order product line.`);
    return ok;
  };
  const extraSites: SmartAddExtraSite[] = [];
  for (const s of v.extraSites) {
    const site = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const domain = siteDomain(site.domain);
    if (!domain) {
      const given = plain(site.domain, 80);
      throw new SmartAddSitesError(given
        ? `"${given}" cannot be a SmartAdd site. Enter the vendor's website, such as dfcpro.com.`
        : "Enter the vendor's website, such as dfcpro.com.");
    }
    if (extraSites.some(x => x.domain === domain)) throw new SmartAddSitesError(`${domain} is listed twice.`);
    const rawBrands = Array.isArray(site.brands) ? site.brands : [];
    if (rawBrands.length > MAX_BRANDS) throw new SmartAddSitesError(`${domain}: at most ${MAX_BRANDS} brands.`);
    const brands: SmartAddBrand[] = [];
    for (const b of rawBrands) {
      const brand = plain((b as Record<string, unknown>)?.brand, 60);
      if (!brand) throw new SmartAddSitesError(`${domain}: enter each brand's name as the site shows it.`);
      if (brands.some(x => brandKey(x.brand) === brandKey(brand))) throw new SmartAddSitesError(`${domain}: ${brand} is listed twice.`);
      brands.push({ brand, productLineId: checkLine((b as Record<string, unknown>)?.productLineId, `${brand} on ${domain}`) });
    }
    const hasLine = site.productLineId !== undefined && site.productLineId !== null && site.productLineId !== "";
    if (!hasLine && !brands.length) throw new SmartAddSitesError(`Choose a product line for ${domain}.`);
    const productLineId = hasLine ? checkLine(site.productLineId, domain) : "";
    extraSites.push({ domain, enabled: site.enabled !== false, productLineId, brands, note: plain(site.note, 200) });
  }
  return { disabledDomains: disabledDomains.sort(), extraSites };
}

export async function loadSmartAddSites(): Promise<SmartAddSiteSettings> {
  const rows = await db.select().from(appSettingsTable).where(eq(appSettingsTable.key, SMARTADD_SITES_KEY));
  if (!rows.length) return { ...EMPTY_SETTINGS };
  try {
    return readSettings(JSON.parse(rows[0].value));
  } catch {
    return { ...EMPTY_SETTINGS };
  }
}

export async function saveSmartAddSites(settings: SmartAddSiteSettings): Promise<void> {
  const value = JSON.stringify(settings);
  await db.insert(appSettingsTable).values({ key: SMARTADD_SITES_KEY, value })
    .onConflictDoUpdate({ target: appSettingsTable.key, set: { value } });
}
