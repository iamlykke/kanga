/**
 * Design tokens. Components read colors, spacing and type only from here (via `useTheme`),
 * never from literals, so a dark theme later is a second `Theme` object and nothing else.
 */

export type UserColor = 'violet' | 'teal' | 'blue' | 'coral' | 'pink' | 'amber' | 'green' | 'gray';

export const USER_COLORS: readonly UserColor[] = [
  'violet',
  'teal',
  'blue',
  'coral',
  'pink',
  'amber',
  'green',
  'gray',
];

interface UserColorTokens {
  /** Filled circles and tiles with white content; white on it reaches 4.5:1. */
  solid: string;
  /** Pale backgrounds such as category tiles. */
  tint: string;
  /** Icons and letters drawn on `tint`. */
  onTint: string;
}

export interface Theme {
  colors: {
    /** Screen background behind cards. */
    background: string;
    /** Cards, sheets, inputs. */
    surface: string;
    /** Inputs, segmented controls and rows that sit on a card. */
    surfaceMuted: string;
    /**
     * Pressed state of anything white (cards, rows, chips). A step darker than `background`, so a
     * pressed row never takes the screen colour and seems to vanish.
     */
    surfacePressed: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    borderStrong: string;
    accent: string;
    accentPressed: string;
    accentTint: string;
    /** Text and icons on `accent`. */
    onAccent: string;
    /** Secondary text on `accent`, e.g. the label on the total card. */
    onAccentMuted: string;
    danger: string;
    /** Dims the screen behind sheets and dialogs. */
    scrim: string;
    user: Record<UserColor, UserColorTokens>;
  };
  spacing: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number };
  radius: { sm: number; md: number; lg: number; xl: number; pill: number };
  font: {
    size: {
      caption: number;
      footnote: number;
      body: number;
      bodyLarge: number;
      title: number;
      screenTitle: number;
      amount: number;
      display: number;
    };
    weight: { regular: '400'; medium: '500'; semibold: '600' };
  };
  /** Minimum size of anything tappable (constitution, Principle VII). */
  hitTarget: number;
}

export const lightTheme: Theme = {
  colors: {
    background: '#F1EFE8',
    surface: '#FFFFFF',
    surfaceMuted: '#F1EFE8',
    surfacePressed: '#E6E2D7',
    textPrimary: '#2C2C2A',
    textSecondary: '#5F5E5A',
    textMuted: '#6B6A65',
    border: '#D3D1C7',
    borderStrong: '#B4B2A9',
    accent: '#534AB7',
    accentPressed: '#3C3489',
    accentTint: '#EEEDFE',
    onAccent: '#FFFFFF',
    onAccentMuted: '#D4D1F7',
    danger: '#A32D2D',
    scrim: 'rgba(44, 44, 42, 0.45)',
    user: {
      violet: { solid: '#534AB7', tint: '#EEEDFE', onTint: '#534AB7' },
      teal: { solid: '#198663', tint: '#E1F5EE', onTint: '#0F6E56' },
      blue: { solid: '#3078C1', tint: '#E6F1FB', onTint: '#185FA5' },
      coral: { solid: '#C5522C', tint: '#FAECE7', onTint: '#993C1D' },
      pink: { solid: '#C24C73', tint: '#FBEAF0', onTint: '#993556' },
      amber: { solid: '#A56814', tint: '#FAEEDA', onTint: '#854F0B' },
      green: { solid: '#54821D', tint: '#EAF3DE', onTint: '#3B6D11' },
      gray: { solid: '#5F5E5A', tint: '#F1EFE8', onTint: '#5F5E5A' },
    },
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 },
  font: {
    size: {
      caption: 12,
      footnote: 13,
      body: 15,
      bodyLarge: 16,
      title: 20,
      screenTitle: 22,
      amount: 18,
      display: 36,
    },
    weight: { regular: '400', medium: '500', semibold: '600' },
  },
  hitTarget: 44,
};
