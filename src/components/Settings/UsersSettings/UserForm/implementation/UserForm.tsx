import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useColors } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { UserFormMode, useUserFormHandler } from './useUserFormHandler';

type UserFormProps = {
  mode: UserFormMode;
  onDone: () => void;
};

/** Inline form under Users and PINs: a new cashier, a cashier's PIN, or the owner's PIN. */
export function UserForm({ mode, onDone }: UserFormProps) {
  const color = useColors();
  const styles = useStyles();
  const {
    title,
    showName,
    showCurrent,
    name,
    setName,
    currentPin,
    setCurrentPin,
    pin,
    setPin,
    confirm,
    setConfirm,
    error,
    save,
    saveLabel,
  } = useUserFormHandler({ mode, onDone });

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      {showName ? (
        <>
          <Text style={styles.label}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Ana Reyes"
            placeholderTextColor={color.textFaint}
            autoCapitalize="words"
            maxLength={30}
            style={styles.input}
          />
        </>
      ) : null}

      {showCurrent ? (
        <>
          <Text style={styles.label}>Current PIN</Text>
          <TextInput
            value={currentPin}
            onChangeText={setCurrentPin}
            placeholder="••••"
            placeholderTextColor={color.textFaint}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            style={styles.input}
          />
        </>
      ) : null}

      <Text style={styles.label}>New 4-digit PIN</Text>
      <TextInput
        value={pin}
        onChangeText={setPin}
        placeholder="••••"
        placeholderTextColor={color.textFaint}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={4}
        style={styles.input}
      />

      <Text style={styles.label}>Type it again</Text>
      <TextInput
        value={confirm}
        onChangeText={setConfirm}
        placeholder="••••"
        placeholderTextColor={color.textFaint}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={4}
        style={styles.input}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Pressable onPress={onDone} accessibilityRole="button" style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable onPress={save} accessibilityRole="button" style={styles.save}>
          <Text style={styles.saveText}>{saveLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  card: {
    marginTop: 14,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
  },
  title: { fontFamily: font.medium, fontSize: 14, color: color.text, marginBottom: 6 },
  label: { fontFamily: font.regular, fontSize: 11.5, color: color.textDim, marginTop: 10, marginBottom: 5 },
  input: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: color.bg,
    borderWidth: 1,
    borderColor: color.line,
    fontFamily: font.regular,
    fontSize: 14,
    color: color.text,
  },
  error: { fontFamily: font.regular, fontSize: 12, color: color.accentPale, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  cancel: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontFamily: font.medium, fontSize: 13, color: color.textDim },
  save: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { fontFamily: font.medium, fontSize: 13, color: color.textBright },
}));
