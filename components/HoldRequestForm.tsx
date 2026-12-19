'use client';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { getCustomerRequestAvailability, submitCustomerRequest } from '../lib/customerFlow';
import Button from './ui/Button';
import FormField from './ui/FormField';
import Input from './ui/Input';

const HoldSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  quantity: z.number().int().min(1).max(100),
});

type HoldInput = z.infer<typeof HoldSchema>;

export default function HoldRequestForm({
  productId,
  requestsEnabled = false,
  defaultQuantity = 1,
}: {
  productId: string;
  requestsEnabled?: boolean;
  defaultQuantity?: number;
}) {
  const [requestError, setRequestError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const availability = getCustomerRequestAvailability(productId, requestsEnabled);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<HoldInput>({
    resolver: zodResolver(HoldSchema),
    defaultValues: { quantity: defaultQuantity },
  });

  async function onSubmit(data: HoldInput) {
    setRequestError(null);
    try {
      await submitCustomerRequest('/api/holds', { ...data, productId });
      setSubmitted(true);
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'The hold request could not be completed. Please try again.',
      );
    }
  }

  if (submitted) {
    return <p role="status" className="mt-4 text-sm">Your hold request has been received.</p>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-1">
      {!availability.enabled && (
        <p role="status" className="mb-4 text-sm text-[var(--color-muted)]">
          {availability.message}
        </p>
      )}
      <FormField label="Name" required error={errors.name?.message}>
        <Input autoComplete="name" disabled={!availability.enabled || isSubmitting} {...register('name')} required />
      </FormField>
      <FormField label="Email" required error={errors.email?.message}>
        <Input type="email" autoComplete="email" disabled={!availability.enabled || isSubmitting} {...register('email')} required />
      </FormField>
      <FormField label="Phone (optional)" error={errors.phone?.message}>
        <Input type="tel" autoComplete="tel" disabled={!availability.enabled || isSubmitting} {...register('phone')} />
      </FormField>
      <FormField label="Quantity" required error={errors.quantity?.message}>
        <Input
          type="number"
          min={1}
          max={100}
          disabled={!availability.enabled || isSubmitting}
          {...register('quantity', { valueAsNumber: true })}
          required
        />
      </FormField>
      {requestError && <p role="alert" className="mb-3 text-sm text-[var(--color-destructive)]">{requestError}</p>}
      <Button type="submit" loading={isSubmitting} disabled={!availability.enabled} className="mt-2">
        Request hold
      </Button>
    </form>
  );
}
