export const ALLOCATION_TABLE = [0, 50, 100, 175, 275, 400, 550, 700, 850, 925, 1000];

export function amountForScore(score) {
  return ALLOCATION_TABLE[score] ?? 0;
}

export function formatShort(amountK) {
  if (amountK >= 1000) {
    return `$${(amountK / 1000).toFixed(amountK % 1000 === 0 ? 0 : 1)}M`;
  }
  return `$${amountK}K`;
}

export function formatFull(amountK) {
  if (amountK >= 1000) return '$1,000,000';
  return `$${(amountK * 1000).toLocaleString('en-US')}`;
}

export function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function noteId(seed) {
  const n = Math.abs(Math.sin(seed * 7.3) * 99999999) | 0;
  return `GF${n}`;
}
