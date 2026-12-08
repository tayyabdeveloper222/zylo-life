import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { register } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';

const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const GOLD_DARK = '#B8801F';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const GOLD_TINT = 'rgba(239, 186, 93, 0.22)';
const ERROR = '#B3261E';

const COUNTRIES = [
  { code: 'IN', dial: '+91' },
  { code: 'FR', dial: '+33' },
  { code: 'US', dial: '+1' },
  { code: 'GB', dial: '+44' },
];

const STRENGTH_LABELS = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['#D8D0C0', '#D9534F', '#EFBA5D', '#9BBE5A', '#3E9B5F'];

function LockIcon({ color = INK, size = 12 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, alignItems: 'center' }}>
      <View
        style={{
          width: size * 0.62,
          height: size * 0.5,
          borderWidth: 1.5,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: size,
          borderTopRightRadius: size,
        }}
      />
      <View style={{ width: size, height: size * 0.6, borderRadius: 2, backgroundColor: color }} />
    </View>
  );
}

function SocialButton({
  label,
  badge,
  badgeColor,
  onPress,
}: {
  label: string;
  badge: string;
  badgeColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={({ pressed }) => [styles.social, pressed && styles.pressed]} onPress={onPress}>
      <Text style={[styles.socialBadge, { color: badgeColor }]}>{badge}</Text>
      <Text style={styles.socialText}>{label}</Text>
    </Pressable>
  );
}

function passwordScore(pw: string): number {
  if (!pw) {
    return 0;
  }
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score; // 0..4
}

export default function SignUpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { signIn } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryIdx, setCountryIdx] = useState(0);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [terms, setTerms] = useState(false);
  const [capsule, setCapsule] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const score = useMemo(() => passwordScore(password), [password]);
  const country = COUNTRIES[countryIdx];

  const phoneDigits = phone.replace(/\D/g, '');
  const errors = {
    name: name.trim().length < 2 ? 'Enter your full name.' : null,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Enter a valid email address.',
    phone:
      phoneDigits.length === 0 || (phoneDigits.length >= 6 && phoneDigits.length <= 14)
        ? null
        : 'Enter a valid phone number.',
    password: password.length >= 8 ? null : 'Use at least 8 characters.',
    confirm: confirm === password && confirm.length > 0 ? null : 'Passwords do not match.',
    terms: terms ? null : 'Please accept the terms to continue.',
  };
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : null);
  const matches = confirm.length > 0 && confirm === password;

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const join = async () => {
    setSubmitted(true);
    if (Object.values(errors).some(e => e !== null)) {
      return;
    }
    setBusy(true);
    setFormError(null);

    // Step 1: create the account.
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        countryCode: country.dial,
        phone: phoneDigits,
      });
      // TODO: send { capsuleOptIn: capsule } once the API supports it.
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not create your account. Please try again.');
      setBusy(false);
      return;
    }

    // Step 2: sign the new user in, so they land on their Profile page.
    try {
      await signIn(email.trim(), password, true);
      navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Account' } }] });
    } catch (e) {
      setFormError(
        `Your account was created, but we could not sign you in${
          e instanceof Error && e.message ? ` (${e.message})` : ''
        }. Please tap "Sign in" below.`,
      );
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
              <Text style={styles.roundBtnText}>‹</Text>
            </Pressable>
            <View style={styles.logoWrap}>
              <Text style={styles.logo}>ZYLO LIFE</Text>
              <Text style={styles.logoSub}>ATELIER PARIS</Text>
            </View>
            <View style={styles.roundBtn}>
              <LockIcon size={11} />
            </View>
          </View>

          {/* Heading */}
          <View style={styles.badge}>
            <View style={styles.dot} />
            <Text style={styles.badgeText}>NEW CLIENT REGISTRATION</Text>
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join the Zylo Atelier Society for private runway access, personalized bespoke styling,
            and archival releases.
          </Text>

          {/* Full name */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>FULL NAME</Text>
            <Text style={styles.hint}>Required</Text>
          </View>
          <View style={[styles.inputWrap, show('name') ? styles.inputError : null]}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Full Name"
              placeholderTextColor={MUTED}
              autoCapitalize="words"
              style={styles.input}
            />
          </View>
          {show('name') ? <Text style={styles.errorText}>{show('name')}</Text> : null}

          {/* Email */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <Text style={styles.hint}>Digital Pass Access</Text>
          </View>
          <View style={[styles.inputWrap, show('email') ? styles.inputError : null]}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email Address"
              placeholderTextColor={MUTED}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={styles.input}
            />
            <Text style={styles.glyph}>✉</Text>
          </View>
          {show('email') ? <Text style={styles.errorText}>{show('email')}</Text> : null}

          {/* Phone */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>PHONE NUMBER</Text>
            <Text style={styles.hint}>VIP Concierge</Text>
          </View>
          <View style={styles.phoneRow}>
            <Pressable
              style={styles.country}
              onPress={() => setCountryIdx((countryIdx + 1) % COUNTRIES.length)}>
              <Text style={styles.countryText}>
                {country.code} {country.dial}
              </Text>
              <Text style={styles.chevron}>⌄</Text>
            </Pressable>
            <View style={[styles.inputWrap, styles.phoneInput, show('phone') ? styles.inputError : null]}>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="1234567890"
                placeholderTextColor={MUTED}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>
          </View>
          {show('phone') ? <Text style={styles.errorText}>{show('phone')}</Text> : null}

          {/* Password */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>PASSWORD</Text>
            <Pressable onPress={() => setShowPw(!showPw)} hitSlop={8}>
              <Text style={styles.toggle}>{showPw ? 'HIDE' : 'SHOW'}</Text>
            </Pressable>
          </View>
          <View style={[styles.inputWrap, show('password') ? styles.inputError : null]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••••••"
              placeholderTextColor={MUTED}
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>
          {show('password') ? <Text style={styles.errorText}>{show('password')}</Text> : null}

          <View style={styles.meterRow}>
            <View style={styles.meter}>
              {[1, 2, 3, 4].map(i => (
                <View
                  key={i}
                  style={[
                    styles.segment,
                    { backgroundColor: i <= score ? STRENGTH_COLORS[score] : STRENGTH_COLORS[0] },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.meterLabel}>{password ? STRENGTH_LABELS[score] : ''}</Text>
          </View>

          {/* Confirm */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>CONFIRM PASSWORD</Text>
          </View>
          <View style={[styles.inputWrap, show('confirm') ? styles.inputError : null]}>
            <TextInput
              value={confirm}
              onChangeText={setConfirm}
              placeholder="••••••••••••"
              placeholderTextColor={MUTED}
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            {matches ? (
              <View style={styles.matchCircle}>
                <Text style={styles.matchMark}>✓</Text>
              </View>
            ) : null}
          </View>
          {show('confirm') ? <Text style={styles.errorText}>{show('confirm')}</Text> : null}

          {/* Terms */}
          <Pressable style={styles.termsRow} onPress={() => setTerms(!terms)}>
            <View style={[styles.checkbox, terms && styles.checkboxOn]}>
              {terms ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
            <Text style={styles.termsText}>
              I agree to the <Text style={styles.termsLink}>Zylo Life Terms of Service</Text> and
              acknowledge the <Text style={styles.termsLink}>Privacy Policy</Text>.
            </Text>
          </Pressable>
          {show('terms') ? <Text style={styles.errorText}>{show('terms')}</Text> : null}

          {/* Capsule card */}
          <View style={styles.capsule}>
            <View style={styles.capsuleBody}>
              <Text style={styles.capsuleTitle}>Curated Capsule Previews</Text>
              <Text style={styles.capsuleSub}>
                Receive invitation-only runway updates, secret drops, and private showroom bookings.
              </Text>
            </View>
            <Switch
              value={capsule}
              onValueChange={setCapsule}
              trackColor={{ false: '#D8D0C0', true: GOLD }}
              thumbColor={WHITE}
            />
          </View>

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          {/* Submit */}
          <Pressable
            disabled={busy}
            onPress={join}
            style={({ pressed }) => [styles.primaryBtn, (pressed || busy) && styles.pressed]}>
            <Text style={styles.primaryText}>{busy ? 'CREATING…' : 'Join Zylo Life  →'}</Text>
          </Pressable>

          {/* Social */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR REGISTER WITH</Text>
            <View style={styles.dividerLine} />
          </View>
          {/* TODO: connect Apple and Google sign-up. */}
          <View style={styles.socialRow}>
            <View style={styles.socialCol}>
              <SocialButton label="Apple" badge="A" badgeColor={INK} onPress={() => {}} />
            </View>
            <View style={styles.socialCol}>
              <SocialButton label="Google" badge="G" badgeColor="#4285F4" onPress={() => {}} />
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have a Zylo account? </Text>
            <Pressable onPress={goBack} hitSlop={8}>
              <Text style={styles.footerLink}>Sign in</Text>
            </Pressable>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>COMPLIMENTARY GLOBAL DELIVERY • VIP ONBOARDING</Text>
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
    paddingBottom: 14,
  },
  roundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnText: { fontSize: 22, lineHeight: 24, color: INK },
  logoWrap: { alignItems: 'center' },
  logo: { fontSize: 14, fontWeight: '800', letterSpacing: 3, color: INK },
  logoSub: { fontSize: 7, letterSpacing: 2, color: GOLD_DARK, marginTop: 2 },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD_TINT,
    borderRadius: 12,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: GOLD, marginRight: 6 },
  badgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 1.2, color: INK },
  title: { fontSize: 28, fontWeight: '800', color: INK, marginTop: 14 },
  subtitle: { fontSize: 11, lineHeight: 17, color: MUTED, marginTop: 8 },

  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  label: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2, color: INK },
  hint: { fontSize: 8, color: MUTED },
  toggle: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: GOLD_DARK },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 14,
    height: 46,
  },
  inputError: { borderColor: ERROR },
  input: { flex: 1, fontSize: 12, color: INK, paddingVertical: 0 },
  glyph: { fontSize: 14, color: MUTED, marginLeft: 8 },
  errorText: { fontSize: 9, color: ERROR, marginTop: 6 },
  formError: { fontSize: 11, lineHeight: 16, color: ERROR, textAlign: 'center', marginTop: 16 },

  phoneRow: { flexDirection: 'row', alignItems: 'center' },
  country: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LINE,
    height: 46,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  countryText: { fontSize: 11, fontWeight: '700', color: INK },
  chevron: { fontSize: 12, color: MUTED, marginLeft: 6 },
  phoneInput: { flex: 1 },

  meterRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  meter: { flex: 1, flexDirection: 'row' },
  segment: { flex: 1, height: 3, borderRadius: 2, marginRight: 4 },
  meterLabel: { width: 48, textAlign: 'right', fontSize: 9, fontWeight: '700', color: MUTED },

  matchCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  matchMark: { fontSize: 10, fontWeight: '800', color: INK },

  termsRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 18 },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: MUTED,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: INK, borderColor: INK },
  checkMark: { fontSize: 10, color: WHITE, fontWeight: '800' },
  termsText: { flex: 1, fontSize: 10, lineHeight: 15, color: MUTED, marginLeft: 8 },
  termsLink: { color: INK, fontWeight: '700' },

  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD_TINT,
    borderRadius: 14,
    padding: 12,
    marginTop: 16,
  },
  capsuleBody: { flex: 1, paddingRight: 10 },
  capsuleTitle: { fontSize: 11, fontWeight: '800', color: INK },
  capsuleSub: { fontSize: 9, lineHeight: 13, color: MUTED, marginTop: 3 },

  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  primaryText: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: WHITE },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0' },
  dividerText: { fontSize: 7.5, letterSpacing: 1.2, color: MUTED, marginHorizontal: 10 },

  socialRow: { flexDirection: 'row' },
  socialCol: { flex: 1, marginHorizontal: 4 },
  social: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
  },
  socialBadge: { fontSize: 14, fontWeight: '800', marginRight: 8 },
  socialText: { fontSize: 11, fontWeight: '600', color: INK },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerText: { fontSize: 10, color: MUTED },
  footerLink: { fontSize: 10, fontWeight: '800', color: INK },
  pill: {
    alignSelf: 'center',
    backgroundColor: GOLD_TINT,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 14,
  },
  pillText: { fontSize: 7, fontWeight: '700', letterSpacing: 1, color: INK },
});