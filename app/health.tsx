import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/auth';
import { PickerField } from '../src/dates';
import { bookHealthAppointment, watchMyAppointments, watchMyImmunizations } from '../src/services';
import { colors } from '../src/theme';
import { Badge, Button, Card, Chips, Empty, Field, H2, Muted, Screen } from '../src/ui';

const TYPES = ['consultation', 'prenatal', 'immunization', 'dental', 'general'];
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Health() {
  const { user, profile } = useAuth();
  const [appts, setAppts] = useState<any[]>([]);
  const [imms, setImms] = useState<any[]>([]);
  const [type, setType] = useState('consultation');
  const [date, setDate] = useState(ymd(new Date(Date.now() + 86400000)));
  const [time, setTime] = useState('09:00');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const a = watchMyAppointments(user.uid, setAppts);
    const b = watchMyImmunizations(profile?.residentId, setImms);
    return () => { a(); b(); };
  }, [user, profile?.residentId]);

  const book = async () => {
    if (!user || !profile) return;
    if (date < ymd(new Date())) return Alert.alert('Choose a future date');
    setBusy(true);
    try {
      await bookHealthAppointment({ date, time, type, notes: notes.trim() }, profile as any, user.uid);
      setNotes(''); Alert.alert('Appointment requested', 'The health center will see your booking. Please arrive 10 minutes early.');
    } catch (e: any) { Alert.alert('Could not book', e?.message || 'Please try again.'); }
    setBusy(false);
  };

  return (
    <Screen edges={[]}>
      <H2>Book a health center visit</H2>
      <Chips label="Type of visit" options={TYPES} value={type} onChange={setType} />
      <PickerField label="Preferred date" mode="date" value={date} onChange={setDate} />
      <PickerField label="Preferred time" mode="time" value={time} onChange={setTime} />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline placeholder="Symptoms or reason for visit" />
      <Button title="Request appointment" icon="calendar-outline" onPress={book} loading={busy} />

      <H2 style={{ marginTop: 18 }}>My appointments</H2>
      {appts.length === 0 ? <Card><Empty icon="medkit-outline" title="No appointments yet" /></Card> : appts.map((a) => (
        <Card key={a.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', color: colors.text, textTransform: 'capitalize' }}>{a.appointmentType}</Text><Badge status={a.status} />
          </View>
          <Muted>{a.appointmentDate} · {a.appointmentTime}</Muted>
        </Card>
      ))}

      <H2 style={{ marginTop: 14 }}>My immunizations</H2>
      {imms.length === 0 ? <Card><Empty icon="shield-outline" title="No immunization records" text="Records entered by the health center appear here." /></Card> : imms.map((i) => (
        <Card key={i.id}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{i.vaccineName} · Dose {i.doseNumber}</Text>
          {!!i.nextDoseDate && <Muted>Next dose: {i.nextDoseDate}</Muted>}
          {!!i.remarks && <Muted>{i.remarks}</Muted>}
        </Card>
      ))}
    </Screen>
  );
}
