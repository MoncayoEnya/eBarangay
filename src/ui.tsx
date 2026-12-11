import React from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, statusStyle } from './theme';

export const Screen = ({ children, scroll = true, pad = true, edges = ['top'] as any }: any) => (
  <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? (
        <ScrollView contentContainerStyle={[pad && { padding: 16 }, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : children}
    </KeyboardAvoidingView>
  </SafeAreaView>
);

export const H1 = ({ children }: any) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children, style }: any) => <Text style={[s.h2, style]}>{children}</Text>;
export const Muted = ({ children, style }: any) => <Text style={[{ color: colors.muted, fontSize: 13 }, style]}>{children}</Text>;

export const Card = ({ children, style, onPress }: { children: any; style?: ViewStyle; onPress?: () => void }) =>
  onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>
  ) : <View style={[s.card, style]}>{children}</View>;

export const Button = ({ title, onPress, loading, disabled, variant = 'primary', icon }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger'; icon?: any;
}) => {
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerSoft : '#fff';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: variant === 'outline' ? colors.primary : 'transparent', borderWidth: variant === 'outline' ? 1.5 : 0 },
        (disabled || loading) && { opacity: 0.55 }, pressed && { opacity: 0.85 }]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} />}
          <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

export const Field = ({ label, error, hint, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) => (
  <View style={{ marginBottom: 14 }}>
    <Text style={s.label}>{label}</Text>
    <TextInput placeholderTextColor="#94a3b8" {...props}
      style={[s.input, props.multiline && { height: 110, textAlignVertical: 'top' }, !!error && { borderColor: colors.danger }]} />
    {!!hint && !error && <Text style={s.hint}>{hint}</Text>}
    {!!error && <Text style={[s.hint, { color: colors.danger }]}>{error}</Text>}
  </View>
);

export const Chips = ({ label, options, value, onChange, error }: {
  label: string; options: readonly string[]; value: string; onChange: (v: string) => void; error?: string;
}) => (
  <View style={{ marginBottom: 14 }}>
    <Text style={s.label}>{label}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} onPress={() => onChange(o)}
            style={[s.chip, on && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <Text style={{ color: on ? '#fff' : colors.text, fontSize: 13, fontWeight: on ? '700' : '500' }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
    {!!error && <Text style={[s.hint, { color: colors.danger }]}>{error}</Text>}
  </View>
);

export const Badge = ({ status }: { status: string }) => {
  const c = statusStyle(status);
  return (
    <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{status}</Text>
    </View>
  );
};

export const Empty = ({ icon, title, text }: { icon: any; title: string; text?: string }) => (
  <View style={{ alignItems: 'center', padding: 32 }}>
    <Ionicons name={icon} size={42} color="#cbd5e1" />
    <Text style={{ fontWeight: '700', color: colors.text, marginTop: 10 }}>{title}</Text>
    {!!text && <Muted style={{ textAlign: 'center', marginTop: 4 }}>{text}</Muted>}
  </View>
);

export const Row = ({ label, value }: { label: string; value?: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, gap: 16 }}>
    <Text style={{ color: colors.muted, fontSize: 13 }}>{label}</Text>
    <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>{value || '—'}</Text>
  </View>
);

export const Banner = ({ text, tone = 'danger' }: { text: string; tone?: 'danger' | 'success' | 'info' }) => {
  const m = { danger: [colors.dangerSoft, colors.danger], success: [colors.successSoft, colors.success], info: [colors.infoSoft, colors.info] }[tone];
  return <View style={{ backgroundColor: m[0], padding: 12, borderRadius: 10, marginBottom: 14 }}><Text style={{ color: m[1], fontSize: 13 }}>{text}</Text></View>;
};

export const Timeline = ({ items, upcoming = [] }: { items: { status: string; timestamp: any; notes?: string }[]; upcoming?: string[] }) => {
  const when = (t: any) => { const d = t?.toDate ? t.toDate() : t ? new Date(t) : null; return d ? d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
  const all = [...items.map((t) => ({ ...t, done: true })), ...upcoming.map((u) => ({ status: u, timestamp: null, notes: '', done: false }))];
  return (
    <View>
      {all.map((t: any, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 3, backgroundColor: !t.done ? '#fff' : i === items.length - 1 ? colors.primary : colors.success, borderWidth: t.done ? 0 : 2, borderColor: '#cbd5e1' }} />
            {i < all.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: t.done && all[i + 1].done ? colors.success : colors.border }} />}
          </View>
          <View style={{ flex: 1, paddingBottom: 16 }}>
            <Text style={{ fontWeight: '700', color: t.done ? colors.text : '#94a3b8' }}>{t.status}</Text>
            {!!when(t.timestamp) && <Text style={{ color: colors.muted, fontSize: 12 }}>{when(t.timestamp)} · Barangay staff</Text>}
            {!!t.notes && <Text style={{ color: colors.muted, fontSize: 13 }}>{t.notes}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
};

const s = StyleSheet.create({
  h1: { fontSize: 24, fontWeight: '800', color: colors.text },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 10 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  btn: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: colors.text },
  hint: { fontSize: 12, color: colors.muted, marginTop: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
});
