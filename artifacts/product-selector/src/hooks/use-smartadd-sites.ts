// Admin > SmartAdd Sites: reading and saving the settings (lib/smartadd-sites.ts has what they mean).
import { useQuery } from "@tanstack/react-query";
import { authHeaders } from "@/context/auth-context";
import type { SmartAddSiteSettings } from "@/lib/smartadd-sites";

export const SMARTADD_SITES_QUERY_KEY = ["smartaddSites"] as const;

export class SmartAddSitesRequestError extends Error {
  constructor(message: string, readonly status: number, readonly current?: SmartAddSiteSettings) {
    super(message);
  }
}

export async function fetchSmartAddSites(): Promise<SmartAddSiteSettings> {
  const res = await fetch("/api/smartadd/sites", { headers: authHeaders(), cache: "no-store" });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new SmartAddSitesRequestError((data && data.error) || "Could not load the SmartAdd sites.", res.status);
  return data as SmartAddSiteSettings;
}

export async function saveSmartAddSites(next: Pick<SmartAddSiteSettings, "disabledDomains" | "extraSites">, baseUpdatedAt: string | null): Promise<SmartAddSiteSettings> {
  const res = await fetch("/api/admin/smartadd/sites", {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ ...next, baseUpdatedAt }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new SmartAddSitesRequestError((data && data.error) || "Could not save the SmartAdd sites.", res.status, data?.current);
  return data as SmartAddSiteSettings;
}

export function useSmartAddSites(enabled = true) {
  return useQuery({
    queryKey: SMARTADD_SITES_QUERY_KEY,
    queryFn: fetchSmartAddSites,
    enabled,
    staleTime: 60 * 1000,
    retry: (count, err) => count < 2 && !(err instanceof SmartAddSitesRequestError && err.status > 0 && err.status < 500),
  });
}

