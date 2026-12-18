import { test } from "node:test";
import assert from "node:assert/strict";
import { brandKey, readSettings, siteDomain, SmartAddSitesError, validateSettings } from "./smartAddSites";

const LINES = new Set(["88", "103", "808"]); // DELTA, BRIZO, KOHLER

test("a site is its vendor's main domain, from an address or a bare host", () => {
  assert.equal(siteDomain("https://www.dfcpro.com/product/16943dst/01tPI000002ZkN3YAK"), "dfcpro.com");
  assert.equal(siteDomain("www.dfcpro.com"), "dfcpro.com");
  assert.equal(siteDomain(" DFCPRO.com "), "dfcpro.com");
  assert.equal(siteDomain("us.kohler.com"), "kohler.com");
  assert.equal(siteDomain("shop.example.co.uk"), "example.co.uk");
  assert.equal(siteDomain("http://shop.sofiamedicinecabinets.com"), "sofiamedicinecabinets.com");
});

test("addresses that cannot be a vendor site are refused", () => {
  for (const bad of ["", "localhost", "127.0.0.1", "https://10.0.0.1/", "javascript:alert(1)", "ftp://dfcpro.com",
    "https://user:pw@dfcpro.com", "https://dfcpro.com:8443/", "dfcpro", "a b.com", "-x.com",
    // The Product Selector itself and Replit's shared domains (registrable domain replit.app = every Replit app).
    "https://consumers-product-selector.replit.app/", "consumersstore.com", "www.consumersstore.com", "x.replit.dev"]) {
    assert.equal(siteDomain(bad), "", bad);
  }
});

test("brands compare without case, spacing or trademark marks", () => {
  assert.equal(brandKey(" Delta® "), "delta");
  assert.equal(brandKey("Newport  Brass"), "newport brass");
});

test("an admin's settings are checked and normalized", () => {
  const out = validateSettings({
    disabledDomains: ["https://www.us.kohler.com/us/", "kohler.com", "elkay.com"],
    extraSites: [
      { domain: "https://www.dfcpro.com/", productLineId: "", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "Brizo", productLineId: "103" }], note: "Delta Faucet Company trade site" },
      { domain: "kohlerparts.example.com", productLineId: "808", enabled: false },
    ],
  }, LINES);
  assert.deepEqual(out.disabledDomains, ["elkay.com", "kohler.com"]);
  assert.deepEqual(out.extraSites, [
    { domain: "dfcpro.com", enabled: true, productLineId: "", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "Brizo", productLineId: "103" }], note: "Delta Faucet Company trade site" },
    { domain: "example.com", enabled: false, productLineId: "808", brands: [], note: "" },
  ]);
});

test("a setting that does not fit is refused with the reason, never dropped", () => {
  const refuse = (body: unknown, re: RegExp) => assert.throws(() => validateSettings(body, LINES), (e: unknown) => e instanceof SmartAddSitesError && re.test(e.message));
  refuse(null, /disabledDomains and extraSites/);
  refuse({ disabledDomains: ["not a site"], extraSites: [] }, /not a website address/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "consumersstore.com", productLineId: "88" }] }, /cannot be a SmartAdd site/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "", productLineId: "88" }] }, /Enter the vendor's website/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com" }] }, /Choose a product line for dfcpro.com/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com", productLineId: "999" }] }, /not a special-order product line/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com", productLineId: "88" }, { domain: "www.dfcpro.com", productLineId: "103" }] }, /listed twice/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "DELTA ", productLineId: "103" }] }] }, /Delta is listed twice|DELTA is listed twice/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com", brands: [{ brand: "", productLineId: "88" }] }] }, /brand's name/);
  refuse({ disabledDomains: [], extraSites: [{ domain: "dfcpro.com", brands: [{ brand: "Peerless", productLineId: "" }] }] }, /Choose a product line for Peerless on dfcpro.com/);
});

test("saved settings are read back leniently: bad entries drop out, nothing throws", () => {
  assert.deepEqual(readSettings(null), { disabledDomains: [], extraSites: [], updatedAt: null, updatedBy: null });
  const s = readSettings({
    disabledDomains: ["kohler.com", "kohler.com", "nope", 5],
    extraSites: [
      { domain: "dfcpro.com", brands: [{ brand: "Delta", productLineId: "88" }, { brand: "delta", productLineId: "103" }, { brand: "Bad", productLineId: "x" }] },
      { domain: "dfcpro.com", productLineId: "88" },
      { domain: "replit.app", productLineId: "88" },
      { domain: "nolines.com" },
    ],
    updatedAt: "2026-12-18T15:00:00.000Z", updatedBy: "Gib Spiteri",
  });
  assert.deepEqual(s.disabledDomains, ["kohler.com"]);
  assert.deepEqual(s.extraSites, [{ domain: "dfcpro.com", enabled: true, productLineId: "", brands: [{ brand: "Delta", productLineId: "88" }], note: "" }]);
  assert.equal(s.updatedBy, "Gib Spiteri");
});
