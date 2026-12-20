export const METRO_BUSINESS_INFO = {
  storeName: 'METRO GREENHOUSE',
  siteUrl: 'https://metro-greenhouse.netlify.app',
  legalEntity: {
    name: 'PRIMAFELLA LLC',
    source: 'Client-provided',
    verificationStatus: 'Unverified',
  },
  proposedPremises: {
    address: '56-19 Metropolitan Avenue, Ridgewood, NY 11385, United States',
    verificationStatus: 'Pending OCM verification',
    licensedOrApproved: false,
  },
  license: {
    number: null,
    status: 'Not verified',
  },
  publicContact: {
    email: null,
    phone: null,
    hours: null,
  },
  ocmVerification: {
    checkedOn: '2026-12-19',
    datasetUpdatedOn: '2026-12-18',
    result: 'No exact match returned by the OCM Current OCM Licenses dataset.',
    details:
      'Queries for PRIMAFELLA in the entity name, METRO GREENHOUSE in the DBA, and an address beginning 56-19 Metropolitan returned no records. No license number, status, or licensed premises could be verified.',
    limitation:
      'A no-match result in this dataset does not establish that no application or license exists. Confirm with OCM and client-issued records before representing the business or premises as licensed or approved.',
  },
  communityBoardNotice: {
    checkedOn: '2026-12-19',
    exactAgendaText:
      'Proposed Retail Cannabis Dispensary at 56-19 Metropolitan Avenue in Ridgewood, Queens, NY',
    result:
      'The notice identifies the location as proposed but does not identify PRIMAFELLA LLC or establish an OCM license or approved premises.',
  },
} as const;

export const METRO_BUSINESS_SOURCES = [
  {
    label: 'New York State OCM Current OCM Licenses dataset',
    url: 'https://data.ny.gov/d/jskf-tt3q',
  },
  {
    label: 'New York State OCM Dispensary Location Verification',
    url: 'https://cannabis.ny.gov/dispensary-location-verification',
  },
  {
    label: 'Queens Community Board 5 July 2026 Liquor License and Cannabis Committee notice',
    url: 'https://www.nyc.gov/assets/queenscb5/downloads/pdf/notices/LiquorLicenseCannabisJuly2026.pdf',
  },
] as const;
