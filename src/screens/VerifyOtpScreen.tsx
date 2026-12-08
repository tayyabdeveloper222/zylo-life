import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEvent,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from '../components/Icon';
import { sendResetPasswordOtp, verifyResetPasswordOtp } from '../api/authApi';
import { ApiError } from '../api/client';

const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const ERROR = '#B3261E';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

export default function VerifyOtpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<{ VerifyOtp: { email: string } }, 'VerifyOtp'>>();
  const email = route.params?.email ?? '';

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const [focused, setFocused] = useState<number | null>(null);

  const boxes = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const code = digits.join('');
  const codeError = submitted && code.length < OTP_LENGTH ? 'Enter the 6-digit code.' : null;

  const onDigitChange = (index: number, text: string) => {
    setFormError(null);
    const clean = text.replace(/\D/g, '');

    // Several digits at once: the user pasted the code or the keyboard suggested it.
    if (clean.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      clean
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((d, i) => {
          next[i] = d;
        });
      setDigits(next);
      boxes.current[Math.min(clean.length, OTP_LENGTH) - 1]?.focus();
      return;
    }

    setDigits(prev => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (clean && index < OTP_LENGTH - 1) {
      boxes.current[index + 1]?.focus();
    }
  };

  const onDigitKey = (index: number, e: TextInputKeyPressEvent) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      setDigits(prev => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
      boxes.current[index - 1]?.focus();
    }
  };

  const resend = async () => {
    if (cooldown > 0 || !email) {
      return;
    }
    setFormError(null);
    setInfo(null);
    try {
      await sendResetPasswordOtp(email);
      setDigits(Array(OTP_LENGTH).fill(''));
      boxes.current[0]?.focus();
      setCooldown(RESEND_SECONDS);
      setInfo('A new code has been sent to your email.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not resend the code.');
    }
  };

  const verify = async () => {
    setSubmitted(true);
    if (code.length < OTP_LENGTH) {
      return;
    }
    setBusy(true);
    setFormError(null);
    setInfo(null);
    try {
      await verifyResetPasswordOtp(email, code);
      navigation.navigate('ResetPassword', { email, otp: code });
    } catch (e) {
      // The server answers "Internal server error" for a wrong code, so any server-side
      // failure is shown as a wrong or expired code. Network problems (status 0) keep
      // their own message.
      if (e instanceof ApiError && e.status >= 400) {
        setFormError('Incorrect or expired code. Please check it and try again.');
        setDigits(Array(OTP_LENGTH).fill(''));
        boxes.current[0]?.focus();
      } else {
        setFormError(e instanceof Error ? e.message : 'Could not verify the code. Please try again.');
      }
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

          <Text style={styles.title}>Verify Your Email</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit verification code sent to {email ? email : 'your email address'}.
          </Text>

          {/* Verification code */}
          <View style={styles.codeHead}>
            <Text style={styles.label}>VERIFICATION CODE</Text>
            <Pressable onPress={resend} disabled={cooldown > 0} hitSlop={8}>
              <Text style={[styles.resend, cooldown > 0 && styles.resendOff]}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
              </Text>
            </Pressable>
          </View>
          <View style={styles.otpRow}>
            {digits.map((d, i) => (
              <TextInput
                key={i}
                ref={r => {
                  boxes.current[i] = r;
                }}
                value={d}
                onChangeText={t => onDigitChange(i, t)}
                onKeyPress={e => onDigitKey(i, e)}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused(null)}
                keyboardType="number-pad"
                maxLength={i === 0 ? OTP_LENGTH : 1}
                textAlign="center"
                selectTextOnFocus
                autoComplete={i === 0 ? 'sms-otp' : 'off'}
                textContentType={i === 0 ? 'oneTimeCode' : 'none'}
                style={[
                  styles.otpBox,
                  focused === i && styles.otpBoxFocus,
                  codeError ? styles.otpBoxError : null,
                ]}
              />
            ))}
          </View>
          {codeError ? <Text style={styles.errorText}>{codeError}</Text> : null}
          {info ? <Text style={styles.infoText}>{info}</Text> : null}
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <Pressable
            disabled={busy}
            onPress={verify}
            style={({ pressed }) => [styles.primaryBtn, (pressed || busy) && styles.pressed]}>
            <Text style={styles.primaryText}>{busy ? 'Verifying…' : 'Verify Code'}</Text>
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

  codeHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 10,
  },
  resend: {
    fontSize: 10,
    fontWeight: '800',
    color: INK,
    borderBottomWidth: 1,
    borderBottomColor: INK,
  },
  resendOff: { color: MUTED, borderBottomColor: 'transparent', fontWeight: '600' },

  otpRow: { flexDirection: 'row', justifyContent: 'space-between' },
  otpBox: {
    width: 46,
    height: 52,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    fontSize: 18,
    fontWeight: '800',
    color: INK,
    padding: 0,
  },
  otpBoxFocus: { borderColor: GOLD, borderWidth: 1.5 },
  otpBoxError: { borderColor: ERROR },

  errorText: { fontSize: 9, color: ERROR, marginTop: 6, marginLeft: 4 },
  infoText: { fontSize: 10, color: '#3E7B4F', textAlign: 'center', marginTop: 14 },
  formError: { fontSize: 11, color: ERROR, textAlign: 'center', marginTop: 14 },

  primaryBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
  },
  primaryText: { fontSize: 12, fontWeight: '800', color: WHITE },
});