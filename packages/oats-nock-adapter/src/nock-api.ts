export type NockScope = {
  persist(flag: boolean): unknown;
};

export type NockLegacyReplyContext = {
  req: { headers: NodeJS.Dict<string | string[] | undefined> };
};

export type NockLegacyReplyCallback = (
  this: NockLegacyReplyContext,
  uri: string,
  requestBody: unknown,
  cb: (err: Error | null, result?: [number, unknown, Record<string, string>?]) => void
) => void;

/** nock v15 typings only document `reply(status, body)`; legacy callback replies are still supported at runtime. */
export type NockScopeWithLegacyReply = {
  reply(callback: NockLegacyReplyCallback): NockScope;
};

type NockHttpScope = {
  [method: string]: (matcher: RegExp) => NockScopeWithLegacyReply;
};

export interface Nock {
  (basePath: string | RegExp | URL, options?: object): NockHttpScope;
  cleanAll(): void;
}

/** nock v15 is ESM; Node exposes the callable API on the default export from `require()`. */
export const nock: Nock = (require('nock') as { default: Nock }).default;