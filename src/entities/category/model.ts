import { z } from 'zod';

import { USER_COLORS } from '@/shared/theme/tokens';

/** Form schema for creating or renaming a category (data-model.md, Category.name). */
export const categoryFormSchema = z.object({
  name: z.string().trim().min(1).max(24),
  icon: z.string().min(1),
  color: z.enum(USER_COLORS as [string, ...string[]]),
});

export type CategoryForm = z.infer<typeof categoryFormSchema>;
