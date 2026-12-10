import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { FilterChips } from '@/components/FilterChips/implementation/FilterChips';
import { ToggleSwitch } from '@/components/ToggleSwitch/implementation/ToggleSwitch';
import { makeStyles } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { usePrinterSettingsHandler } from './usePrinterSettingsHandler';

/** Connect a Bluetooth printer through the phone, pick paper width, auto-print, test page. */
export function PrinterSettings() {
  const styles = useStyles();
  const {
    status,
    sub,
    tested,
    steps,
    openBluetooth,
    canOpenBluetooth,
    paperOptions,
    paper,
    setPaper,
    auto,
    toggleAuto,
    testPage,
  } = usePrinterSettingsHandler();

  return (
    <View>
      <View style={[styles.card, tested && styles.cardPaired]}>
        <Text style={styles.cardTitle}>{status}</Text>
        <Text style={styles.cardSub}>{sub}</Text>
      </View>

      <Text style={styles.label}>Connect a Bluetooth printer</Text>
      {steps.map((step, i) => (
        <View key={step} style={styles.step}>
          <Text style={styles.stepNo}>{i + 1}</Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}

      {canOpenBluetooth ? (
        <Pressable onPress={openBluetooth} accessibilityRole="button" style={styles.primary}>
          <Text style={styles.primaryText}>Open Bluetooth settings</Text>
        </Pressable>
      ) : null}

      <Text style={styles.label}>Paper width</Text>
      <View style={styles.paperRow}>
        <FilterChips options={paperOptions} selected={paper} onSelect={setPaper} />
      </View>

      <ToggleSwitch
        label="Auto-print after every sale"
        sub="Opens printing as soon as a sale completes."
        value={auto}
        onToggle={toggleAuto}
      />

      <Pressable onPress={testPage} accessibilityRole="button" style={styles.secondary}>
        <Text style={styles.secondaryText}>Print a test page</Text>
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
  cardPaired: { borderColor: color.accentLine },
  cardTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  cardSub: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 4 },

  primary: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textBright },

  step: { flexDirection: 'row', gap: 9, marginBottom: 9 },
  stepNo: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: color.accentLine,
    textAlign: 'center',
    lineHeight: 18,
    fontFamily: font.medium,
    fontSize: 11,
    color: color.accentPale,
  },
  stepText: { flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 12, lineHeight: 18, color: color.textMuted },
  label: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim, marginTop: 16, marginBottom: 7 },
  paperRow: { marginBottom: 14 },

  secondary: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  secondaryText: { fontFamily: font.medium, fontSize: 13, color: color.textMuted },
}));
