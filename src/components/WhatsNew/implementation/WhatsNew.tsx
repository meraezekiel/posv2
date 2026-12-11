import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { makeStyles } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { useWhatsNewHandler } from './useWhatsNewHandler';

/** A one-time note listing what the latest update added. */
export function WhatsNew() {
  const styles = useStyles();
  const { visible, release, dismiss } = useWhatsNewHandler();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{release?.title}</Text>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {release?.items.map((item) => (
              <View key={item} style={styles.row}>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.item}>{item}</Text>
              </View>
            ))}
          </ScrollView>
          <Pressable onPress={dismiss} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>Got it</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((color) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: 'rgba(11,12,20,0.78)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    maxHeight: '80%',
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.lineStrong,
    elevation: 18,
  },
  title: { fontFamily: font.medium, fontSize: 16, color: color.text, marginBottom: 10 },
  list: { flexGrow: 0, marginBottom: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 9 },
  dot: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.accentSoft },
  item: { flex: 1, fontFamily: font.regular, fontSize: 12.5, lineHeight: 19, color: color.textMuted },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: font.medium, fontSize: 13.5, color: color.textBright },
}));
