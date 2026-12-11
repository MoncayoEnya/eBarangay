import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useAuth } from '../src/auth';
import { castVote, setRsvp, watchEvents, watchMyRsvps, watchPolls, watchVotes } from '../src/services';
import { colors } from '../src/theme';
import { Badge, Button, Card, Empty, H2, Muted, Screen } from '../src/ui';

export default function Community() {
  const { user, profile } = useAuth();
  const [polls, setPolls] = useState<any[]>([]);
  const [votes, setVotes] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [going, setGoing] = useState<string[]>([]);
  useEffect(() => {
    if (!user) return;
    const a = watchPolls(setPolls), b = watchVotes(setVotes), c = watchEvents(setEvents), d = watchMyRsvps(user.uid, setGoing);
    return () => { a(); b(); c(); d(); };
  }, [user]);

  const tally = useMemo(() => {
    const m: Record<string, number[]> = {};
    votes.forEach((v) => { (m[v.pollId] ||= [])[v.optionIndex] = ((m[v.pollId] || [])[v.optionIndex] || 0) + 1; });
    return m;
  }, [votes]);

  const vote = async (pollId: string, i: number) => {
    if (!user) return;
    try { await castVote(pollId, i, user.uid); } catch { Alert.alert('Could not vote', 'You may have already voted in this poll.'); }
  };
  const toggleRsvp = async (e: any) => {
    if (!user || !profile) return;
    try { await setRsvp(e.id, !going.includes(e.id), profile as any, user.uid); } catch (err: any) { Alert.alert('Could not update RSVP', err?.message || ''); }
  };

  return (
    <Screen edges={[]}>
      <H2>Polls</H2>
      {polls.length === 0 ? <Card><Empty icon="stats-chart-outline" title="No polls right now" /></Card> : polls.map((p) => {
        const mine = votes.find((v) => v.pollId === p.id && v.userId === user?.uid);
        const t = tally[p.id] || []; const total = t.reduce((a, b) => a + (b || 0), 0);
        const open = p.status === 'Active' && !mine;
        return (
          <Card key={p.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{p.question}</Text>
              {p.status !== 'Active' && <Badge status="Closed" />}
            </View>
            {p.options.map((o: string, i: number) => {
              const n = t[i] || 0; const pct = total ? Math.round((n / total) * 100) : 0;
              return open ? (
                <Pressable key={i} onPress={() => vote(p.id, i)} style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, marginTop: 8 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{o}</Text></Pressable>
              ) : (
                <View key={i} style={{ marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.text, fontWeight: mine?.optionIndex === i ? '800' : '500' }}>{o}{mine?.optionIndex === i ? '  ✓ your vote' : ''}</Text>
                    <Muted>{pct}%</Muted></View>
                  <View style={{ height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, marginTop: 4 }}><View style={{ width: `${pct}%`, height: 8, backgroundColor: colors.primary, borderRadius: 4 }} /></View>
                </View>
              );
            })}
            <Muted style={{ marginTop: 8 }}>{total} vote{total === 1 ? '' : 's'}{open ? ' · tap an option to vote (one vote per resident)' : ''}</Muted>
          </Card>
        );
      })}

      <H2 style={{ marginTop: 14 }}>Events — will you join?</H2>
      {events.length === 0 ? <Card><Empty icon="calendar-outline" title="No upcoming events" /></Card> : events.map((e) => (
        <Card key={e.id}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{e.title}</Text>
          <Muted>{[e.date, e.time, e.location].filter(Boolean).join(' · ')}</Muted>
          <View style={{ marginTop: 8 }}>
            <Button title={going.includes(e.id) ? "✓ I'm going (tap to cancel)" : "I'm going"} variant={going.includes(e.id) ? 'outline' : 'primary'} onPress={() => toggleRsvp(e)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
