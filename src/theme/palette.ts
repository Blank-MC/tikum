export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  line: string;
  lineStrong: string;
  ink: string;
  muted: string;
  faint: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentBorder: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  mapBg: string;
  mapTileFilter: string;
  mapPinBorder: string;
}

/**
 * One warm neutral ramp in two moods. The chrome stays quiet; the ember accent
 * is reserved for the primary action, the selected control and the one figure
 * that matters. Green is only used to say "ready".
 */
export const palettes: Record<ResolvedTheme, Palette> = {
  light: {
    bg: '#F4F0E7',
    surface: '#FFFDF8',
    surfaceAlt: '#EAE3D5',
    line: '#DED5C5',
    lineStrong: '#CFC4B1',
    ink: '#1F1B15',
    muted: '#6A6255',
    faint: '#756B5C',
    accent: '#B4471F',
    accentInk: '#FFFDF8',
    accentSoft: '#F4E3D8',
    accentBorder: '#E4C4B1',
    success: '#2A6E48',
    successSoft: '#E2EFE6',
    warning: '#7E5410',
    warningSoft: '#F3E8CF',
    danger: '#B3261E',
    dangerSoft: '#F6E1DE',
    overlay: 'rgba(255, 253, 248, 0.94)',
    mapBg: '#E8E2D6',
    mapTileFilter: 'none',
    mapPinBorder: '#FFFDF8',
  },
  dark: {
    bg: '#14120F',
    surface: '#1D1A15',
    surfaceAlt: '#28241D',
    line: '#332E26',
    lineStrong: '#423C32',
    ink: '#F2ECE1',
    muted: '#B3A99B',
    faint: '#8A8174',
    accent: '#E58A5F',
    accentInk: '#1A120C',
    accentSoft: '#33231A',
    accentBorder: '#543826',
    success: '#6EC79A',
    successSoft: '#1E3128',
    warning: '#E3B45C',
    warningSoft: '#332A18',
    danger: '#F07A73',
    dangerSoft: '#38201E',
    overlay: 'rgba(20, 18, 15, 0.92)',
    mapBg: '#1A1712',
    mapTileFilter:
      'invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.9) saturate(0.75)',
    mapPinBorder: '#14120F',
  },
};

/** Muted avatar colours that sit in the warm world and read on both themes. */
export const AVATAR_COLORS = [
  '#C2623F',
  '#A9762F',
  '#4F7A5B',
  '#3F6E8C',
  '#8A5A86',
  '#7A6A3A',
  '#B5535A',
  '#4E7D74',
] as const;
