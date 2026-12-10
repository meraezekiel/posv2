import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { makeStyles } from '@/theme/theme';
import { font, radius, tabularNums } from '@/theme/tokens';

import { useDayHistoryHandler } from './useDayHistoryHandler';

/** Every closed day with its cash count, the difference and why. */
export function DayHistory() {
  const styles = useStyles();
  const { back, rows, empty, summary } = useDayHistoryHandler();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Past days</Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {empty ? (
          <Text style={styles.empty}>No day has been closed yet. Closed days and their cash counts will show up here.</Text>
        ) : (
          <>
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>{summary.days}</Text>
              <Text style={styles.summarySub}>{summary.differences}</Text>
              <View style={styles.totals}>
                <View style={styles.total}>
                  <Text style={styles.totalLabel}>Total short</Text>
                  <Text style={styles.totalValue}>{summary.short}</Text>
                </View>
                <View style={styles.total}>
                  <Text style={styles.totalLabel}>Total over</Text>
                  <Text style={styles.totalValue}>{summary.over}</Text>
                </View>
              </View>
            </View>

            {rows.map((r) => (
              <View key={r.day} style={styles.row}>
                <View style={styles.rowTop}>
                  <Text style={styles.rowTitle}>{r.title}</Text>
                  <Text style={[styles.badge, { color: r.badgeColor }]}>{r.badge}</Text>
                </View>
                <Text style={styles.meta}>{r.counts}</Text>
                {r.cashOut ? <Text style={styles.meta}>{r.cashOut}</Text> : null}
                {r.reason ? <Text style={styles.reason}>Reason: {r.reason}</Text> : null}
                {r.note ? <Text style={styles.meta}>{r.note}</Text> : null}
                <Text style={styles.meta}>{r.closedBy}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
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
  empty: { fontFamily: font.regular, fontSize: 12, lineHeight: 19, color: color.textDim },
  summary: {
    padding: 14,
    marginBottom: 12,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
  },
  summaryTitle: { fontFamily: font.medium, fontSize: 15, color: color.text },
  summarySub: { fontFamily: font.regular, fontSize: 12, color: color.textDim, marginTop: 2 },
  totals: { flexDirection: 'row', gap: 10, marginTop: 12 },
  total: { flex: 1, padding: 10, borderRadius: radius.md, backgroundColor: color.surface },
  totalLabel: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim },
  totalValue: { fontFamily: font.medium, fontSize: 15, color: color.text, marginTop: 2, ...tabularNums },
  row: {
    padding: 12,
    marginBottom: 8,
    borderRadius: radius.md,
    backgroundColor: color.surfaceSunken,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontFamily: font.medium, fontSize: 13.5, color: color.text },
  badge: { fontFamily: font.medium, fontSize: 13, ...tabularNums },
  meta: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 2 },
  reason: { fontFamily: font.medium, fontSize: 12, color: color.accentSoft, marginTop: 4 },
}));
