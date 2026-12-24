import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const HAS_TIME_ZONE = ':has(Property[key.name="timeZone"])';
const DATE_OPTION =
  'Property[key.name=/^(weekday|era|year|month|day|hour|minute|second|dateStyle|timeStyle)$/]';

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
        {
          selector: [
            'MemberExpression[property.name=/^(get|set)(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)$/]',
            `CallExpression[callee.property.name=/^toLocale(Date|Time)String$/]:not(${HAS_TIME_ZONE})`,
            `CallExpression[callee.property.name="toLocaleString"]:has(${DATE_OPTION}):not(${HAS_TIME_ZONE})`,
          ].join(', '),
          message:
            'This uses the timezone of the browser. Everyone sees Singapore time: use src/utils/dates.',
        },
        {
          selector:
            'NewExpression[callee.name="Date"] > MemberExpression.arguments[property.name="deadline"]',
          message:
            'A deadline is a Singapore calendar date that lasts to the end of that day: use isOpen or formatDate from src/utils/dates.',
        },
        {
          selector: 'ImportDeclaration[source.value=/TrendChart$/]',
          message:
            'Load the chart with lazy(): its library is the heaviest dependency and most visits never open a trend.',
        },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'max-lines': ['error', 120],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/TrendChart.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@mui/x-charts', '@mui/x-charts/**'],
              message: 'Only TrendChart.tsx, which loads on demand, may pull in the chart library.',
            },
          ],
        },
      ],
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
