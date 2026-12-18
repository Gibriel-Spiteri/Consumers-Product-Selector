// Admin > SmartAdd Sites (Gib 12/18/2026: "Any way we can also control which sites the extension works on without
// modifying the PRD? Like an admin control panel"). Turns the NetSuite product line websites SmartAdd runs on off and
// on, and adds websites filed under a product line (a multi-brand site: one line per brand). Saved in the Product
// Selector's own database; each PC gets it the next time the Product Selector opens there (lib/smartadd-sites.ts).
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ExternalLink, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useGetSpecialOrderProductLines, getGetSpecialOrderProductLinesQueryKey } from "@workspace/api-client-react";
import type { SpecialOrderProductLine } from "@workspace/api-client-react";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import AdminCollapsibleSection from "@/components/admin-collapsible-section";
import { specialOrderLookupRetry } from "@/lib/special-order-query";
import { websiteDomain } from "@/lib/vendor-picks";
import { BUILT_IN_SITES, type SmartAddExtraSite, type SmartAddSiteSettings } from "@/lib/smartadd-sites";
import { SMARTADD_SITES_QUERY_KEY, saveSmartAddSites, SmartAddSitesRequestError, useSmartAddSites } from "@/hooks/use-smartadd-sites";

type Settings = Pick<SmartAddSiteSettings, "disabledDomains" | "extraSites">;
interface Draft {
  original: string | null; // the domain being edited; null for a new site
  domain: string;
  productLineId: string;
  brands: { brand: string; productLineId: string }[];
  note: string;
  enabled: boolean;
}

const INPUT = "text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 disabled:opacity-60";
const LABEL = "text-xs font-semibold text-gray-500 uppercase tracking-wide";
const SECONDARY = "inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg px-3 py-1.5 bg-white hover:bg-gray-50 transition-colors disabled:opacity-60";

function formatWhen(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
}

function SiteLink({ domain }: { domain: string }) {
  return (
    <a href={`https://${domain}/`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-gray-900 hover:text-amber-700">
      {domain} <ExternalLink size={12} aria-hidden="true" className="text-gray-400" />
    </a>
  );
}

function StatusNote({ status }: { status: { type: "success" | "error"; text: string } }) {
  return (
    <p role="status" className={`text-sm rounded-lg px-3 py-2 ${status.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
      {status.text}
    </p>
  );
}

function OnOff({ checked, disabled, title, label, onChange }: { checked: boolean; disabled?: boolean; title?: string; label: string; onChange: (on: boolean) => void }) {
  return (
    <span className="inline-flex items-center gap-2" title={title}>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
      <span className={`w-6 text-xs font-medium ${checked ? "text-gray-900" : "text-gray-400"}`}>{checked ? "On" : "Off"}</span>
    </span>
  );
}

export default function AdminSmartAddSitesSection() {
  const qc = useQueryClient();
  const linesQuery = useGetSpecialOrderProductLines({ query: { queryKey: getGetSpecialOrderProductLinesQueryKey(), ...specialOrderLookupRetry } });
  const settingsQuery = useSmartAddSites();
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const lines = useMemo(() => linesQuery.data ?? [], [linesQuery.data]);
  const settings = settingsQuery.data;
  const byId = useMemo(() => new Map(lines.map(l => [l.id, l])), [lines]);
  const lineOptions = useMemo(() => [...lines].sort((a, b) => a.name.localeCompare(b.name)), [lines]);

  // Each NetSuite website once, with every product line on it (Foremost has two on craftandmain.com).
  const netsuiteSites = useMemo(() => {
    const map = new Map<string, SpecialOrderProductLine[]>();
    for (const l of lines) {
      const d = websiteDomain(l.websiteUrl);
      if (d) map.set(d, [...(map.get(d) ?? []), l]);
    }
    return [...map.entries()].map(([domain, ls]) => ({ domain, lines: ls })).sort((a, b) => a.domain.localeCompare(b.domain));
  }, [lines]);

  const disabled = new Set(settings?.disabledDomains ?? []);
  const extra = settings?.extraSites ?? [];
  const builtIn = BUILT_IN_SITES.filter(b => !extra.some(s => s.domain === b.domain));
  const onCount = netsuiteSites.filter(s => !disabled.has(s.domain)).length + extra.filter(s => s.enabled).length;
  const offCount = netsuiteSites.length - netsuiteSites.filter(s => !disabled.has(s.domain)).length + extra.filter(s => !s.enabled).length;
  // SmartAdd ignores an empty list (it keeps the one it has), so the last site cannot be turned off here.
  const lastOne = onCount <= 1;
  const LAST_ONE = "Leave at least one site on: SmartAdd keeps its last list when it is sent none.";

  const save = async (next: Settings, okText: string): Promise<boolean> => {
    setSaving(true);
    setStatus(null);
    try {
      const saved = await saveSmartAddSites(next, settings?.updatedAt ?? null);
      qc.setQueryData(SMARTADD_SITES_QUERY_KEY, saved);
      setStatus({ type: "success", text: `${okText} Each PC gets it the next time the Product Selector is opened there.` });
      return true;
    } catch (err) {
      if (err instanceof SmartAddSitesRequestError && err.status === 409 && err.current) qc.setQueryData(SMARTADD_SITES_QUERY_KEY, err.current);
      setStatus({ type: "error", text: err instanceof Error ? err.message : "Could not save the SmartAdd sites." });
      return false;
    } finally {
      setSaving(false);
    }
  };
  const base = (): Settings => ({ disabledDomains: settings?.disabledDomains ?? [], extraSites: extra });

  const setDomainOn = (domain: string, on: boolean) => {
    const b = base();
    const disabledDomains = on ? b.disabledDomains.filter(d => d !== domain) : [...b.disabledDomains, domain];
    void save({ ...b, disabledDomains }, `SmartAdd turned ${on ? "on" : "off"} for ${domain}.`);
  };
  const setExtraOn = (domain: string, on: boolean) => {
    const b = base();
    void save({ ...b, extraSites: b.extraSites.map(s => (s.domain === domain ? { ...s, enabled: on } : s)) }, `SmartAdd turned ${on ? "on" : "off"} for ${domain}.`);
  };
  const removeExtra = async (domain: string) => {
    const b = base();
    await save({ ...b, extraSites: b.extraSites.filter(s => s.domain !== domain) }, `${domain} removed.`);
    setRemoving(null);
  };
  const saveDraft = async () => {
    if (!draft) return;
    const site: SmartAddExtraSite = {
      domain: draft.domain.trim(), enabled: draft.enabled, productLineId: draft.productLineId, note: draft.note.trim(),
      brands: draft.brands.filter(b => b.brand.trim() || b.productLineId).map(b => ({ brand: b.brand.trim(), productLineId: b.productLineId })),
    };
    const b = base();
    const extraSites = draft.original ? b.extraSites.map(s => (s.domain === draft.original ? site : s)) : [...b.extraSites, site];
    // The site as it will be saved ("https://www.dfcpro.com/" is dfcpro.com); the server has the final word.
    const shown = websiteDomain(/^[a-z][a-z0-9+.-]*:\/\//i.test(site.domain) ? site.domain : `https://${site.domain}`) || site.domain || "The site";
    if (await save({ ...b, extraSites }, draft.original ? `${shown} saved.` : `${shown} added.`)) setDraft(null);
  };

  const lineName = (id: string) => byId.get(id)?.name.trim();
  const filedUnder = (s: SmartAddExtraSite) => {
    const parts: { text: string; missing: boolean }[] = [];
    for (const b of s.brands) parts.push({ text: `${b.brand} pages: ${lineName(b.productLineId) ?? `product line ${b.productLineId}`}`, missing: !byId.has(b.productLineId) });
    if (s.productLineId) {
      const name = lineName(s.productLineId) ?? `product line ${s.productLineId}`;
      parts.push({ text: s.brands.length ? `Other pages: ${name}` : name, missing: !byId.has(s.productLineId) });
    }
    return parts;
  };

  const loading = linesQuery.isPending || settingsQuery.isPending;
  const loadError = linesQuery.isError ? "Could not load the product lines from NetSuite." : settingsQuery.isError ? "Could not load the SmartAdd sites." : "";

  return (
    <AdminCollapsibleSection title="SmartAdd Sites" preview={
      <span className="text-sm text-gray-500">{loading || loadError ? "Vendor websites" : `${onCount} on · ${offCount} off · ${extra.length} added`}</span>
    }>
      <p className="text-sm text-gray-600 mb-4">
        The vendor websites the Consumers SmartAdd extension works on. Changes here do not touch NetSuite and need no
        extension update: each PC gets them the next time the Product Selector is opened there.
      </p>

      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {!loading && loadError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button type="button" className={SECONDARY} onClick={() => { void linesQuery.refetch(); void settingsQuery.refetch(); }}>
            <RefreshCw size={14} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {!loading && !loadError && settings && (
        <div className="space-y-6">
          {/* While the add/edit form is open its own message is shown by its buttons instead. */}
          {status && !draft && <StatusNote status={status} />}

          <section aria-labelledby="smartadd-netsuite-sites">
            <h4 id="smartadd-netsuite-sites" className="text-sm font-semibold text-gray-900">From NetSuite</h4>
            <p className="text-xs text-gray-500 mb-2">Each special-order product line's PRD website. Turning one off here leaves the product line as it is.</p>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th scope="col" className={`px-3 py-2 ${LABEL}`}>Website</th>
                    <th scope="col" className={`px-3 py-2 ${LABEL}`}>Filed under</th>
                    <th scope="col" className={`px-3 py-2 ${LABEL} w-28`}>SmartAdd</th>
                  </tr>
                </thead>
                <tbody>
                  {netsuiteSites.map(s => {
                    const on = !disabled.has(s.domain);
                    return (
                      <tr key={s.domain} className="border-t border-gray-100 h-11">
                        <td className="px-3 py-2"><SiteLink domain={s.domain} /></td>
                        <td className="px-3 py-2 text-gray-600">{s.lines.map(l => l.name.trim()).join(", ")}</td>
                        <td className="px-3 py-2">
                          <OnOff checked={on} disabled={saving || (on && lastOne)} title={on && lastOne ? LAST_ONE : undefined}
                            label={`SmartAdd on ${s.domain}`} onChange={v => setDomainOn(s.domain, v)} />
                        </td>
                      </tr>
                    );
                  })}
                  {builtIn.map(b => {
                    const on = !disabled.has(b.domain);
                    const brandLines = b.brands.map(br => `${br.brand} pages: ${netsuiteSites.find(s => s.domain === br.websiteDomain)?.lines.map(l => l.name.trim()).join(", ") ?? br.websiteDomain}`);
                    return (
                      <tr key={b.domain} className="border-t border-gray-100 h-11">
                        <td className="px-3 py-2">
                          <SiteLink domain={b.domain} />
                          <span className="mt-1 block w-fit whitespace-nowrap rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-500">Built into SmartAdd {b.since}</span>
                        </td>
                        <td className="px-3 py-2 text-gray-600">
                          {brandLines.join("; ")}
                          <span className="block text-xs text-gray-400">{b.description}. Turning it off needs SmartAdd 1.6.4 or later.</span>
                        </td>
                        <td className="px-3 py-2">
                          <OnOff checked={on} disabled={saving} label={`SmartAdd on ${b.domain}`} onChange={v => setDomainOn(b.domain, v)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="smartadd-added-sites">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div>
                <h4 id="smartadd-added-sites" className="text-sm font-semibold text-gray-900">Added here</h4>
                <p className="text-xs text-gray-500">Websites SmartAdd also works on, each filed under a product line.</p>
              </div>
              {!draft && (
                <button type="button" className={SECONDARY} disabled={saving}
                  onClick={() => { setStatus(null); setDraft({ original: null, domain: "", productLineId: "", brands: [], note: "", enabled: true }); }}>
                  <Plus size={14} aria-hidden="true" /> Add a site
                </button>
              )}
            </div>
            {extra.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-500">No sites added yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left">
                    <tr>
                      <th scope="col" className={`px-3 py-2 ${LABEL}`}>Website</th>
                      <th scope="col" className={`px-3 py-2 ${LABEL}`}>Filed under</th>
                      <th scope="col" className={`px-3 py-2 ${LABEL} w-28`}>SmartAdd</th>
                      <th scope="col" className="px-3 py-2 w-20"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {extra.map(s => (
                      <tr key={s.domain} className="border-t border-gray-100 h-11 align-top">
                        <td className="px-3 py-2">
                          <SiteLink domain={s.domain} />
                          {s.note && <span className="block text-xs text-gray-400">{s.note}</span>}
                        </td>
                        <td className="px-3 py-2 text-gray-600">
                          {filedUnder(s).map((p, i) => (
                            <span key={i} className={`block ${p.missing ? "text-amber-700" : ""}`}>
                              {p.missing && <AlertTriangle size={12} aria-hidden="true" className="mr-1 inline" />}
                              {p.text}{p.missing ? " (no longer a special-order line: skipped)" : ""}
                            </span>
                          ))}
                          {s.brands.length > 0 && !s.productLineId && <span className="block text-xs text-gray-400">Other brands' pages: the rep chooses the line.</span>}
                          {netsuiteSites.some(n => n.domain === s.domain) && <span className="block text-xs text-gray-400">Also a NetSuite website: its lines are offered too.</span>}
                          {BUILT_IN_SITES.some(b => b.domain === s.domain) && (
                            <span className="block text-xs text-gray-400">
                              Built into SmartAdd: before 1.6.4 its built-in brands still apply, and turning it off or removing it needs 1.6.4 or later.
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <OnOff checked={s.enabled} disabled={saving || (s.enabled && lastOne)} title={s.enabled && lastOne ? LAST_ONE : undefined}
                            label={`SmartAdd on ${s.domain}`} onChange={v => setExtraOn(s.domain, v)} />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1">
                            <button type="button" className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50" disabled={saving || !!draft}
                              aria-label={`Edit ${s.domain}`} title="Edit"
                              onClick={() => { setStatus(null); setDraft({ original: s.domain, domain: s.domain, productLineId: s.productLineId, brands: s.brands.map(b => ({ ...b })), note: s.note, enabled: s.enabled }); }}>
                              <Pencil size={16} aria-hidden="true" />
                            </button>
                            <button type="button" className="rounded-md p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50" disabled={saving || !!draft}
                              aria-label={`Remove ${s.domain}`} title="Remove" onClick={() => setRemoving(s.domain)}>
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {draft && (
              <form className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-4" onSubmit={e => { e.preventDefault(); void saveDraft(); }}>
                <h5 className="text-sm font-semibold text-gray-900">{draft.original ? `Edit ${draft.original}` : "Add a site"}</h5>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className={LABEL}>Website</span>
                    <input className={INPUT} value={draft.domain} placeholder="dfcpro.com" autoComplete="off" spellCheck={false} required
                      onChange={e => setDraft({ ...draft, domain: e.target.value })} />
                    <span className="text-xs text-gray-500">The vendor's address. SmartAdd works on all of it (www., shop. and so on).</span>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className={LABEL}>Product line</span>
                    <select className={INPUT} value={draft.productLineId} onChange={e => setDraft({ ...draft, productLineId: e.target.value })}>
                      <option value="">{draft.brands.length ? "None: only the brands below" : "Choose a product line"}</option>
                      {lineOptions.map(l => <option key={l.id} value={l.id}>{l.name.trim()}{websiteDomain(l.websiteUrl) ? ` (${websiteDomain(l.websiteUrl)})` : ""}</option>)}
                    </select>
                    <span className="text-xs text-gray-500">{draft.brands.length ? "For pages of a brand not listed below." : "Every pick on this site is filed under it."}</span>
                  </label>
                </div>

                <fieldset className="space-y-2">
                  <legend className={LABEL}>Brands (a site that sells several)</legend>
                  <p className="text-xs text-gray-500">
                    Each brand as the vendor's page names it, and its product line. SmartAdd 1.6.4 and later file a page by its
                    brand; older versions ask which line. Pages of a brand not listed use the product line above, or none.
                  </p>
                  {draft.brands.map((b, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <input className={`${INPUT} w-44`} value={b.brand} placeholder="Delta" aria-label={`Brand ${i + 1}`} autoComplete="off"
                        onChange={e => setDraft({ ...draft, brands: draft.brands.map((x, j) => (j === i ? { ...x, brand: e.target.value } : x)) })} />
                      <select className={`${INPUT} min-w-0 flex-1`} value={b.productLineId} aria-label={`Product line for brand ${i + 1}`}
                        onChange={e => setDraft({ ...draft, brands: draft.brands.map((x, j) => (j === i ? { ...x, productLineId: e.target.value } : x)) })}>
                        <option value="">Choose a product line</option>
                        {lineOptions.map(l => <option key={l.id} value={l.id}>{l.name.trim()}{websiteDomain(l.websiteUrl) ? ` (${websiteDomain(l.websiteUrl)})` : ""}</option>)}
                      </select>
                      <button type="button" className="rounded-md p-1.5 text-gray-500 hover:bg-gray-200 hover:text-gray-900" aria-label={`Remove brand ${b.brand || i + 1}`}
                        onClick={() => setDraft({ ...draft, brands: draft.brands.filter((_, j) => j !== i) })}>
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <button type="button" className={SECONDARY} onClick={() => setDraft({ ...draft, brands: [...draft.brands, { brand: "", productLineId: "" }] })}>
                    <Plus size={14} aria-hidden="true" /> Add a brand
                  </button>
                </fieldset>

                <label className="flex flex-col gap-1">
                  <span className={LABEL}>Note (optional)</span>
                  <input className={INPUT} value={draft.note} maxLength={200} placeholder="Delta Faucet Company trade site"
                    onChange={e => setDraft({ ...draft, note: e.target.value })} />
                </label>

                {status && <StatusNote status={status} />}
                <div className="flex items-center gap-2">
                  <button type="submit" disabled={saving}
                    className="flex items-center gap-2 bg-gray-900 hover:bg-gray-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors disabled:opacity-60">
                    {saving ? "Saving…" : draft.original ? "Save site" : "Add site"}
                  </button>
                  <button type="button" className={SECONDARY} disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
                </div>
                <p className="text-xs text-gray-500">
                  SmartAdd reads most vendor pages on its own (model, finish, price). A site with unusual pages may need a
                  reading rule in SmartAdd itself; until then the customer types what the panel cannot read.
                </p>
              </form>
            )}
          </section>

          {settings.updatedAt && (
            <p className="text-xs text-gray-400">Last changed{settings.updatedBy ? ` by ${settings.updatedBy}` : ""} on {formatWhen(settings.updatedAt)}.</p>
          )}
        </div>
      )}

      <AlertDialog open={removing !== null} onOpenChange={open => { if (!open) setRemoving(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing}?</AlertDialogTitle>
            <AlertDialogDescription>
              SmartAdd stops working on {removing} on each PC the next time the Product Selector is opened there. Picks
              from it that have not reached a Quote List yet wait under Picked on vendor websites for the rep. To pause
              it and keep filing its picks, turn it off instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={saving} className="bg-red-700 hover:bg-red-800"
              onClick={e => { e.preventDefault(); if (removing) void removeExtra(removing); }}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminCollapsibleSection>
  );
}
