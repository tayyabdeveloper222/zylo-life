import React, { useState } from 'react';
import {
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
import { sendResetPasswordOtp } from '../api/authApi';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const ERROR = '#B3261E';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<{ ForgotPassword: { email?: string } | undefined }, 'ForgotPassword'>>();

  const [email, setEmail] = useState(route.params?.email ?? '');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const emailError =
    submitted && !EMAIL_RE.test(email.trim()) ? 'Enter a valid email address.' : null;

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Tabs', { screen: 'Account' });
    }
  };

  const sendOtp = async () => {
    setSubmitted(true);
    const clean = email.trim();
    if (!EMAIL_RE.test(clean)) {
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await sendResetPasswordOtp(clean);
      navigation.navigate('VerifyOtp', { email: clean });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not send the code. Please try again.');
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
            <Pressable style={styles.roundBtn} onPress={goBack} hitSlop={8}>
              <Icon name="arrow-left" size={18} color={INK} />
            </Pressable>
            <Text style={styles.logo}>ZYLO LIFE</Text>
            <View style={styles.roundBtnSpace} />
          </View>

          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Enter your registered email address and we will send you a one-time verification code.
          </Text>

          {/* Email */}
          <View style={[styles.field, emailError ? styles.fieldError : null]}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              value={email}
              onChangeText={t => {
                setEmail(t);
                setFormError(null);
              }}
              placeholder="name@example.com"
              placeholderTextColor="#B9B4AA"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="send"
              onSubmitEditing={sendOtp}
              style={styles.input}
            />
          </View>
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <Pressable
            disabled={busy}
            onPress={sendOtp}
            style={({ pressed }) => [styles.primaryBtn, (pressed || busy) && styles.pressed]}>
            <Text style={styles.primaryText}>{busy ? 'Sending…' : 'Send OTP'}</Text>
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Remember your password? </Text>
            <Pressable onPress={goBack} hitSlop={8}>
              <Text style={styles.footerLink}>Sign In</Text>
            </Pressable>
          </View>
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

  title: { fontSize: 28, fontWeight: '800', color: INK, marginTop: 44 },
  subtitle: { fontSize: 12, lineHeight: 18, color: MUTED, marginTop: 10 },

  field: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    marginTop: 30,
  },
  fieldError: { borderColor: ERROR },
  label: { fontSize: 8, fontWeight: '700', letterSpacing: 1, color: MUTED },
  input: { fontSize: 13, color: INK, paddingVertical: 6, paddingHorizontal: 0 },
  errorText: { fontSize: 9, color: ERROR, marginTop: 6, marginLeft: 4 },
  formError: { fontSize: 11, color: ERROR, textAlign: 'center', marginTop: 14 },

  primaryBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  primaryText: { fontSize: 12, fontWeight: '800', color: WHITE },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  footerText: { fontSize: 10, color: MUTED },
  footerLink: { fontSize: 10, fontWeight: '800', color: INK },
});