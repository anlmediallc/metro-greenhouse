# Phase 8D — Content and image completion report

## Owner-approval checklist (not invented; shown on site as "pending verification")
- Store address, phone, opening hours, directions, parking/transit
- Social media handles, newsletter service
- Privacy, terms, accessibility and age-policy pages
- Cigar Club: existence, benefits, eligibility, cost
- Walk-in humidor facts (temperature, humidity, selection)
- Shipping and on-site sampling policies
- Verified customer testimonials (none shown)
- Real product catalog: names, brands, origin, strength, size, price, availability (lives only in the Supabase database, which was not read)
- Event programme

## Image register
See `lib/content/imageManifest.ts`. All 8 slots are `awaiting-approved-photography`. No photograph was added or hotlinked. Product photos need manufacturer permission or owner-taken shots matched to manufacturer, brand, line and vitola.

## Placeholders removed
Unsplash hotlink (homepage hero, humidor panel, visit panel, age gate, shared page hero) replaced by the CSS-only `BRAND_BACKDROP`. "Illustrative stock image" labels replaced by "photography coming soon".

## Placeholders remaining
`public/images/sample-{1,2,3}.svg` and `data/sample/*` (dev showcase and fixtures only; not used by public routes).
