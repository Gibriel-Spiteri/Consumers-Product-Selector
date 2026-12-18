// Admin > SmartAdd Sites (Gib 12/18/2026: "Any way we can also control which sites the extension works on without
// modifying the PRD? Like an admin control panel"). The settings live in the Product Selector's own database
// (api-server lib/smartAddSites.ts) and change what this page tells the Consumers SmartAdd extension (vendorSites in
// vendor-picks.ts) and how picks are filed (productLinesForPick), on every PC the next time the page opens there.
// Pure types and rules (the unit tests load this file); the requests are in hooks/use-smartadd-sites.ts.

export interface SmartAddBrand {
  brand: string; // as the vendor page names it ("Delta")
  productLineId: string;
}

export interface SmartAddExtraSite {
  domain: string; // the vendor's main domain ("dfcpro.com")
  enabled: boolean;
  productLineId: string; // the line for the whole site; "" when only brands are mapped
  brands: SmartAddBrand[];
  note: string;
}

export interface SmartAddSiteSettings {
  disabledDomains: string[]; // PRD websites and built-in sites SmartAdd is turned off on
  extraSites: SmartAddExtraSite[];
  updatedAt: string | null;
  updatedBy: string | null;
}

// Sites SmartAdd itself knows (background.js SITE_ALIASES, since 1.6.3), shown on the admin page so they can be turned
// off. A page there counts as its brand's own website. Keep in step with the extension.
export const BUILT_IN_SITES: { domain: string; description: string; since: string; brands: { brand: string; websiteDomain: string }[] }[] = [
  {
    domain: "dfcpro.com", since: "1.6.3", description: "Delta Faucet Company's trade site",
    brands: [{ brand: "Delta", websiteDomain: "deltafaucet.com" }, { brand: "Brizo", websiteDomain: "brizo.com" }],
  },
];

// The product lines an added site files its picks under (its own line and each brand's), turned off or not: a pick
// taken while it was on still belongs there.
export function addedLineIds(settings: SmartAddSiteSettings | null | undefined, domain: string): Set<string> {
  const ids = new Set<string>();
  for (const s of settings?.extraSites ?? []) {
    if (s.domain !== domain) continue;
    if (s.productLineId) ids.add(s.productLineId);
    for (const b of s.brands) ids.add(b.productLineId);
  }
  return ids;
}

// Every site the admin turned off (NetSuite, built-in or added). SmartAdd 1.6.4 and later use it to leave a built-in
// site (dfcpro.com) off; older versions ignore it and simply never hear of the NetSuite and added ones.
export function offDomains(settings: SmartAddSiteSettings | null | undefined): string[] {
  if (!settings) return [];
  const on = new Set(settings.extraSites.filter(s => s.enabled).map(s => s.domain));
  return [...new Set([...settings.disabledDomains, ...settings.extraSites.filter(s => !s.enabled).map(s => s.domain)])]
    .filter(d => !on.has(d)).sort();
}
