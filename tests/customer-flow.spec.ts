import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HoldRequestForm from '../components/HoldRequestForm';
import RSVPRequestForm from '../components/RSVPRequestForm';
import FormField from '../components/ui/FormField';
import Input from '../components/ui/Input';
import { events, products } from '../data/sample';
import {
  getCustomerRequestAvailability,
  submitCustomerRequest,
} from '../lib/customerFlow';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('customer request flows', () => {
  it('keeps sample product and event records disabled even when Supabase is configured', () => {
    expect(products.every((product) => !getCustomerRequestAvailability(product.id, true).enabled)).toBe(true);
    expect(events.every((event) => !getCustomerRequestAvailability(event.id, true).enabled)).toBe(true);
  });

  it('enables valid database UUIDs only when public Supabase configuration exists', () => {
    const recordId = '6d51c808-2f85-4bdf-a9a9-2b45c5986a7d';

    expect(getCustomerRequestAvailability(recordId, false)).toMatchObject({
      enabled: false,
      message: expect.stringContaining('Supabase is configured'),
    });
    expect(getCustomerRequestAvailability(recordId, true)).toEqual({ enabled: true });
  });

  it('renders hold and RSVP forms disabled for sample IDs without Supabase configuration', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const holdMarkup = renderToStaticMarkup(createElement(HoldRequestForm, { productId: products[0].id }));
    const rsvpMarkup = renderToStaticMarkup(createElement(RSVPRequestForm, { eventId: events[0].id }));

    expect(holdMarkup).toContain('disabled');
    expect(holdMarkup).toContain('Requests are disabled for sample content');
    expect(rsvpMarkup).toContain('disabled');
    expect(rsvpMarkup).toContain('Requests are disabled for sample content');
  });

  it('renders customer forms enabled for database UUIDs when public configuration is present', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
    const recordId = '6d51c808-2f85-4bdf-a9a9-2b45c5986a7d';

    const holdMarkup = renderToStaticMarkup(
      createElement(HoldRequestForm, { productId: recordId, requestsEnabled: true }),
    );
    const rsvpMarkup = renderToStaticMarkup(
      createElement(RSVPRequestForm, { eventId: recordId, requestsEnabled: true }),
    );

    expect(holdMarkup).not.toMatch(/<(?:input|button)[^>]*\sdisabled(?:\s|>)/);
    expect(rsvpMarkup).not.toMatch(/<(?:input|button)[^>]*\sdisabled(?:\s|>)/);
  });

  it('announces validation errors and marks their inputs invalid', () => {
    const markup = renderToStaticMarkup(
      createElement(FormField, {
        label: 'Email',
        error: 'Enter a valid email address.',
        children: createElement(Input, { type: 'email' }),
      }),
    );

    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Enter a valid email address.');
  });

  it('posts the validated form payload to the existing route', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const payload = {
      productId: '6d51c808-2f85-4bdf-a9a9-2b45c5986a7d',
      name: 'Test Customer',
      email: 'customer@example.test',
      quantity: 1,
    };

    await submitCustomerRequest('/api/holds', payload);

    expect(fetchMock).toHaveBeenCalledWith('/api/holds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  });

  it('returns a useful message for an API rejection without making a real request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, code: 'full' }), { status: 409 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      submitCustomerRequest('/api/rsvps', {
        eventId: '6d51c808-2f85-4bdf-a9a9-2b45c5986a7d',
        name: 'Test Customer',
        email: 'customer@example.test',
        seats: 2,
      }),
    ).rejects.toThrow('There are not enough seats available for this event.');
  });
});
