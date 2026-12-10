import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { CashOutReason } from '@/domain/cashout';
import { color, font, radius } from '@/theme/tokens';

import { useCashOutSheetHandler } from './useCashOutSheetHandler';

type Props = {
  available: number;
  /** Set when editing an existing cash out: the form starts from these values. */
  initial?: { amount: number; reason: CashOutReason; note?: string };
  onCancel: () => void;
  onSave: (amount: number, reason: CashOutReason, note: string, why: string) => void;
};

/** Records cash the owner takes out of the drawer: how much, why, and an optional note. */
export function CashOutSheet({ available, initial, onCancel, onSave }: Props) {
  const h = useCashOutSheetHandler({ available, initial, onSave });

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdropFill} onPress={onCancel} accessibilityLabel="Dismiss" />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          {/* Scrolls, so the buttons stay reachable on a short screen or with the keyboard open. */}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
            {h.checking ? (
              <>
                <Text style={styles.title}>{h.question}</Text>
                <Text style={styles.sub}>{h.summary}</Text>
                <Text style={styles.checkHint}>Read the amount again: one extra zero is the usual mistake.</Text>
                {h.large ? (
                  <Text style={styles.warn}>
                    This is a large amount{h.overNote ? ', and more than the drawer should hold' : ''}. Check it twice before saving: cashiers and the dashboard will see it.
                  </Text>
                ) : null}
                <Pressable onPress={h.confirm} accessibilityRole="button" style={styles.primary}>
                  <Text style={styles.primaryText}>{h.confirmLabel}</Text>
                </Pressable>
                <Pressable onPress={h.back} accessibilityRole="button" style={styles.secondary}>
                  <Text style={styles.secondaryText}>Go back and change it</Text>
                </Pressable>
              </>
            ) : (
              <>
            <Text style={styles.title}>{h.editing ? 'Edit cash out' : 'Cash out'}</Text>
            <Text style={styles.sub}>
              {h.editing
                ? 'The original entry is kept. Everyone can see what it was and what it was changed to.'
                : 'Cash taken out of the drawer. It is recorded and lowers the expected count.'}
            </Text>

            <Text style={styles.label}>Amount</Text>
            <TextInput
              value={h.amount}
              onChangeText={h.setAmount}
              placeholder="0.00"
              placeholderTextColor={color.textFaint}
              keyboardType="decimal-pad"
              autoFocus
              accessibilityLabel="Amount taken out"
              style={styles.input}
            />
            {h.problem ? <Text style={styles.warn}>{h.problem}</Text> : null}
            {h.overNote ? <Text style={styles.warn}>{h.overNote}</Text> : null}

            <Text style={[styles.label, styles.spaced]}>Reason</Text>
            <View style={styles.chips}>
              {h.reasons.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => h.setReason(r)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: h.reason === r }}
                  style={[styles.chip, h.reason === r && styles.chipOn]}>
                  <Text style={[styles.chipText, h.reason === r && styles.chipTextOn]}>{r}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, styles.spaced]}>Note (optional)</Text>
            <TextInput
              value={h.note}
              onChangeText={h.setNote}
              placeholder="e.g. bought ice and plastic bags"
              placeholderTextColor={color.textFaint}
              accessibilityLabel="Note"
              style={styles.input}
            />

            {h.editing ? (
              <>
                <Text style={[styles.label, styles.spaced]}>Why are you changing it? (required)</Text>
                <TextInput
                  value={h.why}
                  onChangeText={h.setWhy}
                  placeholder="e.g. typed 500 instead of 50"
                  placeholderTextColor={color.textFaint}
                  accessibilityLabel="Why it was changed"
                  style={styles.input}
                />
                {h.unchanged ? <Text style={styles.warn}>Nothing has been changed yet.</Text> : null}
              </>
            ) : null}

            <Pressable
              onPress={h.review}
              disabled={!h.canSave}
              accessibilityRole="button"
              accessibilityState={{ disabled: !h.canSave }}
              style={[styles.primary, !h.canSave && styles.off]}>
              <Text style={styles.primaryText}>{h.editing ? 'Save change' : 'Record cash out'}</Text>
            </Pressable>
            <Pressable onPress={onCancel} accessibilityRole="button" style={styles.secondary}>
              <Text style={styles.secondaryText}>Cancel</Text>
            </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(11,12,20,0.7)' },
  backdropFill: { position: 'absolute', inset: 0 },
  sheet: {
    maxHeight: '92%',
    padding: 16,
    paddingBottom: 22,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.lineStrong,
  },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: color.lineStrong, marginBottom: 12 },
  title: { fontFamily: font.medium, fontSize: 16, color: color.text },
  sub: { fontFamily: font.regular, fontSize: 12, lineHeight: 18, color: color.textMuted, marginTop: 4, marginBottom: 14 },
  label: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim, marginBottom: 6 },
  spaced: { marginTop: 12 },
  input: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    color: color.text,
    fontFamily: font.regular,
    fontSize: 15,
  },
  checkHint: { fontFamily: font.regular, fontSize: 12, lineHeight: 18, color: color.textDim, marginBottom: 14 },
  warn: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.accentPale, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: color.accentInk, borderColor: color.accent },
  chipText: { fontFamily: font.regular, fontSize: 12.5, color: color.textMuted },
  chipTextOn: { fontFamily: font.medium, color: color.textBright },
  primary: {
    minHeight: 48,
    marginTop: 18,
    borderRadius: radius.md,
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textBright },
  secondary: {
    minHeight: 46,
    marginTop: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontFamily: font.medium, fontSize: 13, color: '#cfd3e5' },
  off: { opacity: 0.5 },
});
