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
    /** The dark hero card holding a screen's one total. */
    ink: string;
    /** Buttons and idle chart bars on `ink`. */
    inkRaised: string;
    /** Pressed buttons on `ink`. */
    inkBar: string;
    /** The accent made brighter to read on `ink`, e.g. the line of the total-money chart. */
    onInkAccent: string;
    onInk: string;
    /** Labels and cents on `ink`. */
    onInkMuted: string;
    /** Good-news text on `ink`, e.g. «меньше, чем в октябре». */
    onInkSuccess: string;
    onInkSuccessTint: string;
    /** Bad-news text on `ink`. */
    onInkDanger: string;
    onInkDangerTint: string;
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
    weight: { regular: '400'; medium: '500'; semibold: '600'; bold: '700' };
    /** Onest face per weight: custom fonts on Android need a family per weight. */
    family: Record<'400' | '500' | '600' | '700', string>;
  };
  /** Minimum size of anything tappable (constitution, Principle VII). */
  hitTarget: number;
}

/**
 * Pressed state of a white element on the grey screen (cards, the settings button, keypad
 * keys): it stays white and dips a little. A grey fill would match the screen and the element
 * would seem to vanish.
 */
export const PRESSED_LIFT = { opacity: 0.7, transform: [{ scale: 0.96 }] } as const;

/** Accent colours the user can pick in settings («Акцентный цвет»). */
export type Accent =
  'clay' | 'violet' | 'brown' | 'green' | 'blue' | 'berry' | 'graphite' | 'mustard';
/** The first three are free; the rest come with Kanga Pro (entities/pro). */
export const ACCENTS: readonly Accent[] = [
  'clay',
  'violet',
  'brown',
  'green',
  'blue',
  'berry',
  'graphite',
  'mustard',
];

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
  /** Kanga terracotta, the default since the v2 redesign. */
  clay: {
    accent: '#A84620',
    accentPressed: '#863517',
    accentTint: '#FBE9E1',
    onAccentMuted: '#FBE0D4',
  },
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
  // Pro colours, held to the same 4.5:1 contrast checks as the others (tokens.test.ts).
  green: {
    accent: '#2A7048',
    accentPressed: '#1F5736',
    accentTint: '#E2F0E7',
    onAccentMuted: '#EEF6F1',
  },
  blue: {
    accent: '#2862A6',
    accentPressed: '#1C4C83',
    accentTint: '#E1ECF8',
    onAccentMuted: '#EEF3FA',
  },
  berry: {
    accent: '#A83664',
    accentPressed: '#86284E',
    accentTint: '#F7E2EA',
    onAccentMuted: '#FBEFF4',
  },
  graphite: {
    accent: '#3D3B38',
    accentPressed: '#282725',
    accentTint: '#ECEBE8',
    onAccentMuted: '#DAD8D4',
  },
  /** Darker than a true mustard: lighter ones fail white-text contrast. */
  mustard: {
    accent: '#835B12',
    accentPressed: '#68470B',
    accentTint: '#F6ECD6',
    onAccentMuted: '#FAF4E8',
  },
};

const baseLightTheme: Theme = {
  colors: {
    background: '#F5F5F3',
    surface: '#FFFFFF',
    surfaceMuted: '#F0EFEC',
    surfacePressed: '#E6E5E1',
    rowPressed: '#ECEBE8',
    textPrimary: '#1A1917',
    textSecondary: '#5F5D58',
    textMuted: '#6B6964',
    border: '#DEDCD7',
    borderStrong: '#B3B0A9',
    accent: '#A84620',
    accentPressed: '#863517',
    accentTint: '#FBE9E1',
    onAccent: '#FFFFFF',
    onAccentMuted: '#FBE0D4',
    danger: '#A32D2D',
    dangerPressed: '#7F1F1F',
    dangerTint: '#FBE4E4',
    success: '#1B6B3F',
    successTint: '#DFF3E7',
    successTintPressed: '#C8EAD5',
    scrim: 'rgba(26, 25, 23, 0.45)',
    ink: '#1A1917',
    inkRaised: '#34322E',
    inkBar: '#5A5650',
    onInkAccent: '#E0784C',
    onInk: '#FFFFFF',
    onInkMuted: '#A8A59E',
    onInkSuccess: '#7FD9A4',
    onInkSuccessTint: '#24372B',
    onInkDanger: '#FF9B85',
    onInkDangerTint: '#3E2620',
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
  radius: { sm: 14, md: 16, lg: 22, xl: 28, pill: 999 },
  font: {
    size: {
      caption: 12,
      footnote: 13,
      body: 15,
      bodyLarge: 16,
      title: 20,
      screenTitle: 28,
      amount: 18,
      display: 52,
    },
    weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
    family: {
      '400': 'Onest_400Regular',
      '500': 'Onest_500Medium',
      '600': 'Onest_600SemiBold',
      '700': 'Onest_700Bold',
    },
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

export const lightTheme: Theme = buildTheme('clay');
