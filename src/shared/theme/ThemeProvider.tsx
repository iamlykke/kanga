import { createContext, useMemo, type ReactNode } from 'react';

import { buildTheme, lightTheme, type Accent, type Theme } from './tokens';

export const ThemeContext = createContext<Theme>(lightTheme);

/**
 * Light theme with the accent the user picked in settings. A dark theme will be one more input
 * here; components already read everything through `useTheme`.
 */
export function ThemeProvider({
  accent = 'violet',
  children,
}: {
  accent?: Accent;
  children: ReactNode;
}) {
  const theme = useMemo(() => buildTheme(accent), [accent]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
