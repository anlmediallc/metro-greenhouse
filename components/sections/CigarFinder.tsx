'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type ProductUI from '../../types/product';

interface CigarFinderProps {
  products: ProductUI[];
  unavailableMessage?: string;
}

const steps = [
  {
    question: 'How would you describe your experience?',
    options: ['Just starting out', 'Some experience', 'Regular smoker', 'Experienced enthusiast'],
  },
  {
    question: 'What strength do you usually enjoy?',
    options: ['Mild and smooth', 'Medium and balanced', 'Full-bodied', 'Open to anything'],
  },
  {
    question: 'Which flavor notes sound appealing?',
    options: ['Cedar and cream', 'Earth and leather', 'Spice and pepper', 'Coffee and cocoa'],
  },
  {
    question: 'What price range are you exploring?',
    options: ['Under $15', '$15–$25', '$25–$40', '$40 and above'],
  },
];

export default function CigarFinder({ products, unavailableMessage }: CigarFinderProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);

  const matches = useMemo(() => {
    const preferredStrength = answers[1];
    if (!preferredStrength || preferredStrength === 'Open to anything') return products.slice(0, 2);

    const strength = preferredStrength.startsWith('Mild')
      ? 'mild'
      : preferredStrength.startsWith('Medium')
        ? 'medium'
        : 'full';
    return products.filter((product) => product.strength === strength).slice(0, 2);
  }, [answers, products]);

  const selectOption = (option: string) => {
    const nextAnswers = [...answers.slice(0, step), option];
    setAnswers(nextAnswers);
    setStep((current) => current + 1);
  };

  const restart = () => {
    setAnswers([]);
    setStep(0);
  };

  return (
    <section id="cigar-finder" className="scroll-mt-24 border-y border-[var(--color-border)] bg-[var(--color-elevated)] py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">CIGAR FINDER</p>
        <h2 className="mb-3 text-4xl font-light leading-tight text-[var(--color-ivory)] sm:text-5xl" style={{ fontFamily: 'var(--font-display)' }}>
          Not sure <em className="text-[var(--color-brass)]">where to start?</em>
        </h2>
        {unavailableMessage || products.length === 0 ? (
          <p role="status" className="border border-[var(--color-border)] p-5 text-sm text-[var(--color-muted)]">
            {unavailableMessage ?? 'No published products are currently available for recommendations.'}
          </p>
        ) : (
          <>
            <p className="mb-8 text-sm leading-relaxed text-[var(--color-muted)]">
              Answer a few questions to explore published products by strength.
            </p>
        <div className="mb-8 flex justify-center gap-2" aria-label={`Step ${Math.min(step + 1, steps.length)} of ${steps.length}`}>
          {steps.map((item, index) => (
            <div
              key={item.question}
              className="h-1 w-12 transition-colors sm:w-16"
              style={{ background: index < step ? 'var(--color-brass)' : 'var(--color-border)' }}
              aria-hidden="true"
            />
          ))}
        </div>

        {step < steps.length ? (
          <div aria-live="polite">
            <p className="mb-3 text-[10px] tracking-[0.2em] text-[var(--color-muted)]">STEP {step + 1} OF {steps.length}</p>
            <h3 className="mb-6 text-2xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
              {steps[step].question}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {steps[step].options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => selectOption(option)}
                  className="border border-[var(--color-border)] px-4 py-4 text-left text-sm text-[var(--color-ivory)] transition-colors hover:border-[var(--color-brass)] hover:bg-[rgba(177,138,75,0.08)]"
                >
                  {option}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((current) => current - 1)}
                className="mt-5 text-xs text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ivory)]"
              >
                Previous question
              </button>
            )}
          </div>
        ) : (
          <div aria-live="polite">
            <h3 className="mb-3 text-3xl font-light text-[var(--color-brass)]" style={{ fontFamily: 'var(--font-display)' }}>
              Product matches
            </h3>
            <p className="mb-6 text-xs leading-relaxed text-[var(--color-muted)]">
              Matches are based on published catalog strength information.
            </p>
            <div className="mb-7 grid gap-3 text-left sm:grid-cols-2">
              {matches.length ? matches.map((product) => (
                <Link
                  key={product.id}
                  href={`/catalog/${product.slug}`}
                  className="group flex items-center justify-between gap-4 border border-[var(--color-border)] bg-[var(--color-charcoal)] p-4 transition-colors hover:border-[var(--color-brass)]"
                >
                  <span>
                    <span className="block text-sm text-[var(--color-ivory)] group-hover:text-[var(--color-brass)]">{product.name}</span>
                    <span className="mt-1 block text-xs text-[var(--color-muted)]">{product.brand ?? 'Published product'}</span>
                  </span>
                  <ArrowRight size={16} className="shrink-0 text-[var(--color-brass)]" aria-hidden="true" />
                </Link>
              )) : (
                <p role="status" className="text-sm text-[var(--color-muted)]">No published products match that strength.</p>
              )}
            </div>
            <button
              type="button"
              onClick={restart}
              className="border border-[var(--color-border)] px-6 py-3 text-xs tracking-[0.14em] text-[var(--color-muted)] transition-colors hover:border-[var(--color-brass)] hover:text-[var(--color-brass)]"
            >
              START OVER
            </button>
          </div>
        )}
          </>
        )}
      </div>
    </section>
  );
}
