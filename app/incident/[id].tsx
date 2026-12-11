import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { fmtDate, watchIncident } from '../../src/services';
import { colors } from '../../src/theme';
import { Thread } from '../../src/thread';
import { Badge, Banner, Card, Empty, H2, Muted, Row, Screen } from '../../src/ui';

export default function IncidentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [r, setR] = useState<any | undefined>(undefined);
  useEffect(() => watchIncident(String(id), setR), [id]);

  if (r === undefined) return <Screen edges={[]}><Muted>Loading…</Muted></Screen>;
  if (r === null) return <Screen edges={[]}><Empty icon="alert-circle-outline" title="Report not found" /></Screen>;

  const med = r.mediation;
  return (
    <Screen edges={[]}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 }}>{r.category}</Text>
          <Badge status={r.status} />
        </View>
        <Muted style={{ marginTop: 2 }}>{r.caseNumber}</Muted>
      </Card>
      {r.resolution?.resolved && <Banner tone="success" text={`Resolved${r.resolution.resolution ? `: ${r.resolution.resolution}` : ''}`} />}
      {med?.scheduled && <Banner tone="info" text={`Mediation scheduled${med.scheduledDate ? ` on ${fmtDate(med.scheduledDate)}` : ''}. Please attend at the barangay hall.`} />}

      <H2 style={{ marginTop: 6 }}>What you reported</H2>
      <Card>
        <Row label="Filed" value={fmtDate(r.systemInfo?.createdAt)} />
        <Row label="Date of incident" value={[r.incidentDate, r.incidentTime].filter(Boolean).join(' ')} />
        <Row label="Location" value={r.location} />
        {!!r.respondent?.name && <Row label="Person involved" value={r.respondent.name} />}
        <Text style={{ color: colors.text, marginTop: 8, lineHeight: 20 }}>{r.description}</Text>
      </Card>
      <H2 style={{ marginTop: 14 }}>Messages</H2>
      <Thread type="incident" id={r.id} />
    </Screen>
  );
}
