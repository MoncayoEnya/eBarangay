import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/auth';
import { BARANGAY } from '../src/config';
import { sendSOS, watchDisasterAlerts, watchEvacCenters } from '../src/services';
import { colors } from '../src/theme';
import { Banner, Card, Chips, Empty, H2, Muted, Screen } from '../src/ui';

const KINDS = ['Medical', 'Fire', 'Crime / Danger', 'Flood / Disaster', 'Other'];
const lvl: Record<string, string> = { critical: colors.danger, warning: colors.warn, advisory: colors.info };

export default function Emergency() {
  const { user, profile } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [centers, setCenters] = useState<any[]>([]);
  const [kind, setKind] = useState('Medical');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  useEffect(() => { const a = watchDisasterAlerts(setAlerts); const b = watchEvacCenters(setCenters); return () => { a(); b(); }; }, []);

  const confirm = () => Alert.alert('Send SOS?', `This alerts barangay officials of a ${kind} emergency with your location. For life-threatening danger also call ${BARANGAY.emergency}.`, [
    { text: 'Cancel', style: 'cancel' }, { text: 'SEND SOS', style: 'destructive', onPress: send }]);

  const send = async () => {
    if (!user || !profile) return;
    setBusy(true);
    let coords: { latitude: number; longitude: number } | null = null;
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.granted) {
        const pos = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((r) => setTimeout(() => r(null), 8000)),
        ]);
        if (pos) coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      }
    } catch {}
    try {
      const no = await sendSOS(kind, '', coords, profile as any, user.uid);
      setSent(`SOS sent (${no}). ${coords ? 'Your location was shared.' : 'Location was unavailable — officials have your home address.'} Stay safe; help is being alerted.`);
    } catch (e: any) { Alert.alert('Could not send SOS', `${e?.message || 'Please try again.'}\nCall ${BARANGAY.hotline} or ${BARANGAY.emergency} now.`); }
    setBusy(false);
  };

  return (
    <Screen edges={[]}>
      {!!sent && <Banner tone="success" text={sent} />}
      <Chips label="What kind of emergency?" options={KINDS} value={kind} onChange={setKind} />
      <Pressable onPress={confirm} disabled={busy} style={({ pressed }) => ({ backgroundColor: colors.danger, borderRadius: 100, alignSelf: 'center', width: 170, height: 170, alignItems: 'center', justifyContent: 'center', opacity: busy || pressed ? 0.7 : 1, marginVertical: 10 })}>
        <Ionicons name="warning" size={44} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 28 }}>{busy ? '…' : 'SOS'}</Text>
        <Text style={{ color: '#fff', fontSize: 12 }}>{busy ? 'Sending' : 'Tap to alert barangay'}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <Pressable onPress={() => Linking.openURL(`tel:${BARANGAY.emergency}`)} style={{ flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
          <Ionicons name="call" size={20} color={colors.danger} /><Text style={{ fontWeight: '700' }}>Call {BARANGAY.emergency}</Text></Pressable>
        <Pressable onPress={() => Linking.openURL(`tel:${BARANGAY.hotline}`)} style={{ flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, alignItems: 'center' }}>
          <Ionicons name="call-outline" size={20} color={colors.primary} /><Text style={{ fontWeight: '700' }}>Barangay hotline</Text></Pressable>
      </View>

      <H2>Active alerts</H2>
      {alerts.length === 0 ? <Card><Empty icon="shield-checkmark-outline" title="No active alerts" /></Card> : alerts.map((a) => (
        <Card key={a.id} style={{ borderLeftWidth: 4, borderLeftColor: lvl[a.level] || colors.warn }}>
          <Text style={{ color: lvl[a.level] || colors.warn, fontWeight: '800', fontSize: 11 }}>{String(a.level || 'warning').toUpperCase()}</Text>
          <Text style={{ fontWeight: '700', color: colors.text }}>{a.title}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>{a.message}</Text>
          {!!a.location && <Muted style={{ marginTop: 4 }}>📍 {a.location}</Muted>}
        </Card>
      ))}

      <H2 style={{ marginTop: 14 }}>Evacuation centers</H2>
      {centers.length === 0 ? <Card><Empty icon="home-outline" title="No evacuation centers listed" /></Card> : centers.map((c) => (
        <Card key={c.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{c.name}</Text>
            <Text style={{ color: c.status === 'Full' ? colors.danger : c.status === 'Active' ? colors.success : colors.muted, fontWeight: '700', fontSize: 12 }}>{c.status}</Text>
          </View>
          <Muted>{c.location}</Muted>
          <Muted>Capacity {c.occupancy ?? 0}/{c.capacity ?? '—'}{c.amenities ? ` · ${c.amenities}` : ''}</Muted>
          {!!c.location && <Text onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(c.name + ' ' + c.location)}`)} style={{ color: colors.primary, fontWeight: '600', marginTop: 4 }}>Open in Maps</Text>}
        </Card>
      ))}
    </Screen>
  );
}
