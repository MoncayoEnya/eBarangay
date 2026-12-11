import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/auth';
import { fmtDate, watchMyDocuments } from '../../src/services';
import { colors } from '../../src/theme';
import { Badge, Banner, Button, Card, Empty, H1, Muted, Screen } from '../../src/ui';

export default function Documents() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => (user ? watchMyDocuments(user.uid, setRows, (e) => { setErr(e.message); setRows([]); }) : undefined), [user]);

  return (
    <Screen>
      <H1>My documents</H1>
      <Muted style={{ marginBottom: 14, marginTop: 4 }}>Requests update live when the barangay processes them.</Muted>
      <Button title="New request" icon="add-circle-outline" onPress={() => router.push('/request-document')} />
      <View style={{ height: 14 }} />
      {!!err && <Banner text={err} />}
      {rows === null ? <Muted>Loading…</Muted> : rows.length === 0 ? (
        <Empty icon="document-text-outline" title="No requests yet" text="Request a clearance, certificate or cedula and track it here." />
      ) : rows.map((d) => (
        <Card key={d.id} onPress={() => router.push({ pathname: '/document/[id]', params: { id: d.id } })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 }}>{d.documentType}</Text>
            <Badge status={d.status} />
          </View>
          <Muted style={{ marginTop: 4 }}>{d.requestId} · {fmtDate(d.systemInfo?.createdAt)}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
