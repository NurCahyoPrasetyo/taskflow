/** Waktu sekarang; diganti di test untuk menguji kedaluwarsa. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };
