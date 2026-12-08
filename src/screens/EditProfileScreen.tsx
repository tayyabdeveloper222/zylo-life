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
import { useAuth } from '../auth/AuthContext';
import ProfileTopBar from '../components/ProfileTopBar';
import PrimaryButton from '../components/PrimaryButton';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const ERROR = '#B3261E';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0].toUpperCase())
      .join('') || '?'
  );
}

export default function EditProfileScreen() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const nameError = submitted && !name.trim() ? 'Enter your full name.' : null;
  const emailError = submitted && !EMAIL_RE.test(email.trim()) ? 'Enter a valid email address.' : null;

  const save = () => {
    setSubmitted(true);
    setNote(null);
    if (!name.trim() || !EMAIL_RE.test(email.trim())) {
      return;
    }
    // TODO: call the update-profile API here, then show the result.
    setNote('Saving to your account is not connected yet.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Edit Profile" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}>
          {/* Photo */}
          <View style={styles.photoWrap}>
            <View style={styles.photoRing}>
              <View style={styles.photo}>
                <Text style={styles.photoText}>{initials(name || user?.name || '')}</Text>
              </View>
            </View>
            {/* TODO: pick and upload a photo. */}
            <Pressable hitSlop={8}>
              <Text style={styles.changePhoto}>Change Photo</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            value={name}
            onChangeText={t => {
              setName(t);
              setNote(null);
            }}
            placeholder="Your full name"
            placeholderTextColor={MUTED}
            style={[styles.input, nameError ? styles.inputError : null]}
          />
          {nameError ? <Text style={styles.error}>{nameError}</Text> : null}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            value={email}
            onChangeText={t => {
              setEmail(t);
              setNote(null);
            }}
            placeholder="name@example.com"
            placeholderTextColor={MUTED}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            style={[styles.input, emailError ? styles.inputError : null]}
          />
          {emailError ? <Text style={styles.error}>{emailError}</Text> : null}

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            value={phone}
            onChangeText={t => {
              setPhone(t);
              setNote(null);
            }}
            placeholder="+91 98765 43210"
            placeholderTextColor={MUTED}
            keyboardType="phone-pad"
            style={styles.input}
          />

          {note ? <Text style={styles.note}>{note}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Save Changes" onPress={save} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingBottom: 20 },

  photoWrap: { alignItems: 'center', marginTop: 12, marginBottom: 14 },
  photoRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: { fontSize: 26, fontWeight: '800', color: WHITE },
  changePhoto: { fontSize: 11, fontWeight: '700', color: INK, marginTop: 12 },

  label: { fontSize: 9, fontWeight: '700', letterSpacing: 0.6, color: MUTED, marginTop: 18, marginBottom: 8 },
  input: {
    height: 50,
    borderRadius: 14,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 14,
    fontSize: 13,
    color: INK,
  },
  inputError: { borderColor: ERROR },
  error: { fontSize: 9, color: ERROR, marginTop: 6, marginLeft: 4 },
  note: { fontSize: 10, color: MUTED, textAlign: 'center', marginTop: 20 },

  footer: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 },
});