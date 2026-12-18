import * as fc from 'fast-check';
import { reflection } from '@smartlyio/oats-runtime';
import assert from 'assert';
import * as _ from 'lodash';
import RandExp from 'randexp';

function resolveBias(local: number | undefined, inherited: number | undefined): number | undefined {
  const bias = local ?? inherited;
  return bias !== undefined && bias >= 2 ? bias : undefined;
}

function hexaString(): fc.Arbitrary<string> {
  return fc.stringMatching(/^[0-9a-f]*$/);
}

export class GenType extends fc.Arbitrary<any> {
  private generator: fc.Arbitrary<any> | undefined;
  constructor(private readonly type: reflection.Type, private readonly bias?: number) {
    super();
  }

  withBias(freq: number): GenType {
    return freq === this.bias ? this : new GenType(this.type, freq);
  }

  generate(mrng: fc.Random, biasFactor: number | undefined): fc.Value<any> {
    return this.getGenerator().generate(mrng, resolveBias(this.bias, biasFactor));
  }

  canShrinkWithoutContext(value: unknown): value is any {
    return this.getGenerator().canShrinkWithoutContext(value);
  }

  shrink(value: any, context: unknown | undefined): fc.Stream<fc.Value<any>> {
    return this.getGenerator().shrink(value, context);
  }

  private getGenerator(): fc.Arbitrary<any> {
    if (!this.generator) {
      this.generator = this.makeGenerator();
    }
    return this.generator;
  }

  private makeGenerator() {
    const type = this.type;
    if (type.type === 'string') {
      if (type.enum) {
        return fc.oneof(...type.enum.map(fc.constant));
      }
      if (type.pattern) {
        const gen = new RandExp(type.pattern);
        return fc.noShrink(
          fc.integer().map(() => {
            return gen.gen();
          })
        );
      }
      return hexaString();
    }
    if (type.type === 'integer') {
      if (type.enum) {
        return fc.oneof(...type.enum.map(fc.constant));
      }
      return fc.integer({ min: type.minimum, max: type.maximum });
    }
    if (type.type === 'number') {
      if (type.enum) {
        return fc.oneof(...type.enum.map(fc.constant));
      }
      return fc.float().map(v => (type.maximum ?? 1000) * v + (type.minimum ?? 0));
    }
    if (type.type === 'array') {
      return fc.array(new GenType(type.items), {
        minLength: type.minItems,
        maxLength: type.maxItems
      });
    }
    if (type.type === 'union') {
      return fc.oneof(...type.options.map(option => new GenType(option)));
    }
    if (type.type === 'intersection') {
      // todo: need to create all values and then merge them
      assert.fail('todo intersection value generation');
    }
    if (type.type === 'named') {
      return named(type.reference());
    }
    if (type.type === 'null') {
      return fc.constant(null);
    }
    if (type.type === 'unknown') {
      return fc.anything();
    }
    if (type.type === 'object') {
      return new GenObject(type.properties, type.additionalProperties);
    }
    if (type.type === 'boolean') {
      if (type.enum) {
        return fc.oneof(...type.enum.map(fc.constant));
      }
      return fc.boolean();
    }
    return assert.fail('todo arb for missing type ' + type);
  }
}

class GenObject extends fc.Arbitrary<any> {
  private generator: fc.Arbitrary<any> | undefined;
  constructor(
    private readonly props: reflection.Props,
    private readonly additionalProperties: reflection.AdditionalProp,
    private readonly bias?: number
  ) {
    super();
  }

  withBias(freq: number): GenObject {
    return freq === this.bias ? this : new GenObject(this.props, this.additionalProperties, freq);
  }

  generate(mrng: fc.Random, biasFactor: number | undefined): fc.Value<any> {
    return this.getGenerator().generate(mrng, resolveBias(this.bias, biasFactor));
  }

  canShrinkWithoutContext(value: unknown): value is any {
    return this.getGenerator().canShrinkWithoutContext(value);
  }

  shrink(value: any, context: unknown | undefined): fc.Stream<fc.Value<any>> {
    return this.getGenerator().shrink(value, context);
  }

  private getGenerator(): fc.Arbitrary<any> {
    if (!this.generator) {
      this.generator = this.makeGenerator();
    }
    return this.generator;
  }

  private isScalar(type: string) {
    return ['boolean', 'integer', 'string', 'number'].indexOf(type) >= 0;
  }

  private onlyScalars(fields: string[]) {
    return fields.filter(field => {
      const type = this.props[field];
      return type && this.isScalar(type.value.type);
    });
  }
  private orderOptionals(fields: string[]) {
    const scalars = this.onlyScalars(fields);
    const nonScalars = fields.filter(field => {
      const type = this.props[field];
      return !type || !this.isScalar(type.value.type);
    });
    return [...scalars, ...nonScalars];
  }

  private makeGenerator() {
    const required = Object.keys(this.props).filter(prop => this.props[prop].required);
    const optional = Object.keys(this.props).filter(prop => !this.props[prop].required);
    const smaller = this.bias ? Math.max(this.bias - 1, 1) : 1;
    const generators: { [key: string]: fc.Arbitrary<any> } = {};
    [...required, ...optional].forEach(field => {
      generators[field] = new GenType(this.props[field].value, this.bias);
    });
    const additionalGenerator =
      this.additionalProperties === true
        ? fc.anything()
        : this.additionalProperties
        ? new GenType(this.additionalProperties, this.bias)
        : fc.anything();

    const recordFromFields = (fields: string[]) => {
      const model: { [key: string]: fc.Arbitrary<any> } = {};
      required.forEach(field => {
        model[field] = generators[field];
      });
      fields.forEach(field => {
        model[field] = generators[field] || additionalGenerator;
      });
      return fc.record(model, { requiredKeys: required });
    };

    const optionalFieldsArbitrary = (candidateFields: string[]) => {
      let fields = this.orderOptionals(candidateFields);
      if (smaller < 2) {
        fields = this.onlyScalars(fields);
      }
      return fc.noShrink(fc.subarray(fields));
    };

    if (!this.additionalProperties) {
      return optionalFieldsArbitrary(optional).chain(optFields => recordFromFields(optFields));
    }

    return fc
      .noShrink(fc.array(hexaString(), { maxLength: smaller }))
      .chain((additionalFields: string[]) =>
        optionalFieldsArbitrary([...optional, ...additionalFields]).chain(optFields =>
          recordFromFields(_.uniq([...optFields, ...additionalFields]))
        )
      );
  }
}

// we need this for handling recursive definitions.
// note: key is the identity of the definition object so should be unique
const namedGeneratorCache: Map<reflection.NamedTypeDefinition<any>, fc.Arbitrary<any>> = new Map();

export function override<A>(
  name: reflection.NamedTypeDefinition<A>,
  override: fc.Arbitrary<A>
): void {
  namedGeneratorCache.set(name, override);
}

export function clear(name: reflection.NamedTypeDefinition<any>): void {
  namedGeneratorCache.delete(name);
}

export function named<A>(name: reflection.NamedTypeDefinition<A>): fc.Arbitrary<A> {
  const existing = namedGeneratorCache.get(name);
  if (existing) {
    return existing;
  }
  const newGen = new GenNamed(name);
  namedGeneratorCache.set(name, newGen);
  return newGen;
}

class GenNamed<A> extends fc.Arbitrary<A> {
  private generator: fc.Arbitrary<A> | undefined;
  constructor(
    private readonly named: reflection.NamedTypeDefinition<A>,
    private readonly bias?: number
  ) {
    super();
  }
  withBias(freq: number): GenNamed<A> {
    return freq === this.bias ? this : new GenNamed(this.named, freq);
  }

  generate(mrng: fc.Random, biasFactor: number | undefined): fc.Value<A> {
    return this.getGenerator().generate(mrng, resolveBias(this.bias, biasFactor));
  }

  canShrinkWithoutContext(value: unknown): value is A {
    return this.getGenerator().canShrinkWithoutContext(value);
  }

  shrink(value: A, context: unknown | undefined): fc.Stream<fc.Value<A>> {
    return this.getGenerator().shrink(value, context);
  }

  private getGenerator(): fc.Arbitrary<A> {
    if (!this.generator) {
      this.generator = new GenType(this.named.definition, this.bias).map(object =>
        this.named.maker(object).success()
      );
    }
    return this.generator;
  }
}