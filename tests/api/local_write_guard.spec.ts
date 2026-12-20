import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/services/HoldService', () => {
  throw new Error('The active hold route must not load the legacy service.');
});
vi.mock('../../lib/services/RSVPService', () => {
  throw new Error('The active RSVP route must not load the legacy service.');
});

import { POST as postHold } from '../../app/api/holds/route';
import { POST as postRsvp } from '../../app/api/rsvps/route';

const routes: Array<[string, (request: Request) => Promise<Response>]> = [
  ['holds', postHold],
  ['rsvps', postRsvp],
];

describe('inspection preview public write guard', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['development', 'development', undefined, undefined],
    ['unconfigured production', 'production', undefined, undefined],
    ['staging', 'production', 'https://pwggudotwyjykqsrsslh.supabase.co', 'https://pwggudotwyjykqsrsslh.supabase.co'],
    ['other production', 'production', 'https://production.example.test', 'https://production.example.test'],
  ])('blocks both routes in %s before reading the submission', async (_label, nodeEnv, serverUrl, publicUrl) => {
    vi.stubEnv('NODE_ENV', nodeEnv);
    vi.stubEnv('SUPABASE_URL', serverUrl);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', publicUrl);
    vi.stubEnv('STAGING_PUBLIC_WRITES_ENABLED', 'true');

    for (const [path, handler] of routes) {
      const request = new Request(`http://localhost/api/${path}`, { method: 'POST', body: 'invalid JSON' });
      const readBody = vi.spyOn(request, 'json');
      const response = await handler(request);

      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ success: false, code: 'public_submissions_disabled' });
      expect(readBody).not.toHaveBeenCalled();
    }
  });
});
