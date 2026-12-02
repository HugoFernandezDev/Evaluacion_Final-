declare const process: {
  env: Record<string, string | undefined>;
};

declare module 'node:test' {
  export function describe(name: string, fn: () => void | Promise<void>): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  const assert: {
    equal<T>(actual: T, expected: T, message?: string): void;
    deepEqual<T>(actual: T, expected: T, message?: string): void;
    ok(value: unknown, message?: string): asserts value;
    match(value: string, regExp: RegExp, message?: string): void;
    throws(block: () => unknown, error?: RegExp | ((error: unknown) => boolean), message?: string): void;
    rejects(
      block: (() => Promise<unknown>) | Promise<unknown>,
      error?: ((err: unknown) => boolean) | RegExp,
    ): Promise<void>;
  };
  export default assert;
}

declare module 'node:module' {
  const Module: {
    _load: (request: string, parent: unknown, isMain: boolean) => unknown;
  };
  export default Module;
}
