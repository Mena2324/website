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

export const NIGHT_BAND_PALETTES: Record<BandTheme, BandPalette> = {
  cream: {
    bg: '#05081A',
    ink: '#F4F2FF',
    kicker: '#A5B4FC',
    border: '#8B5CF6',
    accent: '#7DD3FC',
    pillBg: '#312E81',
    pillInk: '#EEF2FF',
  },
  navy: {
    bg: '#070B24',
    ink: '#F8FAFC',
    kicker: '#C9B5E0',
    border: '#7DD3FC',
    accent: '#A78BFA',
    pillBg: '#C9B5E0',
    pillInk: '#1E1B4B',
  },
  lavender: {
    bg: '#140E33',
    ink: '#F5F3FF',
    kicker: '#7DD3FC',
    border: '#C9B5E0',
    accent: '#C084FC',
    pillBg: '#7DD3FC',
    pillInk: '#090D26',
  },
  cobalt: {
    bg: '#08183A',
    ink: '#F0F9FF',
    kicker: '#C9B5E0',
    border: '#93C5FD',
    accent: '#60A5FA',
    pillBg: '#EDE9FE',
    pillInk: '#1E1B4B',
  },
};

function normalizeHex(hex: string): string {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean}`;
  }
  return '#005A9C';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function isLightHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.54;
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

export function buildBandPaletteFromHex(rawHex: string, isNight = false): BandPalette {
  const bg = normalizeHex(rawHex);
  const light = isLightHex(bg);

  if (isNight) {
    const cosmicBg = light ? lerpHex(bg, '#090D26', 0.72) : bg;
    return {
      bg: cosmicBg,
      ink: '#F5F3FF',
      kicker: '#C9B5E0',
      border: lerpHex(cosmicBg, '#C9B5E0', 0.65),
      accent: lerpHex(bg, '#7DD3FC', 0.5),
      pillBg: '#C9B5E0',
      pillInk: '#1E1B4B',
    };
  }

  if (light) {
    return {
      bg,
      ink: '#00105B',
      kicker: lerpHex(bg, '#00105B', 0.78),
      border: '#00105B',
      accent: lerpHex(bg, '#005A9C', 0.65),
      pillBg: '#00105B',
      pillInk: '#FCF9EC',
    };
  }

  return {
    bg,
    ink: '#FFFFFF',
    kicker: lerpHex(bg, '#FCF9EC', 0.78),
    border: '#FCF9EC',
    accent: lerpHex(bg, '#C9B5E0', 0.45),
    pillBg: '#FCF9EC',
    pillInk: '#00105B',
  };
}

export function interpolatePalettes(a: BandPalette, b: BandPalette, rawT: number): BandPalette {
  const t = smoothstep(rawT);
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

export function interpolateBandPalette(from: BandTheme, to: BandTheme, rawT: number): BandPalette {
  return interpolatePalettes(BAND_PALETTES[from], BAND_PALETTES[to], rawT);
}
