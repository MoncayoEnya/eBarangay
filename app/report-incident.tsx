import React, { useState } from 'react';
import { Alert, Linking, Text } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/auth';
import { BARANGAY, INCIDENT_CATEGORIES, PUROKS } from '../src/config';
import { submitIncident } from '../src/services';
import { colors } from '../src/theme';
import { PickerField } from '../src/dates';
import { EvidencePhotos } from '../src/photo';
import { Banner, Button, Chips, Field, Screen } from '../src/ui';

const pad = (n: number) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export default function ReportIncident() {
  const { user, profile } = useAuth();
  const [f, setF] = useState({ category: '', location: '', date: today(), time: nowTime(), photos: [] as string[], description: '', respondent: '', respondentPurok: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: any) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!f.category) e.category = 'Select a category';
    if (!f.location.trim()) e.location = 'Where did it happen?';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) e.date = 'Use YYYY-MM-DD';
    if (!/^\d{2}:\d{2}$/.test(f.time)) e.time = 'Use HH:MM (24-hour)';
    if (f.description.trim().length < 20) e.description = 'Please describe what happened (at least 20 characters)';
    setErrors(e);
    if (Object.keys(e).length || !user || !profile) return;
    setBusy(true); setError('');
    try {
      const caseNo = await submitIncident({
        category: f.category, location: f.location.trim(), incidentDate: f.date, incidentTime: f.time,
        description: f.description.trim(),
        complainantName: profile.name, complainantPurok: profile.purok, complainantContact: profile.phone, complainantAddress: profile.address, complainantResidentId: profile.residentId,
        respondentName: f.respondent.trim(), respondentPurok: f.respondentPurok, evidencePhotos: f.photos,
      }, user.uid);
      Alert.alert('Report filed', `Case ${caseNo} was sent to the barangay. Officials will review it and may contact you.`,
        [{ text: 'OK', onPress: () => router.replace('/reports') }]);
    } catch (err: any) {
      setError(err?.code === 'permission-denied' ? 'The barangay has not enabled mobile reports yet (permission denied).' : err.message);
      setBusy(false);
    }
  };

  return (
    <Screen edges={[]}>
      <Banner tone="info" text={`In immediate danger? Call ${BARANGAY.emergency} first. This form is for non-emergency reports.`} />
      <Text onPress={() => Linking.openURL(`tel:${BARANGAY.emergency}`)} style={{ color: colors.danger, fontWeight: '700', marginBottom: 14 }}>📞 Call {BARANGAY.emergency}</Text>
      {!!error && <Banner text={error} />}
      <Chips label="What happened?" options={INCIDENT_CATEGORIES} value={f.category} onChange={set('category')} error={errors.category} />
      <Field label="Where did it happen?" value={f.location} onChangeText={set('location')} error={errors.location} placeholder="Street, landmark or purok" />
      <PickerField label="Date of incident" mode="date" value={f.date} onChange={set('date')} maximumDate={new Date()} error={errors.date} />
      <PickerField label="Time of incident" mode="time" value={f.time} onChange={set('time')} error={errors.time} />
      <Field label="Describe the incident" value={f.description} onChangeText={set('description')} error={errors.description} multiline placeholder="Who, what, when — as many details as you can" />
      <EvidencePhotos value={f.photos} onChange={set('photos')} />
      <Field label="Person involved (optional)" value={f.respondent} onChangeText={set('respondent')} placeholder="Name, if known" autoCapitalize="words" />
      {!!f.respondent.trim() && <Chips label="Their purok (optional)" options={PUROKS} value={f.respondentPurok} onChange={set('respondentPurok')} />}
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>Filing as {profile?.name} ({profile?.purok}). Your contact number is shared with barangay officials only.</Text>
      <Button title="Submit report" onPress={submit} loading={busy} />
    </Screen>
  );
}
