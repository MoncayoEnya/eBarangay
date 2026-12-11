import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/auth';
import { BARANGAY } from '../../src/config';
import { acknowledge, fmtDate, watchAnnouncements, watchEvents, watchMyAcks, watchMyDocuments } from '../../src/services';
import { colors } from '../../src/theme';
import { Banner, Badge, Card, Empty, H2, Muted, Screen } from '../../src/ui';

const tone: Record<string, string> = { URGENT: colors.danger, IMPORTANT: colors.warn, INFO: colors.info, GENERAL: colors.primary };

function Action({ icon, label, onPress, bg }: any) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, backgroundColor: bg, borderRadius: 14, padding: 14 }}>
      <Ionicons name={icon} size={26} color="#fff" />
      <Text style={{ color: '#fff', fontWeight: '700', marginTop: 8 }}>{label}</Text>
    </Pressable>
  );
}

export default function Home() {
  const { profile, user } = useAuth();
  const [news, setNews] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [acks, setAcks] = useState<string[]>([]);

  useEffect(() => {
    const a = watchAnnouncements(setNews);
    const b = watchEvents(setEvents);
    const c = user ? watchMyDocuments(user.uid, setDocs) : () => {};
    const d = user ? watchMyAcks(user.uid, setAcks) : () => {};
    return () => { a(); b(); c(); d(); };
  }, [user]);

  const active = docs.filter((d) => ['Pending', 'Processing', 'Approved'].includes(d.status)).length;

  return (
    <Screen>
      <Muted>Magandang araw,</Muted>
      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 14 }}>{profile?.name?.split(' ')[0] || 'Resident'} 👋</Text>

      {profile?.verified === false && (
        <Banner tone="info" text="Your account is awaiting verification by barangay officials. You can already send requests — please bring a valid ID when you pick up documents." />
      )}
      {news.filter((n) => (n.type || '').toUpperCase() === 'URGENT').slice(0, 2).map((n) => (
        <View key={n.id} style={{ backgroundColor: colors.dangerSoft, borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: colors.danger }}>
          <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>⚠ URGENT NOTICE</Text>
          <Text style={{ fontWeight: '700', color: colors.text, marginTop: 2 }}>{n.title}</Text>
          <Text style={{ color: colors.text, marginTop: 2 }}>{n.description}</Text>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        <Action icon="document-text" label="Request a document" bg={colors.primary} onPress={() => router.push('/request-document')} />
        <Action icon="megaphone" label="Report an incident" bg="#ea580c" onPress={() => router.push('/report-incident')} />
      </View>
      <Card onPress={() => router.push('/emergency')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.dangerSoft, borderColor: '#fecaca' }}>
        <Ionicons name="warning" size={24} color={colors.danger} />
        <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.danger }}>Emergency / SOS</Text><Muted>Tap to alert the barangay with your location</Muted></View>
        <Ionicons name="chevron-forward" size={18} color={colors.danger} />
      </Card>
      <Card onPress={() => router.push('/documents')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="time-outline" size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{active} active request{active === 1 ? '' : 's'}</Text>
          <Muted>Tap to track your document requests</Muted>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
      </Card>
      <Card onPress={() => Linking.openURL(`tel:${BARANGAY.hotline}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="call-outline" size={22} color={colors.danger} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Barangay hotline</Text>
          <Muted>For emergencies also call {BARANGAY.emergency}</Muted>
        </View>
      </Card>

      <H2 style={{ marginTop: 14 }}>Announcements</H2>
      {news.length === 0 ? <Card><Empty icon="newspaper-outline" title="No announcements yet" /></Card> :
        news.slice(0, 8).map((n) => {
          const t = (n.type || 'GENERAL').toUpperCase();
          const isOpen = open === n.id;
          return (
            <Card key={n.id} onPress={() => setOpen(isOpen ? null : n.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ color: tone[t] || colors.primary, fontWeight: '800', fontSize: 11 }}>{t}</Text>
                <Muted>{fmtDate(n.systemInfo?.createdAt)}</Muted>
              </View>
              <Text style={{ fontWeight: '700', color: colors.text, fontSize: 15 }}>{n.title}</Text>
              <Text numberOfLines={isOpen ? undefined : 2} style={{ color: colors.muted, marginTop: 4 }}>{n.description}</Text>
              {user && (acks.includes(n.id)
                ? <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12, marginTop: 8 }}>✓ You acknowledged this</Text>
                : <Text onPress={() => acknowledge({ id: n.id, title: n.title }, user.uid).catch(() => {})} style={{ color: colors.primary, fontWeight: '700', fontSize: 13, marginTop: 8 }}>Got it ✓</Text>)}
            </Card>
          );
        })}

      <H2 style={{ marginTop: 14 }}>Upcoming events</H2>
      {events.length === 0 ? <Card><Empty icon="calendar-outline" title="No upcoming events" /></Card> :
        events.slice(0, 6).map((e) => (
          <Card key={e.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ backgroundColor: colors.primarySoft, borderRadius: 10, padding: 10, alignItems: 'center', minWidth: 56 }}>
              <Text style={{ color: colors.primary, fontWeight: '800' }}>{e.date?.slice(8, 10)}</Text>
              <Text style={{ color: colors.primary, fontSize: 11 }}>{e.date ? new Date(e.date).toLocaleString('en', { month: 'short' }) : ''}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{e.title}</Text>
              <Muted>{[e.time, e.location].filter(Boolean).join(' · ')}</Muted>
            </View>
            {e.status === 'Ongoing' && <Badge status="Ongoing" />}
          </Card>
        ))}
    </Screen>
  );
}
