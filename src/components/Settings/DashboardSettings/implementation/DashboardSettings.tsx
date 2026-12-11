import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useColors } from '@/theme/theme';
import { font, radius } from '@/theme/tokens';

import { SyncButton } from '../SyncButton/implementation/SyncButton';
import { useDashboardSettingsHandler } from './useDashboardSettingsHandler';

/** Connect this phone to the owner's web dashboard, and see whether it's up to date. */
export function DashboardSettings() {
  const color = useColors();
  const styles = useStyles();
  const h = useDashboardSettingsHandler();

  if (h.view === 'unavailable') {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Not set up in this build</Text>
        <Text style={styles.cardSub}>
          This copy of the app wasn’t built with a dashboard address, so it stays offline only.
        </Text>
      </View>
    );
  }

  if (h.view === 'form') {
    return (
      <View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>See your sales from anywhere</Text>
          <Text style={styles.cardSub}>
            Sign in with the owner’s email. This phone then sends its sales and stock to the web
            dashboard whenever it has signal — selling still works with no internet.
          </Text>
        </View>

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={h.email}
          onChangeText={h.setEmail}
          placeholder="owner@example.com"
          placeholderTextColor={color.textFaint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          accessibilityLabel="Email"
          style={styles.input}
        />
        <Text style={[styles.label, styles.labelSpaced]}>Password</Text>
        <TextInput
          value={h.password}
          onChangeText={h.setPassword}
          placeholder="At least 6 characters"
          placeholderTextColor={color.textFaint}
          secureTextEntry
          accessibilityLabel="Password"
          style={styles.input}
        />
        {h.formError ? <Text style={styles.error}>{h.formError}</Text> : null}
        {h.formInfo ? <Text style={styles.info}>{h.formInfo}</Text> : null}

        <Pressable
          onPress={h.signIn}
          disabled={!h.canSubmit}
          accessibilityRole="button"
          accessibilityState={{ disabled: !h.canSubmit }}
          style={[styles.primary, !h.canSubmit && styles.off]}>
          <Text style={styles.primaryText}>{h.busy ? 'Connecting…' : 'Sign in'}</Text>
        </Pressable>
        <Pressable
          onPress={h.signUp}
          disabled={!h.canSubmit}
          accessibilityRole="button"
          accessibilityState={{ disabled: !h.canSubmit }}
          style={[styles.secondary, !h.canSubmit && styles.off]}>
          <Text style={styles.secondaryText}>Create a new owner account</Text>
        </Pressable>
        {h.showForgot ? (
          <Pressable
            onPress={h.forgotPassword}
            disabled={!h.canReset}
            accessibilityRole="button"
            accessibilityState={{ disabled: !h.canReset }}
            style={[styles.link, !h.canReset && styles.off]}>
            <Text style={styles.linkText}>Forgot password? Email me a reset link</Text>
          </Pressable>
        ) : null}
        <Text style={styles.hint}>Use the same email and password to sign in on the web dashboard.</Text>
      </View>
    );
  }

  if (h.view === 'confirm') {
    return (
      <View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>This account already has data online</Text>
          <Text style={styles.cardSub}>{h.pendingLine}</Text>
          <Text style={styles.cardSub}>
            Connecting replaces it with what’s on this phone. Pick another account to keep it.
          </Text>
        </View>
        <Pressable onPress={h.confirmReplace} accessibilityRole="button" style={styles.primary}>
          <Text style={styles.primaryText}>Replace with this phone’s data</Text>
        </Pressable>
        <Pressable onPress={h.useOtherAccount} accessibilityRole="button" style={styles.secondary}>
          <Text style={styles.secondaryText}>Use a different account</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <View style={[styles.card, styles.cardRow, !h.problem && styles.cardOn]}>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Connected · {h.accountEmail}</Text>
          <Text style={styles.cardSub}>{h.statusLine}</Text>
        </View>
        <SyncButton state={h.syncState} onPress={h.syncNow} />
      </View>
      {h.dashboardUrl ? (
        <Pressable onPress={h.openDashboard} accessibilityRole="button" style={styles.secondary}>
          <Text style={styles.secondaryText}>Open the dashboard</Text>
        </Pressable>
      ) : null}
      <Text style={styles.hint}>
        The dashboard shows what this phone sends: sales, payment methods, best sellers and what needs
        restocking. Sign in there with the same email.
      </Text>
      <Pressable onPress={h.disconnect} accessibilityRole="button" style={styles.ghost}>
        <Text style={styles.ghostText}>Disconnect this phone</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  card: {
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
    borderWidth: 1,
    borderColor: color.line,
    marginBottom: 12,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardText: { flex: 1 },
  cardOn: { borderColor: color.accentLine },
  cardTitle: { fontFamily: font.medium, fontSize: 13, color: color.text },
  cardSub: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 4 },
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
  error: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.accentPale, marginTop: 8 },
  info: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 17, color: color.accentSoft, marginTop: 8 },
  link: { minHeight: 44, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: font.medium, fontSize: 12.5, color: color.accentSoft },
  primary: {
    minHeight: 48,
    marginTop: 14,
    borderRadius: radius.md,
    backgroundColor: color.accentInk,
    borderWidth: 1,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textBright },
  secondary: {
    minHeight: 48,
    marginTop: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontFamily: font.medium, fontSize: 13.5, color: color.textMuted },
  ghost: {
    minHeight: 46,
    marginTop: 18,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: { fontFamily: font.medium, fontSize: 13, color: color.textDim },
  hint: { fontFamily: font.regular, fontSize: 11.5, lineHeight: 18, color: color.textFaint, marginTop: 12 },
  off: { opacity: 0.5 },
}));
