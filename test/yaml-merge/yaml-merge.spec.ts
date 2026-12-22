import * as types from './tmp/types.generated';

describe('YAML merge keys', () => {
  it('includes properties from each merged schema', () => {
    const item = types.Item.make({ inherited: 'base', another: 42, specific: true }).success();

    expect(item).toMatchObject({ inherited: 'base', another: 42, specific: true });
    expect(types.Item.make({ inherited: 123, another: 42, specific: true } as any).isError()).toBe(
      true
    );
    expect(types.Item.make({ inherited: 'base', specific: true } as any).isError()).toBe(true);
  });

  it('includes merged response codes', () => {
    const response = types
      .makeResponse$Items$Get({
        status: 400,
        value: { contentType: 'application/json', value: 'bad request' },
        headers: {}
      })
      .success();

    expect(response.status).toBe(400);
  });
});
