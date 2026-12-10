import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: globals.browser },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MemberExpression[property.name=/^(then|catch|finally)$/]',
          message: 'Use async/await with try/catch instead of promise chains.',
        },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'max-lines': ['error', 120],
    },
  },
  { files: ['**/*.test.{ts,tsx}'], rules: { 'max-lines': ['error', 200] } },
  // Already over the limit when it was added, so each is capped at that size. Shrink them; never raise a cap.
  ...Object.entries({
    'src/api/client.ts': 140,
    'src/components/AddEventForm.tsx': 132,
    'src/components/useAddEventForm.ts': 138,
    'src/components/useAddEventForm.test.tsx': 223,
    'src/pages/PublicPage.tsx': 124,
    'src/pages/usePublicRegistration.ts': 122,
  }).map(([file, max]) => ({ files: [file], rules: { 'max-lines': ['error', max] } })),
  { files: ['src/**/*.{ts,tsx}'], rules: { 'no-console': 'error' } },
  prettier,
);
