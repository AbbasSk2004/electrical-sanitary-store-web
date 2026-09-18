import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge class names, letting later Tailwind utilities win over earlier ones.
 *
 * `cn('px-4', condition && 'px-6')` keeps the intent readable and resolves the
 * conflict the way the author meant, instead of leaving both classes in the DOM
 * and letting CSS source order decide.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
