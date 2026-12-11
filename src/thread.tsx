import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { fmtDateTime, sendMessage, watchThread } from './services';
import { colors } from './theme';

// Live two-way chat with the barangay about one request or report.
export function Thread({ type, id }: { type: 'document' | 'incident'; id: string }) {
  const { user, profile } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => watchThread(id, setRows), [id]);
  const send = async () => {
    const t = text.trim();
    if (!t || !user || !profile) return;
    setBusy(true); setErr('');
    try { await sendMessage(type, id, t, profile.name, user.uid); setText(''); }
    catch (e: any) { setErr(e?.message || 'Could not send.'); }
    setBusy(false);
  };
  return (
    <View style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12 }}>
      {rows.length === 0 && <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 8 }}>No messages yet. Ask the barangay a question about this {type === 'document' ? 'request' : 'report'}.</Text>}
      {rows.map((m) => {
        const mine = m.senderRole === 'resident';
        return (
          <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%', marginBottom: 8 }}>
            <View style={{ backgroundColor: mine ? colors.primary : '#f1f5f9', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 }}>
              <Text style={{ color: mine ? '#fff' : colors.text }}>{m.text}</Text>
            </View>
            <Text style={{ fontSize: 10, color: colors.muted, marginTop: 2, alignSelf: mine ? 'flex-end' : 'flex-start' }}>{mine ? 'You' : m.senderName || 'Barangay'} · {fmtDateTime(m.createdAt)}</Text>
          </View>
        );
      })}
      {!!err && <Text style={{ color: colors.danger, fontSize: 12 }}>{err}</Text>}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <TextInput value={text} onChangeText={setText} placeholder="Write a message…" multiline
          style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, maxHeight: 100, color: colors.text }} />
        <Pressable onPress={send} disabled={busy || !text.trim()} style={{ backgroundColor: colors.primary, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', opacity: busy || !text.trim() ? 0.5 : 1 }}>
          <Ionicons name="send" size={18} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}
