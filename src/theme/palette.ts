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
    bg: '#F3EFE6',
    surface: '#FFFCF6',
    surfaceAlt: '#E8E1D3',
    line: '#DCD3C3',
    lineStrong: '#CDC2AF',
    ink: '#211C16',
    muted: '#6B6255',
    faint: '#746A5C',
    accent: '#A9431F',
    accentInk: '#FFFCF6',
    accentSoft: '#F2E1D6',
    accentBorder: '#E2C2AE',
    success: '#2F6E4A',
    successSoft: '#E1EDE4',
    warning: '#7C5512',
    warningSoft: '#F2E7CE',
    danger: '#A92B24',
    dangerSoft: '#F5E0DD',
    overlay: 'rgba(255, 252, 246, 0.94)',
    mapBg: '#E6E0D2',
    mapTileFilter: 'none',
    mapPinBorder: '#FFFCF6',
  },
  dark: {
    bg: '#15120E',
    surface: '#1E1A15',
    surfaceAlt: '#29241C',
    line: '#352F26',
    lineStrong: '#453E32',
    ink: '#F3EDE2',
    muted: '#B5AB9C',
    faint: '#8C8274',
    accent: '#E98A5E',
    accentInk: '#1B120C',
    accentSoft: '#34231A',
    accentBorder: '#573A28',
    success: '#72C99C',
    successSoft: '#1E3128',
    warning: '#E5B65D',
    warningSoft: '#332A18',
    danger: '#F27D75',
    dangerSoft: '#38201E',
    overlay: 'rgba(21, 18, 14, 0.92)',
    mapBg: '#1B1712',
    mapTileFilter:
      'invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.9) saturate(0.75)',
    mapPinBorder: '#15120E',
  },
};

/** Muted avatar colours that sit in the warm world and read on both themes. */
export const AVATAR_COLORS = [
  '#B85C3B',
  '#A2762F',
  '#4C7355',
  '#3D6A85',
  '#7E557C',
  '#736432',
  '#A95057',
  '#4A746C',
] as const;
