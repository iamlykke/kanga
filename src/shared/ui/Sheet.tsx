import { createContext, useContext } from 'react';

/**
 * True inside a white modal sheet (`<Screen sheet>`, the expense form). Fields, chips and
 * pickers there are grey without an outline, the look of «Add Expense v2» in kanga-redesign.pen;
 * on the grey screens they stay white with an outline.
 */
export const SheetContext = createContext(false);

export function useOnSheet(): boolean {
  return useContext(SheetContext);
}
