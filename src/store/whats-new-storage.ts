import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Which "What's new" note this device last saw. Kept apart from the POS state
 * on purpose, so restoring a backup or starting fresh never replays old notes.
 */
const KEY = 'posv2:whats-new-seen';

export async function loadLastSeenRelease(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    // Unreadable storage must never block the app; worst case the note shows again.
    return null;
  }
}

export async function saveLastSeenRelease(id: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, id);
  } catch {
    // Not worth interrupting anyone over.
  }
}
