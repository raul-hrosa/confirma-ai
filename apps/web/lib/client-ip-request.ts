import 'server-only';
import { headers } from 'next/headers';
import { clientIpFrom, trustedHops } from './client-ip';

/** IP of the current request, for rate limits. See client-ip.ts for why only trusted hops count. */
export async function currentClientIp(): Promise<string> {
  return clientIpFrom((await headers()).get('x-forwarded-for'), trustedHops());
}
