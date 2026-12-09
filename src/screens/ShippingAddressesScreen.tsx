import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import ProfileTopBar from '../components/ProfileTopBar';
import PrimaryButton from '../components/PrimaryButton';
import { ApiError } from '../api/client';
import {
  Address,
  AddressInput,
  addAddress,
  deleteAddress,
  fetchAddresses,
  updateAddress,
} from '../api/addressApi';

import { GOLD, INK, WHITE, MUTED, LINE } from '../theme/colors';

const BG = '#FFFFFF';
type Form = AddressInput;
type Errors = Partial<Record<keyof Form, string>>;

const emptyForm = (firstName: string, lastName: string, isDefault: boolean): Form => ({
  firstName,
  lastName,
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  isDefault,
});

const validate = (f: Form): Errors => {
  const e: Errors = {};
  if (f.firstName.trim().length < 1) e.firstName = 'Enter the first name.';
  if (f.lastName.trim().length < 1) e.lastName = 'Enter the last name.';
  if (!/^\d{10}$/.test(f.phone.replace(/\D/g, '').slice(-10))) e.phone = 'Enter a 10-digit mobile number.';
  if (f.line1.trim().length < 3) e.line1 = 'Enter the house / street address.';
  if (f.city.trim().length < 2) e.city = 'Enter the city.';
  if (f.state.trim().length < 2) e.state = 'Enter the state.';
  if (!/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Enter a 6-digit PIN code.';
  return e;
};

export default function ShippingAddressesScreen() {
  const { user, accessToken } = useAuth();

  const [list, setList] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState<Form>(emptyForm('', '', true));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    try {
      setList(await fetchAddresses(accessToken));
      setLoadError('');
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : 'Could not load your addresses.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  const openAdd = () => {
    const [first = '', ...rest] = (user?.name?.trim() || '').split(/\s+/);
    setEditing(null);
    setForm(emptyForm(first, rest.join(' '), list.length === 0));
    setErrors({});
    setNotice('');
    setOpen(true);
  };

  const openEdit = (a: Address) => {
    setEditing(a);
    setForm({
      firstName: a.firstName,
      lastName: a.lastName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: a.isDefault,
    });
    setErrors({});
    setNotice('');
    setOpen(true);
  };

  // The server answers with the new list when it can; otherwise reload it.
  const applyResult = async (rows: Address[] | null) => {
    if (rows) {
      setList(rows);
    } else {
      await load();
    }
  };

  const submit = async () => {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length > 0 || !accessToken) {
      return;
    }
    setSaving(true);
    setNotice('');
    try {
      const clean: AddressInput = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.replace(/\D/g, '').slice(-10),
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        isDefault: list.length === 0 ? true : form.isDefault,
      };
      const rows = editing
        ? await updateAddress(editing, clean, accessToken)
        : await addAddress(clean, accessToken);
      await applyResult(rows);

      // Only one address may be the default. If the server left the old default switched
      // on, switch it off here, then show the fresh list.
      if (clean.isDefault && list.length > 0) {
        const fresh = await fetchAddresses(accessToken);
        const newest = editing ? fresh.find(x => x.id === editing.id || x.altId === editing.id) : fresh[fresh.length - 1];
        const stale = fresh.filter(x => x.isDefault && x !== newest && x.id !== newest?.id);
        if (newest && stale.length > 0) {
          for (const old of stale) {
            const { id: _id, altId: _alt, ...fields } = old;
            await updateAddress(old, { ...fields, isDefault: false }, accessToken);
          }
          setList(await fetchAddresses(accessToken));
        } else {
          setList(fresh);
        }
      }
      setOpen(false);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Could not save the address. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!editing || !accessToken) {
      return;
    }
    const target = editing;
    Alert.alert('Delete address', 'Do you want to delete this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await applyResult(await deleteAddress(target, accessToken));
            setOpen(false);
          } catch (err) {
            setNotice(err instanceof ApiError ? err.message : 'Could not delete the address.');
          }
        },
      },
    ]);
  };

  const field = (
    key: keyof Form,
    label: string,
    opts: { keyboard?: 'default' | 'number-pad' | 'phone-pad'; maxLength?: number; optional?: boolean } = {},
  ) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>
        {label}
        {opts.optional ? ' (optional)' : ''}
      </Text>
      <TextInput
        value={String(form[key])}
        onChangeText={t => set(key, t as never)}
        style={[styles.input, errors[key] ? styles.inputError : null]}
        keyboardType={opts.keyboard || 'default'}
        maxLength={opts.maxLength}
        placeholderTextColor={MUTED}
        autoCapitalize={opts.keyboard ? 'none' : 'words'}
      />
      {errors[key] ? <Text style={styles.error}>{errors[key]}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Shipping Addresses" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {loading ? <Text style={styles.empty}>Loading your addresses…</Text> : null}
        {loadError ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.empty}>{loadError} Tap to retry.</Text>
          </Pressable>
        ) : null}
        {!loading && !loadError && list.length === 0 ? (
          <Text style={styles.empty}>You have not added any address yet.</Text>
        ) : null}

        {list.map(a => (
          <View key={a.id} style={styles.card}>
            <View style={styles.head}>
              <View style={styles.titleRow}>
                <Text style={styles.label}>
                  {a.firstName} {a.lastName}
                </Text>
                {a.isDefault ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Default</Text>
                  </View>
                ) : null}
              </View>
              <Pressable onPress={() => openEdit(a)} hitSlop={8}>
                <Text style={styles.edit}>Edit</Text>
              </Pressable>
            </View>
            <Text style={styles.line}>{a.line1}</Text>
            {a.line2 ? <Text style={styles.line}>{a.line2}</Text> : null}
            <Text style={styles.line}>
              {a.city}, {a.state} {a.pincode}, India
            </Text>
            <Text style={styles.line}>Phone: {a.phone}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label="+ Add New Address" onPress={openAdd} />
      </View>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{editing ? 'Edit Address' : 'Add New Address'}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sheetBody}>
              {field('firstName', 'First name')}
              {field('lastName', 'Last name')}
              {field('phone', 'Mobile number', { keyboard: 'phone-pad', maxLength: 13 })}
              {field('line1', 'House no., building, street')}
              {field('line2', 'Area, landmark', { optional: true })}
              {field('city', 'City')}
              {field('state', 'State')}
              {field('pincode', 'PIN code', { keyboard: 'number-pad', maxLength: 6 })}

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Make this my default address</Text>
                <Switch
                  value={form.isDefault}
                  onValueChange={v => set('isDefault', v)}
                  disabled={list.length === 0 || (!!editing && form.isDefault)}
                  trackColor={{ true: GOLD, false: LINE }}
                  thumbColor={WHITE}
                />
              </View>

              {notice ? <Text style={styles.error}>{notice}</Text> : null}

              <Pressable
                disabled={saving}
                onPress={submit}
                style={({ pressed }) => [styles.saveBtn, (pressed || saving) && styles.pressed]}>
                <Text style={styles.saveText}>
                  {saving ? 'SAVING…' : editing ? 'SAVE CHANGES' : 'SAVE ADDRESS'}
                </Text>
              </Pressable>

              {editing ? (
                <Pressable onPress={remove} hitSlop={8} style={styles.deleteBtn}>
                  <Text style={styles.deleteText}>Delete this address</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 20 },
  empty: { fontSize: 12, color: MUTED, textAlign: 'center', marginTop: 40 },

  card: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 16,
    marginBottom: 12,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 15, fontWeight: '800', color: INK },
  badge: { backgroundColor: INK, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8, marginLeft: 8 },
  badgeText: { fontSize: 8, fontWeight: '800', color: WHITE },
  edit: { fontSize: 11, color: MUTED },
  line: { fontSize: 11, lineHeight: 18, color: MUTED, marginTop: 6 },

  footer: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '92%',
    backgroundColor: BG,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 16,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: INK },
  close: { fontSize: 16, color: MUTED },
  sheetBody: { paddingHorizontal: 18, paddingBottom: 28 },

  fieldWrap: { marginTop: 12 },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: MUTED },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 6,
    fontSize: 13,
    color: INK,
    backgroundColor: WHITE,
  },
  inputError: { borderColor: '#B3261E' },
  error: { fontSize: 10, color: '#B3261E', marginTop: 4 },

  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  switchLabel: { fontSize: 12, fontWeight: '600', color: INK, flex: 1, paddingRight: 10 },

  saveBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  saveText: { color: WHITE, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  deleteBtn: { alignItems: 'center', marginTop: 16 },
  deleteText: { fontSize: 11, fontWeight: '700', color: '#B3261E' },
});