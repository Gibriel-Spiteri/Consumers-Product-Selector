# Consumers SmartAdd (Edge and Chrome extension)

Renamed **Consumers SmartAdd** in 1.5.10 (Gib, 11/6: "Change the name of the extension and feature to Consumers SmartAdd"); called Consumers QuickAdd from 1.5.0 to 1.5.9 and Consumers Quote Helper before that. Only what people see changed: the extension ID, the signing key, the update feed (`/api/quickadd/update.xml`), the package names, the off-domain folder (`C:\ProgramData\ConsumersQuickAdd`) and the analytics event names (`quickadd_capture`) keep the old name, so installed copies update in place. The Product Selector page answers at `/smartadd` as well as `/quote-helper`.

Called Consumers Quote Helper until 1.5.0. The folder, the zip and the Product Selector page address keep the old name (`consumers-quote-helper`, `/quote-helper`), so an update still extracts over the folder the browser already loads.

Lets a customer pick products on a vendor's own website (Delta, Kohler, Brizo, ...) and sends them to the Consumers Product Selector, where the sales rep turns each one into a special order on the quote list.

## How it works

1. **Open a vendor site.** In the Product Selector, go to **Special Order** and pick a category. Then click a product line card ("Shop vendor site"); it opens the vendor's website, as the PRD page links it (`custrecord_pl_prd_website`), in a new tab.
2. **Add a product.** On every page of a vendor site the extension shows an **Add to CPS Quote List** button (1.5.0; was Add to Consumers Quote). The panel header asks the customer to confirm all fields are correct before adding.
   - On a product page it fills in the model, name, color and price, and each color or finish as an option (for example Kohler's 6 Cairn colors). See "What it reads" below.
   - On a page with nothing to read, the panel opens with a blank Model and says so; the customer types the model and color shown on the page. Since 1.5.3 it also leaves Collection / Description and Type blank there (a category page's heading is not a product), except on a configurator (Fleurco, Sofia), whose own name it keeps.
   - A page that needs a choice first (an Elkay base model with finish tiles, Icera before a color, Top Knobs before a size and finish, Sofia before a model number and depth) shows no model or price yet and says what to pick (1.5.3).
   - A finish that is its own page (Brizo, Elkay, Franke, Flusso, Richelieu swatch links) loads a new page; the panel reopens on it with the same quantity (1.5.3).
   - A page that says the item is discontinued gets a note in the panel (1.5.3). Order-form Types (Bain Ultra's AIR TUB, SOAKER, WHIRLPOOL) are offered too, marked "(order form)", with a note that the rep attaches the vendor's order form; the push sends "Per Attached Order Form" for them.
   - The panel has the special-order fields (1.3.0): **Type** (the product line's NetSuite Types, the best fit preselected from the product name and the vendor's breadcrumbs), **Model**, **Color / finish**, **Collection / Description** (one field, as NetSuite's Coll/Desc: "Altado Two Handle Widespread Bathroom Faucet"), **Price on this site** and **Quantity**. A vendor site with several product lines (Foremost) also asks for the **Product line**. The Types come from the Product Selector; since 1.5.0 the extension also carries the PROD list (`seed-sites.js`, from 11/4/2026), so the Type shows before the Product Selector has been opened in that browser.
   - The panel follows the page the same way on every site (1.4.0): picking another finish or color while it is open refreshes the model, finish and price and keeps the quantity. Since 1.4.2 the panel stays open, greyed out with an "Updating..." spinner, from the moment the page changes until the new values are in. Delta (the shown MODEL#) and Kohler (the shown SKU) have their own rules; an Option list appears only when a page does not say which color is chosen.
   - When a page gives no color, a finish at the end of the product name is used ("128mm Austin Pull - Satin Nickel", "...Brushed Satin Nickel"). Strategic Brands' collection comes from its "parts in this collection" link.
   - Collection / Description goes to NetSuite's Coll/Desc as is. It starts as the collection, then the product name, the way reps type it; the collection is left out when the name already has it.
   - The customer picks the option, sets the quantity and clicks **Add to quote**. Every field is required (1.5.2): **Add to quote** outlines the empty ones in red and names them, so a page that gives no color (Icera, since the 1.5.3 color readers) or no price (Elkay, Franke, Richelieu, Strategic Brands) needs the customer, or the sales rep, to type it in.
   - **Kits (1.5.5, Gib 11/6):** a Fleurco build can be several items: "NHZ160-25-40-75 + ATAS2-3260 + DRAINABS-33 + NH-CONVKIT-11-MX Total : $3517" is the door, a base and its drain (from **Add a base**), and a Mix & Match Kit. NetSuite needs each as its own line at its own price, so the panel says "This is 4 items", shows one block per part (Type, Model, Color / finish, Collection / Description, Price) and one **Quantity of each**, and **Add 4 items to quote** puts them on the Quote List as four lines in one go. The prices come from the page (the door's own price, the kit's tile price, each added item's card) and add up to its total; if a part's price is changed so they no longer do, the panel says so. Each part's fields are required like a single item's ("Color / finish (part 3)"). Types: the door as before, a base SHOWER BASE, wall panels SHOWER WALL, a bathtub BATH TUB, a drain or kit MISCELLANEOUS.
   - **Kits on every vendor (1.5.6, sweep 2 of 11/6):** the same parts view for what the sweep found sold as one selection but ordered as several items, each priced from the page:

     | Vendor | Kit | Where each part's model and price come from |
     |---|---|---|
     | Brizo | combos ("--" addresses) and trims shown with their rough valve, handle kit, union or escutcheon | "Product(s) Shown" rows (row class says rough, handles, accessory) |
     | Kohler | bundles (BNDL-K0002 spout + handles, BNDL-K0059 shower head + arm) | the bundle's item list (SKU in the link or picture), prices load a moment after the page |
     | Delta | bundles (FVS6-LI0201: faucet, trim and 4 accessories) | each item's own page in the bundle's finish (the tiles only show ranges) |
     | Grohe | a trim and the rough-in it REQUIRES (29137000 + 35601000) | the REQUIRED box; a choice of several roughs (Essence) is a note instead |
     | TOTO | a toilet and its add-ons (14″ rough-in TSU10W.14R, trip lever, push button) | the page script's add-on list |
     | Bain Ultra | the tub, its drain & overflow kit and each option card (waste kit, AromaCloud, skirt) | the configurator's data; the drain kit is what is left of the total |
     | Fleurco | also bathtubs with drains and covers, base pages with a drain, Fibo walls with install kit and grip, spacers | the picked options' own codes and prices, the page's price list |
     | Sofia | a cabinet or mirror and its accessories (LGT-30 light, MSK side kit by depth, defogger, outlets, shelves) | each accessory's label ("MSK 4-30/MSK 6-30 $111 (-1) \| $138 (-2)") |
     | John Boos | an item and the add-on box (Care & Maintenance Pack MYSCRMAPP, Applicator) | the page's cart form |

     A part the item needs but that is sold separately (Grohe's required rough-in) shows ticked with "Add this part"; untick it when the customer already has one. Parts sold separately are not in the page's total check. Where the needed part is only named on the page (Flusso's "Use with TVH.4201" trims, TOTO's "Requires tub filler base rough-in TBN01105U", Kohler's "Items Required for Install"), the panel says which part to add from its own page.
     Not split, because they are one orderable SKU: Elkay "Sink Kits" (cheaper than their parts), Franke workcenter sinks, TOTO two-piece and WASHLET+ toilets, Icera two-piece toilets and vanity + top (one price for the pair), Flusso shower sets and valve-with-trim SKUs, Strategic Brands value packs, Craft & Main doors.
   - The panel's &#8644; button moves it to the other side of the page when it covers the page's own pickers (Richelieu's finish chips at 1440 px wide); the side is kept for that site.
3. **It lands on the Quote List.** When the Product Selector is open (signed in) in that browser, each pick goes straight onto the Quote List as a special-order line, and leaves the extension.
   - Model, description, color, list price and quantity come from the vendor page, with a **Picked on** link back to it. The Type is guessed from the product name and the vendor's address (KITCHEN FAUCET, TOILET, KNOBS, SHOWER DOOR); on a tie, or for order-form Types, it is left for the rep.
   - A line the vendor page left incomplete shows an amber **Needs Type, Color, List price** (whatever is missing). Clicking it opens the Edit Special Order form; fill in the rest and click **Save Changes**. The Quote List will not push to an estimate until every line is complete.
   - The selling price is calculated as usual (list price x the product line's multipliers). Check the list price: a vendor site can show a sale price.
   - A pick whose vendor site has several product lines (Foremost: craftandmain.com) or none waits on the Special Order page under **Picked on vendor websites**: **Use** fills in the Add Special Order form, the rep picks the product line and Type and clicks **Add to List**; **Remove** drops it.

What the extension holds and where it runs:
- **Storage.** Picks stay in the extension's storage in that browser until the Product Selector takes them. Nothing goes to NetSuite until the rep adds the item and pushes the quote list as usual.
- **Vendor sites.** The extension runs only on the vendor domains of the special-order product lines. The Product Selector sends that list whenever it is open, so a product line added in NetSuite (with a website) is picked up automatically. Until then, the 18 domains from PROD on 2026-11-05 are built in (`SEED_DOMAINS` in `background.js`, Types in `seed-sites.js`). On 11/5 Bain Ultra, Grohe and Sofia Medicine Cabinets became special-order lines and Neptune, Foremost Bath and Avance Cabinetry stopped being ones; the Product Selector picks such changes up on its own, the built-in list is refreshed with each release.
- **Other sites.** On any other site the extension does nothing.

**Admin > SmartAdd Sites (12/18/2026, Gib: "Any way we can also control which sites the extension works on without modifying the PRD? Like an admin control panel"):** a section of the Product Selector's Admin page changes the vendor site list without touching NetSuite and without an extension release. Each PC gets the change the next time the Product Selector is opened there (it sends the list on every open).
- **From NetSuite**: each special-order product line's PRD website, one row per domain (Foremost's two lines share craftandmain.com), with an On/Off switch. Off leaves the product line as it is; SmartAdd just stops showing its button there. dfcpro.com (built in since 1.6.3) is listed too; turning it off needs 1.6.4.
- **Added here**: a website and the product line its picks are filed under. A site that sells several brands can map each brand (as its pages name it) to its own line, with an optional line for other brands. Edit, switch off, or **Remove** (asks first).
- Kept in the app's own database: one JSON value in `app_settings` (key `smartadd_sites`), so no table or column was added. `GET /api/smartadd/sites` (any signed-in employee) and `PUT /api/admin/smartadd/sites` (an admin; product lines are checked against NetSuite; the app's own domains and Replit's shared ones are refused; a save on top of another admin's newer change is refused with "Reload"). Code: `artifacts/api-server/src/lib/smartAddSites.ts`, `routes/smartAddSites.ts`, `product-selector/src/components/admin-smartadd-sites-section.tsx`, `lib/smartadd-sites.ts`.
- What the extension gets (`vendorSites` in `vendor-picks.ts`): the NetSuite websites not switched off, plus one entry per line of each added site on `https://<domain>/`; a brand-mapped line also carries `brand`, and the message carries `offDomains` (every site switched off). The page sends it only once the settings have loaded, so a failed read never switches the off sites back on (the extension keeps its last list). With no settings it is exactly the NetSuite list.
- How picks are filed (`productLinesForPick`): a pick from an added site goes under its line, or the line chosen in the panel among the site's lines. A site switched off still files picks taken before it was switched off; a removed one does not (its waiting picks go to Picked on vendor websites).
- By version: up to 1.6.3 the brand is ignored, so the panel on a brand-mapped site asks for the line (DELTA / BRIZO), as on Foremost's site; 1.6.3 still files dfcpro.com by its built-in rule. 1.6.4 (12/18) files each page by its brand: a site rule's brand (dfcpro.com), else the page's schema.org Product brand (`jsonLdBrand` in `extract.js`), microdata or a `product:brand` tag; the pick then names the added site (dfcpro.com) and the brand's line. Its built-in `SITE_ALIASES` (dfcpro.com) stays the default until the Product Selector sends its own lines for that site, and stays off when the Product Selector lists it in `offDomains`. A site with unusual pages may still need a reading rule in `vendor.js`; on others SmartAdd reads what it can and the customer types the rest.
- Limits: SmartAdd ignores an empty list, so the page keeps at least one site on. A browser that has never opened the Product Selector uses the built-in list (`SEED_DOMAINS`).
- Live check of all this on the real sites: `node --import tsx browser-extension/test/live-site-settings.cjs` (see Tests).

**List price, not sale price (1.5.7, Gib 11/6: "Change the app to use the list price for items, not sales price"):** wherever a page shows a list or regular price next to a sale price, the panel takes the list price; a page with one price keeps it. This reverses the 11/5 Kohler decision. Per vendor:

| Vendor | List price read from |
|---|---|
| Kohler | "List Price $690.75" under "Current Price $518.06" (`.product-detail-page__list-value`); bundle items are scaled by the bundle's own list-to-sale ratio (their own pages fill prices in by script), so they add up to the bundle's list price |
| Delta | the struck-through list price on Outlet / Recertified items (since 1.5.3), now also for bundle items |
| Top Knobs | Magento's regular price (`oldPrice`) when an item is on special |
| John Boos | the variant's `compareAtPrice` when it is on sale, also for the add-on box |
| Grohe, TOTO, Brizo, Flusso, Elkay | already the list price ("List price", "MSRP LIST PRICE", "List price as shown", "List Price", "Show List Price") |
| Icera | WooCommerce prints the regular price first when an item is on sale |
| Fleurco, Bain Ultra, Sofia | one price per item |
| Richelieu, Strategic Brands, Franke, Craft & Main | no public price |

The panel's price field is now labeled **List price**, and the line under it reads "Confirm all Information Above" (Gib 11/6; was "Your Consumers sales rep confirms the list price and finishes this on your quote.").

**Report issue (1.5.7, Gib 11/6):** a **Report issue** link at the left of the panel's buttons opens a short form (what went wrong, an optional name). **Send report** posts it through the extension's background to the Product Selector's own Report Issue endpoint (`POST /api/cases`), which opens a NetSuite case for IT and lists the report in Admin > Issues & Bugs. Since 1.5.8 it is sent as the rep signed in to the Product Selector in this browser (that endpoint now requires a signed-in employee): the extension's script on the Product Selector hands the sign-in to the background, which keeps it in memory only; without one the panel says to open the Product Selector and sign in, then send again. The case carries the vendor page, what the panel read (fields or parts), the SmartAdd version and the browser; no customer details. If it cannot be sent, the panel says to use Report Issue at the bottom of any Product Selector page. Each case also emails Jim Baloga, Gib, Phil Peluso and Gordon Griswold ("Product Selector issue: <case #> - <issue>") through the NetSuite script `customscript_ps_issue_email_ue` (Case, after create, REST cases in Innovation & Technology; source in Bundle63418 `Projects/ProductSelectorIssueEmail/sdf_prod`); a failed email is logged and never blocks the case.

**Report an Issue matches the site (1.5.9, Gib 11/6: "The report an issue fields don't match the original report an issue"):** the panel's form is now the Product Selector's Report Issue window field for field (`report-issue-modal.tsx`): the title **Report an Issue**, **Issue** ("Brief summary", up to 300 characters) and **Detail** ("Describe what happened, what you expected, and any steps to reproduce.", 5 rows, up to 10,000 characters), **Cancel** and **Send**. Send stays off until both are filled. While open, the form takes the panel's place; Cancel, the form's own close button or Esc brings the panel back. Sending shows "Creating case in NetSuite...", then "Case sent - #<case>." with "An Innovation & Technology team member will follow up.", or "Could not create the case." with the reason, **Back** and **Close** (the site's words, with " - " for its dash). The case is built the same way: the Issue is the case title as typed, the Detail is the description as typed, and the browser line is the site's `<user agent> | viewport <w>x<h>` with `| SmartAdd <version>` after it. What the panel read (vendor page, version, fields or parts) follows the Detail under "Sent from the Consumers SmartAdd panel." without being shown in the form; the "Your name" box is gone (the case is the signed-in rep's, as on the site). Like the site, it sends a screenshot: clicking Report issue captures the visible tab with the panel as it was, before the form covers it, scaled to at most 1440 pixels wide, uploaded through `POST /api/issues/screenshot-upload` and the upload address it returns; it shows in Admin > Issues & Bugs. If the page cannot be captured or the upload fails, the case still goes, with the site's note ("The browser could not capture this page. ..." / "Screenshot could not be uploaded. ..."). Back and Send again reuse the same report reference and uploaded screenshot, as on the site. Capturing the tab needs the `<all_urls>` host permission (added in 1.5.9; the extension already had every http and https site, so the warning is the same and Group Policy installs take it without a prompt). SmartAdd sends no browser logs (the site sends its own page's console warnings and errors).
**Richelieu prices (1.5.11, Gib 11/6):** Richelieu shows prices only to a signed-in account, and Consumers has one shared account (held by Gordon; Gib: "We have a service agreement with Richelieu for automated sign in"). The Product Selector signs in on its server with Replit Secrets `RICHELIEU_EMAIL` / `RICHELIEU_PASSWORD` and keeps the session there; reps' browsers are never signed in to richelieu.com, and the password never reaches a PC. On a Richelieu product page the panel asks `/api/vendor-price/richelieu` (as the rep signed in to the Product Selector in that browser) and fills the List price field, with "List price from Consumers' Richelieu account." The shared "Consumers Sales" login sees one price, which is Richelieu's list price (Gib checked it 11/6 against a corporate login, which shows our cost with the list price beside it as "Suggested retail": Transitional Metal Pull 8695 is $18.49 list, $7.49 our cost). The server takes a labeled "Suggested retail" first, so if the secrets ever hold a login that sees our cost, the cost is never filled. The page's own price is never read. Without a Product Selector sign-in the panel says so. Server side: one sign-in at a time, re-sign-in when Richelieu ends the session (and after every publish), 30-minute pause after a refused sign-in, 6-hour stop and a log entry on a CAPTCHA or verification code, requests 1 s apart, prices cached 6 hours (30 minutes in the browser). Admins can check it at `/api/vendor-price/richelieu/status?url=<product page>` (`&fresh=1`, `&markup=1`).

**Richelieu sign-in in each browser (1.5.12, Gib 11/6: "#3", after he weighed the options):** when a Richelieu page shows the browser signed out, SmartAdd asks the Product Selector (`POST /api/vendor-session/richelieu`, as the rep signed in to the Product Selector in that browser) for a new Richelieu session opened on the server with the shared account, sets its cookie in that browser (www.richelieu.com only, HttpOnly, no expiry, so it ends when the browser closes) and reloads the page once, signed in. Each browser gets its own session, so a rep who signs out signs out only that browser; the server's own price session is separate. A tab tries at most once every 10 minutes after a real attempt, so a session Richelieu refuses never loops; a browser without a Product Selector sign-in is never signed in. Only Richelieu's application cookies are handed over (not its F5 TS... cookies or analytics). The server allows 6 per hour per employee and logs each one with the employee (never the cookie). Needs the `cookies` permission (added in 1.5.12). The trade-off Gib accepted: anyone at a signed-in browser, including a customer at a showroom PC, can use Consumers' Richelieu account (its pages, order history, the cart), and Richelieu may end sessions it does not like.

**Price check:** a vendor site can show a sale price. Delta's Outlet / Recertified items, for example, show $215 instead of the $449 list. The rep always confirms the list price. Since 1.5.3 the panel takes the list price where the page prints it next to a sale price (Delta's struck-through price, Grohe's "List price"; not Kohler, whose shown price Gib kept on 11/5) and no price from a range ("$680.00 - $1,061.00") or a "from" price.

## What it reads

The helper reads the page when it loads and again each time the button is clicked (configurators and option pickers change the page without loading a new one). In this order, stopping at the first that gives a product:
0. **A site rule** for sites that need their own (`SITE_RULES` in `vendor.js`): Fleurco's configurator.
1. **schema.org JSON-LD** `Product` / `ProductGroup` (each variant becomes an option). A barcode in `mpn` (Flusso's UPC) is skipped for the model in `sku`.
2. **schema.org microdata** (`itemtype=".../Product"`), only when there is no JSON-LD product.
3. **Open Graph** product tags (`og:type` product, `product:price:amount`).
4. **The page text around its heading** (the first visible `h1`):
   - a model label next to the name: `Model#:`, `Model number`, `SKU:`, `Item Number`, `Part Number`, `Article Number` (the value must contain a digit);
   - else a model at the end of the address (`/product/T66T030-PC`), on a page that shows a price or calls itself a product;
   - the first `$` price within 400 characters after the heading (add-on prices like `+$54.00` are skipped).

Steps 1 to 3 are completed from step 4 when they leave the model or price out (TOTO, Top Knobs, Neptune's full model number).

Checked on 11/4/2026 in Chrome, one product page per product line:

| Vendor | Model | Price | Read from |
|---|---|---|---|
| Craft & Main | yes | yes | JSON-LD |
| Delta | yes | yes | JSON-LD |
| Flusso | yes | yes | JSON-LD (sku, not the UPC in mpn) |
| Kohler | yes, per color | yes | JSON-LD ProductGroup |
| Neptune (not a special-order line since 11/4) | yes, full model number | yes | JSON-LD + page text |
| Richelieu | yes | no (dealer price) | JSON-LD |
| Top Knobs | yes | yes | microdata + Open Graph |
| TOTO | yes (`CST776CEG#01`) | yes | Open Graph + page text |
| Brizo | yes | yes | address + page text |
| Elkay | yes | no ("Show List Price" button) | address |
| John Boos | yes | yes | page text |
| Icera | yes | yes | page text |
| Strategic Brands | yes | no (sign-in) | page text |
| Franke | Article Number (`115.0731.726`) | no | page text |
| Fleurco | yes (`NHS160-25-40R-79`, `VP4836-12-40-79`), once every configurator choice is made, Mix & Match Kit included; an open panel follows each choice (1.5.2) | yes | site rule (the total under the options) |
| Avance | no: door-style pages only | no | customer types it |
| dfcpro.com, Delta Faucet Company's trade site (1.6.3, 12/18) | yes (`16943-CZ-DST`); a finish click loads that finish's page and the open panel reopens on it | yes, the "List Price" shown to guests (no sign-in) | site rule: the page draws in Salesforce's emulated shadow DOM, read by component (headings, variation, gallery, breadcrumbs) |

dfcpro.com is no product line's website in NetSuite. `SITE_ALIASES` in `background.js` makes it count as the brand's
own site, by the breadcrumb after Home: Delta pages as deltafaucet.com, Brizo pages as brizo.com. It runs while that
site is one of the Product Selector's vendor sites, and its picks carry that site's domain, so the Product Selector
files them under the Delta or Brizo line with no change of its own. Peerless and Newport Brass pages have no line:
their picks land under "Picked on vendor websites" for the rep to place.

**Color / finish** (1.5.3): from the product data where it has one (Delta, Kohler, Flusso, Neptune, Top Knobs), else a site rule in `vendor.js`: TOTO and Craft & Main "Color: Cotton" over the swatches, Brizo "Selected Finish: ...", Richelieu the "Finish:" option, Franke the "Product finish" spec row, Elkay the finish or "Material" spec row (Stainless Steel), John Boos the wood at the start of the name, Strategic Brands the end of the name, Fleurco the chosen hardware finish. Icera shows none. Picking another color on the page refreshes the open panel (TOTO: Ebony gives CST776EF#51 at its own price).

**Flusso** (1.5.3): the collection comes from the details row ("Collection | Serie 250"; a bare "Kitchen" is skipped), and a barcode with a dashed check digit in `mpn` ("716894070509-7") no longer beats the model in `sku` (K.1200CR).

**Flusso finish squares** (1.5.5, Gib 11/6: "Flusso Kitchen Faucets aren't working when we change the finish"): on pages like the Vasco kitchen faucet, a finish square (`li.finish-color-box`) changes the item without loading a page and leaves thin product data behind (name "K.1390MB", no finish, no price), so the panel showed the model alone. The panel now reads the page's own lines, which follow the square: "Model#:" (`.product-model-no-p`), the finish ("Matte Black (FAST SHIP FINISH)" gives Matte Black) and the list price (`#product-price-span`), with the heading as the name. Matte Black reads K.1390MB at $833, Crimson K.1390CR at $1058.

**Fleurco picture** (1.5.5): Fleurco has no `og:image`, and the panel showed a broken picture (the page's own address); it now shows the door's photo.

**Sweep 2 of 11/6/2026 (1.5.6).** Gib asked how the Flusso finish squares fell through the 11/5 sweep: its testers loaded each finish's own address instead of clicking the squares, and only the click changes the page in place. Sweep 2 had four testers click every kind of option control on all 17 vendor sites (Avance left out) with the panel open, about 180 product pages and 450 clicks, and look for kits. Besides the kits above it fixed:
- Delta: clicking the finish already chosen unselects it ("Model#: Master-9190TL-DST", no price); the panel now asks for a finish instead of keeping the old one with another price.
- Brizo: an address with a part of 5 or more letters (694767-BNXBL, 65368LF-PCLHP-ECO) gave an empty panel; Brizo is now read from "Product(s) Shown" on every product page.
- Flusso: a finish square left trims and valves without a Type (the breadcrumbs are now read); a pot filler was a TUB FILLER, a kitchen soap dispenser a BATH ACCESSORY.
- TOTO: Coll/Desc repeated the add-ons of the page's hidden products ("Rough-In 14″" four times).
- Bain Ultra: "Reversible (L/R)" tubs showed the configurator's code and total (Meridian 50 is BMEFRI00N-01, $2,300); a freestanding tub's name said "Freestanding" twice and had no Type.
- Fleurco: a drain left in the code line after a door change (not in the total) is dropped; a bathtub added to a tub door had "Left" as its color.
- Craft & Main: a size, color and glass combination that is not made kept the last SKU; the page's variant list now decides, and the panel asks for another combination.
- John Boos: the Color option (Alabaster, Caviar Black) instead of the wood; Laforza "Frame Only" is the stand, MISCELLANEOUS, not the cherry block.
- Sofia: pages with a Frame dropdown (Georgia, Pharos, Valentina, Olympia) now get the price for the picked frame; "$0" lines are skipped.
- Franke: model codes after a plain space ("Maris Lario Pull-Down Faucet LAR-PD-MBK" read "PD-MBK"); a sink reached from "All products" gets KITCHEN SINK.
- Elkay: "Sink Kit" pages get KITCHEN SINK; a discontinued finish shows the discontinued note.
- Strategic Brands: the product line from the brand in the page's shopping link (LAUREY, MNG); "ORB" is Oil Rubbed Bronze, "Brush Satin Nickel" Brushed Satin Nickel, a bare "Steel" is no finish.
- Types: tub fillers, valve and shower trims, shower bundles, "sink faucet" handles, towel bars with a backplate.
The live check now has a click-path case for each vendor (finish squares, tiles, add-on boxes, configurator options, bundles).

**Sweep of 11/5/2026 (1.5.3):** four testers went through about 230 product pages and 40 other pages on all 17 special-order vendor sites (Avance left out), with about 110 finish, color, size and configurator changes made while the panel was open. What it found is fixed by these site rules in `vendor.js` (each value they read also tells the open panel to follow a change):

| Vendor | Reads |
|---|---|
| Grohe (new) | the shown variant: `[data-product-sku]`, its "List price" (`[data-price-list=<variant>]`; the product data has 75% of list), the Finish swatch label, the collection above the title |
| Kohler | the price Kohler shows and the title, so an option that loads another product (Crue Touchless, a Verdera width) gets that product's own name and price. The price stays the sale price Kohler shows (Gib, 11/5: "Leave the Kohler price"); its "List Price" is not used |
| Delta | the struck-through list price on Outlet / Recertified items |
| Brizo | a combo's parts joined with " + " and its "List price as shown" |
| Icera | the WooCommerce SKU and variation price for the chosen color (two-piece SKUs whole: "C-3690.01, T-3690.01") |
| Bain Ultra (new) | the tub variant named by the pressed drain, colour, deck and technology tiles (BAMBRA0RT-02); the drain kit in Coll/Desc |
| Elkay | the chosen finish tile (not "Material"), the list price behind "Show List Price", the "Room" row for the Type |
| TOTO | the SKU's own price (the page adds checked add-ons); the add-ons (Rough-In, Trip Lever) in Coll/Desc; "Made to Order (MTO)" dropped |
| Franke | the model code that ends the title (MAG11031OW-SHG), as reps enter Franke, not the Article Number |
| Top Knobs | nothing until a size and finish are picked, then the item number, the price box (not the family's lowest og price), the Finish and Collection rows |
| Richelieu | only the product's own number (`#pm2_topInfo`), the Finish option or spec row, the size in Coll/Desc |
| Strategic Brands | the finish part of the name (not a size), the collection from its own link, LAUREY or MNG preselected from the breadcrumbs |
| John Boos | the title (the og:title is an SEO title), the wood from the description when the title has none |
| Craft & Main | the shown variant SKU (the product data keeps the first); no price (hidden on the site) |
| Fleurco | the whole code before "Total" (door + kit / drain), nothing while a shown finish has no choice, the finish or material outside doors, the subtitle (Tub enclosure). Since 1.5.5 a build of several items is split into its parts, see Kits above |
| Flusso | as before, plus no "Universal Fixtures" collection and image addresses without a scheme |
| Sofia (new) | the shop's model number plus depth code (ART 2430 1D-1), the price line for the chosen depth and edge, the edge and interior or frame finish; also on plain http |

The Type rules got hand showers, shower heads and rainheads, bath accessories, lavatories, prep faucets, tub enclosures and tub shower doors, ignore parts named after a fixture (a toilet seat), score only the main part of the name, and break ties toward the main noun that comes last (1.5.2 got 16 of 34 sweep cases wrong or blank, 1.5.3 none). The testers' reports are kept with the sweep (outside the repo).

When a vendor redesigns its site, open one of its product pages and check the panel; the unit tests hold one fixture per page shape.

## Staff download (Product Selector)

Signed-in staff get it from the Product Selector: click your name (top right) and choose **SmartAdd**, or the **Get Consumers SmartAdd** link on the Special Order page.
- The page says whether this browser has the extension and whether it is out of date, has a **Download** button and the install and update steps for Edge and Chrome.
- The API server zips `browser-extension/consumers-quote-helper` on request (`GET /api/quote-helper/download`, signed-in employees only; `GET /api/quote-helper` gives the version). So a merged change to the extension reaches staff with the next Republish of the Repl; bump `version` in `manifest.json` so the page tells older installs to update.

## Install (Load unpacked)

You need the `consumers-quote-helper` folder (from the staff download, from this repo, or unzipped from `consumers-quote-helper-<version>.zip`). Keep it where it will stay: the browser loads the extension from that folder.

**Microsoft Edge**
1. Go to `edge://extensions`.
2. Turn on **Developer mode** (left side).
3. Click **Load unpacked** and choose the `consumers-quote-helper` folder.
4. Optional: click the puzzle icon in the toolbar and pin **Consumers SmartAdd**.

**Google Chrome**
1. Go to `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `consumers-quote-helper` folder.

When installing, the browser warns that the extension can "read and change data on websites". That permission lets it run on whichever vendor sites the Product Selector lists. In practice it only runs on those vendor domains and the Product Selector.

After the first install, open the Product Selector once (signed in), so the extension gets the current vendor list.

## Rolling out to showroom PCs

<!-- Until 11/5/2026:
- **Recommended:** publish it as an unlisted extension on **Microsoft Edge Add-ons** (Partner Center) and, if needed, the **Chrome Web Store**.
  - The browsers then update it automatically.
  - IT can force-install it with the Edge `ExtensionInstallForcelist` policy, through Intune or Group Policy.
- **Quick option (today):** staff download it from the Product Selector and Load unpacked on each PC, as above. Edge may show a "developer mode extensions" reminder. To update, download again, extract over the folder and click **Reload** on `edge://extensions`.
-->

- **Group Policy (since 1.5.1, no store):** the PCs are on the `WORKGROUP.com` domain, so Edge accepts an extension from our own server when Group Policy installs it. Sales staff do nothing, cannot remove it, and get each new version within hours. See the next section.
- **By hand (testing, or a PC off the domain):** download it from the Product Selector and Load unpacked, as above. Edge may show a "developer mode extensions" reminder. To update, download again, extract over the folder and click **Reload** on `edge://extensions`.
- **A PC off the domain, kept current (11/6, LAPTOP-CWC03):** `offdomain/Update-QuickAdd.ps1` (admin PowerShell, or a NinjaOne script running as SYSTEM) puts the newest version from the public update link in `C:\ProgramData\ConsumersQuickAdd\consumers-quickadd`, checking the package's SHA-256. Load unpacked that folder once. Run the script again (a daily NinjaOne schedule is simplest) and each new version is used at Edge's next restart; it does nothing when the PC already has the newest.
- **Later, if needed:** a hidden listing on Microsoft Edge Add-ons works on PCs off the domain too. A store listing must not have `update_url` in `manifest.json`.

## Install on every PC with Group Policy

The Product Selector serves a signed package and an update file, both public because Edge fetches them without anyone signed in:
- `https://consumers-product-selector.replit.app/api/quickadd/update.xml`
- `https://consumers-product-selector.replit.app/api/quickadd/consumers-quickadd-<version>.crx`

Extension ID: **`fdfhmjjacillkifkpnekcncfinoaoiem`** (fixed by the signing key). The SmartAdd page in the Product Selector shows the same line with a Copy button under **For IT**.

**Domain admin, once** (on the domain controller, Group Policy Management):
1. Edit the GPO that already sets Edge's homepage for the showroom PCs, or create one linked to their OU. To try it first, link a new GPO to a test OU with one PC in it (or use security filtering).
2. Go to **Computer Configuration > Policies > Administrative Templates > Microsoft Edge > Extensions > Control which extensions are installed silently**.
3. Choose **Enabled**, click **Show...**, and add this value (leave the name column as Edge fills it):
   `fdfhmjjacillkifkpnekcncfinoaoiem;https://consumers-product-selector.replit.app/api/quickadd/update.xml`
4. OK, then close the editor.
5. For Chrome PCs, the same value goes in **Google > Google Chrome > Extensions > Configure the list of force-installed apps and extensions**.

**On each PC:** nothing, apart from removing any copy loaded with Load unpacked (`edge://extensions`, **Remove**). Since 1.5.4 a PC with two copies shows only the newer one (each copy marks its button with its version, and the newer copy removes the older button, whichever loaded first); before that the first copy to load won, so an old hand-loaded copy could hide the Group Policy one and let an item through with a field missing (Gib, 11/6, a John Boos cutting board with no color). The Quote List still flags such an item ("Needs Color") and will not push it until the rep fills it in. The policy arrives at the next refresh (about 90 minutes) or right away with `gpupdate /force` in a Command Prompt and an Edge restart. Check `edge://extensions`: Consumers SmartAdd shows as installed by your organization, and `edge://policy` lists `ExtensionInstallForcelist`. Then open the Product Selector once (signed in) in that browser.

**Releasing a new version:**
Version 1.5.9 adds signed-in SmartAdd capture analytics (vendor URL path, product name, action item count and extension version). It does not collect general browsing history or URL query parameters. Open CPS and sign in in the same browser to identify captures. Existing installed versions do not send this new telemetry. The 1.5.9 signed package (built 11/6 with the existing signing key, together with the Report an Issue change above) carries it to managed installations.

Version 1.6.0 links a vendor tab explicitly opened from CPS to captures in that tab using a visit ID. Captures carry individual pick IDs (including every part of a kit) through the quote list and successful estimate-send metadata. Analytics separates action counts from distinct linked visits; direct vendor visits, different tabs, changed users, missing events and historical actions are not guessed into conversions. Every stage must be recorded in the selected reporting window. No general browsing history or URL query parameters are collected. Open CPS and sign in in the same browser to identify captures. Existing installed versions cannot provide this provenance; the 1.6.0 signed package must be built with the existing signing key before managed installations can receive it. The source ZIP download is updated automatically.

1. Change the extension and bump `version` in `manifest.json`.
2. `node browser-extension/pack-crx.cjs` signs it with the key in `Documents\ConsumersQuickAdd-signing\consumers-quickadd.pem` and writes `browser-extension/release/` (the `.crx` and `release.json`). The API test fails when `release/` is older than the extension folder.
3. Commit, merge and Republish. Edge checks the update file every few hours and updates every PC.

**The signing key** (`consumers-quickadd.pem`) never goes in the repo (`*.pem` is ignored). Keep a copy somewhere safe: without it the next version needs a new key, which means a new extension ID and a new policy line.

## Files

| File | What it does |
|---|---|
| `manifest.json` | Manifest V3 (Chrome 111+ / Edge 111+) |
| `seed-sites.js` | The special-order product lines and their Types from PROD (11/4/2026), used until the Product Selector sends the current ones (1.5.0) |
| `background.js` | Holds picks, keeps the vendor domain list, runs `vendor.js` only on those domains |
| `extract.js` | Reads a page's product data (JSON-LD, microdata, Open Graph, then the text around the heading); pure, unit tested |
| `vendor.js` | The "Add to CPS Quote List" button and panel on vendor pages (shadow DOM, house colors) |
| `app.js` | Bridge on the Product Selector's pages: passes picks and the vendor list via `window.postMessage` |
| `popup.html` / `popup.js` | Toolbar popup: items waiting and the vendor sites |
| `icons/` | The Product Selector's favicon (the orange shopping bag), sized by `make-icons.py` (Pillow); rerun it when the favicon changes. `make-icons.cjs` drew the 1.0 navy icons and is kept for reference. |
| `../pack-crx.cjs` | Signs the extension into `../release/consumers-quickadd.crx` with Edge's packer, for the Group Policy install (1.5.1) |
| `../release/` | The signed package and `release.json` (id, version, SHA-256) the Product Selector serves at `/api/quickadd/` |

The Product Selector side is in `artifacts/product-selector/src/lib/vendor-picks.ts` (message protocol, validation), `context/vendor-picks-context.tsx`, `components/vendor-picks-panel.tsx` and `pages/special-order.tsx`.

The extension runs on these origins: `consumers-product-selector.replit.app`, `consumersstore.com` and the Repl's dev URL. If the app moves, update `manifest.json` (`content_scripts.matches`) and `APP_ORIGINS` in `background.js`, then bump `version`.

## Tests

Unit tests of the page reader (one fixture per vendor page shape):

```bash
node --test browser-extension/test/extract.test.cjs
```

The app side runs from `artifacts/api-server`:

```bash
node --import tsx --test ../product-selector/src/lib/vendor-picks.test.ts
```

**Live check on the real vendor sites** (`test/live-vendors.cjs`): it loads this extension in a throwaway Chromium profile and opens one real product page per vendor (all 16). For each page it reads the panel and checks the model, finish, collection, Type and whether a price is shown. It also changes Delta's finish with the panel open and walks Fleurco's configurator. Last, it adds three picks and checks they reach the Product Selector's page with their fields. Nothing is ordered or sent to a vendor or to NetSuite. Run it after changing the extension, and every so often to catch a vendor redesign:

```bash
PLAYWRIGHT=C:/Users/gspiteri1/Desktop/Git/Bundle63418/Projects/SrrUiTests node browser-extension/test/live-vendors.cjs
```

- Add `--headed` to watch it, or name vendors to run only those (`delta fleurco`).
- **Admin > SmartAdd Sites** (`test/live-site-settings.cjs`, 12/18): builds the site list with the app's own `vendorSites` from the PROD lines fixture and checks it on the real sites: kohler.com switched off has no button; totousa.com added for TOTO FIXTURES (with TOTO's PRD website taken away for the test) offers TOTO's Types and its pick is filed under TOTO only through the settings; a dfcpro.com Brizo page is filed under BRIZO; from 1.6.4, dfcpro.com switched off has no button. Run from the repo root with `node --import tsx`; `SMARTADD_EXT=<folder>` checks another copy (12/18: 1.6.2 5/5, 1.6.3 6/6, 1.6.4 8/8).
- Screenshots of each panel land in `browser-extension/test/live-shots/`.
- The vendor sites and Types it hands the extension are in `test/vendor-sites.json`, read from PROD NetSuite on 2026-11-05 with the Product Selector's own product-line and Type queries (`artifacts/api-server/src/lib/specialOrders.ts`): special-order (EPS) Inventory lines with an active SP- item, at least one active Type and a website. When lines change in NetSuite, refresh it (the signed-in `/api/special-orders/product-lines` answer has the same data), then `consumers-quote-helper/seed-sites.js` and `SEED_DOMAINS` from it.
- Prices are only checked for being there or not, since vendors change them.
