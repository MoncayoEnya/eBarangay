import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { Card, H1, Muted, Screen } from '../../src/ui';

const items = [
  { icon: 'warning', title: 'Emergency & SOS', sub: 'Alert the barangay, disaster alerts, evacuation centers', to: '/emergency', color: colors.danger },
  { icon: 'medkit', title: 'Health services', sub: 'Book a health center visit, view immunizations', to: '/health', color: '#0d9488' },
  { icon: 'map', title: 'Barangay map', sub: 'Hall, evacuation centers and directions', to: '/map', color: '#0284c7' },
  { icon: 'chatbubbles', title: 'Community', sub: 'Vote in polls and RSVP to events', to: '/community', color: '#ea580c' },
  { icon: 'heart', title: 'Social welfare', sub: 'Apply for aid programs (senior, PWD, 4Ps…)', to: '/welfare', color: '#7c3aed' },
] as const;

export default function Services() {
  return (
    <Screen>
      <H1>Services</H1>
      <Muted style={{ marginTop: 4, marginBottom: 14 }}>Barangay programs and help, in one place.</Muted>
      {items.map((i) => (
        <Card key={i.to} onPress={() => router.push(i.to as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ backgroundColor: i.color, width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={i.icon as any} size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: colors.text, fontSize: 16 }}>{i.title}</Text><Muted>{i.sub}</Muted></View>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </Card>
      ))}
    </Screen>
  );
}
