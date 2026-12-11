import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { PICKUP } from './config';
import { bookPickup, cancelPickup, slotDates, slotTimes, watchMyPickup, watchSlotsOnDate } from './services';
import { colors } from './theme';
import { Button, Card, Muted } from './ui';

const label = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });

// Reserve a pickup time and queue number for an approved document, and see how many people are ahead.
export function PickupPlanner({ docu, uid }: { docu: any; uid: string }) {
  const [mine, setMine] = useState<any | null | undefined>(undefined);
  const [date, setDate] = useState(slotDates()[0]);
  const [time, setTime] = useState('');
  const [day, setDay] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => watchMyPickup(docu.id, uid, setMine), [docu.id, uid]);
  useEffect(() => watchSlotsOnDate(mine?.date || date, setDay), [date, mine?.date]);

  if (mine === undefined) return null;

  if (mine) {
    const ahead = day.filter((s) => s.id !== mine.id && (s.time < mine.time || (s.time === mine.time && s.queueNumber < mine.queueNumber))).length;
    return (
      <Card style={{ backgroundColor: colors.successSoft, borderColor: '#bbf7d0' }}>
        <Text style={{ fontWeight: '800', color: colors.success }}>Pickup reserved</Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 4 }}>{label(mine.date)} · {mine.time}</Text>
        <Text style={{ color: colors.text, marginTop: 4 }}>Queue number <Text style={{ fontWeight: '800' }}>#{mine.queueNumber}</Text></Text>
        <Text style={{ color: colors.text }}>{mine.status === 'Served' ? 'Served — thank you!' : ahead === 0 ? 'You are next in line.' : `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you for this day.`}</Text>
        {mine.status === 'Booked' && <View style={{ marginTop: 8 }}><Button title="Cancel reservation" variant="danger" onPress={() => cancelPickup(mine.id).catch((e) => Alert.alert('Could not cancel', e.message))} /></View>}
      </Card>
    );
  }

  const countAt = (t: string) => day.filter((s) => s.time === t).length;
  const now = new Date(); const today = slotDates()[0];
  const book = async () => {
    if (!time) return Alert.alert('Choose a time first');
    setBusy(true);
    try { await bookPickup(docu, date, time, uid); } catch (e: any) { Alert.alert('Could not reserve', e?.message || 'Please try again.'); }
    setBusy(false);
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 2 }}>Reserve your pickup time</Text>
      <Muted style={{ marginBottom: 8 }}>Skip the long line: pick a day and time, and you get a queue number.</Muted>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
        {slotDates().map((d) => (
          <Pressable key={d} onPress={() => { setDate(d); setTime(''); }} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, marginRight: 8, borderColor: d === date ? colors.primary : colors.border, backgroundColor: d === date ? colors.primary : '#fff' }}>
            <Text style={{ color: d === date ? '#fff' : colors.text, fontWeight: '600', fontSize: 13 }}>{label(d)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        {slotTimes().map((t) => {
          const past = date === today && (Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) <= now.getHours() * 60 + now.getMinutes());
          const full = countAt(t) >= PICKUP.capacity; const off = past || full; const on = t === time;
          return (
            <Pressable key={t} disabled={off} onPress={() => setTime(t)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : off ? '#f1f5f9' : '#fff', opacity: off ? 0.5 : 1 }}>
              <Text style={{ color: on ? '#fff' : colors.text, fontWeight: '600', fontSize: 13 }}>{t}</Text>
              <Text style={{ color: on ? '#dbeafe' : colors.muted, fontSize: 10 }}>{full ? 'Full' : `${PICKUP.capacity - countAt(t)} left`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Button title="Reserve this time" onPress={book} loading={busy} />
    </Card>
  );
}
