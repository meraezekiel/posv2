import { useCallback, useEffect, useState } from 'react';

import { hasUnseenRelease, latestRelease } from '@/domain/whats-new';
import { usePosStore } from '@/store/pos-store';
import { loadLastSeenRelease, saveLastSeenRelease } from '@/store/whats-new-storage';

export function useWhatsNewHandler() {
  const { signedIn } = usePosStore();
  // undefined while the saved value is still being read, so nothing flashes.
  const [lastSeen, setLastSeen] = useState<string | null | undefined>(undefined);
  const release = latestRelease();

  useEffect(() => {
    let active = true;
    void loadLastSeenRelease().then((id) => {
      if (active) setLastSeen(id);
    });
    return () => {
      active = false;
    };
  }, []);

  const dismiss = useCallback(() => {
    if (!release) return;
    setLastSeen(release.id);
    void saveLastSeenRelease(release.id);
  }, [release]);

  // Only after sign-in: first-run setup and the PIN screen stay uncluttered.
  const visible = signedIn && lastSeen !== undefined && hasUnseenRelease(lastSeen);

  return { visible, release, dismiss };
}
