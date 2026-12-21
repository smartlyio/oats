const { createRequire } = require('node:module');
const path = require('node:path');

// typescript-eslint needs TypeScript 6, while the project builds with TypeScript 7.
const lintRequire = createRequire(path.join(__dirname, 'tooling/eslint/package.json'));
const { fixupPluginRules } = lintRequire('@eslint/compat');
const typescript = lintRequire('@typescript-eslint/eslint-plugin');
const parser = lintRequire('@typescript-eslint/parser');
const jest = lintRequire('eslint-plugin-jest');
const importPlugin = lintRequire('eslint-plugin-import');
const prettier = lintRequire('eslint-plugin-prettier');
const prettierConfig = lintRequire('eslint-config-prettier');

module.exports = [
  {
    ignores: [
      '**/node_modules/**',
      '**/.git/**',
      '**/.github/**',
      '**/.vscode/**',
      '**/dist/**',
      '**/tmp/**',
      '**/bin/**',
      '**/*.generated.ts',
      'packages/*/examples/**',
      'packages/oats-mirage-adapter/test-app/**'
    ]
  },
  {
    files: ['**/*.ts'],
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    languageOptions: {
      parser,
      parserOptions: {
        project: ['./tsconfig.json', './packages/*/tsconfig.test.json', './packages/*/tsconfig.json'],
        tsconfigRootDir: __dirname
      }
    },
    plugins: { '@typescript-eslint': typescript, jest, import: fixupPluginRules(importPlugin), prettier },
    settings: { 'import/resolver': { node: { extensions: ['.js', '.ts'] } }, jest: { version: 30 } },
    rules: {
      ...typescript.configs['eslint-recommended'].overrides[0].rules,
      ...typescript.configs.recommended.rules,
      ...jest.configs['flat/recommended'].rules,
      ...prettierConfig.rules,
      'no-console': 'error',
      'prettier/prettier': 'error',
      'require-atomic-updates': 'off',
      'no-constant-condition': 'off',
      'no-prototype-builtins': 'off',
      'no-unreachable': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-var-requires': 'error',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true, argsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-use-before-define': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      'jest/valid-expect-in-promise': 'off',
      'jest/no-identical-title': 'off',
      'jest/no-try-expect': 'off',
      'jest/expect-expect': 'off',
      'jest/no-standalone-expect': 'off',
      'jest/valid-describe': 'off',
      'import/no-cycle': 'error',
      'import/no-useless-path-segments': 'error',
      'import/no-self-import': 'error',
      'import/no-mutable-exports': 'error',
      'import/no-deprecated': 'error',
      'import/export': 'error'
    }
  },
  {
    files: [
      'packages/oats-runtime/**/*.ts',
      'packages/oats-axios-adapter/**/*.ts',
      'packages/oats-fetch-adapter/**/*.ts',
      'packages/oats-playwright-adapter/**/*.ts',
      'packages/oats-mirage-adapter/**/*.ts'
    ],
    rules: { 'import/no-nodejs-modules': 'error' }
  },
  {
    files: ['packages/oats-runtime/**/*.ts', 'packages/oats-nock-adapter/**/*.ts'],
    rules: { '@typescript-eslint/ban-ts-comment': 'off' }
  }
];
