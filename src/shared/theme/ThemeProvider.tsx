import { createContext, type ReactNode } from 'react';

import { lightTheme, type Theme } from './tokens';

export const ThemeContext = createContext<Theme>(lightTheme);

/**
 * Light theme only in the MVP. A dark theme will pick a `Theme` here from the system or the
 * user's setting; components already read everything through `useTheme`.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeContext.Provider value={lightTheme}>{children}</ThemeContext.Provider>;
}
