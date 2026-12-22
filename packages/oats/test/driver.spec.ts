import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, localResolve } from '../src/driver';

describe('OpenAPI generation', () => {
  it('preserves YAML merge keys in schemas and responses', () => {
    const directory = mkdtempSync(join(tmpdir(), 'oats-yaml-merge-'));
    const spec = join(directory, 'openapi.yaml');
    const types = join(directory, 'types.generated.ts');
    const server = join(directory, 'server.generated.ts');

    try {
      writeFileSync(
        spec,
        `openapi: 3.0.0
info:
  title: YAML merge test
  version: 1.0.0
x-base-properties: &baseProperties
  inherited:
    type: string
x-extra-properties: &extraProperties
  another:
    type: integer
x-error-responses: &errors
  '400':
    description: Bad request
paths:
  /items:
    get:
      responses:
        <<: *errors
        '200':
          description: Success
components:
  schemas:
    Item:
      type: object
      properties:
        <<: *baseProperties
        <<: *extraProperties
        specific:
          type: boolean
`
      );

      generate({
        openapiFilePath: spec,
        generatedValueClassFile: types,
        generatedServerFile: server,
        resolve: localResolve
      });

      const generatedTypes = readFileSync(types, 'utf8');
      expect(generatedTypes).toContain('inherited');
      expect(generatedTypes).toContain('another');
      expect(generatedTypes).toContain('specific');
      expect(generatedTypes).not.toContain('"<<"');
      expect(generatedTypes).toContain('enum: [400]');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
