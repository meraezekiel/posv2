import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { useBackupSettingsHandler } from './useBackupSettingsHandler';

/** Save everything to a backup file, or restore from one. */
export function BackupSettings() {
  const styles = useStyles();
  const { state, sub, working, backup, restore, loadSample, startFresh } = useBackupSettingsHandler();

  return (
    <View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{state}</Text>
        <Text style={styles.cardSub}>{sub}</Text>
      </View>

      <Pressable
        onPress={backup}
        disabled={working}
        accessibilityRole="button"
        accessibilityState={{ disabled: working }}
        style={[styles.primary, working && styles.off]}>
        <Text style={styles.primaryText}>Back up now · save a file</Text>
      </Pressable>
      <Pressable
        onPress={restore}
        disabled={working}
        accessibilityRole="button"
        accessibilityState={{ disabled: working }}
        style={[styles.secondary, working && styles.off]}>
        <Text style={styles.secondaryText}>Restore from a backup file</Text>
      </Pressable>

      <Text style={styles.hint}>
        Everything lives on this phone. Save the backup file somewhere off the phone — Google Drive,
        or send it to yourself on Messenger — so a lost or broken phone doesn’t lose your sales and
        Utang records.
      </Text>

      <Pressable onPress={loadSample} accessibilityRole="button" style={styles.secondary}>
        <Text style={styles.secondaryText}>Load sample data · for a demo</Text>
      </Pressable>

      <Pressable onPress={startFresh} accessibilityRole="button" style={styles.danger}>
        <Text style={styles.dangerText}>Start fresh · erase this phone</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  card: {
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    marginBottom: 12,
  },
  cardTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  cardSub: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 4 },
  primary: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textBright },
  secondary: {
    minHeight: 48,
    marginTop: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textMuted },
  off: { opacity: 0.5 },
  hint: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 19, color: color.textFaint, marginTop: 12 },
  danger: {
    minHeight: 48,
    marginTop: 18,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: { fontFamily: font.medium, fontSize: 13, color: color.textDim },
}));
