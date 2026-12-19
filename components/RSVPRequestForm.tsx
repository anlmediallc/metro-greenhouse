'use client';

import React, { useState } from 'react';
import { RSVPSchema } from '../lib/schemas/rsvp';
import { getCustomerRequestAvailability, submitCustomerRequest } from '../lib/customerFlow';
import Button from './ui/Button';
import FormField from './ui/FormField';
import Input from './ui/Input';

interface RSVPRequestFormProps {
  eventId: string;
  requestsEnabled?: boolean;
}

export default function RSVPRequestForm({ eventId, requestsEnabled = false }: RSVPRequestFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [seats, setSeats] = useState(1);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const availability = getCustomerRequestAvailability(eventId, requestsEnabled);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError(null);
    setFieldErrors({});

    const parsed = RSVPSchema.safeParse({ eventId, name, email, phone: phone || undefined, seats });
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setFieldErrors(
        Object.fromEntries(
          Object.entries(errors).flatMap(([field, messages]) =>
            messages?.[0] ? [[field, messages[0]]] : [],
          ),
        ),
      );
      return;
    }

    setLoading(true);
    try {
      await submitCustomerRequest('/api/rsvps', parsed.data);
      setSubmitted(true);
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'The RSVP could not be completed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return <p role="status" className="mt-4 text-sm">Your RSVP has been received.</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-1">
      {!availability.enabled && (
        <p role="status" className="mb-4 text-sm text-[var(--color-muted)]">
          {availability.message}
        </p>
      )}

      <FormField label="Name" required error={fieldErrors.name}>
        <Input
          autoComplete="name"
          disabled={!availability.enabled || loading}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </FormField>
      <FormField label="Email" required error={fieldErrors.email}>
        <Input
          type="email"
          autoComplete="email"
          disabled={!availability.enabled || loading}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </FormField>
      <FormField label="Phone (optional)" error={fieldErrors.phone}>
        <Input
          type="tel"
          autoComplete="tel"
          disabled={!availability.enabled || loading}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </FormField>
      <FormField label="Seats" required error={fieldErrors.seats}>
        <Input
          type="number"
          min={1}
          max={20}
          disabled={!availability.enabled || loading}
          value={seats}
          onChange={(event) => setSeats(Number(event.target.value))}
          required
        />
      </FormField>

      {requestError && <p role="alert" className="mb-3 text-sm text-[var(--color-destructive)]">{requestError}</p>}

      <Button type="submit" loading={loading} disabled={!availability.enabled} className="mt-2">
        Submit RSVP
      </Button>
    </form>
  );
}
