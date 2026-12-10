import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { color, font, radius, tabularNums } from '@/theme/tokens';

import { useCashOutHistoryHandler } from './useCashOutHistoryHandler';

/** Every cash out the owner has recorded, by day, with the reason and who took it. */
export function CashOutHistory() {
  const { back, days, empty, summary } = useCashOutHistoryHandler();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Cash out history</Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {empty ? (
          <Text style={styles.empty}>
            No cash out yet. Money the owner takes from the drawer is recorded here with the reason.
          </Text>
        ) : (
          <>
            <Text style={styles.summary}>{summary}</Text>
            {days.map((d) => (
              <View key={d.day} style={styles.day}>
                <View style={styles.dayTop}>
                  <Text style={styles.dayTitle}>{d.title}</Text>
                  <Text style={styles.dayTotal}>−{d.total}</Text>
                </View>
                {d.entries.map((e) => (
                  <View key={e.id} style={styles.row}>
                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, e.voided && styles.struck]}>{e.title}</Text>
                      <Text style={styles.meta}>{e.meta}</Text>
                      {e.voided ? <Text style={styles.voided}>{e.voidedNote}</Text> : null}
                    </View>
                    <Text style={[styles.amount, e.voided && styles.struck]}>{e.amount}</Text>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  empty: { fontFamily: font.regular, fontSize: 12, lineHeight: 19, color: color.textDim },
  summary: { fontFamily: font.medium, fontSize: 15, color: color.text, marginBottom: 12 },
  day: {
    padding: 12,
    marginBottom: 10,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
  },
  dayTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  dayTitle: { fontFamily: font.medium, fontSize: 13.5, color: color.text },
  dayTotal: { fontFamily: font.medium, fontSize: 13, color: color.accentPale, ...tabularNums },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: color.hairline,
  },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  meta: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 2 },
  voided: { fontFamily: font.medium, fontSize: 11.5, color: color.textDim, marginTop: 2 },
  amount: { fontFamily: font.medium, fontSize: 13, color: color.text, ...tabularNums },
  struck: { textDecorationLine: 'line-through', color: color.textFaint },
});
