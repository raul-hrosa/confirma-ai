import { checkEnv } from './lib/env';

export function register() {
  const problems = checkEnv(process.env, process.env.NODE_ENV === 'production');
  if (problems.length > 0) {
    throw new Error(`Invalid environment:\n- ${problems.join('\n- ')}`);
  }
}

/** Structured server error log (picked up by the host's log drain). Never logs request bodies. */
export function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(
    JSON.stringify({
      level: 'error',
      msg: err.message,
      digest: (err as { digest?: string }).digest,
      stack: err.stack?.split('\n').slice(0, 6),
      method: request.method,
      route: context.routePath,
      type: context.routeType,
    }),
  );
}
