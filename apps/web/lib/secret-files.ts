import { readFileSync } from 'node:fs';

/** Variables that may be given as a file (`NAME_FILE=/run/secrets/name`) instead of plain text. */
export const SECRET_NAMES = [
  'DATABASE_URL',
  'APP_SECRET',
  'RESEND_API_KEY',
  'SMTP_PASS',
  'CRON_SECRET',
  'DEMO_KEY',
] as const;

/**
 * Docker/Kubernetes-style secrets: when `NAME_FILE` points to a file and `NAME` is not set, the
 * file's content (trimmed) becomes `NAME`. Lets the host's secret store feed the app without the
 * secret ever sitting in a `.env` file. A plain `NAME` always wins. Returns the names it filled.
 */
export function applySecretFiles(
  env: Record<string, string | undefined>,
  read: (path: string) => string = (p) => readFileSync(p, 'utf8'),
): string[] {
  const filled: string[] = [];
  for (const name of SECRET_NAMES) {
    const path = env[`${name}_FILE`];
    if (!path || env[name]) continue;
    let value: string;
    try {
      value = read(path).trim();
    } catch {
      throw new Error(`${name}_FILE points to a file that cannot be read`);
    }
    if (!value) throw new Error(`${name}_FILE points to an empty file`);
    env[name] = value;
    filled.push(name);
  }
  return filled;
}
