const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const prettier = require('eslint-config-prettier');
const globals = require('globals');

module.exports = tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.js', '**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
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
  { files: ['**/*.test.ts'], rules: { 'max-lines': ['error', 200] } },
  // Already over the limit when it was added, so capped at that size. Shrink it; never raise the cap.
  { files: ['src/services/onemap.test.ts'], rules: { 'max-lines': ['error', 204] } },
  // src/ logs through utils/logger (winston).
  { files: ['src/**/*.ts'], rules: { 'no-console': 'error' } },
  prettier,
);
