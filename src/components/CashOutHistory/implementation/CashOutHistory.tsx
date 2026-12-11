import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { GlobalToast } from '@/components/GlobalToast/implementation/GlobalToast';
import { makeStyles } from '@/theme/theme';
import { font, radius, tabularNums } from '@/theme/tokens';

import { CashOutFlow } from '../../CashOutFlow/implementation/CashOutFlow';
import { useCashOutHistoryHandler } from './useCashOutHistoryHandler';

/** Every cash out the owner has recorded, by day, with the reason and who took it. */
export function CashOutHistory() {
  const styles = useStyles();
  const { back, days, empty, summary, syncNote, toggleTrail, edit, askVoid, flow, closeFlow } = useCashOutHistoryHandler();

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
            {syncNote ? <Text style={styles.syncWarn}>{syncNote}</Text> : null}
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
                      {e.edited ? <Text style={styles.edited}>Edited · {e.originalNote}</Text> : null}
                      {e.voided ? <Text style={styles.voided}>{e.voidedNote}</Text> : null}
                      <Pressable onPress={() => toggleTrail(e.id)} accessibilityRole="button" accessibilityLabel={`${e.trailOpen ? 'Hide' : 'Show'} audit trail for ${e.amount}`}>
                        <Text style={styles.trailLink}>{e.trailOpen ? 'Hide audit trail' : 'Audit trail ›'}</Text>
                      </Pressable>
                      {e.trailOpen ? e.trail.map((line, i) => <Text key={i} style={styles.trail}>{line}</Text>) : null}
                    </View>
                    <View style={styles.right}>
                      <Text style={[styles.amount, e.voided && styles.struck]}>{e.amount}</Text>
                      {e.canAct ? (
                        <View style={styles.actions}>
                          <Pressable onPress={() => edit(e.entry)} accessibilityRole="button" accessibilityLabel={`Edit cash out ${e.amount}`}>
                            <Text style={styles.action}>Edit</Text>
                          </Pressable>
                          <Pressable onPress={() => askVoid(e.entry)} accessibilityRole="button" accessibilityLabel={`Void cash out ${e.amount}`}>
                            <Text style={styles.action}>Void</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
      </ScrollView>
      {flow ? <CashOutFlow mode={flow} onClose={closeFlow} /> : null}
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
  syncWarn: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.accentPale, marginBottom: 12 },
  right: { alignItems: 'flex-end', gap: 6 },
  actions: { flexDirection: 'row', gap: 14 },
  action: { fontFamily: font.medium, fontSize: 12, color: color.accentSoft, paddingVertical: 6 },
  edited: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.accentPale, marginTop: 2 },
  trailLink: { fontFamily: font.medium, fontSize: 11.5, color: color.accentSoft, paddingVertical: 6 },
  trail: { fontFamily: font.regular, fontSize: 11, lineHeight: 17, color: color.textDim, paddingLeft: 8, marginBottom: 2 },
  amount: { fontFamily: font.medium, fontSize: 13, color: color.text, ...tabularNums },
  struck: { textDecorationLine: 'line-through', color: color.textFaint },
}));
