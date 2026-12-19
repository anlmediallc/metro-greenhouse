export type CustomerRequestEndpoint = '/api/holds' | '/api/rsvps';

export interface CustomerRequestAvailability {
  enabled: boolean;
  message?: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const API_ERROR_MESSAGES: Record<string, string> = {
  validation: 'Please check the information you entered and try again.',
  not_found: 'This item is no longer available.',
  not_available: 'This item is not currently available for requests.',
  duplicate: 'A request has already been submitted for this item and email address.',
  full: 'There are not enough seats available for this event.',
  rate_limited: 'Too many requests. Please wait a minute and try again.',
  db_error: 'The request could not be saved right now. Please try again later.',
  unexpected: 'The request could not be completed right now. Please try again later.',
};

export function getCustomerRequestAvailability(
  recordId: string,
  hasSupabaseConfiguration = false,
): CustomerRequestAvailability {
  if (!UUID_PATTERN.test(recordId)) {
    return {
      enabled: false,
      message: 'Requests are disabled for sample content. Live catalog and event records are required.',
    };
  }

  if (!hasSupabaseConfiguration) {
    return {
      enabled: false,
      message: 'Requests are temporarily unavailable until Supabase is configured.',
    };
  }

  return { enabled: true };
}

export async function submitCustomerRequest(
  endpoint: CustomerRequestEndpoint,
  payload: Record<string, unknown>,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Unable to reach the request service. Check your connection and try again.');
  }

  if (response.ok) return;

  const result = await response.json().catch(() => null) as { code?: unknown } | null;
  const code = typeof result?.code === 'string' ? result.code : '';
  throw new Error(
    API_ERROR_MESSAGES[code] ?? 'The request could not be completed. Please try again later.',
  );
}
