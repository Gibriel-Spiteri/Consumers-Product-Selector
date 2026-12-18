import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { requireEmployee } from "../lib/session";
import { getEmployeeByNetsuiteId, isAdminRecord } from "../lib/employees";
import { isNetSuiteConfigured } from "../lib/netsuite";
import { getSpecialOrderProductLines } from "../lib/specialOrders";
import {
  loadSmartAddSites, saveSmartAddSites, SmartAddSitesError, validateSettings, type SmartAddSiteSettings,
} from "../lib/smartAddSites";

// Admin > SmartAdd Sites (Gib 12/18/2026): which vendor websites the Consumers SmartAdd extension runs on, kept in the
// app's own database (lib/smartAddSites.ts). Every signed-in employee's Product Selector reads it, to tell SmartAdd its
// sites and to file picks; only admins change it.
const router: IRouter = Router();

async function requireSiteAdmin(_req: Request, res: Response, next: NextFunction) {
  const employee = await getEmployeeByNetsuiteId(res.locals.employeeId);
  if (!isAdminRecord(employee)) { res.status(403).json({ error: "Admin access required" }); return; }
  res.locals.adminName = `${employee?.firstName ?? ""} ${employee?.lastName ?? ""}`.trim() || employee?.entityId || "";
  next();
}

router.get("/smartadd/sites", requireEmployee, async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  try {
    res.json(await loadSmartAddSites());
  } catch (err) {
    req.log.error({ err }, "Could not load SmartAdd sites");
    res.status(500).json({ error: "Could not load the SmartAdd sites." });
  }
});

router.put("/admin/smartadd/sites", requireEmployee, requireSiteAdmin, async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  if (!isNetSuiteConfigured()) { res.status(503).json({ error: "NetSuite not configured" }); return; }
  let lineIds: Set<string>;
  try {
    lineIds = new Set((await getSpecialOrderProductLines()).map(l => l.id));
  } catch (err) {
    req.log.error({ err }, "Could not load product lines for SmartAdd sites");
    res.status(502).json({ error: "Could not check the product lines in NetSuite. Please retry." });
    return;
  }
  try {
    const checked = validateSettings(req.body, lineIds);
    const current = await loadSmartAddSites();
    // Two admins at once: the second save is refused rather than overwriting the first one's change.
    const base = (req.body as { baseUpdatedAt?: unknown })?.baseUpdatedAt ?? null;
    if (base !== current.updatedAt) {
      res.status(409).json({ error: "Someone else changed the SmartAdd sites. Reload to see their change, then try again.", current });
      return;
    }
    const next: SmartAddSiteSettings = { ...checked, updatedAt: new Date().toISOString(), updatedBy: String(res.locals.adminName || "") || null };
    await saveSmartAddSites(next);
    req.log.info({ employeeId: res.locals.employeeId, disabled: next.disabledDomains.length, added: next.extraSites.length }, "SmartAdd sites saved");
    res.json(next);
  } catch (err) {
    if (err instanceof SmartAddSitesError) { res.status(400).json({ error: err.message }); return; }
    req.log.error({ err }, "Could not save SmartAdd sites");
    res.status(500).json({ error: "Could not save the SmartAdd sites." });
  }
});

export default router;
