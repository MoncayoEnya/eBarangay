import React, { useEffect, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../src/auth';
import { DOCUMENT_TYPES } from '../../src/config';
import { cancelMyDocument, fmtDate, watchDocument } from '../../src/services';
import { colors } from '../../src/theme';
import { PickupPlanner } from '../../src/pickup';
import { Thread } from '../../src/thread';
import { Badge, Banner, Button, Card, Empty, H2, Muted, Row, Screen, Timeline } from '../../src/ui';

export default function DocumentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [d, setD] = useState<any | undefined>(undefined);
  const [making, setMaking] = useState(false); // keep all hooks above the early returns
  useEffect(() => watchDocument(String(id), setD), [id]);

  if (d === undefined) return <Screen edges={[]}><Muted>Loading…</Muted></Screen>;
  if (d === null) return <Screen edges={[]}><Empty icon="alert-circle-outline" title="Request not found" /></Screen>;

  const type = DOCUMENT_TYPES.find((t) => t.key === d.documentTypeId);
  const pdf = d.document?.generatedPdfUrl;
  const html: string = d.document?.html || '';
  const canDownload = !!html && ['Approved', 'Released'].includes(d.status);
  const downloadPdf = async () => {
    setMaking(true);
    try {
      // print-friendly: no grey page background, no on-screen "Print" bar
      const css = '<style>body{background:#fff!important;padding:0!important}.download-bar{display:none!important}.page{box-shadow:none!important;margin:0 auto!important}</style>';
      const doc = html.includes('</head>') ? html.replace('</head>', `${css}</head>`) : css + html;
      // Ask for the PDF as base64 and write it ourselves into the app's own cache folder with a readable name.
      // (Sharing the temporary print file directly is blocked on some Android phones.)
      const made = await Print.printToFileAsync({ html: doc, width: 612, height: 792, base64: true });
      const name = `${String(d.documentType || 'Document').replace(/[^A-Za-z0-9]+/g, '_')}_${String(d.requestId || Date.now())}.pdf`;
      const uri = `${FileSystem.cacheDirectory}${name}`;
      if (made.base64) await FileSystem.writeAsStringAsync(uri, made.base64, { encoding: FileSystem.EncodingType.Base64 });
      else throw new Error('The PDF could not be generated.');
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${d.documentType} (${d.requestId})` });
      } else Alert.alert('PDF ready', 'Sharing is not available on this device.');
    } catch (e: any) { Alert.alert('Could not create PDF', e?.message || 'Please try again.'); }
    setMaking(false);
  };
  const cancel = () => Alert.alert('Cancel request', 'Cancel this request?', [
    { text: 'No', style: 'cancel' },
    { text: 'Yes, cancel', style: 'destructive', onPress: () => user && cancelMyDocument(d.id, user.uid).catch((e) => Alert.alert('Could not cancel', e.message)) },
  ]);

  return (
    <Screen edges={[]}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 }}>{d.documentType}</Text>
          <Badge status={d.status} />
        </View>
        <Muted style={{ marginTop: 2 }}>{d.requestId}</Muted>
      </Card>

      {d.status === 'Denied' && <Banner text={`Denied${d.processing?.denialReason ? `: ${d.processing.denialReason}` : ''}`} />}
      {d.status === 'Released' && <Banner tone="success" text="Your document has been released." />}
      {d.status === 'Approved' && <Banner tone="info" text="Approved! Please claim it at the barangay hall with a valid ID." />}
      {canDownload && <Button title="Download signed PDF" icon="download-outline" onPress={downloadPdf} loading={making} />}
      {canDownload && <Muted style={{ textAlign: 'center', marginTop: 6 }}>Save it to your phone, print it, or send it by Messenger / email.</Muted>}
      {!canDownload && !!pdf && <Button title="Open document" icon="open-outline" onPress={() => Linking.openURL(pdf)} />}

      <H2 style={{ marginTop: 14 }}>Details</H2>
      <Card>
        <Row label="Purpose" value={d.purpose} />
        <Row label="Requested" value={fmtDate(d.systemInfo?.createdAt)} />
        <Row label="Fee" value={d.payment?.amount ? `₱${d.payment.amount}` : 'Free'} />
        <Row label="Payment" value={`${d.payment?.method || '—'} · ${d.payment?.isPaid ? 'Paid' : 'Pay at hall'}`} />
        {!!d.payment?.referenceNumber && <Row label="Reference" value={d.payment.referenceNumber} />}
        {!!d.document?.controlNumber && <Row label="Control no." value={d.document.controlNumber} />}
        {type && <Row label="Processing time" value={type.processingTime} />}
      </Card>
      {type && d.status === 'Pending' && (
        <Card><Text style={{ fontWeight: '700', color: colors.text, marginBottom: 4 }}>Requirements to bring</Text>
          {type.requirements.map((r) => <Muted key={r}>• {r}</Muted>)}</Card>
      )}

      <H2 style={{ marginTop: 14 }}>Progress</H2>
      {d.status === 'Approved' && user && <PickupPlanner docu={d} uid={user.uid} />}
      <Card><Timeline items={d.timeline || []} upcoming={d.status === 'Pending' ? ['Processing', 'Approved', 'Ready for pickup'] : d.status === 'Processing' ? ['Approved', 'Ready for pickup'] : d.status === 'Approved' ? ['Released'] : []} /></Card>
      <H2 style={{ marginTop: 14 }}>Messages</H2>
      <Thread type="document" id={d.id} />
      <View style={{ height: 14 }} />

      {d.status === 'Pending' && <Button title="Cancel request" variant="danger" onPress={cancel} />}
    </Screen>
  );
}
