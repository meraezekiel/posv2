import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { GlobalToast } from '@/components/GlobalToast/implementation/GlobalToast';
import { PinSheet } from '@/components/PinSheet/implementation/PinSheet';
import { makeStyles, useColors } from '@/theme/theme';
import { font, radius, tabularNums } from '@/theme/tokens';

import { useUtangTabsHandler } from './useUtangTabsHandler';

/** Utang owed: each customer's tab, with payments recorded behind the owner PIN. */
export function UtangTabs() {
  const color = useColors();
  const styles = useStyles();
  const {
    back,
    totalOwed,
    summary,
    rows,
    amount,
    setAmount,
    amountError,
    canSave,
    saveLabel,
    savePayment,
    cancelPayment,
    pinPurpose,
    cancelPin,
    onPinSuccess,
    adding,
    openAdd,
    closeAdd,
    name,
    setName,
    phone,
    setPhone,
    nameError,
    canAdd,
    saveCustomer,
  } = useUtangTabsHandler();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Utang owed</Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.heroTotal}>{totalOwed}</Text>
          <Text style={styles.heroSub}>{summary}</Text>
        </View>

        {rows.map((row) => (
          <View key={row.id || 'none'} style={[styles.row, row.paying && styles.rowOn]}>
            <View style={styles.rowTop}>
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {row.name}
                </Text>
                <Text style={styles.detail}>{row.detail}</Text>
              </View>
              <Text style={[styles.owed, !row.owes && styles.settled]}>{row.owed}</Text>
            </View>

            {row.paying ? (
              <View style={styles.payForm}>
                <Text style={styles.label}>Amount paid</Text>
                <View style={styles.payRow}>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    placeholderTextColor={color.textFaint}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Amount paid"
                    autoFocus
                    style={[styles.input, styles.payInput]}
                  />
                  <Pressable onPress={row.payAll} accessibilityRole="button" style={styles.smallBtn}>
                    <Text style={styles.smallText}>All of it</Text>
                  </Pressable>
                </View>
                {amountError ? <Text style={styles.error}>{amountError}</Text> : null}
                <View style={styles.pair}>
                  <Pressable onPress={cancelPayment} accessibilityRole="button" style={styles.ghostBtn}>
                    <Text style={styles.ghostText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={savePayment}
                    disabled={!canSave}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canSave }}
                    style={[styles.primaryBtn, !canSave && styles.off]}>
                    <Text style={styles.primaryText}>{saveLabel}</Text>
                  </Pressable>
                </View>
              </View>
            ) : row.canPay ? (
              <Pressable onPress={row.pay} accessibilityRole="button" style={styles.payBtn}>
                <Text style={styles.payText}>Record a payment</Text>
              </Pressable>
            ) : null}
          </View>
        ))}

        {adding ? (
          <View style={styles.addForm}>
            <Text style={styles.label}>Customer name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aling Rosa"
              placeholderTextColor={color.textFaint}
              accessibilityLabel="Customer name"
              style={styles.input}
            />
            {nameError ? <Text style={styles.error}>{nameError}</Text> : null}
            <Text style={[styles.label, styles.labelSpaced]}>Mobile number (optional)</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="09xx xxx xxxx"
              placeholderTextColor={color.textFaint}
              keyboardType="phone-pad"
              accessibilityLabel="Mobile number"
              style={styles.input}
            />
            <View style={styles.pair}>
              <Pressable onPress={closeAdd} accessibilityRole="button" style={styles.ghostBtn}>
                <Text style={styles.ghostText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={saveCustomer}
                disabled={!canAdd}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canAdd }}
                style={[styles.primaryBtn, !canAdd && styles.off]}>
                <Text style={styles.primaryText}>Add customer</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={openAdd} accessibilityRole="button" style={styles.addBtn}>
            <Text style={styles.addText}>Add a customer</Text>
          </Pressable>
        )}
      </ScrollView>

      <PinSheet purpose={pinPurpose} onCancel={cancelPin} onSuccess={onPinSuccess} />
      <GlobalToast />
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
  hero: {
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    marginBottom: 12,
  },
  heroTotal: { fontFamily: font.medium, fontSize: 26, color: color.text, ...tabularNums },
  heroSub: { fontFamily: font.regular, fontSize: 12, lineHeight: 18, color: color.textFaint, marginTop: 4 },

  row: {
    padding: 12,
    marginBottom: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
  },
  rowOn: { borderColor: color.accent, backgroundColor: color.accentInk },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontFamily: font.medium, fontSize: 13.5, color: color.text },
  detail: { fontFamily: font.regular, fontSize: 11, lineHeight: 16, color: color.textFaint, marginTop: 3 },
  owed: { fontFamily: font.medium, fontSize: 15, color: color.accentPale, ...tabularNums },
  settled: { color: color.textFaint, fontSize: 12 },

  payBtn: {
    minHeight: 42,
    marginTop: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payText: { fontFamily: font.medium, fontSize: 12.5, color: color.textMuted },
  payForm: { marginTop: 12 },
  payRow: { flexDirection: 'row', gap: 8 },
  payInput: { flex: 1, minWidth: 0 },

  label: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim, marginBottom: 6 },
  labelSpaced: { marginTop: 10 },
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
  error: { fontFamily: font.regular, fontSize: 11.5, color: color.accentPale, marginTop: 6 },
  smallBtn: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallText: { fontFamily: font.medium, fontSize: 12, color: color.textMuted },
  pair: { flexDirection: 'row', gap: 8, marginTop: 10 },
  ghostBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: { fontFamily: font.medium, fontSize: 13, color: color.textDim },
  primaryBtn: {
    flex: 2,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.accent,
    backgroundColor: color.accentInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: font.medium, fontSize: 13, color: color.textBright },
  off: { opacity: 0.5 },

  addForm: {
    padding: 12,
    marginTop: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
  },
  addBtn: {
    minHeight: 48,
    marginTop: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.accentLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontFamily: font.medium, fontSize: 13, color: color.textBright },
}));
