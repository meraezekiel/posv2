/**
 * "What's new" notes shown once after the app gains something worth telling
 * people about. Bug fixes stay silent: only add an entry for a real feature.
 *
 * To announce a release, add a NEW entry at the top with a new `id` (the date
 * is a good one) and ship it. Everyone who has not seen that id sees the popup
 * once, after their next sign-in.
 */
export type Release = {
  id: string;
  title: string;
  items: string[];
};

export const RELEASES: Release[] = [
  {
    id: '2026-12-10',
    title: "What's new",
    items: [
      'Utang tabs: keep a running tab for each customer and record their payments.',
      'Partial refunds: give back just some of the items on a sale.',
      'Receipts you can print or share, and CSV export for your reports.',
      'Reports for any date range, not just today or this week.',
      'Search for an item by name when scanning is not an option.',
      'Online dashboard: see your sales from anywhere once you sign in under Settings.',
    ],
  },
];

/** The newest release, or null when nothing has been written yet. */
export function latestRelease(releases: Release[] = RELEASES): Release | null {
  return releases[0] ?? null;
}

/** True when the newest release has not been seen yet. */
export function hasUnseenRelease(lastSeenId: string | null, releases: Release[] = RELEASES): boolean {
  const latest = latestRelease(releases);
  return !!latest && latest.id !== lastSeenId;
}
