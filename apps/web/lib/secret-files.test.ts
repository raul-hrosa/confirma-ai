import { describe, expect, it } from 'vitest';
import { applySecretFiles } from './secret-files';

const files: Record<string, string> = {
  '/run/secrets/app': 'abc123\n',
  '/run/secrets/empty': '  \n',
};
const read = (p: string) => {
  if (!(p in files)) throw new Error('ENOENT');
  return files[p]!;
};

describe('applySecretFiles', () => {
  it('fills the variable from the file, trimmed', () => {
    const env: Record<string, string | undefined> = { APP_SECRET_FILE: '/run/secrets/app' };
    expect(applySecretFiles(env, read)).toEqual(['APP_SECRET']);
    expect(env.APP_SECRET).toBe('abc123');
  });
  it('never overrides a variable that is already set', () => {
    const env: Record<string, string | undefined> = {
      APP_SECRET: 'plain',
      APP_SECRET_FILE: '/run/secrets/app',
    };
    expect(applySecretFiles(env, read)).toEqual([]);
    expect(env.APP_SECRET).toBe('plain');
  });
  it('does nothing without a *_FILE variable', () => {
    const env: Record<string, string | undefined> = {};
    expect(applySecretFiles(env, read)).toEqual([]);
  });
  it('fails loudly, without printing the path content, on a missing or empty file', () => {
    expect(() => applySecretFiles({ SMTP_PASS_FILE: '/nope' }, read)).toThrow(
      'SMTP_PASS_FILE points to a file that cannot be read',
    );
    expect(() => applySecretFiles({ SMTP_PASS_FILE: '/run/secrets/empty' }, read)).toThrow(
      'SMTP_PASS_FILE points to an empty file',
    );
  });
});
