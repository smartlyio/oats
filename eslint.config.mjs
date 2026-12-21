import tsPlugin from '@typescript-eslint/eslint-plugin';
import importPlugin from 'eslint-plugin-import';
import jest from 'eslint-plugin-jest';
import prettier from 'eslint-plugin-prettier/recommended';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
  globalIgnores([
    '**/.git/',
    '**/.github/',
    '**/.vscode/',
    '**/bin/',
    '**/dist/',
    '**/tmp/',
    '**/*.generated.ts',
    '**/*.{js,mjs,cjs}',
    'packages/*/examples/',
    'packages/oats-mirage-adapter/test-app/'
  ]),
  {
    files: ['**/*.ts'],
    extends: [tsPlugin.configs['flat/recommended'], prettier],
    plugins: { import: importPlugin },
    languageOptions: {
      parserOptions: {
        project: [
          './tsconfig.json',
          './packages/*/tsconfig.test.json',
          './packages/*/tsconfig.json'
        ],
        tsconfigRootDir: import.meta.dirname
      }
    },
    settings: {
      'import/resolver': { node: { extensions: ['.js', '.ts'] } }
    },
    rules: {
      'no-console': 'error',
      'no-unreachable': 'error',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-require-imports': ['error', { allowAsImport: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { ignoreRestSiblings: true, argsIgnorePattern: '^_' }
      ],
      'import/export': 'error',
      'import/no-cycle': 'error',
      'import/no-deprecated': 'error',
      'import/no-mutable-exports': 'error',
      'import/no-self-import': 'error',
      'import/no-useless-path-segments': 'error'
    }
  },
  {
    files: ['test/**/*.ts', 'packages/*/test/**/*.ts'],
    extends: [jest.configs['flat/recommended']],
    rules: {
      'jest/expect-expect': 'off',
      'jest/no-identical-title': 'off',
      'jest/no-standalone-expect': 'off',
      'jest/no-try-expect': 'off',
      'jest/valid-describe': 'off',
      'jest/valid-expect-in-promise': 'off'
    }
  },
  {
    files: [
      'packages/oats-{axios,fetch,mirage,playwright}-adapter/**/*.ts',
      'packages/oats-runtime/**/*.ts'
    ],
    rules: { 'import/no-nodejs-modules': 'error' }
  },
  {
    files: ['packages/oats-{runtime,nock-adapter}/**/*.ts'],
    rules: { '@typescript-eslint/ban-ts-comment': 'off' }
  },
  {
    files: ['packages/oats-runtime/src/redirect.ts', 'packages/oats-nock-adapter/src/nock-api.ts'],
    rules: {
      '@typescript-eslint/no-require-imports': [
        'error',
        { allowAsImport: true, allow: ['^encodeurl$', '^nock$'] }
      ]
    }
  }
);
