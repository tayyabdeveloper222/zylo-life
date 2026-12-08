import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '../components/Icon';
import { resetPassword } from '../api/authApi';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const ERROR = '#B3261E';

const MIN_PASSWORD = 8;

export default function ResetPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  // Step 3 of 3: the email and the verified code arrive from the Verify screen.
  const route = useRoute<RouteProp<{ ResetPassword: { email: string; otp: string } }, 'ResetPassword'>>();
  const email = route.params?.email ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const pwError =
    submitted && password.length < MIN_PASSWORD
      ? `Password must be at least ${MIN_PASSWORD} characters.`
      : null;
  const confirmError =
    submitted && !pwError && confirm !== password ? 'Passwords do not match.' : null;

  const submit = async () => {
    setSubmitted(true);
    if (password.length < MIN_PASSWORD || confirm !== password) {
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await resetPassword({ email, newPassword: password });
      Alert.alert('Password updated', 'Your password has been changed. Please sign in.', [
        {
          text: 'Sign In',
          onPress: () =>
            // Login lives in the Account tab; start fresh there.
            navigation.reset({
              index: 0,
              routes: [{ name: 'Tabs', params: { screen: 'Account' } }],
            }),
        },
      ]);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not reset the password. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <Pressable style={styles.roundBtn} onPress={() => navigation.goBack()} hitSlop={8}>
              <Icon name="arrow-left" size={18} color={INK} />
            </Pressable>
            <Text style={styles.logo}>ZYLO LIFE</Text>
            <View style={styles.roundBtnSpace} />
          </View>

          <Text style={styles.title}>Create New Password</Text>
          <Text style={styles.subtitle}>
            Your new password must be different from previously used passwords.
          </Text>

          {/* New password */}
          <Text style={[styles.label, styles.gapFirst]}>NEW PASSWORD</Text>
          <View style={[styles.inputWrap, pwError ? styles.inputError : null]}>
            <TextInput
              value={password}
              onChangeText={t => {
                setPassword(t);
                setFormError(null);
              }}
              placeholder="Enter new password"
              placeholderTextColor="#B9B4AA"
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Pressable onPress={() => setShowPw(!showPw)} hitSlop={8}>
              <Icon name={showPw ? 'eye' : 'eye-off'} size={18} color={MUTED} />
            </Pressable>
          </View>
          {pwError ? (
            <Text style={styles.errorText}>{pwError}</Text>
          ) : (
            <View style={styles.hintRow}>
              <Icon name="info" size={12} color={MUTED} />
              <Text style={styles.hint}>Minimum {MIN_PASSWORD} characters</Text>
            </View>
          )}

          {/* Confirm */}
          <Text style={[styles.label, styles.gapTop]}>CONFIRM NEW PASSWORD</Text>
          <View style={[styles.inputWrap, confirmError ? styles.inputError : null]}>
            <TextInput
              value={confirm}
              onChangeText={t => {
                setConfirm(t);
                setFormError(null);
              }}
              placeholder="Re-enter new password"
              placeholderTextColor="#B9B4AA"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Pressable onPress={() => setShowConfirm(!showConfirm)} hitSlop={8}>
              <Icon name={showConfirm ? 'eye' : 'eye-off'} size={18} color={MUTED} />
            </Pressable>
          </View>
          {confirmError ? <Text style={styles.errorText}>{confirmError}</Text> : null}

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <Pressable
            disabled={busy}
            onPress={submit}
            style={({ pressed }) => [styles.primaryBtn, (pressed || busy) && styles.pressed]}>
            <Text style={styles.primaryText}>{busy ? 'Saving…' : 'Reset Password'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  pressed: { opacity: 0.7 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
  },
  roundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnSpace: { width: 32, height: 32 },
  logo: { fontSize: 11, fontWeight: '800', letterSpacing: 3, color: INK },

  title: { fontSize: 26, fontWeight: '800', color: INK, marginTop: 30 },
  subtitle: { fontSize: 12, lineHeight: 18, color: MUTED, marginTop: 10 },

  label: { fontSize: 8, fontWeight: '700', letterSpacing: 1, color: MUTED },
  gapFirst: { marginTop: 30, marginBottom: 8 },
  gapTop: { marginTop: 22, marginBottom: 8 },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 14,
    height: 48,
  },
  inputError: { borderColor: ERROR },
  input: { flex: 1, fontSize: 12, color: INK, paddingVertical: 0 },

  hintRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginLeft: 4 },
  hint: { fontSize: 9, color: MUTED, marginLeft: 6 },
  errorText: { fontSize: 9, color: ERROR, marginTop: 6, marginLeft: 4 },
  formError: { fontSize: 11, color: ERROR, textAlign: 'center', marginTop: 14 },

  primaryBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  primaryText: { fontSize: 12, fontWeight: '800', color: WHITE },
});