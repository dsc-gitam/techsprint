/**
 * Returns whether registration is currently open based on
 * `NEXT_PUBLIC_REGISTRATION_DEADLINE`. Defaults to `true` when unset or invalid.
 */
export function isRegistrationOpen(): boolean {
  const rawDeadline = process.env.NEXT_PUBLIC_REGISTRATION_DEADLINE;
  if (!rawDeadline) return true;

  const deadline = new Date(rawDeadline);
  if (Number.isNaN(deadline.getTime())) return true;

  return new Date() < deadline;
}
