export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'CANCELLED' | 'NO_SHOW' | 'DONE';

/**
 * State of the client's confirmation link:
 * - open: the client can still confirm, cancel or reschedule (subject to the cancellation window)
 * - expired: the appointment time has been reached; the link no longer acts
 * - closed: the appointment already ended in a final status
 */
export function linkState(
  now: Date,
  start: Date,
  status: AppointmentStatus,
): 'open' | 'expired' | 'closed' {
  if (status !== 'SCHEDULED' && status !== 'CONFIRMED') return 'closed';
  return now.getTime() < start.getTime() ? 'open' : 'expired';
}
