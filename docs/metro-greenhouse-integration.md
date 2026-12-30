# METRO GREENHOUSE storefront integration

## Current state

The METRO GREENHOUSE pages are a local, non-transactional frontend preview. The sample menu is local placeholder data and is not connected to the existing Supabase catalog or a point-of-sale system. Ordering, payment, delivery, shipping, and promotions are disabled.

No Dutchie integration or Dutchie menu/checkout URL was found in the application source and configuration reviewed for this integration. Environment files were not inspected, modified, or copied, so their contents and any vendor access they might contain are unknown. No Dutchie checkout has been activated or represented as protected by the site's age gate.

The shared age confirmation is a client-side entry screen. It is not server-side authorization and does not protect an external vendor URL or APIs. Any future external menu or checkout must be reviewed and its age/ID controls verified independently before it is linked.

## Client-provided business information and verification log

Checked against available OCM sources on **2026-12-19**; corrected for the client-approved DOS filing receipt on **2026-12-30**:

- **Store name:** METRO GREENHOUSE, client-provided.
- **Legal entity:** GREENLEAF CANNABIS INNOVATIONS INC.
- **Registered assumed name (DBA):** METRO GREENHOUSE.
- **DOS ID:** 7157016.
- **Entity type:** Domestic Business Corporation.
- **DOS filing status:** Client-approved official filing receipt supplied for the website; the receipt is not an OCM cannabis license certificate.
- **OCM license status and premises approval:** Not verified.
- **Proposed premises:** 56-19 Metropolitan Avenue, Ridgewood, NY 11385, United States. This remains a proposed address pending OCM verification; it is not represented as licensed or approved premises.
- **License number and status:** Not verified. No license number was identified.
- **Public phone, email, and business hours:** Pending client confirmation; none are published or invented.
- **OCM Current OCM Licenses dataset:** The earlier OCM-published dataset query used the then-supplied entity name and DBA, plus an address beginning `56-19 Metropolitan`. No matching rows were returned. Dataset metadata showed an update on 2026-12-18. This is a no-match result, not proof that no application or license exists.
- **OCM Dispensary Location Verification:** Reviewed as an official reference for public dispensary location verification. A public-location listing does not establish that the proposed premises is approved.
- **Queens Community Board 5 notice:** The July 6, 2026 committee agenda describes a “Proposed Retail Cannabis Dispensary at 56-19 Metropolitan Avenue in Ridgewood, Queens, NY.” This corroborates that the address was discussed as proposed; it does not establish OCM licensure or premises approval.

### Historical correction record

The previously published legal name was **PRIMAFELLA LLC**. It is retained here solely to document the reason for correction. The client later supplied an official New York State Department of State assumed-name filing receipt identifying **GREENLEAF CANNABIS INNOVATIONS INC. d/b/a METRO GREENHOUSE**, DOS ID **7157016**, entity type **Domestic Business Corporation**. PRIMAFELLA LLC must not be presented as current public legal information.

Official references:

- [Current OCM Licenses dataset](https://data.ny.gov/d/jskf-tt3q)
- [OCM Dispensary Location Verification](https://cannabis.ny.gov/dispensary-location-verification)
- [Queens CB5 July 2026 Liquor License and Cannabis Committee notice](https://www.nyc.gov/assets/queenscb5/downloads/pdf/notices/LiquorLicenseCannabisJuly2026.pdf)

The centralized public-safe business configuration is `data/metroGreenhouseBusiness.ts`. The internal coordination contact is excluded from this repository and from public configuration, page metadata, and client-rendered content. No public email has been confirmed.

### Internal compliance checklist update

- Publicly use GREENLEAF CANNABIS INNOVATIONS INC. d/b/a METRO GREENHOUSE from the client-approved DOS filing receipt.
- Do not present DOS ID 7157016 as a cannabis license number.
- Keep the proposed Ridgewood address pending OCM verification and separate from any approved licensed-premises address.
- Obtain official license certificate/number, current license status, and premises approval documents before publishing licensed-business claims.
- Confirm public contact details and business hours with the client. Keep all of them unpublished until confirmed.

## Access and decisions needed before integration

- Confirm whether METRO GREENHOUSE has an active Dutchie retail/POS account and identify the authorized account administrator.
- Supply the approved integration approach and vendor documentation: hosted menu URL/embed, API integration, or another supported method.
- For an API integration, obtain access to a vendor sandbox and its test tenant/store identifier and confirm the required server-side authentication method. Do not send production secrets through source control or expose them in browser code.
- Confirm which data the vendor system is authoritative for (catalog, inventory, availability, prices, and tax-inclusive totals), plus the permitted refresh and display behavior.
- Confirm the exact external domains, redirect/embed requirements, and age verification, checkout, pickup, and valid-ID behavior with the vendor.
- Provide owner-approved business identity, license details, service policies, product assets, and legal/regulatory approval before replacing any pending or sample content.

Until those items are confirmed, keep the current local menu as sample-only and leave all transactions disabled.

## Public route cleanup

The retired Prince Optimo customer routes remain in the source tree, but Next.js permanently redirects them before their page content or metadata is served:

| Retired route | Destination |
| --- | --- |
| `/brands/`, `/catalog/`, `/catalog/[slug]/`, `/humidor/` | `/menu/` |
| `/club/`, `/events/` | `/about/` |
| `/visit/` | `/contact/` |

The Phase 9A design preview and `/dev/ui-showcase/` return not-found responses in production; the design preview remains available only in local development. Public not-found pages use Metro Greenhouse navigation. The admin dashboard and its authorization remain separate from public routing.

## Known build warning: SWC lockfile mismatch

The installed Next.js version is `14.2.35`, while the optional platform-specific `@next/swc-*` entries in `package-lock.json` are `14.2.33`. During a production build, Next.js attempts to reconcile the optional SWC metadata with its own version; the registry lookup for the matching Windows package returned `E404`, followed by a non-blocking lockfile-patch warning. Builds have completed despite the warning.

No dependencies or lockfile entries were changed to address this warning, and no warning-suppression setting is part of the solution. Resolve it only through a deliberate dependency/lockfile update when compatible package metadata is available, then rerun the full checks.

## Read-only New York compliance assessment

Official sources reviewed:

- [NY OCM Adult-Use Retail Compliance Welcome Packet](https://cannabis.ny.gov/au-retail-compliance-pack), Version 2 effective 12/14/2026.
- [NY OCM Part 129 Marketing & Advertising Guidance](https://cannabis.ny.gov/part-129-guidance).
- [NY Adult-Use Cannabis / dispensary verification](https://cannabis.ny.gov/adult-use).

This is a technical planning assessment, not legal advice or a statement that METRO GREENHOUSE is licensed.

### Missing client documentation

Before a launch/compliance review, obtain and keep controlled copies of:

- Entity/business formation documents and verified ownership or true-party-of-interest information.
- OCM license certificate and current license number.
- Final licensed premises address and approved location-change or amendment records.
- Certificate of Occupancy or equivalent proof of local code compliance.
- Approved floor plan/site plan, including room uses and outdoor sign locations.
- Approved local permits and municipal approvals.
- Retail Attestation Survey and supporting evidence.
- Metrc credentialing and evidence of a real-time inventory/POS integration.
- Secure inventory storage and monitored security-system/backup evidence.
- Quarantine, remediation, recall, return, disposal, serious-adverse-event, complaint, and quality-assurance procedures.
- Incident reporting procedures, including the 24-hour security/incident and recall reporting workflows.
- Staff training and role-specific SOPs.
- Delivery plan and Part 125/123 documentation if delivery is later considered.
- Advertising/site-plan records, warning review records, audience composition evidence where applicable, and approved sign descriptions.
- Approved policies for privacy, terms, cancellation/returns, delivery/pickup, valid-ID handling, and data retention.
- Approved product photography and rights; verified inventory, potency, package/label, and tax information from licensed systems.

### Required website/advertising disclosures

The current preview retains the OCM fixed warning and one rotating warning in a `#FFFF00` box and includes HOPEline details. It leaves license name and number pending. Before publication as a licensee advertisement, verify:

- Accurate, legible licensed business name and license number where required.
- Exact fixed warning text.
- One rotating warning, evenly distributed according to the selected approved rotation method.
- NYS HOPEline call, text, and website details clearly marked as substance-use support.
- Arial/Calibri/Helvetica/Times New Roman family, readable contrast, and conspicuous placement.
- The name, license number, and warning details are not obscured or hidden.

### Content and audience controls

Do not publish youth-attractive, consumption-depicting, overconsumption, potency-promotional, medical/welfare, deceptive, obscene, or unapproved product claims. Review models, imagery, cultivar names, social-media audience, external menus, ad placements, pricing/promotions, and public visibility for under-21 exposure. Maintain supporting records rather than relying on anecdotal audience claims.

The current 21+ session gate is an interface control, not a complete compliance record or server-side identity verification. It should not be represented as a valid-ID verification or a substitute for licensed-premises, vendor, or regulatory controls.

### Inspection and pre-opening requirements

Official OCM guidance states inspections may be announced or unannounced and may include premises access, requested records/video, desk audits, and interviews. The current checklist also identifies Metrc credentialing, an operational real-time inventory/POS integration, secure storage, monitored security and backup capability, the retail attestation, and written operating procedures as readiness prerequisites.

### Status conclusion

The non-transactional informational website may be prepared and made available for pre-inspection review before inspection is passed. Pending license, premises, and inspection documents do not by themselves block that limited website use, provided all unverified information remains clearly qualified and sample content remains marked not for sale. This does not claim that the business is licensed or that the proposed premises is approved.

The missing client and regulatory records remain blockers to verified license or premises claims, live inventory, Metrc/POS or Dutchie activation, menu data export, payments, delivery, promotions, and any live transaction. Keep those capabilities disabled until the required records are supplied and reviewed.

## Recommended live-integration sequence

### Phase 0 - Access and legal readiness

1. Confirm the authorized Dutchie account administrator for METRO GREENHOUSE.
2. Obtain the exact approved store identity, Dutchie menu/checkout URL or embed configuration, and the external domains Dutchie will use.
3. Supply verified OCM and business documents. Do not publish an unverified license name or number.
4. Obtain approved sample/live menu policy, delivery/pickup policy, returns/refunds policy, privacy notice, and product image rights.
5. Decide which integration is required:
   - **Hosted view-only menu**: browsing only, with no cart or checkout.
   - **Hosted recreational menu/embed**: Dutchie's supported menu and any configured purchase flow.
   - **API integration**: server-side data retrieval, subject to vendor access and sandbox availability.

Dutchie's current supported embed documentation provides a view-only menu option that cannot add items to a cart, in addition to recreational menu embeds and homepage sections. Its embed setup is performed in the authorized Dutchie E-Commerce admin under Customize > Embed. This is a vendor capability reference, not permission to copy Dutchie branding or code.

### Phase 1 - Browser and route integration

1. Keep the existing `/menu` route local while vendor review and sandbox validation are pending.
2. If approved, replace only the sample catalog body with a view-only Dutchie embed or a vendor-hosted menu link.
3. Keep product details, tax display, and checkout labels driven by approved Dutchie/POS data; do not use the current illustrative prices or tax assumptions.
4. Preserve the existing shared age gate and warnings on every Metro route.
5. Treat the Dutchie hosted menu or checkout as a separate origin. Re-implement, verify, or preserve its own age gate and valid-ID notice rather than assuming the parent Next.js gate protects it.
6. Verify that Dutchie and the Next.js headers permit the selected embed or redirect. The current next configuration uses `X-Frame-Options: DENY` and `frame-ancestors 'none'`; these settings affect framing behavior and must be reviewed as part of the chosen vendor integration. Do not weaken CSP or frame protections without a security review.

### Phase 2 - Sandbox and security validation

1. Test only in Dutchie's sandbox or a vendor-approved test tenant.
2. Verify sample catalog data, category filtering, inventory availability, before-tax price, tax-inclusive price, and all taxes/refunds/promotions against approved source data.
3. Test direct entry and refresh, under-21 rejection, mobile keyboard behavior, return navigation, and external-menu/checkout session behavior.
4. Verify third-party scripts, redirects, iframe permissions, cookies, analytics, payment capabilities, privacy terms, and browser security headers.
5. Keep payment, delivery, shipping, promotions, and public write switches disabled until staged launch approval.

### Phase 3 - Controlled launch readiness

1. Supply verified business/legal/policy content and replace all pending labels and sample products.
2. Verify licensed business identity and OCM license number only from approved documents.
3. Confirm tax-inclusive values from the POS/provider at the time of sale; do not hard-code tax percentages or totals.
4. Run route, age-gate, accessibility, mobile, Supabase, and production-build checks.
5. Require owner/legal/compliance approval before enabling live inventory or transactions.
6. No deployment, purchase, database update, environment-file change, or write-switch change is part of preview integration.

## Vendor access checklist

Before implementation, capture these values from an authorized Dutchie administrator:

- Approved account/store identifier or slug
- Approved menu type and environment
- Full hosted menu URL, if redirects are used
- Embed script or allowed embed domain, if embed is used
- Sandbox/test store access
- Integration/API documentation and authentication method, if API access is required
- POS-authoritative catalog, availability, and tax-price behavior
- Authorized pickup/delivery and valid-ID requirements
- Analytics/privacy/vendor processing terms

Do not place API keys or account secrets in `NEXT_PUBLIC_*` variables, browser code, source control, or the supplied preview.
