import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAuth } from '../../src/auth';
import { PUROKS } from '../../src/config';
import { colors } from '../../src/theme';
import { Image } from 'react-native';
import { PhotoField } from '../../src/photo';
import { Badge, Banner, Button, Card, Chips, Field, H1, Muted, Row, Screen } from '../../src/ui';

export default function Profile() {
  const { profile, logout, updateProfile } = useAuth();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: profile?.name || '', phone: profile?.phone || '', address: profile?.address || '', purok: profile?.purok || '', photo: profile?.photo || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (f.name.trim().length < 3) return setError('Enter your full name.');
    setBusy(true); setError('');
    try { await updateProfile({ ...f, name: f.name.trim() }); setEdit(false); }
    catch (e: any) { setError(e.message); }
    setBusy(false);
  };
  const confirmLogout = () => Alert.alert('Sign out', 'Sign out of your account?', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: logout }]);

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 12 }}>
        {profile?.photo ? <Image source={{ uri: profile.photo }} style={{ width: 80, height: 80, borderRadius: 40 }} /> : (
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 32, fontWeight: '800', color: colors.primary }}>{profile?.name?.charAt(0).toUpperCase()}</Text>
          </View>)}
        <H1>{profile?.name}</H1>
        <Muted>{profile?.email}</Muted>
        <View style={{ marginTop: 8 }}><Badge status={profile?.verified === false ? 'Pending' : 'Verified'} /></View>
      </View>

      {edit ? (
        <Card>
          {!!error && <Banner text={error} />}
          <PhotoField label="Profile photo" value={f.photo} onChange={(v) => setF({ ...f, photo: v })} />
          <Field label="Full name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
          <Field label="Mobile number" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />
          <Field label="Address" value={f.address} onChangeText={(v) => setF({ ...f, address: v })} />
          <Chips label="Purok" options={PUROKS} value={f.purok} onChange={(v) => setF({ ...f, purok: v })} />
          <Button title="Save changes" onPress={save} loading={busy} />
          <Button title="Cancel" variant="outline" onPress={() => setEdit(false)} />
        </Card>
      ) : (
        <Card>
          <Row label="Mobile" value={profile?.phone} />
          <Row label="Purok" value={profile?.purok} />
          <Row label="Address" value={profile?.address} />
          <Row label="Sex" value={profile?.gender} />
          <Row label="Birth date" value={profile?.birthDate} />
        </Card>
      )}
      {!edit && <Button title="Edit profile" variant="outline" icon="create-outline" onPress={() => setEdit(true)} />}
      <View style={{ height: 8 }} />
      <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={confirmLogout} />
    </Screen>
  );
}
