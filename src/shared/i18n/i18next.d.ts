import 'i18next';

import type { Resources } from './ru';

// Makes t('some.key') type-checked against the Russian resource.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: Resources };
  }
}
