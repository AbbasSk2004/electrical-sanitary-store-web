import { Slot, Slottable } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * The one button in the system.
 *
 * Every variant exists because a specific situation needs it, and the mapping is
 * stable across both surfaces so the owner learns it once:
 *
 *   primary   — the single main action on a page (ink, not colour).
 *   brand     — the accent action when one already exists (e.g. "Save" next to a
 *               destructive "Delete" it must outrank).
 *   secondary — a supporting action next to a primary one.
 *   ghost     — toolbar and row actions, invisible until hovered.
 *   danger    — irreversible actions only. Never the default.
 *   whatsapp  — the storefront's order CTA, in the colour customers recognise.
 *   link      — navigation that must read as text.
 *
 * Sizes are deliberately one notch taller on small screens (`h-11 sm:h-10`): a
 * 40px target is comfortable with a mouse and marginal with a thumb.
 */
const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium',
    'transition-colors duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: 'bg-slate-900 text-white shadow-sm hover:bg-slate-800 active:bg-slate-950',
        brand: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800',
        secondary:
          'border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100',
        ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700 active:bg-rose-800',
        whatsapp: 'bg-whatsapp text-white shadow-sm hover:bg-whatsapp-dark active:bg-whatsapp-dark',
        link: 'text-brand-700 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-3 text-xs sm:h-8',
        md: 'h-11 px-4 text-sm sm:h-10',
        lg: 'h-12 px-6 text-base',
        icon: 'h-11 w-11 sm:h-9 sm:w-9',
        'icon-sm': 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render as the child element (a link, usually) while keeping the styling. */
  asChild?: boolean;
  /** Show a spinner and block interaction. Also implies `aria-busy`. */
  isLoading?: boolean;
  /** Optional leading icon, before the label. Rendered inside the child with `asChild`. */
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, isLoading = false, icon, children, ...props },
  ref,
) {
  const Component = asChild ? Slot : 'button';

  // With `asChild`, the label is the child's own content: `Slot` merges the button's
  // props into that single child element, so the icon has to live inside it. An extra
  // node next to the child (a Fragment holding icon + children) is what Slot would
  // clone instead, and a Fragment drops every prop it is given — `className` included.
  return (
    <Component
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      // A disabled button that is submitting should also be announced as busy, so
      // a screen reader user knows the click registered.
      aria-busy={isLoading || undefined}
      disabled={asChild ? undefined : props.disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
      {asChild ? (
        <Slottable>{children}</Slottable>
      ) : isLoading ? (
        <span>{children}</span>
      ) : (
        children
      )}
    </Component>
  );
});

export { buttonVariants };
