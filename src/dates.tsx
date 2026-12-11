import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toHM = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parseYMD = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(2000, 0, 1));
const parseHM = (s: string) => { const d = new Date(); if (/^\d{2}:\d{2}$/.test(s)) d.setHours(+s.slice(0, 2), +s.slice(3), 0, 0); return d; };
const pretty = (mode: 'date' | 'time', v: string) => {
  if (!v) return 'Tap to choose';
  const d = mode === 'date' ? parseYMD(v) : parseHM(v);
  return mode === 'date'
    ? d.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
};

// value is "YYYY-MM-DD" (date) or "HH:MM" (time) so it matches what the admin app stores.
export function PickerField({ label, mode, value, onChange, maximumDate, error }: {
  label: string; mode: 'date' | 'time'; value: string; onChange: (v: string) => void; maximumDate?: Date; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = mode === 'date' ? parseYMD(value) : parseHM(value);
  const apply = (d?: Date) => { if (d) onChange(mode === 'date' ? toYMD(d) : toHM(d)); };
  const show = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: current, mode, maximumDate, is24Hour: false, onChange: (_e, d) => apply(d) });
    } else setOpen((o) => !o);
  };
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 }}>{label}</Text>
      <Pressable onPress={show} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: error ? colors.danger : colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 }}>
        <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={18} color={colors.primary} />
        <Text style={{ fontSize: 15, color: value ? colors.text : '#94a3b8' }}>{pretty(mode, value)}</Text>
      </Pressable>
      {Platform.OS === 'ios' && open && (
        <DateTimePicker value={current} mode={mode} display="spinner" maximumDate={maximumDate} onChange={(_e, d) => apply(d)} />
      )}
      {!!error && <Text style={{ fontSize: 12, color: colors.danger, marginTop: 4 }}>{error}</Text>}
    </View>
  );
}
