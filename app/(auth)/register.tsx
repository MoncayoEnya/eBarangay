import React, { useState } from 'react';
import { View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../src/auth';
import { PUROKS } from '../../src/config';
import { PickerField } from '../../src/dates';
import { PhotoField } from '../../src/photo';
import { Banner, Button, Chips, Field, H1, Muted, Screen } from '../../src/ui';
import { colors } from '../../src/theme';

const GENDERS = ['Male', 'Female'];

export default function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ firstName: '', middleName: '', lastName: '', email: '', phone: '', purok: '', address: '', gender: '', birthDate: '', password: '', confirm: '', photo: '', idPhoto: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.firstName.trim()) e.firstName = 'Enter your first name';
    if (!f.lastName.trim()) e.lastName = 'Enter your last name';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email';
    if (!/^(09|\+639)\d{9}$/.test(f.phone.replace(/\s|-/g, ''))) e.phone = 'Use a PH mobile number, e.g. 09171234567';
    if (!f.purok) e.purok = 'Select your purok';
    if (f.address.trim().length < 5) e.address = 'Enter your street / house number';
    if (!f.gender) e.gender = 'Select one';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.birthDate) || isNaN(Date.parse(f.birthDate))) e.birthDate = 'Choose your birth date';
    if (f.password.length < 6) e.password = 'At least 6 characters';
    if (f.password !== f.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setError(''); setBusy(true);
    try {
      await register({
        name: [f.firstName, f.middleName, f.lastName].map((x) => x.trim()).filter(Boolean).join(' '),
        firstName: f.firstName, middleName: f.middleName, lastName: f.lastName, email: f.email, phone: f.phone, purok: f.purok, gender: f.gender,
        birthDate: f.birthDate, password: f.password, photo: f.photo, validIdPhoto: f.idPhoto,
        address: `${f.address.trim()}, ${f.purok}`,
      });
    } catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <Screen>
      <H1>Create account</H1>
      <Muted style={{ marginBottom: 16, marginTop: 4 }}>Register as a resident to request documents and file reports.</Muted>
      {!!error && <Banner text={error} />}
      <PhotoField label="Profile photo" value={f.photo} onChange={set('photo')} hint="Take a selfie or choose a photo" />
      <Field label="First name" value={f.firstName} onChangeText={set('firstName')} error={errors.firstName} autoCapitalize="words" />
      <Field label="Middle name (optional)" value={f.middleName} onChangeText={set('middleName')} autoCapitalize="words" />
      <Field label="Last name" value={f.lastName} onChangeText={set('lastName')} error={errors.lastName} autoCapitalize="words" />
      <Field label="Email" value={f.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Mobile number" value={f.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" placeholder="09171234567" />
      <Chips label="Purok" options={PUROKS} value={f.purok} onChange={set('purok')} error={errors.purok} />
      <Field label="House no. / Street" value={f.address} onChangeText={set('address')} error={errors.address} placeholder="123 Mabini St." />
      <Chips label="Sex" options={GENDERS} value={f.gender} onChange={set('gender')} error={errors.gender} />
      <PickerField label="Birth date" mode="date" value={f.birthDate} onChange={set('birthDate')} maximumDate={new Date()} error={errors.birthDate} />
      <PhotoField label="Valid ID photo (optional)" value={f.idPhoto} round={false} onChange={set('idPhoto')} hint="Helps the barangay verify you faster" />
      <Field label="Password" value={f.password} onChangeText={set('password')} error={errors.password} secureTextEntry />
      <Field label="Confirm password" value={f.confirm} onChangeText={set('confirm')} error={errors.confirm} secureTextEntry />
      <Button title="Create account" onPress={submit} loading={busy} />
      <View style={{ marginTop: 20, alignItems: 'center' }}>
        <Link href="/login" style={{ color: colors.primary, fontWeight: '700' }}>I already have an account</Link>
      </View>
    </Screen>
  );
}
