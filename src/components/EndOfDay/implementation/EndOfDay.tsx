import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { makeStyles, useColors } from '@/theme/theme';
import { font, radius, tabularNums } from '@/theme/tokens';

import { CashOutFlow } from '../../CashOutFlow/implementation/CashOutFlow';
import { GlobalToast } from '../../GlobalToast/implementation/GlobalToast';
import { useEndOfDayHandler } from './useEndOfDayHandler';

/** Cash count: starting float against today's cash sales, then close the day. */
export function EndOfDay() {
  const color = useColors();
  const styles = useStyles();
  const {
    back,
    closed,
    start,
    carriedNote,
    setStart,
    cashSales,
    cashLabel,
    expected,
    actual,
    setActual,
    difference,
    differenceColor,
    note,
    canClose,
    closeLabel,
    close,
    cashOutValue,
    cashOutRows,
    askCashOut,
    editCashOut,
    askVoid,
    cashOutFlow,
    closeCashOut,
    needsReason,
    reasons,
    reason,
    setReason,
    varianceNote,
    setVarianceNote,
    savedReason,
    savedNote,
    openHistory,
  } = useEndOfDayHandler();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>End of day</Text>
        <Pressable onPress={openHistory} accessibilityRole="button" accessibilityLabel="Past days" style={styles.historyBtn}>
          <Text style={styles.historyText}>Past days</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>
          {closed
            ? 'Today is closed. This is the count that was saved.'
            : 'Count the drawer and we’ll show the difference. Nothing is locked until you close the day.'}
        </Text>

        <Text style={styles.label}>Starting cash</Text>
        <TextInput
          value={start}
          onChangeText={setStart}
          editable={!closed}
          placeholder="0.00"
          placeholderTextColor={color.textFaint}
          keyboardType="decimal-pad"
          style={[styles.input, carriedNote ? styles.inputTight : styles.inputSpaced]}
        />
        {carriedNote ? <Text style={styles.carried}>{carriedNote}</Text> : null}

        <View style={styles.card}>
          <View style={styles.cardRow}>
            <Text style={styles.cardLabel}>{cashLabel}</Text>
            <Text style={styles.cardValue}>{cashSales}</Text>
          </View>
          {cashOutValue ? (
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Cash taken out</Text>
              <Text style={styles.cardValue}>{cashOutValue}</Text>
            </View>
          ) : null}
          <View style={styles.cardRow}>
            <Text style={styles.cardLabel}>Expected in drawer</Text>
            <Text style={styles.cardValue}>{expected}</Text>
          </View>
        </View>

        <View style={styles.outHeader}>
          <Text style={styles.outTitle}>Cash out today</Text>
          <Pressable
            onPress={askCashOut}
            accessibilityRole="button"
            accessibilityLabel="Record a cash out"
            style={styles.outBtn}>
            <Text style={styles.outBtnText}>+ Record cash out</Text>
          </Pressable>
        </View>
        <Text style={styles.outHint}>Taking money out? Record the cash out first, then count what’s left in the drawer.</Text>
        {cashOutRows.length === 0 ? (
          <Text style={styles.outEmpty}>
            Nothing taken out today. If the owner takes money for supplies or personal use, record it here so the count still balances.
          </Text>
        ) : (
          cashOutRows.map((r) => (
            <View key={r.id} style={styles.outRow}>
              <View style={styles.outText}>
                <Text style={[styles.outReason, r.voided && styles.struck]}>{r.title}</Text>
                <Text style={styles.outMeta}>{r.meta}</Text>
                {r.edited ? <Text style={styles.outEdited}>Edited · {r.originalNote}</Text> : null}
                {r.voided ? <Text style={styles.outMeta}>{r.voidedNote}</Text> : null}
              </View>
              <View style={styles.outRight}>
                <Text style={[styles.outAmount, r.voided && styles.struck]}>{r.amount}</Text>
                {r.canAct ? (
                  <View style={styles.outActions}>
                    <Pressable onPress={() => editCashOut(r.entry)} accessibilityRole="button" accessibilityLabel={`Edit cash out ${r.amount}`}>
                      <Text style={styles.outVoid}>Edit</Text>
                    </Pressable>
                    <Pressable onPress={() => askVoid(r.entry)} accessibilityRole="button" accessibilityLabel={`Void cash out ${r.amount}`}>
                      <Text style={styles.outVoid}>Void</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          ))
        )}

        <Text style={[styles.label, styles.labelSpaced]}>Actual cash counted</Text>
        <TextInput
          value={actual}
          onChangeText={setActual}
          editable={!closed}
          placeholder="0.00"
          placeholderTextColor={color.textFaint}
          keyboardType="decimal-pad"
          style={styles.input}
        />

        <View style={styles.diffRow}>
          <Text style={styles.diffLabel}>Difference</Text>
          <Text style={[styles.diffValue, { color: differenceColor }]}>{difference}</Text>
        </View>
        <Text style={styles.note}>{note}</Text>

        {needsReason ? (
          <View style={styles.reasonBox}>
            <Text style={styles.reasonTitle}>Why doesn’t it match?</Text>
            <Text style={styles.reasonSub}>Pick the closest reason. It is saved with today’s count.</Text>
            <View style={styles.chips}>
              {reasons.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReason(r)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: reason === r }}
                  style={[styles.chip, reason === r && styles.chipOn]}>
                  <Text style={[styles.chipText, reason === r && styles.chipTextOn]}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={varianceNote}
              onChangeText={setVarianceNote}
              placeholder="Note (optional) — e.g. gave ₱20 too much change to a customer"
              placeholderTextColor={color.textFaint}
              accessibilityLabel="Note about the difference"
              style={[styles.input, styles.noteInput]}
            />
          </View>
        ) : null}

        {closed && savedReason ? (
          <View style={styles.reasonBox}>
            <Text style={styles.reasonTitle}>Reason: {savedReason}</Text>
            {savedNote ? <Text style={styles.reasonSub}>{savedNote}</Text> : null}
          </View>
        ) : null}
      </ScrollView>

      <GlobalToast />
      {cashOutFlow ? <CashOutFlow mode={cashOutFlow} onClose={closeCashOut} /> : null}

      <View style={styles.footer}>
        <Pressable
          onPress={close}
          disabled={!canClose}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canClose }}
          style={[styles.closeBtn, canClose ? styles.closeOn : styles.closeOff]}>
          <Text style={[styles.closeText, !canClose && styles.closeTextOff]}>{closeLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  screen: { flex: 1, backgroundColor: color.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.hairline,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontFamily: font.regular, fontSize: 15, color: color.text },
  headerTitle: { fontFamily: font.medium, fontSize: 15, color: color.text },

  body: { flex: 1, minHeight: 0 },
  bodyContent: { padding: 12, paddingBottom: 24 },
  intro: { fontFamily: font.regular, fontSize: 12, lineHeight: 19, color: color.textDim, marginBottom: 12 },
  label: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim, marginBottom: 6 },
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
  inputSpaced: { marginBottom: 12 },
  inputTight: { marginBottom: 6 },
  carried: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.accentSoft, marginBottom: 12 },
  outHint: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.textFaint, marginBottom: 8 },
  historyBtn: { marginLeft: 'auto', minHeight: 36, paddingHorizontal: 12, justifyContent: 'center' },
  historyText: { fontFamily: font.medium, fontSize: 12.5, color: color.accentSoft },
  reasonBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
  },
  reasonTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  reasonSub: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: color.accentInk, borderColor: color.accent },
  chipText: { fontFamily: font.regular, fontSize: 12.5, color: color.textMuted },
  chipTextOn: { fontFamily: font.medium, color: color.textBright },
  noteInput: { marginTop: 10, fontSize: 13 },
  labelSpaced: { marginTop: 16 },
  outHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 },
  outTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  outBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.accentLine,
    backgroundColor: color.accentInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outBtnText: { fontFamily: font.medium, fontSize: 12.5, color: color.textBright },
  outEmpty: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint },
  outRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    marginBottom: 8,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
  },
  outText: { flex: 1 },
  outReason: { fontFamily: font.medium, fontSize: 13, color: color.text },
  outMeta: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.textFaint, marginTop: 2 },
  outRight: { alignItems: 'flex-end', justifyContent: 'space-between' },
  outAmount: { fontFamily: font.medium, fontSize: 13.5, color: color.text, ...tabularNums },
  outEdited: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.accentPale, marginTop: 2 },
  outActions: { flexDirection: 'row', gap: 14 },
  outVoid: { fontFamily: font.medium, fontSize: 12, color: color.accentSoft, paddingVertical: 8 },
  struck: { textDecorationLine: 'line-through', color: color.textFaint },
  card: {
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    marginBottom: 12,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cardLabel: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 24, color: color.textMuted },
  cardValue: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 24, color: color.textMuted, ...tabularNums },

  diffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 14,
  },
  diffLabel: { fontFamily: font.regular, fontSize: 12.5, color: color.textDim },
  diffValue: { fontFamily: font.medium, fontSize: 20, ...tabularNums },
  note: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 8 },

  footer: {
    paddingTop: 10,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: color.hairline,
  },
  closeBtn: {
    width: '100%',
    minHeight: 52,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeOn: { backgroundColor: color.accentInk, borderColor: color.accent },
  closeOff: { borderColor: color.line, opacity: 0.7 },
  closeText: { fontFamily: font.medium, fontSize: 15, color: color.textBright },
  closeTextOff: { color: color.lineStrong },
}));
