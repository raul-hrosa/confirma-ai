import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentProfessional } from './auth';

/** For server actions and pages: the logged-in professional or a redirect to login. */
export async function requireProfessional() {
  const professional = await getCurrentProfessional();
  if (!professional) redirect('/entrar');
  return professional;
}
