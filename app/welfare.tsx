import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAuth } from '../src/auth';
import { applyForProgram, watchMyApplications, watchPrograms } from '../src/services';
import { colors } from '../src/theme';
import { Badge, Button, Card, Empty, Field, H2, Muted, Screen } from '../src/ui';

export default function Welfare() {
  const { user, profile } = useAuth();
  const [programs, setPrograms] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const a = watchPrograms(setPrograms); const b = watchMyApplications(user.uid, setApps);
    return () => { a(); b(); };
  }, [user]);

  const applied = (pid: string) => apps.find((a) => a.programId === pid && a.eligibilityStatus !== 'Denied');
  const apply = async (p: any) => {
    if (!user || !profile) return;
    if (reason.trim().length < 5) return Alert.alert('Please tell us why you are applying', 'A short reason helps officials review your application.');
    setBusy(true);
    try { await applyForProgram(p, profile as any, user.uid, reason.trim()); setOpen(null); setReason(''); Alert.alert('Application sent', 'The social welfare office will review it. Bring valid ID and supporting documents.'); }
    catch (e: any) { Alert.alert('Could not apply', e?.message || 'Please try again.'); }
    setBusy(false);
  };

  return (
    <Screen edges={[]}>
      <H2>Available programs</H2>
      {programs.length === 0 ? <Card><Empty icon="heart-outline" title="No open programs right now" /></Card> : programs.map((p) => {
        const a = applied(p.programId); const isOpen = open === p.id;
        return (
          <Card key={p.id}>
            <Text style={{ fontWeight: '700', color: colors.text, fontSize: 15 }}>{p.name}</Text>
            <Muted style={{ textTransform: 'capitalize' }}>{String(p.category || '').replace(/_/g, ' ')} · {p.aidType}{p.amountPerBeneficiary ? ` · ₱${p.amountPerBeneficiary}` : ''}</Muted>
            <Text style={{ color: colors.text, marginTop: 6 }}>{p.description}</Text>
            {!!p.eligibilityCriteria?.length && <Muted style={{ marginTop: 6 }}>Requirements: {p.eligibilityCriteria.join(', ')}</Muted>}
            <View style={{ marginTop: 10 }}>
              {a ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Muted>Your application:</Muted><Badge status={a.eligibilityStatus} /></View>
                : isOpen ? (<>
                  <Field label="Why are you applying?" value={reason} onChangeText={setReason} multiline />
                  <Button title="Submit application" onPress={() => apply(p)} loading={busy} />
                  <Button title="Cancel" variant="outline" onPress={() => setOpen(null)} />
                </>) : <Button title="Apply" icon="hand-right-outline" onPress={() => { setOpen(p.id); setReason(''); }} />}
            </View>
          </Card>
        );
      })}
      <H2 style={{ marginTop: 14 }}>My applications</H2>
      {apps.length === 0 ? <Card><Empty icon="document-outline" title="No applications yet" /></Card> : apps.map((a) => (
        <Card key={a.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 }}>{a.programName || a.programId}</Text><Badge status={a.eligibilityStatus} /></View></Card>
      ))}
    </Screen>
  );
}
