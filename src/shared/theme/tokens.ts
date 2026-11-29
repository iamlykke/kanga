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
    /**
     * Pressed white list rows and cards. Lighter than the grey icon tiles (`user.gray.tint`), so a
     * grey tile doesn't melt into a pressed row.
     */
    rowPressed: string;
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
    /** Deleting: red text on screens, the fill of «Удалить» in a dialog. */
    danger: string;
    dangerPressed: string;
    /** Pressed state of a red text button. */
    dangerTint: string;
    /** Good outcomes, like «Вернули» on a debt: green text on a green tint. */
    success: string;
    successTint: string;
    successTintPressed: string;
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

/** Accent colours the user can pick in settings («Акцентный цвет»). */
export type Accent = 'violet' | 'brown';
export const ACCENTS: readonly Accent[] = ['violet', 'brown'];

interface AccentTokens {
  accent: string;
  accentPressed: string;
  accentTint: string;
  onAccentMuted: string;
}

/**
 * Violet is the original accent; brown comes from the Kanga app icon (#A8693E), darkened so
 * white text on it keeps 4.5:1.
 */
const ACCENT_TOKENS: Record<Accent, AccentTokens> = {
  violet: {
    accent: '#534AB7',
    accentPressed: '#3C3489',
    accentTint: '#EEEDFE',
    onAccentMuted: '#D4D1F7',
  },
  brown: {
    accent: '#8B5531',
    accentPressed: '#6B3F22',
    accentTint: '#F5EAE0',
    onAccentMuted: '#F0DFD0',
  },
};

const baseLightTheme: Theme = {
  colors: {
    background: '#EFEFF4',
    surface: '#FFFFFF',
    surfaceMuted: '#EFEFF4',
    surfacePressed: '#E3E3EA',
    rowPressed: '#F1F1F5',
    textPrimary: '#2C2C2A',
    textSecondary: '#5F5E5A',
    textMuted: '#6B6A65',
    border: '#D1D1D8',
    borderStrong: '#AEAEB6',
    accent: '#534AB7',
    accentPressed: '#3C3489',
    accentTint: '#EEEDFE',
    onAccent: '#FFFFFF',
    onAccentMuted: '#D4D1F7',
    danger: '#A32D2D',
    dangerPressed: '#7F1F1F',
    dangerTint: '#FBE4E4',
    success: '#1B6B3F',
    successTint: '#DFF3E7',
    successTintPressed: '#C8EAD5',
    scrim: 'rgba(44, 44, 42, 0.45)',
    user: {
      violet: { solid: '#534AB7', tint: '#DEDBFB', onTint: '#3C3489' },
      teal: { solid: '#198663', tint: '#BFEBD9', onTint: '#0A5C47' },
      blue: { solid: '#3078C1', tint: '#CDE2F8', onTint: '#124F8C' },
      coral: { solid: '#C5522C', tint: '#F7D5C8', onTint: '#8A3418' },
      pink: { solid: '#C24C73', tint: '#F7D3E0', onTint: '#8A2C4C' },
      amber: { solid: '#A56814', tint: '#F7DFB4', onTint: '#6F4108' },
      green: { solid: '#54821D', tint: '#D6EBBF', onTint: '#305A0D' },
      gray: { solid: '#5F5E5A', tint: '#E2E2E8', onTint: '#4A4950' },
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

/** The light theme with the chosen accent. */
export function buildTheme(accent: Accent): Theme {
  return {
    ...baseLightTheme,
    colors: { ...baseLightTheme.colors, ...ACCENT_TOKENS[accent] },
  };
}

export const lightTheme: Theme = buildTheme('violet');
