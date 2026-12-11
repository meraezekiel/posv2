import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useColors } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { useUtangCustomerHandler } from './useUtangCustomerHandler';

/** Utang needs a name on the tab: pick a customer or add one before completing. */
export function UtangCustomer() {
  const color = useColors();
  const styles = useStyles();
  const {
    chosen,
    change,
    query,
    setQuery,
    results,
    empty,
    canAdd,
    addLabel,
    adding,
    startAdd,
    phone,
    setPhone,
    add,
  } = useUtangCustomerHandler();

  if (chosen) {
    return (
      <View style={[styles.card, styles.cardOn]}>
        <View style={styles.cardText}>
          <Text style={styles.kicker}>Charge to</Text>
          <Text style={styles.chosenName}>{chosen.name}</Text>
          <Text style={styles.sub}>{chosen.owes}</Text>
        </View>
        <Pressable onPress={change} accessibilityRole="button" style={styles.smallBtn}>
          <Text style={styles.smallText}>Change</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Who is this on credit for?</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search or type a new name"
        placeholderTextColor={color.textFaint}
        accessibilityLabel="Customer name"
        style={styles.input}
      />
      {results.map((r) => (
        <Pressable key={r.id} onPress={r.pick} accessibilityRole="button" accessibilityLabel={`Charge to ${r.name}`} style={styles.result}>
          <Text style={styles.resultName} numberOfLines={1}>
            {r.name}
          </Text>
          <Text style={styles.sub}>{r.owes}</Text>
        </Pressable>
      ))}
      {empty ? <Text style={styles.sub}>{empty}</Text> : null}

      {canAdd ? (
        adding ? (
          <View>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Mobile number (optional)"
              placeholderTextColor={color.textFaint}
              keyboardType="phone-pad"
              accessibilityLabel="Mobile number"
              style={[styles.input, styles.inputSpaced]}
            />
            <Pressable onPress={add} accessibilityRole="button" style={styles.addBtn}>
              <Text style={styles.addText}>{addLabel}</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={startAdd} accessibilityRole="button" style={styles.addBtn}>
            <Text style={styles.addText}>{addLabel}</Text>
          </Pressable>
        )
      ) : null}
      <Text style={styles.foot}>The owner PIN is needed to record a payment later, in Reports › Utang owed.</Text>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  card: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.accentLine,
  },
  cardOn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderStyle: 'solid', borderColor: color.accent, backgroundColor: color.accentInk },
  cardText: { flex: 1, minWidth: 0 },
  kicker: { fontFamily: font.regular, fontSize: 11, color: color.accentPale },
  chosenName: { fontFamily: font.medium, fontSize: 15, color: color.textBright, marginTop: 2 },
  title: { fontFamily: font.medium, fontSize: 13.5, color: color.text, marginBottom: 8 },
  input: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    color: color.text,
    fontFamily: font.regular,
    fontSize: 14,
  },
  inputSpaced: { marginTop: 8 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    marginTop: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.surface,
  },
  resultName: { flex: 1, minWidth: 0, fontFamily: font.medium, fontSize: 13, color: color.text },
  sub: { fontFamily: font.regular, fontSize: 11.5, color: color.textFaint, marginTop: 4 },
  addBtn: {
    minHeight: 44,
    marginTop: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  addText: { fontFamily: font.medium, fontSize: 12.5, color: color.textBright },
  smallBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallText: { fontFamily: font.medium, fontSize: 12, color: color.textMuted },
  foot: { fontFamily: font.regular, fontSize: 11, lineHeight: 16, color: color.textFaint, marginTop: 10 },
}));
