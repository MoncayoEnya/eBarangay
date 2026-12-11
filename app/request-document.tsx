import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/auth';
import { DOCUMENT_TYPES, PAYMENT_ACCOUNTS, PAYMENT_METHODS, RELATIONSHIPS } from '../src/config';
import { submitDocumentRequest } from '../src/services';
import { colors } from '../src/theme';
import { Banner, Button, Card, Chips, Field, H2, Muted, Screen } from '../src/ui';

export default function RequestDocument() {
  const { user, profile } = useAuth();
  const [typeKey, setTypeKey] = useState('');
  const [purpose, setPurpose] = useState('');
  const [details, setDetails] = useState('');
  const [method, setMethod] = useState<string>('Cash');
  const [ref, setRef] = useState('');
  const [forWho, setForWho] = useState('Myself');
  const [forName, setForName] = useState('');
  const [forRel, setForRel] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const type = DOCUMENT_TYPES.find((t) => t.key === typeKey);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!type) e.type = 'Choose a document';
    if (purpose.trim().length < 3) e.purpose = 'Tell us what it is for (e.g. employment)';
    if (type && type.fee > 0 && method !== 'Cash' && ref.trim().length < 4) e.ref = 'Enter your payment reference number';
    if (forWho === 'Family member') {
      if (forName.trim().length < 3) e.forName = 'Enter their full name';
      if (!forRel) e.forRel = 'Select relationship';
    }
    setErrors(e);
    if (Object.keys(e).length || !type || !user || !profile) return;
    setBusy(true); setError('');
    try {
      const id = await submitDocumentRequest({
        documentTypeKey: type.key, purpose: purpose.trim(), additionalDetails: details.trim(),
        paymentMethod: method, paymentReference: ref.trim(),
        name: profile.name, address: profile.address, contactNumber: profile.phone, email: profile.email, gender: profile.gender, residentId: profile.residentId,
        forName: forWho === 'Family member' ? forName.trim() : undefined, forRelationship: forWho === 'Family member' ? forRel : undefined,
      }, user.uid);
      Alert.alert('Request sent', `Your request ${id} was submitted. You can track it under Documents.`,
        [{ text: 'OK', onPress: () => router.replace('/documents') }]);
    } catch (err: any) {
      setError(err?.code === 'permission-denied' ? 'The barangay has not enabled mobile requests yet (permission denied).' : err.message);
      setBusy(false);
    }
  };

  return (
    <Screen edges={[]}>
      {!!error && <Banner text={error} />}
      <H2>1. Choose a document</H2>
      {!!errors.type && <Text style={{ color: colors.danger, marginBottom: 6 }}>{errors.type}</Text>}
      {DOCUMENT_TYPES.map((t) => {
        const on = t.key === typeKey;
        return (
          <Pressable key={t.key} onPress={() => setTypeKey(t.key)}
            style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: on ? colors.primary : colors.border, flexDirection: 'row', gap: 12 }}>
            <Ionicons name={t.icon as any} size={26} color={on ? colors.primary : '#94a3b8'} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{t.name}</Text>
              <Muted>{t.description}</Muted>
              <Muted style={{ marginTop: 4 }}>{t.fee === 0 ? 'Free' : `₱${t.fee}`} · {t.processingTime}</Muted>
            </View>
            {on && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
          </Pressable>
        );
      })}

      {type && (
        <>
          <Card style={{ backgroundColor: colors.primarySoft, borderColor: '#bfdbfe' }}>
            <Text style={{ fontWeight: '700', color: colors.primaryDark, marginBottom: 4 }}>Bring when you pick it up</Text>
            {type.requirements.map((r) => <Text key={r} style={{ color: colors.primaryDark }}>• {r}</Text>)}
          </Card>

          <H2 style={{ marginTop: 8 }}>2. Details</H2>
          <Field label="Purpose" value={purpose} onChangeText={setPurpose} error={errors.purpose} placeholder="e.g. Employment, scholarship, travel" />
          <Field label="Additional details (optional)" value={details} onChangeText={setDetails} multiline placeholder="Anything the barangay should know" />
          <Chips label="Who is this for?" options={['Myself', 'Family member']} value={forWho} onChange={setForWho} />
          {forWho === 'Family member' && (
            <>
              <Field label="Their full name" value={forName} onChangeText={setForName} error={errors.forName} autoCapitalize="words" />
              <Chips label="Relationship" options={RELATIONSHIPS} value={forRel} onChange={setForRel} error={errors.forRel} />
              <Banner tone="info" text="Bring a valid ID for yourself and proof of relationship when you pick it up." />
            </>
          )}
          <Card>
            <Muted>Requesting as</Muted>
            <Text style={{ fontWeight: '700', color: colors.text }}>{profile?.name}</Text>
            <Muted>{profile?.address} · {profile?.phone}</Muted>
          </Card>

          <H2 style={{ marginTop: 8 }}>3. Payment</H2>
          {type.fee === 0 ? <Banner tone="success" text="This document is free of charge." /> : (
            <>
              <Muted style={{ marginBottom: 8 }}>Fee: ₱{type.fee}</Muted>
              <Chips label="Pay by" options={[...PAYMENT_METHODS]} value={method} onChange={setMethod} />
              {method === 'Cash'
                ? <Banner tone="info" text="Pay in cash at the barangay hall when you pick up your document." />
                : <>
                    {!!PAYMENT_ACCOUNTS[method]?.number && (
                      <Banner tone="info" text={`Send ₱${type.fee} to ${method} ${PAYMENT_ACCOUNTS[method].number} (${PAYMENT_ACCOUNTS[method].name}).`} />
                    )}
                    <Field label={`${method} reference number`} value={ref} onChangeText={setRef} error={errors.ref} autoCapitalize="characters" hint="Enter the reference number from your payment receipt." />
                  </>}
            </>
          )}
          <Button title="Submit request" onPress={submit} loading={busy} />
        </>
      )}
    </Screen>
  );
}
