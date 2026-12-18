import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import * as nodeCrypto from "node:crypto";
import ts from "typescript";

// Admin > SmartAdd Sites (12/18): the real route, the real sign-in check (lib/session.ts) and the real settings store
// (lib/smartAddSites.ts), with the employee list, NetSuite and the app_settings table faked in memory.
function load(path: string, deps: Record<string, any>) {
  const exports: any = {};
  const source = readFileSync(fileURLToPath(new URL(path, import.meta.url).href), "utf8");
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, Date, Map, Set, Promise, JSON, Buffer, URL, process: { env: { SESSION_SECRET: "test-secret" } }, require: (id: string) => {
    if (id === "crypto") return { default: nodeCrypto, ...nodeCrypto };
    assert.ok(id in deps, `Unexpected dependency: ${id}`);
    return deps[id];
  } });
  return exports;
}
const clone = (v: any) => JSON.parse(JSON.stringify(v));
const logger = { info() {}, warn() {}, error() {} };

const EMPLOYEES: Record<string, any> = {
  "1": { id: "1", firstName: "Gib", lastName: "Spiteri", entityId: "Gib Spiteri", giveAccess: true, webstoreAccess: true, webstoreAdmin: true },
  "2": { id: "2", firstName: "Rep", lastName: "One", entityId: "Rep One", giveAccess: true, webstoreAccess: true, webstoreAdmin: false },
};
const employees = {
  getEmployeeByNetsuiteId: async (id: string) => EMPLOYEES[String(id)] ?? null,
  isAdminRecord: (e: any) => !!e && e.giveAccess && e.webstoreAccess && e.webstoreAdmin,
};

function harness() {
  // app_settings, as drizzle is used in lib/smartAddSites.ts: select().from().where(eq(key)) and insert().values().onConflictDoUpdate().
  const table = new Map<string, string>();
  const appSettingsTable = { key: "key", value: "value" };
  const db = {
    select: () => ({ from: () => ({ where: async (cond: { key: string }) => (table.has(cond.key) ? [{ key: cond.key, value: table.get(cond.key) }] : []) }) }),
    insert: () => ({ values: (row: { key: string; value: string }) => ({ onConflictDoUpdate: async ({ set }: any) => { table.set(row.key, set.value); } }) }),
  };
  const store = load("../lib/smartAddSites.ts", {
    "drizzle-orm": { eq: (_col: unknown, key: string) => ({ key }) },
    "@workspace/db": { db, appSettingsTable },
  });
  const session = load("../lib/session.ts", {
    "./logger": { logger },
    "./employees": employees,
    "./netsuite": { getPrivateKey: () => "test-key" },
  });
  const handlers = new Map<string, Function[]>();
  const router: any = { use() {} };
  for (const method of ["get", "put"]) router[method] = (path: string, ...fns: Function[]) => { handlers.set(`${method} ${path}`, fns); };
  load("./smartAddSites.ts", {
    express: { Router: () => router },
    "../lib/session": session,
    "../lib/employees": employees,
    "../lib/netsuite": { isNetSuiteConfigured: () => true },
    "../lib/specialOrders": { getSpecialOrderProductLines: async () => [{ id: "88" }, { id: "817" }, { id: "808" }] },
    "../lib/smartAddSites": store,
  });
  async function call(key: string, employeeId: string | null, body: any = {}) {
    let status = 200;
    let out: any;
    const res: any = {
      locals: {},
      setHeader() {},
      status(code: number) { status = code; return res; },
      json(data: any) { out = clone(data); return res; },
    };
    const req: any = { headers: employeeId ? { authorization: `Bearer ${session.signSession(employeeId)}` } : {}, body, log: logger };
    for (const fn of handlers.get(key)!) {
      let next = false;
      await fn(req, res, () => { next = true; });
      if (!next) break;
    }
    return { status, body: out };
  }
  return { call, table };
}

const DFC = { domain: "www.dfcpro.com", productLineId: "", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "Brizo", productLineId: "817" }] };

test("reading the sites needs a sign-in; any signed-in employee can read them", async () => {
  const h = harness();
  assert.equal((await h.call("get /smartadd/sites", null)).status, 401);
  const r = await h.call("get /smartadd/sites", "2");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { disabledDomains: [], extraSites: [], updatedAt: null, updatedBy: null });
});

test("only an admin can change the sites", async () => {
  const h = harness();
  assert.equal((await h.call("put /admin/smartadd/sites", null, { disabledDomains: ["kohler.com"], extraSites: [] })).status, 401);
  const rep = await h.call("put /admin/smartadd/sites", "2", { disabledDomains: ["kohler.com"], extraSites: [] });
  assert.equal(rep.status, 403);
  assert.equal(h.table.size, 0);
});

test("an admin's save is stored and read back by everyone, normalized", async () => {
  const h = harness();
  const saved = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: ["https://www.us.kohler.com/us/"], extraSites: [DFC], baseUpdatedAt: null });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.updatedBy, "Gib Spiteri");
  assert.ok(h.table.has("smartadd_sites"));
  const read = await h.call("get /smartadd/sites", "2");
  assert.deepEqual(read.body.disabledDomains, ["kohler.com"]);
  assert.deepEqual(read.body.extraSites, [{ domain: "dfcpro.com", enabled: true, productLineId: "", brands: DFC.brands, note: "" }]);
  assert.equal(read.body.updatedAt, saved.body.updatedAt);
});

test("a save on top of another admin's newer change is refused, with the current settings", async () => {
  const h = harness();
  const first = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: ["kohler.com"], extraSites: [], baseUpdatedAt: null });
  const stale = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: [], extraSites: [], baseUpdatedAt: null });
  assert.equal(stale.status, 409);
  assert.deepEqual(stale.body.current.disabledDomains, ["kohler.com"]);
  const fresh = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: [], extraSites: [], baseUpdatedAt: first.body.updatedAt });
  assert.equal(fresh.status, 200);
});

test("a setting that does not fit is refused with its reason and nothing is stored", async () => {
  const h = harness();
  const bad = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: [], extraSites: [{ domain: "x.replit.app", productLineId: "88" }], baseUpdatedAt: null });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /cannot be a SmartAdd site/);
  const unknown = await h.call("put /admin/smartadd/sites", "1", { disabledDomains: [], extraSites: [{ domain: "dfcpro.com", productLineId: "999" }], baseUpdatedAt: null });
  assert.equal(unknown.status, 400);
  assert.equal(h.table.size, 0);
});
