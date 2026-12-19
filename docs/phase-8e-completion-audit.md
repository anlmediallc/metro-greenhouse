# Phase 8E — Website completion audit

Audit only. No public page, data, schema, env file or reference folder was changed. Supabase was not contacted, so live product, brand and event counts are unknown (see section 6). No browser inspection was done for this audit, so nothing here is visual QA.

## 1. Recovery review (Step 1)

Files rebuilt by hand after the Phase 8D corruption: `app/club/page.tsx`, `app/humidor/page.tsx`, `app/visit/page.tsx`, `components/admin/SiteContentInventory.tsx`.

| Check | Result |
|---|---|
| Original source available? | **No.** The Netlify export has no club, humidor or visit routes, and there is no backup or version history. The only comparable sources are the Figma export (`Cigar Client App`, Vite, read-only) and the existing tests. |
| Broken imports | None. `tsc` and lint pass, and a scan found no leftover corrupted tokens (`hageHero`, `ttar`, `tecondary…`, `H…H`, mojibake) in `app`, `components`, `lib` or `tests`. |
| Wording errors | None found by scan. A human read of the three pages is still advised, because they were rewritten from memory. |
| Test coverage of these pages | `tests/components/standalone_pages.spec.tsx` asserts: published staff picks only, empty and unavailable states, "SIGNUP NOT AVAILABLE", no forms, a `<details>` FAQ, "21 or older", no fabricated facts. All pass. |
| `SiteContentInventory.tsx` | Rows and column headers restored (8 rows, 5 headers). Homepage and humidor rows now read "CSS backdrop (photo awaiting approval)". |

Remaining uncertainty: a line-by-line match against the pre-corruption text cannot be proven. Layout and copy of these pages were reconstructed, not restored.

## 2. Design-reference differences

Reference: `Cigar Client App/src/app/pages/*` (Figma Make export, read-only).

| Area | Reference | Working site | Status |
|---|---|---|---|
| Visit | Hero photo, "Metropolitan Avenue, Ridgewood, Queens NY 11385", phone "(718) 555-0190", "Open 24 hours, 7 days", "OPEN NOW" badge, map card, transit and parking, 6 FAQs (shipping "No", ID checks, smoking area) | Pending-verification cards for address, hours, phone, transit; 5 FAQs with unknown policies marked unconfirmed | **Deliberate.** The reference facts are design copy and the phone is a reserved fictional 555 number. They must not be published unless the owner confirms them. |
| Humidor | Humidity "65–72%", "years of careful curation", every box inspected | Pending cards for temperature, humidity, brands, selection | Deliberate. Unverified claims removed. |
| Club | Signup form, monthly events, priority RSVP, "Padrón Family Night" | Signup unavailable, benefits "not confirmed", no form | Deliberate. No backend exists. |
| Home | Testimonials with named customers, brand product counts (Arturo Fuente 24, and so on), `$` prices | Testimonials section says none provided; counts and prices come from the DB only | Deliberate. |
| Images | 10 distinct Unsplash stock photos (hero, products, events) | CSS backdrop and "photography coming soon" frames | Deliberate. Stock photos do not depict this store or these products. |
| Product catalog | 7 invented sample cigars with Unsplash images | DB-driven | Deliberate. |

Layout differences from the reference (visit info strip, map block, getting-here, humidor hero stats, club split layout) are close but not pixel-matched. This has not been compared visually.

## 3. Public routes

| Route | Source | Metadata | Content status | Image status |
|---|---|---|---|---|
| `/` | Static copy plus DB sections | **No own metadata** (inherits the layout default) | Structurally complete; strength explainer is generic copy; ~15 pending/preview strings; testimonials "none provided" | Hero, humidor and visit panels use a CSS backdrop. 3 photo slots awaiting. |
| `/catalog` | DB | Title and description | Complete shell. Real content depends on DB records. | Product frames show "Photography coming soon" unless the DB path is local or http(s). |
| `/catalog/[slug]` | DB | `generateMetadata`; not-found fallback "Product details" has no `noindex` | Depends on DB fields | Gallery via `ImageFrame`; per-product alt from `product_images.alt_text`, else the product name |
| `/brands` | DB | Title and description | Brand description shown if present | **No brand image or logo slot is rendered at all**, although `brands.logo_path` exists. |
| `/events` | DB | Title and description | Depends on DB | `event.image_path` via `ImageFrame` |
| `/humidor` | Static + DB staff picks | Yes | Facts pending (temperature, humidity, brands, selection) | Hero backdrop, 1 panel "photography coming soon" |
| `/club` | Static | Yes | Concept only; signup unavailable | Backdrop hero |
| `/visit` | Static | Yes | Address, hours, phone, transit all pending | Backdrop hero |
| `/not-found`, `/error` | Static | not-found has `noindex` | Complete | None |
| `/dev/ui-showcase` | Dev | — | Dev only; uses `sample-1.svg` | Placeholder SVG |
| `/api/holds`, `/api/rsvps` | API | — | Write APIs, guarded | — |
| `/admin/**` | Auth-gated | — | Out of scope | Admin previews use the same `toPublicImageSource` |

There is no About, Contact, FAQ (other than inside Visit), Privacy, Terms or event-detail route. The footer says the policy pages are "pending review".

## 4. Image inventory (Step 2)

Totals of what exists in the repo and in the read-only folders:

| Item | Count |
|---|---|
| Real, approved photographs (project, Netlify export, Figma export) | **0** |
| Local image files in `public/` | 3 (`sample-1/2/3.svg`, gray "Sample Image" placeholders) |
| Same 3 SVGs duplicated in the Netlify export | 3 |
| Image files in `Cigar Client App` | 0 (all images are remote Unsplash URLs) |
| Remote stock-photo URLs in the Figma export | 12 distinct photo IDs, none identified as real Prince Optimo or product photos |
| Hotlinked images still in the working app | 0 (the test suite forbids Unsplash, Pexels and Pixabay) |
| Broken local image references | 0 (test-enforced) |

Image slots:

| Slot type | Count / location | State |
|---|---|---|
| Hero | Home hero, plus shared `PageHero` for humidor, visit, club | Backdrop only (4 pages) |
| Panel | Home humidor panel, home visit panel, humidor panel | Backdrop plus "coming soon" caption (3) |
| Age gate | 1 | Backdrop |
| Product | 1 main image plus gallery per product (`product_images`), in 6 component types (catalog card, `ui/ProductCard`, gallery, home sections, humidor staff picks, related) | Unknown count in DB; any raw Storage path (not `/…` or `http(s)`) resolves to **no image** |
| Brand | 0 rendered (logo slot missing) | Not implemented |
| Event | 1 per event (`image_path`, `image_alt`) | Unknown count in DB |

The 8 entries in `lib/content/imageManifest.ts` are all `awaiting-approved-photography`. The manifest is generic by slot; a per-product manifest needs the DB product list.

## 5. Approved asset discovery (Step 3)

No usable image was found. Details:
- `public/images/sample-*.svg` are gray placeholders with no rights issue, but they depict nothing and are not suitable as photography.
- The Figma export credits Unsplash photos "under license" (ATTRIBUTIONS.md). Those photos are stock images and are not of Prince Optimo or any named cigar. Being in the project does not make them approved for this site, and the Unsplash licence does not cover implying they show real inventory. Not used.
- Nothing in the project documents manufacturer or owner permission for any brand image.

## 6. Product catalog data sources

| Source | Content | Verified? |
|---|---|---|
| Supabase (`products`, `product_images`, `brands`, `events`) | The only real catalog. Not read in this audit. | Unknown |
| `data/sample/products.ts`, `events.ts` | 3 fake products ("Prince Optimo" brand) and 3 fake events | No. Fixtures. |
| Figma `data.ts` | 7 invented products with prices, 12 brands with product counts, 3 testimonials, sample events | No. Design copy. |

Product fields the schema supports: name, brand, short and long description, origin, strength, size, price, call-for-price, availability, new, staff pick, limited release, images with alt text. No category column exists.

**Defect found:** `components/Header.tsx` imports `data/sample/products` and its search box searches those 3 fake products ("Search sample products", "No matching sample products"). The results link to `/catalog/sample-cig-N`, which will not exist. It is a public-facing fixture leak and should be replaced with the live published catalog or with a link to `/catalog`. `tests/customer-flow.spec.ts` also imports the fixtures.

## 7. Content audit (Step 4)

Missing business facts (shown as "pending" on the site; none invented): address, phone, hours, directions, parking or transit, social handles, newsletter provider, privacy, terms, accessibility and age policy pages, club programme, humidor facts, shipping and sampling policy, testimonials, event programme, founder or history story, per-product description, origin, strength, size, price and availability.

Other findings:
- Announcement bar and footer still say "DESIGN PREVIEW … PENDING VERIFICATION" and carry a preview notice. This is honest but not launch-ready.
- Homepage has no own `metadata`. Default description says "Store details are being confirmed".
- `/club` is not in the header navigation (footer only). Header links all resolve; hash links `#new-arrivals` and `#cigar-finder` exist.
- Header search is wired to fixtures (section 6).
- No Open Graph, canonical or `sitemap`/`robots` configuration was found in the app routes.
- Product detail not-found fallback should be `noindex`.
- No structured data (JSON-LD) is emitted, which is correct until verified data exists.
- Alt text: all rendered images use `alt ?? name/title`, so none is empty. Alt text quality depends on DB `alt_text` and `image_alt`, which is unknown.
- Brand directory shows name and description only. Brands with no description render blank.

## 8. Required owner approvals

1. Confirm the store address, phone, hours and directions, and whether the "24/7 Ridgewood" and "(718) 555-0190" details in the design reference are real (the 555-01xx number is reserved for fiction).
2. Supply or authorise photographs: storefront, humidor, club, events.
3. For each product: supply a photo or manufacturer permission, plus verified description, origin, strength, size, price, availability.
4. Authorise brand logos (trademarks).
5. Approve the humidor, club and policy wording (shipping, sampling, ID).
6. Decide whether testimonials will be used (real, consented ones only).
7. Approve privacy, terms and accessibility texts.
8. Provide official social handles and the newsletter provider.

## 9. Prioritised completion checklist

**P0 — blockers for launch**
1. Owner supplies the business facts in section 7, then replace the pending cards.
2. Confirm the real catalog in staging: count products, brands and events, and check which have images and descriptions.
3. Photography plan and approvals (section 8 items 2–4), then add files under `public/images/{products,brands,events,store}/` and set manifest entries to `verified`.
4. Decide how DB `storage_path` maps to images (local `/images/...` paths or an approved Storage host plus `next.config.js` allow-list). Today raw Storage paths render as no image.

**P1 — code work with no owner input**
5. Replace the Header search fixture with live published products (or remove the box).
6. Add a brand logo and image slot using `ImageFrame`, hidden when no verified logo exists.
7. Add homepage `metadata`, and `noindex` for the product-not-found fallback.
8. Add `robots` and `sitemap` routes and a default Open Graph image only once a real image exists.
9. Add `/club` to navigation, or confirm it is intentionally footer-only.
10. Quarantine `data/sample/*` and `public/images/sample-*.svg` to the dev showcase and tests only.

**P2 — polish**
11. Browser QA at mobile, tablet and desktop, plus keyboard and screen-reader passes.
12. Add per-product manifest tooling once the product list is known.
13. Remove the preview banner, footer notice and "pending" strings after approvals.
14. Human proofread of the three reconstructed pages.

## 10. Completion estimate

Method: a page counts as complete only if its required content is owner-verified **and** all of its image slots are verified.

- Public content routes (home, catalog, product, brands, events, humidor, club, visit): 8
- Complete under that definition: **0 of 8 (0%)**
- Structurally built and honest about gaps (code complete, content or images pending): 8 of 8
- Image slots verified: 0 of 8 manifest entries
- Business-fact groups verified: 0 of 11

This is a statement about content readiness, not code quality: 438 tests, `tsc` and lint pass.
