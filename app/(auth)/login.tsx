import React, { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../src/auth';
import { BARANGAY } from '../../src/config';
import { colors } from '../../src/theme';
import { Banner, Button, Field, Muted, Screen } from '../../src/ui';

export default function Login() {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) return setError('Enter your email and password.');
    setError(''); setBusy(true);
    try { await login(email, password); } catch (e: any) { setError(e.message); setBusy(false); }
  };
  const forgot = async () => {
    if (!email.trim()) return setError('Type your email above first, then tap “Forgot password”.');
    try { await resetPassword(email); Alert.alert('Check your email', 'We sent you a password reset link.'); }
    catch (e: any) { setError(e.message); }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <Image source={require('../../assets/barangay_logo.jpg')} style={{ width: 96, height: 96, borderRadius: 48, marginBottom: 12 }} />
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{BARANGAY.name}</Text>
        <Muted>Resident Portal</Muted>
      </View>
      {!!error && <Banner text={error} />}
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Your password" />
      <Button title="Sign in" onPress={submit} loading={busy} />
      <Text onPress={forgot} style={{ color: colors.primary, textAlign: 'center', marginTop: 14, fontWeight: '600' }}>Forgot password?</Text>
      <View style={{ marginTop: 28, alignItems: 'center' }}>
        <Muted>New to the barangay app?</Muted>
        <Link href="/register" style={{ color: colors.primary, fontWeight: '700', marginTop: 4, fontSize: 15 }}>Create a resident account</Link>
      </View>
    </Screen>
  );
}
