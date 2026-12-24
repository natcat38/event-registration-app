const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const prettier = require('eslint-config-prettier');
const globals = require('globals');
const syntax = require('./eslint.rules');

const TESTS = '**/*.test.ts';
const zod = { name: 'zod', message: 'Schemas live in src/validation.', allowTypeImports: true };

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
      'no-restricted-syntax': ['error', ...syntax.everywhere],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'max-lines': ['error', 120],
    },
  },
  { files: [TESTS], rules: { 'max-lines': ['error', 200] } },
  // Already over the limit when it was added, so capped at that size. Shrink it; never raise the cap.
  { files: ['src/services/onemap.test.ts'], rules: { 'max-lines': ['error', 204] } },
  // src/ logs through utils/logger (winston).
  { files: ['src/**/*.ts'], rules: { 'no-console': 'error' } },
  {
    files: ['src/**/*.ts'],
    ignores: [TESTS],
    rules: { 'no-restricted-syntax': ['error', ...syntax.sourceOutsideDates] },
  },
  { files: ['src/utils/dates.ts'], rules: { 'no-restricted-syntax': ['error', ...syntax.source] } },
  {
    files: ['src/**/*.ts'],
    ignores: [TESTS, 'src/validation/**'],
    rules: { '@typescript-eslint/no-restricted-imports': ['error', { paths: [zod] }] },
  },
  {
    files: ['src/routes/**/*.ts'],
    ignores: [TESTS],
    rules: {
      'no-restricted-syntax': ['error', ...syntax.routes],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [zod, { name: 'sequelize', message: 'Queries belong in src/services.' }],
          patterns: [
            {
              group: ['**/models', '**/models/**'],
              message: 'A route calls one service; it never touches a model.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/services/**/*.ts'],
    ignores: [TESTS],
    rules: {
      'no-restricted-syntax': ['error', ...syntax.services],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [zod, { name: 'express', message: 'A service knows nothing about HTTP.' }],
          patterns: [
            {
              group: ['**/validation/**', '**/middleware/**'],
              allowTypeImports: true,
              message: 'Validate at the route boundary, not in a service.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
