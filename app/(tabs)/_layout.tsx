import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../src/auth';
import { watchMyDocuments, watchMyIncidents } from '../../src/services';
import { colors } from '../../src/theme';

const icon = (name: any) => ({ color, size }: any) => <Ionicons name={name} size={size} color={color} />;

// Remembers the last status we showed for each request/report. When an official changes one,
// the resident gets an alert and a badge on the tab.
function useStatusAlerts(uid: string | undefined) {
  const [badge, setBadge] = useState({ documents: 0, reports: 0 });
  const seen = useRef<Record<string, string> | null>(null);

  useEffect(() => {
    if (!uid) return;
    const KEY = `statuses:${uid}`;
    let stop = false;
    const handle = (kind: 'documents' | 'reports', label: (r: any) => string) => (rows: any[]) => {
      if (stop || seen.current === null) return;
      const changes: string[] = [];
      rows.forEach((r) => {
        const k = `${kind}:${r.id}`;
        const before = seen.current![k];
        if (before !== undefined && before !== r.status) changes.push(`${label(r)} is now ${r.status}`);
        seen.current![k] = r.status;
      });
      AsyncStorage.setItem(KEY, JSON.stringify(seen.current)).catch(() => {});
      if (changes.length) {
        setBadge((b) => ({ ...b, [kind]: b[kind] + changes.length }));
        Alert.alert('Update from the barangay', changes.join('\n'));
      }
    };
    let unsubs: (() => void)[] = [];
    AsyncStorage.getItem(KEY).then((raw) => {
      if (stop) return;
      let initial: Record<string, string> = {};
      try { initial = raw ? JSON.parse(raw) : {}; } catch {}
      seen.current = initial;
      unsubs = [
        watchMyDocuments(uid, handle('documents', (r) => r.documentType)),
        watchMyIncidents(uid, handle('reports', (r) => `Report ${r.caseNumber}`)),
      ];
    });
    return () => { stop = true; unsubs.forEach((u) => u()); seen.current = null; };
  }, [uid]);

  return { badge, clear: (k: 'documents' | 'reports') => setBadge((b) => ({ ...b, [k]: 0 })) };
}

export default function TabsLayout() {
  const { user } = useAuth();
  const { badge, clear } = useStatusAlerts(user?.uid);
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: '#94a3b8' }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: icon('grid') }} />
      <Tabs.Screen name="documents" options={{ title: 'Documents', tabBarIcon: icon('document-text'), tabBarBadge: badge.documents || undefined }}
        listeners={{ tabPress: () => clear('documents') }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports', tabBarIcon: icon('megaphone'), tabBarBadge: badge.reports || undefined }}
        listeners={{ tabPress: () => clear('reports') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
