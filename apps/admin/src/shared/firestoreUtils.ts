import type { Timestamp } from 'firebase/firestore';

export function toIsoString(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return new Date(value).toISOString();
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const ts = value as Timestamp;
    return ts.toDate().toISOString();
  }
  return new Date().toISOString();
}
