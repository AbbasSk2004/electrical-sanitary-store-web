'use client';

import { AlertCircle } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Form field scaffolding.
 *
 * A field is: a label, an optional hint, the control, and the error. Grouping them
 * here means every form in the application has the same label weight, the same
 * spacing and the same error treatment — which is the difference between a set of
 * forms and a form system.
 *
 * The error is connected with `aria-describedby` and the control with `aria-invalid`
 * is set by the caller, so a screen reader announces the message as part of the
 * input rather than as loose text somewhere after it.
 */

export interface FieldProps {
  label: string;
  /** The `id` of the control, so clicking the label focuses it. */
  htmlFor?: string;
  /** A short explanation of what the field is for. Shown under the label. */
  hint?: string;
  error?: string;
  /** Marks the label with an asterisk. Purely visual; validation is the source of truth. */
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  /** Rendered to the right of the label — a unit, a computed value, a link. */
  aside?: React.ReactNode;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  className,
  children,
  aside,
}: FieldProps) {
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="text-sm font-medium text-slate-800"
        >
          {label}
          {required ? (
            <span className="ms-0.5 text-rose-600" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {aside ? <span className="text-xs text-slate-500">{aside}</span> : null}
      </div>

      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-slate-500">
          {hint}
        </p>
      ) : null}

      {children}

      {/*
        The error is announced politely and tied to the control. It is empty rather
        than absent so that a live region exists before the message does — a region
        added together with its content is often not announced at all.
      */}
      <p
        id={errorId}
        role="alert"
        aria-live="polite"
        className={cn('flex items-start gap-1 text-xs font-medium text-rose-600', !error && 'hidden')}
      >
        {error ? (
          <>
            <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}

/** Groups related fields under a heading, inside a card or a sheet. */
export function FieldGroup({
  title,
  description,
  className,
  children,
}: {
  title?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className={cn('space-y-4', className)}>
      {title ? (
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {title}
          {description ? (
            <span className="ms-2 font-normal normal-case tracking-normal text-slate-500">
              {description}
            </span>
          ) : null}
        </legend>
      ) : null}
      {children}
    </fieldset>
  );
}

/**
 * A summary of validation failures that could not be attributed to a single input.
 *
 * The API returns field errors keyed by request path. A form maps those onto its
 * inputs; anything left over (an error on a nested array index, or a conflict with
 * no field) is shown here so it is never swallowed.
 */
export function FormErrorSummary({ messages }: { messages: string[] }) {
  if (messages.length === 0) {
    return null;
  }

  return (
    <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3">
      <p className="text-sm font-medium text-rose-900">
        {messages.length === 1 ? 'تعذّر الحفظ' : 'تعذّر حفظ هذه الحقول'}
      </p>
      <ul className="mt-1.5 space-y-1 text-sm text-rose-800">
        {messages.map((message) => (
          <li key={message} className="flex gap-2">
            <span aria-hidden="true" className="text-rose-400">
              •
            </span>
            <span>{message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
