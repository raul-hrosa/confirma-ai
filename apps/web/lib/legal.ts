/** Contact for data-subject requests (LGPD). Set CONTACT_EMAIL in production. */
export function contactEmail(): string | null {
  return process.env.CONTACT_EMAIL?.trim() || null;
}
