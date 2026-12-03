
/**
 * Returns whether the shortlist deadline has passed based on
 * `NEXT_PUBLIC_SHORTLIST_DEADLINE`. Defaults to `false` when unset or invalid.
 */
export function isShortlistDeadlinePassed(): boolean {
  const rawDeadline = process.env.NEXT_PUBLIC_SHORTLIST_DEADLINE;
  if (!rawDeadline) return false;

  const deadline = new Date(rawDeadline);
  if (Number.isNaN(deadline.getTime())) return false;

  return new Date() >= deadline;
}

/**
 * Returns whether editing team details / problem statements is still allowed
 * based on `NEXT_PUBLIC_EDIT_DEADLINE`. Defaults to `true` when unset or invalid.
 */
export function isEditingAllowed(): boolean {
  const rawDeadline = process.env.NEXT_PUBLIC_EDIT_DEADLINE;
  if (!rawDeadline) return true;

  const deadline = new Date(rawDeadline);
  if (Number.isNaN(deadline.getTime())) return true;

  return new Date() < deadline;
}
