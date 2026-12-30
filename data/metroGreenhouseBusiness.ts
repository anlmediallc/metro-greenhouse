export const METRO_BUSINESS_INFO = {
  storeName: 'METRO GREENHOUSE',
  assumedName: 'METRO GREENHOUSE',
  siteUrl: 'https://metrogreenhouse.com',
  legalEntity: {
    name: 'GREENLEAF CANNABIS INNOVATIONS INC.',
    dosId: '7157016',
    entityType: 'Domestic Business Corporation',
    source: 'Client-approved New York State Department of State assumed-name filing receipt',
    verificationStatus: 'Client-approved',
  },
  legalDisplayName: 'GREENLEAF CANNABIS INNOVATIONS INC. d/b/a METRO GREENHOUSE',
  legalEntityCorrection: {
    previousName: 'PRIMAFELLA LLC',
    correctedOn: '2026-12-30',
    reason: 'The client provided and approved an official New York State Department of State assumed-name filing receipt identifying GREENLEAF CANNABIS INNOVATIONS INC. d/b/a METRO GREENHOUSE.',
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
      'Prior checks searched the then-supplied entity name and METRO GREENHOUSE as the DBA at the proposed address. No records were returned. No license number, status, or licensed premises could be verified.',
    limitation:
      'A no-match result in this dataset does not establish that no application or license exists. Confirm with OCM and client-issued records before representing the business or premises as licensed or approved.',
  },
  communityBoardNotice: {
    checkedOn: '2026-12-19',
    exactAgendaText:
      'Proposed Retail Cannabis Dispensary at 56-19 Metropolitan Avenue in Ridgewood, Queens, NY',
    result:
      'The notice identifies the location as proposed but does not identify the corrected legal identity or establish an OCM license or approved premises.',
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
