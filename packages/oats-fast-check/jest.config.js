module.exports = {
  moduleFileExtensions: ['js', 'json', 'jsx', 'ts', 'tsx'],

  testRegex: '.*\\.spec.(jsx?|tsx?)$',

  collectCoverageFrom: ['packages/*/src/**/*.{ts,tsx,js,jsx}', '!packages/*/src/**/*.story.*'],

  coverageThreshold: {
    global: {
      branches: 60,
      statements: 90,
    },
  },

  modulePathIgnorePatterns: ['<rootDir>/packages/*/dist'],

  transform: {
    '^.+\\.(ts|js)x?$': '@swc/jest',
  },
  // The examples run Jest directly and load encodeurl through the CommonJS runtime.
  transformIgnorePatterns: ['/node_modules/(?!\\.pnpm/encodeurl@|encodeurl/)'],
  setupFilesAfterEnv: [],
};
