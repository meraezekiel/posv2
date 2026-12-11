import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { makeStyles } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { useDateRangeSheetHandler } from './useDateRangeSheetHandler';

type DateRangeSheetProps = {
  visible: boolean;
  today: string;
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
  onCancel: () => void;
};

/** Picks the custom range for Reports. Mounted only while open, so it starts from the current range. */
export function DateRangeSheet({ visible, onCancel, ...props }: DateRangeSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      {visible ? <Sheet {...props} onCancel={onCancel} /> : null}
    </Modal>
  );
}

function Sheet({ onCancel, ...props }: Omit<DateRangeSheetProps, 'visible'>) {
  const styles = useStyles();
  const { title, weekdays, cells, prevMonth, nextMonth, canNext, summary, canApply, apply } =
    useDateRangeSheetHandler(props);

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.heading}>Custom range</Text>
        <View style={styles.monthRow}>
          <Pressable onPress={prevMonth} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.nav}>
            <Text style={styles.navText}>‹</Text>
          </Pressable>
          <Text style={styles.month}>{title}</Text>
          <Pressable
            onPress={nextMonth}
            disabled={!canNext}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: !canNext }}
            style={[styles.nav, !canNext && styles.off]}>
            <Text style={styles.navText}>›</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {weekdays.map((d, i) => (
            <Text key={`w${i}`} style={styles.weekday}>
              {d}
            </Text>
          ))}
          {cells.map((cell) =>
            cell.blank ? (
              <View key={cell.key} style={styles.cell} />
            ) : (
              <Pressable
                key={cell.key}
                onPress={cell.press}
                disabled={cell.future}
                accessibilityRole="button"
                accessibilityLabel={cell.key}
                accessibilityState={{ disabled: cell.future, selected: cell.edge }}
                style={[styles.cell, cell.inside && styles.inside, cell.edge && styles.edge]}>
                <Text
                  style={[
                    styles.day,
                    cell.today && styles.today,
                    cell.edge && styles.dayOn,
                    cell.future && styles.future,
                  ]}>
                  {cell.label}
                </Text>
              </Pressable>
            ),
          )}
        </View>

        <Text style={styles.summary}>{summary}</Text>

        <View style={styles.pair}>
          <Pressable onPress={onCancel} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={apply}
            disabled={!canApply}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canApply }}
            style={[styles.primary, !canApply && styles.off]}>
            <Text style={styles.primaryText}>Show this range</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    backgroundColor: 'rgba(11,12,20,0.78)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    padding: 14,
    borderRadius: radius.xl,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.lineStrong,
    elevation: 18,
  },
  heading: { fontFamily: font.medium, fontSize: 15, color: color.text, marginBottom: 10 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  nav: {
    width: 40,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { fontFamily: font.regular, fontSize: 16, color: color.text },
  month: { fontFamily: font.medium, fontSize: 14, color: color.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    paddingVertical: 4,
    fontFamily: font.medium,
    fontSize: 11,
    color: color.textFaint,
  },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  inside: { backgroundColor: color.accentInk },
  edge: { backgroundColor: color.accent },
  day: { fontFamily: font.regular, fontSize: 13, color: color.text },
  today: { fontFamily: font.semibold, color: color.accentPale },
  dayOn: { fontFamily: font.semibold, color: color.bgDeep },
  future: { color: color.line },
  summary: { fontFamily: font.regular, fontSize: 12, lineHeight: 18, color: color.textMuted, marginTop: 10 },
  pair: { flexDirection: 'row', gap: 8, marginTop: 12 },
  ghost: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: { fontFamily: font.medium, fontSize: 13, color: color.textDim },
  primary: {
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
  off: { opacity: 0.45 },
}));
