const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

// Constitution: colors come from theme tokens and strings from i18n keys,
// so screens and UI components may not contain color literals or raw JSX text.
const noLiteralsInUi = {
  files: ['src/app/**/*.tsx', 'src/**/ui/**/*.tsx'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
        message: 'Use a theme token from useTheme() instead of a color literal.',
      },
      {
        selector: 'Literal[value=/^(rgb|rgba|hsl|hsla)\\(/]',
        message: 'Use a theme token from useTheme() instead of a color literal.',
      },
      {
        selector: 'JSXText[value=/\\S/]',
        message: 'Use t() from react-i18next instead of raw text.',
      },
    ],
  },
};

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  noLiteralsInUi,
  { ignores: ['dist/*', 'src/shared/db/migrations/*', '.expo/*'] },
]);
