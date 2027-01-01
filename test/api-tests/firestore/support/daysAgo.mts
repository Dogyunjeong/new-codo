const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export const daysAgo = (days: number): Date => new Date(Date.now() - days * MILLISECONDS_PER_DAY);
