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
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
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

// A small padlock drawn with plain Views, so no icon package is needed.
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

type SocialProps = { label: string; badge: string; badgeColor: string; onPress: () => void };

function SocialButton({ label, badge, badgeColor, onPress }: SocialProps) {
  return (
    <Pressable style={({ pressed }) => [styles.social, pressed && styles.pressed]} onPress={onPress}>
      <Text style={[styles.socialBadge, { color: badgeColor }]}>{badge}</Text>
      <Text style={styles.socialText}>{label}</Text>
    </Pressable>
  );
}

export default function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { signIn: loginWithApi } = useAuth();

  const [clientId, setClientId] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [keep, setKeep] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const idError = submitted && clientId.trim().length === 0 ? 'Enter your email or client ID.' : null;
  const pwError = submitted && password.length === 0 ? 'Enter your password.' : null;

  const goBack = () => {
    // Login lives in the Account tab, so "back" means the Home tab.
    navigation.navigate('Home');
  };

  const signIn = async () => {
    setSubmitted(true);
    if (!clientId.trim() || !password) {
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      // The Account tab swaps to the Profile page by itself once this succeeds.
      await loginWithApi(clientId.trim(), password, keep);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not sign in. Please try again.');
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
            <Text style={styles.logo}>ZYLO · LIFE</Text>
            <Pressable style={styles.roundBtn} hitSlop={8}>
              <Text style={styles.roundBtnTextSmall}>?</Text>
            </Pressable>
          </View>

          {/* Banner */}
          <View style={styles.banner}>
            <View style={styles.bannerBadge}>
              <View style={styles.dot} />
              <Text style={styles.bannerBadgeText}>CURATED FALL/WINTER SALON AVAILABLE</Text>
            </View>
          </View>

          {/* Heading */}
          <View style={styles.kickerRow}>
            <View style={styles.dot} />
            <Text style={styles.kicker}>PRIVATE ATELIER CLIENT ACCESS</Text>
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            Sign in to curate your wardrobe, track bespoke commissions, and preview private capsule
            drops.
          </Text>


          {/* Email or client id */}
          <View style={styles.labelRow}>
            <Text style={styles.label}>EMAIL OR CLIENT ID</Text>
            <Text style={styles.required}>Required</Text>
          </View>
          <View style={[styles.inputWrap, idError ? styles.inputError : null]}>
            <TextInput
              value={clientId}
              onChangeText={t => {
                setClientId(t);
                setFormError(null);
              }}
              placeholder="client@zylolife.com"
              placeholderTextColor={MUTED}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={styles.input}
            />
            <Text style={styles.fieldGlyph}>✉</Text>
          </View>
          {idError ? <Text style={styles.errorText}>{idError}</Text> : null}

          {/* Password */}
          <View style={[styles.labelRow, styles.gapTop]}>
            <Text style={styles.label}>PASSWORD</Text>
            <Pressable
              hitSlop={8}
              onPress={() => navigation.navigate('ForgotPassword', { email: clientId.trim() })}>
              <Text style={styles.forgot}>Forgot password?</Text>
            </Pressable>
          </View>
          <View style={[styles.inputWrap, pwError ? styles.inputError : null]}>
            <View style={styles.leadingIcon}>
              <LockIcon color={MUTED} size={12} />
            </View>
            <TextInput
              value={password}
              onChangeText={t => {
                setPassword(t);
                setFormError(null);
              }}
              placeholder="••••••••••••"
              placeholderTextColor={MUTED}
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, styles.inputWithLead]}
            />
            <Pressable onPress={() => setShowPw(!showPw)} hitSlop={8}>
              <Text style={styles.toggleText}>{showPw ? 'HIDE' : 'SHOW'}</Text>
            </Pressable>
          </View>
          {pwError ? <Text style={styles.errorText}>{pwError}</Text> : null}

          {/* Keep session */}
          <Pressable style={styles.checkRow} onPress={() => setKeep(!keep)}>
            <View style={[styles.checkbox, keep && styles.checkboxOn]}>
              {keep ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
            <Text style={styles.checkLabel}>Keep me signed in on this device</Text>
          </Pressable>

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          {/* Sign in */}
          <Pressable
            disabled={busy}
            onPress={signIn}
            style={({ pressed }) => [styles.primaryBtn, (pressed || busy) && styles.pressed]}>
            <Text style={styles.primaryText}>{busy ? 'SIGNING IN…' : 'SIGN IN TO SALON  →'}</Text>
          </Pressable>

          {/* Social */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR FAST PASS WITH</Text>
            <View style={styles.dividerLine} />
          </View>
          {/* TODO: connect Apple and Google sign-in. */}
          <SocialButton label="Continue with Apple" badge="A" badgeColor={INK} onPress={() => {}} />
          <SocialButton label="Continue with Google" badge="G" badgeColor="#4285F4" onPress={() => {}} />

          {/* Footer */}
          <Pressable
            style={styles.footerRow}
            onPress={() => navigation.navigate('SignUp')}
            hitSlop={8}>
            <Text style={styles.footerText}>New to Zylo Life? </Text>
            <Text style={styles.footerLink}>Request Private Salon Invitation</Text>
          </Pressable>
          <View style={styles.secureRow}>
            <LockIcon color={MUTED} size={9} />
            <Text style={styles.secureText}>256-BIT ENCRYPTED ATELIER ACCESS</Text>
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
  roundBtnText: { fontSize: 22, lineHeight: 24, color: INK },
  roundBtnTextSmall: { fontSize: 13, fontWeight: '700', color: INK },
  logo: { fontSize: 14, fontWeight: '800', letterSpacing: 3, color: INK },

  banner: {
    height: 104,
    borderRadius: 16,
    backgroundColor: '#3A332D',
    justifyContent: 'flex-end',
    padding: 10,
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  bannerBadgeText: { fontSize: 6.5, letterSpacing: 0.8, color: INK },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: GOLD, marginRight: 6 },

  kickerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  kicker: { fontSize: 8, letterSpacing: 1.4, color: MUTED },
  title: { fontSize: 28, fontWeight: '800', color: INK, marginTop: 8 },
  subtitle: { fontSize: 11, lineHeight: 17, color: MUTED, marginTop: 8 },

  bioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD_TINT,
    borderRadius: 14,
    padding: 12,
    marginTop: 18,
  },
  bioIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioIconText: { fontSize: 14, color: INK },
  bioBody: { flex: 1, marginLeft: 10 },
  bioTitle: { fontSize: 11, fontWeight: '800', color: INK },
  bioSub: { fontSize: 9, color: MUTED, marginTop: 2 },
  verifyBtn: {
    backgroundColor: WHITE,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  verifyText: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: INK },

  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  gapTop: { marginTop: 14 },
  label: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2, color: INK },
  required: { fontSize: 8, color: MUTED },
  forgot: { fontSize: 9, fontWeight: '700', color: GOLD_DARK },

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
  inputWithLead: { marginLeft: 10 },
  leadingIcon: { width: 14, alignItems: 'center' },
  fieldGlyph: { fontSize: 14, color: MUTED, marginLeft: 8 },
  toggleText: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: MUTED },
  errorText: { fontSize: 9, color: ERROR, marginTop: 6 },
  formError: { fontSize: 11, color: ERROR, textAlign: 'center', marginBottom: 10 },

  checkRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: MUTED,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: INK, borderColor: INK },
  checkMark: { fontSize: 10, color: WHITE, fontWeight: '800' },
  checkLabel: { fontSize: 10, color: MUTED, marginLeft: 8 },

  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  primaryText: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: WHITE },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0' },
  dividerText: { fontSize: 7.5, letterSpacing: 1.2, color: MUTED, marginHorizontal: 10 },

  social: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    marginBottom: 10,
  },
  socialBadge: { fontSize: 14, fontWeight: '800', marginRight: 8 },
  socialText: { fontSize: 11, fontWeight: '600', color: INK },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  footerText: { fontSize: 10, color: MUTED },
  footerLink: { fontSize: 10, fontWeight: '800', color: INK },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  secureText: { fontSize: 7.5, letterSpacing: 1, color: MUTED, marginLeft: 6 },
});