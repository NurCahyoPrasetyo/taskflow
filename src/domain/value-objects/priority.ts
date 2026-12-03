/** P0 paling tinggi, P4 paling rendah. */
export const MIN_PRIORITY = 0;
export const MAX_PRIORITY = 4;
export const DEFAULT_PRIORITY = 2;

export const PRIORITIES = [0, 1, 2, 3, 4] as const;

export type Priority = (typeof PRIORITIES)[number];

export function isPriority(value: number): value is Priority {
  return (PRIORITIES as readonly number[]).includes(value);
}
