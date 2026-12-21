import * as server from './tmp/server/types.generated';
import * as yaml from 'js-yaml';
import { Ajv } from 'ajv';
import * as fs from 'fs';
import assert from 'assert';
import { Bench } from 'tinybench';

const ajv = new Ajv({ strict: false });
const schema: any = yaml.load(fs.readFileSync(__dirname + '/api.yml', 'utf8'));
const benchOptions = { time: 500, iterations: 10, warmupTime: 100, warmupIterations: 5 };

function toJsonRefs(pojo: any): any {
  if (Array.isArray(pojo)) {
    return pojo.map(toJsonRefs);
  }
  if (pojo && typeof pojo == 'object') {
    return Object.fromEntries(
      Object.entries(pojo).map(([prop, body]) => {
        if (prop == '$ref') {
          assert(typeof body === 'string');
          return [prop, body.replace('#/components/schemas/', '#/definitions/')];
        }
        return [prop, toJsonRefs(body)];
      })
    );
  }
  return pojo;
}
function jsonSchemafy(topComponent: string, pojo: any) {
  const component = pojo.components.schemas[topComponent];
  assert(component, `Missing benchmark schema: ${topComponent}`);
  const jsonSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions: Object.fromEntries(
      Object.entries(pojo.components.schemas).map(([name, body]) => [name, toJsonRefs(body)])
    ),
    ...toJsonRefs(component)
  };
  return jsonSchema;
}

function createNode(props: number, remaining: number, tag?: string) {
  if (remaining === 0) {
    return tag ? { tag } : {};
  }
  const node: any = Object.fromEntries(
    new Array(props).fill(0).map((_, i) => {
      return [`prop${i}`, createNode(props, remaining - 1, tag)];
    })
  );
  if (tag) {
    node.tag = tag;
  }
  return node;
}

function printTable(title: string, bench: Bench) {
  // eslint-disable-next-line no-console
  console.log(`# ${title}`);
  // eslint-disable-next-line no-console
  console.table(bench.table());
}
describe.each([
  { props: 100, levels: 2 },
  { props: 2, levels: 5 }
])('Against AJV with props $props, levels $levels', ({ props, levels }) => {
  it('taggedTypes bench', () => {
    const jsonSchema = jsonSchemafy('taggedObjectUnion', schema);
    const validate = ajv.compile(jsonSchema);
    const data = createNode(props, levels, 'tag5');
    expect(validate(data)).toBe(true);
    expect(server.typeTaggedObjectUnion.maker(data).isSuccess()).toBe(true);
    const bench = new Bench(benchOptions);
    bench
      .add('ajv nested types', () => {
        validate(data);
      })
      .add('oats nested types', () => {
        server.typeTaggedObjectUnion.maker(data);
      });
    bench.runSync();
    printTable(`TaggedObjectUnion with props ${props} levels ${levels}`, bench);
  });
  it('nestedTypes bench', () => {
    const jsonSchema = jsonSchemafy('nestedObject', schema);
    const validate = ajv.compile(jsonSchema);
    const data = createNode(props, levels);
    const bench = new Bench(benchOptions);
    bench
      .add('ajv nested types', () => {
        validate(data);
      })
      .add('oats nested types', () => {
        server.typeNestedObject.maker(data);
      });
    bench.runSync();
    printTable(`NestedObject with props ${props} levels ${levels}`, bench);
  });
});
