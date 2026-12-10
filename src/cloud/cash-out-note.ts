import type { CashOutIssue } from './sync';

/**
 * What to tell people when cash outs haven't reached the dashboard. Empty when
 * everything is there. It is shown to cashiers as well as the owner, so a gap in
 * the online record can't go unnoticed.
 */
export function cashOutSyncNote(behind: number, issue: CashOutIssue): string {
  if (!behind) return '';
  const one = behind === 1;
  const what = one ? '1 cash out hasn’t' : `${behind} cash outs haven’t`;
  const safe = one ? 'It is safe' : 'They are safe';
  return issue === 'missing-table'
    ? `${what} reached the dashboard: its cash out table isn’t set up yet. ${safe} on this phone.`
    : `${what} reached the dashboard. ${safe} on this phone and it will keep trying. If this stays, tell the owner.`;
}
