import type { BandTheme } from '../types/folio';

export interface BandPalette {
  bg: string;
  ink: string;
  kicker: string;
  border: string;
  accent: string;
  pillBg: string;
  pillInk: string;
}

export const BAND_PALETTES: Record<BandTheme, BandPalette> = {
  cream: {
    bg: '#FCF9EC',
    ink: '#00105B',
    kicker: '#005A9C',
    border: '#00105B',
    accent: '#005A9C',
    pillBg: '#C9B5E0',
    pillInk: '#231436',
  },
  navy: {
    bg: '#00105B',
    ink: '#FFFFFF',
    kicker: '#C9B5E0',
    border: '#C9B5E0',
    accent: '#00105B',
    pillBg: '#C9B5E0',
    pillInk: '#231436',
  },
  lavender: {
    bg: '#C9B5E0',
    ink: '#231436',
    kicker: '#00105B',
    border: '#00105B',
    accent: '#8B6BB8',
    pillBg: '#00105B',
    pillInk: '#FFFFFF',
  },
  cobalt: {
    bg: '#005A9C',
    ink: '#FFFFFF',
    kicker: '#D2E4FF',
    border: '#FCF9EC',
    accent: '#005A9C',
    pillBg: '#FCF9EC',
    pillInk: '#00105B',
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function lerpHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * clamped, g1 + (g2 - g1) * clamped, b1 + (b2 - b1) * clamped);
}

export function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function interpolateBandPalette(from: BandTheme, to: BandTheme, rawT: number): BandPalette {
  const a = BAND_PALETTES[from];
  const b = BAND_PALETTES[to];
  const t = smoothstep(rawT);
  // Steep ink curve around the transition midpoint keeps text contrast crisp
  const inkT = smoothstep(Math.max(0, Math.min(1, (t - 0.25) / 0.5)));

  return {
    bg: lerpHex(a.bg, b.bg, t),
    ink: lerpHex(a.ink, b.ink, inkT),
    kicker: lerpHex(a.kicker, b.kicker, inkT),
    border: lerpHex(a.border, b.border, t),
    accent: lerpHex(a.accent, b.accent, t),
    pillBg: lerpHex(a.pillBg, b.pillBg, t),
    pillInk: lerpHex(a.pillInk, b.pillInk, inkT),
  };
}
