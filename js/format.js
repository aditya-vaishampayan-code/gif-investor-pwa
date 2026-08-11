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

const SECTOR_MOOD = {
  CleanTech: 'photo-mood-cool',
  HealthTech: 'photo-mood-med',
  Logistics: 'photo-mood-work',
  EdTech: 'photo-mood-vr',
  AgTech: 'photo-mood-agri',
  FinTech: 'photo-mood-fin',
  'Future of Work': 'photo-mood-warm',
  DeepTech: 'photo-mood-cyber',
  'Consumer Tech': 'photo-mood-consumer',
  CyberSec: 'photo-mood-cyber',
};

export function moodForSector(sector) {
  return SECTOR_MOOD[sector] ?? 'photo-mood-hall';
}

export function fakeQr(seed) {
  const n = 15;
  const cell = 200 / n;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const rand = () => {
    hash = (hash * 1103515245 + 12345) >>> 0;
    return (hash >>> 16) / 65536;
  };
  const isFinder = (x, y) => (x < 4 && y < 4) || (x >= n - 4 && y < 4) || (x < 4 && y >= n - 4);
  let rects = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (isFinder(x, y)) continue;
      if (rand() > 0.56) {
        rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#1B1714"/>`;
      }
    }
  }
  const finder = (fx, fy) => `
    <rect x="${fx}" y="${fy}" width="${4 * cell}" height="${4 * cell}" fill="#1B1714"/>
    <rect x="${fx + cell}" y="${fy + cell}" width="${2 * cell}" height="${2 * cell}" fill="#fff"/>
    <rect x="${fx + 1.5 * cell}" y="${fy + 1.5 * cell}" width="${cell}" height="${cell}" fill="#1B1714"/>`;
  const finders = finder(0, 0) + finder((n - 4) * cell, 0) + finder(0, (n - 4) * cell);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${rects}${finders}</svg>`;
}

export function galaSlot(index) {
  const start = new Date(2026, 0, 1, 21, index * 20);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${fmt(start)} - ${fmt(end)}`;
}
