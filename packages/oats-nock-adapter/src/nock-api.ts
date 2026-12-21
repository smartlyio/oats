import type Nock from 'nock' with { 'resolution-mode': 'import' };

export type NockScope = Nock.Scope;

// Node loads the ESM default export synchronously from CommonJS.
export const { default: nock } = require('nock') as { default: typeof Nock };
