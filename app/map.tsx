import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { getLandmarks, watchEvacCenters } from '../src/services';
import { colors } from '../src/theme';
import { Muted } from '../src/ui';

type Place = { key: string; name: string; kind: string; lat: number; lng: number };
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371, r = (x: number) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const KIND: Record<string, { label: string; color: string }> = {
  hall: { label: 'Barangay hall', color: '#2563eb' }, mrf: { label: 'MRF / waste', color: '#16a34a' },
  sitio: { label: 'Sitio', color: '#64748b' }, evac: { label: 'Evacuation center', color: '#dc2626' },
};

export default function MapScreen() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [centers, setCenters] = useState<any[]>([]);
  const ref = useRef<MapView>(null);

  useEffect(() => watchEvacCenters(setCenters), []);
  useEffect(() => {
    (async () => {
      const lm = await getLandmarks();
      setPlaces((p) => [...p.filter((x) => x.kind === 'evac'), ...lm.map((l, i) => ({ key: `lm${i}`, name: l.name, kind: l.type, lat: l.lat, lng: l.lng }))]);
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.granted) { const pos = await Location.getCurrentPositionAsync({}); setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude }); }
      } catch {}
    })();
  }, []);
  // Evacuation centers only have an address in the admin, so look their position up.
  useEffect(() => {
    (async () => {
      const out: Place[] = [];
      for (const c of centers) {
        if (typeof c.lat === 'number' && typeof c.lng === 'number') { out.push({ key: `ev${c.id}`, name: c.name, kind: 'evac', lat: c.lat, lng: c.lng }); continue; }
        try { const g = await Location.geocodeAsync(`${c.name}, ${c.location}`); if (g[0]) out.push({ key: `ev${c.id}`, name: c.name, kind: 'evac', lat: g[0].latitude, lng: g[0].longitude }); } catch {}
      }
      setPlaces((p) => [...p.filter((x) => x.kind !== 'evac'), ...out]);
    })();
  }, [centers]);

  const sorted = useMemo(() => (me ? [...places].sort((a, b) => km(me, a) - km(me, b)) : places), [places, me]);
  const first = me || sorted[0];
  const region = { latitude: first?.lat ?? 10.3268, longitude: first?.lng ?? 123.9068, latitudeDelta: 0.02, longitudeDelta: 0.02 };
  const go = (p: Place) => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`);

  return (
    <View style={{ flex: 1 }}>
      <MapView ref={ref} style={{ flex: 1 }} initialRegion={region} showsUserLocation>
        {places.map((p) => <Marker key={p.key} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} description={KIND[p.kind]?.label || p.kind} pinColor={KIND[p.kind]?.color || colors.primary} />)}
      </MapView>
      <View style={{ maxHeight: 220, backgroundColor: '#fff', borderTopWidth: 1, borderColor: colors.border }}>
        <Text style={{ fontWeight: '700', padding: 12, paddingBottom: 4, color: colors.text }}>Nearby places</Text>
        {sorted.length === 0 ? <Muted style={{ padding: 12 }}>No places have been pinned by the barangay yet.</Muted> : (
          <View style={{ paddingHorizontal: 12 }}>
            {sorted.slice(0, 4).map((p) => (
              <Pressable key={p.key} onPress={() => ref.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 })}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: KIND[p.kind]?.color || colors.primary }} />
                <View style={{ flex: 1 }}><Text style={{ fontWeight: '600', color: colors.text }}>{p.name}</Text>
                  <Muted>{KIND[p.kind]?.label || p.kind}{me ? ` · ${km(me, p).toFixed(1)} km` : ''}</Muted></View>
                <Pressable onPress={() => go(p)} hitSlop={8}><Ionicons name="navigate-circle" size={30} color={colors.primary} /></Pressable>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
