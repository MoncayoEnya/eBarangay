import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/auth';
import { fmtDate, watchMyIncidents } from '../../src/services';
import { colors } from '../../src/theme';
import { Badge, Banner, Button, Card, Empty, H1, Muted, Screen } from '../../src/ui';

export default function Reports() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => (user ? watchMyIncidents(user.uid, setRows, (e) => { setErr(e.message); setRows([]); }) : undefined), [user]);

  return (
    <Screen>
      <H1>My reports</H1>
      <Muted style={{ marginBottom: 14, marginTop: 4 }}>Incidents and complaints you filed with the barangay.</Muted>
      <Button title="Report an incident" icon="megaphone-outline" onPress={() => router.push('/report-incident')} />
      <View style={{ height: 14 }} />
      {!!err && <Banner text={err} />}
      {rows === null ? <Muted>Loading…</Muted> : rows.length === 0 ? (
        <Empty icon="shield-outline" title="No reports filed" text="Your filed reports and their status will appear here." />
      ) : rows.map((r) => (
        <Card key={r.id} onPress={() => router.push({ pathname: '/incident/[id]', params: { id: r.id } })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 }}>{r.category}</Text>
            <Badge status={r.status} />
          </View>
          <Muted style={{ marginTop: 4 }}>{r.caseNumber} · {fmtDate(r.systemInfo?.createdAt)}</Muted>
          <Text numberOfLines={2} style={{ color: colors.muted, marginTop: 6 }}>{r.description}</Text>
        </Card>
      ))}
    </Screen>
  );
}
