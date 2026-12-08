export const REQUIRED_IN_PRODUCTION = [
  'DATABASE_URL',
  'APP_SECRET',
  'APP_URL',
  'RESEND_API_KEY',
  'EMAIL_FROM',
  'CONTACT_EMAIL',
] as const;

/** Returns a list of problems with the environment (empty when fine). Pure, for testing. */
export function checkEnv(env: Record<string, string | undefined>, production: boolean): string[] {
  const problems: string[] = [];
  const secret = env.APP_SECRET;
  if (secret !== undefined && secret !== '' && secret.length < 32) {
    problems.push('APP_SECRET must have at least 32 characters');
  }
  if (!production) return problems;
  for (const key of REQUIRED_IN_PRODUCTION) {
    if (!env[key]?.trim()) problems.push(`${key} is required in production`);
  }
  if (env.APP_URL && !env.APP_URL.startsWith('https://')) {
    problems.push('APP_URL must use https in production');
  }
  return problems;
}
