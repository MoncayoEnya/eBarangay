import {
  addDoc, arrayUnion, collection, doc, onSnapshot, orderBy, query, serverTimestamp,
  Timestamp, updateDoc, where, getDocs, getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { DOCUMENT_TYPES } from './config';

export type Unsub = () => void;
export const toDate = (t: any): Date | null =>
  t?.toDate ? t.toDate() : t instanceof Date ? t : t ? new Date(t) : null;
export const fmtDate = (t: any) =>
  toDate(t)?.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) ?? '—';
export const fmtDateTime = (t: any) => {
  const d = toDate(t);
  return d ? `${fmtDate(d)} · ${d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}` : '—';
};
const millis = (t: any) => toDate(t)?.getTime() ?? 0;

// ───────── Document requests (collection: documents) ─────────
// Admin generates DC-YYYY-NNN by reading the latest doc. Residents can't list
// everyone's documents, so we use a numeric time-based sequence in the same
// DC-YYYY-<number> shape — the admin's parser keeps working.
const newRequestId = () => `DC-${new Date().getFullYear()}-${String(Date.now()).slice(-7)}`;

export type NewDocumentRequest = {
  documentTypeKey: string; purpose: string; additionalDetails: string;
  paymentMethod: string; paymentReference: string;
  name: string; address: string; contactNumber: string; email: string; gender?: string; residentId?: string | null;
  forName?: string; forRelationship?: string; // set when requesting for a family member
};

export async function submitDocumentRequest(input: NewDocumentRequest, uid: string) {
  const type = DOCUMENT_TYPES.find((t) => t.key === input.documentTypeKey);
  if (!type) throw new Error('Unknown document type');
  const free = type.fee === 0;
  const method = free ? 'Free of Charge' : input.paymentMethod;
  const requestId = newRequestId();
  await addDoc(collection(db, 'documents'), {
    requestId,
    documentType: type.name,
    documentTypeId: type.key,
    requester: {
      residentId: input.residentId || null, userId: uid, name: input.forName || input.name, address: input.address,
      ...(input.forName ? { requestedBy: input.name, relationship: input.forRelationship || '' } : {}),
      contactNumber: input.contactNumber, email: input.email, gender: input.gender || '',
    },
    purpose: input.purpose,
    additionalDetails: input.additionalDetails,
    status: 'Pending',
    payment: {
      amount: type.fee, method,
      referenceNumber: input.paymentReference || '',
      isPaid: method !== 'Cash', // same rule the admin form uses
      paidAt: method !== 'Cash' ? serverTimestamp() : null,
    },
    processing: { assignedTo: null, processedBy: null, approvedBy: null, notes: '', denialReason: '' },
    document: { generatedPdfUrl: '', qrCode: '', controlNumber: '', validUntil: null, signatory: '' },
    timeline: [{ status: 'Pending', timestamp: Timestamp.now(), userId: uid, notes: 'Request submitted via resident mobile app' }],
    source: 'resident-mobile',
    systemInfo: {
      requestDate: serverTimestamp(), processedDate: null, approvedDate: null, releasedDate: null,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: uid, updatedBy: uid,
    },
  });
  return requestId;
}

export function watchMyDocuments(uid: string, cb: (rows: any[]) => void, onErr?: (e: Error) => void): Unsub {
  // single-field filter → no composite index needed; sort on the device
  return onSnapshot(
    query(collection(db, 'documents'), where('systemInfo.createdBy', '==', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) =>
      millis(b.systemInfo?.createdAt) - millis(a.systemInfo?.createdAt))),
    (e) => onErr?.(e),
  );
}
export function watchDocument(id: string, cb: (row: any | null) => void): Unsub {
  return onSnapshot(doc(db, 'documents', id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));
}
export async function cancelMyDocument(id: string, uid: string) {
  await updateDoc(doc(db, 'documents', id), {
    status: 'Cancelled',
    timeline: arrayUnion({ status: 'Cancelled', timestamp: Timestamp.now(), userId: uid, notes: 'Cancelled by resident' }),
    'systemInfo.updatedAt': serverTimestamp(),
    'systemInfo.updatedBy': uid,
  });
}

// ───────── Incident reports (collection: incidents) ─────────
export type NewIncident = {
  category: string; location: string; incidentDate: string; incidentTime: string;
  description: string; complainantName: string; complainantPurok: string;
  complainantContact: string; complainantAddress: string; complainantResidentId?: string | null;
  respondentName: string; respondentPurok: string;
  evidencePhotos?: string[];
  severity?: string; extra?: Record<string, any>;
};
const newCaseNumber = () => `INC-${new Date().getFullYear()}-${String(Date.now()).slice(-7)}`;

export async function submitIncident(i: NewIncident, uid: string) {
  const caseNumber = newCaseNumber();
  await addDoc(collection(db, 'incidents'), {
    caseNumber,
    category: i.category,
    categoryType: i.category.toLowerCase().replace(/\s+/g, '_'),
    complainant: {
      name: i.complainantName, purok: i.complainantPurok, residentId: i.complainantResidentId || null, userId: uid,
      contact: i.complainantContact, address: i.complainantAddress,
      initial: i.complainantName.charAt(0).toUpperCase(), color: 'primary',
    },
    respondent: { name: i.respondentName, purok: i.respondentPurok, residentId: null },
    respondents: i.respondentName ? [{ name: i.respondentName, purok: i.respondentPurok }] : [],
    location: i.location,
    incidentDate: i.incidentDate, incidentTime: i.incidentTime,
    description: i.description, narrative: i.description,
    severity: i.severity || 'Medium',
    status: 'Open',
    ...(i.extra || {}),
    mediation: { scheduled: false, scheduledDate: null, lupongMembers: [], notes: '' },
    resolution: { resolved: false, resolvedDate: null, resolution: '', referredTo: null },
    evidence: [], notes: [],
    evidencePhotos: i.evidencePhotos || [],
    source: 'resident-mobile',
    systemInfo: {
      dateFiled: serverTimestamp(), createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      createdBy: uid, updatedBy: uid,
    },
  });
  return caseNumber;
}
export function watchMyIncidents(uid: string, cb: (rows: any[]) => void, onErr?: (e: Error) => void): Unsub {
  return onSnapshot(
    query(collection(db, 'incidents'), where('systemInfo.createdBy', '==', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) =>
      millis(b.systemInfo?.createdAt) - millis(a.systemInfo?.createdAt))),
    (e) => onErr?.(e),
  );
}
export function watchIncident(id: string, cb: (row: any | null) => void): Unsub {
  return onSnapshot(doc(db, 'incidents', id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));
}

// ───────── Announcements & events (read-only) ─────────
export function watchAnnouncements(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'announcements'), orderBy('systemInfo.createdAt', 'desc')),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a: any) => a.status === 'Active')),
    () => cb([]));
}
export function watchEvents(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'events'), orderBy('date', 'asc')),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((e: any) => e.status === 'Upcoming' || e.status === 'Ongoing')),
    () => cb([]));
}

// ───────── Emergency (drrm_alerts, evacuation_centers) ─────────
export function watchDisasterAlerts(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'drrm_alerts'), where('status', '==', 'Active')),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => millis(b.systemInfo?.createdAt) - millis(a.systemInfo?.createdAt))),
    () => cb([]));
}
export function watchEvacCenters(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(collection(db, 'evacuation_centers'),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((c: any) => c.status !== 'Closed')), () => cb([]));
}
// SOS is filed as a High-severity incident so officials see it at once in the admin Incidents page.
export async function sendSOS(kind: string, note: string, coords: { latitude: number; longitude: number } | null,
  p: { name: string; purok: string; phone: string; address: string; residentId?: string | null }, uid: string) {
  const map = coords ? `https://maps.google.com/?q=${coords.latitude},${coords.longitude}` : '';
  return submitIncident({
    category: 'Emergency SOS', location: coords ? `GPS ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : p.address,
    incidentDate: new Date().toISOString().slice(0, 10),
    incidentTime: new Date().toTimeString().slice(0, 5),
    description: `SOS — ${kind}. ${note ? note + '. ' : ''}${map ? 'Location: ' + map : 'Location unavailable; home address: ' + p.address}. Call back: ${p.phone}`,
    complainantName: p.name, complainantPurok: p.purok, complainantContact: p.phone, complainantAddress: p.address,
    complainantResidentId: p.residentId, respondentName: '', respondentPurok: '',
    severity: 'High', extra: { sos: true, sosType: kind, coordinates: coords || null },
  }, uid);
}

// ───────── Health (health_appointments, immunizations) ─────────
export async function bookHealthAppointment(a: { date: string; time: string; type: string; notes: string },
  p: { name: string; residentId?: string | null; phone: string }, uid: string) {
  await addDoc(collection(db, 'health_appointments'), {
    patientName: p.name, residentId: p.residentId || null, userId: uid,
    appointmentDate: a.date, appointmentTime: a.time, appointmentType: a.type,
    status: 'Scheduled', notes: `${a.notes ? a.notes + ' — ' : ''}Booked via resident app. Contact: ${p.phone}`,
    source: 'resident-mobile',
    systemInfo: { createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: uid },
  });
}
export function watchMyAppointments(uid: string, cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'health_appointments'), where('systemInfo.createdBy', '==', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => String(b.appointmentDate).localeCompare(String(a.appointmentDate)))),
    () => cb([]));
}
export function watchMyImmunizations(residentId: string | null | undefined, cb: (rows: any[]) => void): Unsub {
  if (!residentId) { cb([]); return () => {}; }
  return onSnapshot(query(collection(db, 'immunizations'), where('residentId', '==', residentId)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => cb([]));
}

// ───────── Social welfare (welfare_programs, welfare_beneficiaries) ─────────
export function watchPrograms(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'welfare_programs'), where('status', '==', 'Active')),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => cb([]));
}
export function watchMyApplications(uid: string, cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'welfare_beneficiaries'), where('systemInfo.createdBy', '==', uid)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => cb([]));
}
export async function applyForProgram(prog: any, p: { name: string; purok: string; residentId?: string | null }, uid: string, reason: string) {
  await addDoc(collection(db, 'welfare_beneficiaries'), {
    beneficiaryId: `BEN-${Date.now()}`, programId: prog.programId, programName: prog.name,
    residentId: p.residentId || null, userId: uid, name: p.name, category: prog.category, purok: p.purok,
    eligibilityStatus: 'Pending', applicationReason: reason, enrollmentDate: null, totalReceived: 0, distributionHistory: [],
    source: 'resident-mobile',
    systemInfo: { createdAt: serverTimestamp(), updatedAt: serverTimestamp(), createdBy: uid, updatedBy: uid },
  });
}
export { getDocs, getDoc };

// ───────── Messages (two-way chat with officials) ─────────
export function watchThread(threadId: string, cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'messages'), where('threadId', '==', threadId)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => (millis(a.createdAt) || Date.now()) - (millis(b.createdAt) || Date.now()))),
    () => cb([]));
}
export async function sendMessage(threadType: 'document' | 'incident', threadId: string, text: string, name: string, uid: string) {
  await addDoc(collection(db, 'messages'), {
    threadType, threadId, residentUid: uid, senderRole: 'resident', senderUid: uid, senderName: name, text, createdAt: serverTimestamp(),
  });
}

// ───────── Pickup queue (pickup_slots) ─────────
import { PICKUP } from './config';
import { runTransaction, setDoc, deleteDoc, limit } from 'firebase/firestore';
export function slotDates(): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = 0; out.length < PICKUP.daysAhead && i < 21; i++) {
    const x = new Date(d.getTime() + i * 86400000);
    if (x.getDay() === 0 || x.getDay() === 6) continue;
    if (i === 0 && x.getHours() >= PICKUP.endHour - 1) continue;
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`);
  }
  return out;
}
export function slotTimes(): string[] {
  const out: string[] = [];
  for (let m = PICKUP.startHour * 60; m < PICKUP.endHour * 60; m += PICKUP.slotMinutes)
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return out;
}
export function watchSlotsOnDate(date: string, cb: (rows: any[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'pickup_slots'), where('date', '==', date)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x: any) => x.status === 'Booked')), () => cb([]));
}
export function watchMyPickup(documentId: string, uid: string, cb: (row: any | null) => void): Unsub {
  return onSnapshot(query(collection(db, 'pickup_slots'), where('documentId', '==', documentId)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x: any) => x.userId === uid && x.status !== 'Cancelled')[0] || null),
    () => cb(null));
}
export async function bookPickup(docu: any, date: string, time: string, uid: string) {
  const full = (await getDocs(query(collection(db, 'pickup_slots'), where('date', '==', date))))
    .docs.map((d) => d.data()).filter((x: any) => x.status === 'Booked' && x.time === time).length;
  if (full >= PICKUP.capacity) throw new Error('That time is already full. Please choose another.');
  const counter = doc(db, 'counters', `queue_${date}`);
  const queueNumber = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counter);
    const next = (snap.exists() ? snap.data().count || 0 : 0) + 1;
    tx.set(counter, { count: next }, { merge: true });
    return next;
  });
  await addDoc(collection(db, 'pickup_slots'), {
    documentId: docu.id, requestId: docu.requestId, userId: uid, date, time, queueNumber, status: 'Booked', createdAt: serverTimestamp(),
  });
}
export async function cancelPickup(slotId: string) { await updateDoc(doc(db, 'pickup_slots', slotId), { status: 'Cancelled' }); }

// ───────── Map (landmarks saved by officials in Settings) ─────────
export async function getLandmarks(): Promise<{ id?: string; name: string; type: string; lat: number; lng: number }[]> {
  try {
    const s = await getDoc(doc(db, 'settings', 'landmarks'));
    return s.exists() ? (s.data().list || []).filter((l: any) => typeof l.lat === 'number' && typeof l.lng === 'number') : [];
  } catch { return []; }
}

// ───────── Community: polls, RSVPs, acknowledgements ─────────
export function watchPolls(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(collection(db, 'polls'), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a: any, b: any) => millis(b.createdAt) - millis(a.createdAt))), () => cb([]));
}
export function watchVotes(cb: (rows: any[]) => void): Unsub {
  return onSnapshot(collection(db, 'poll_votes'), (s) => cb(s.docs.map((d) => d.data())), () => cb([]));
}
export async function castVote(pollId: string, optionIndex: number, uid: string) {
  await setDoc(doc(db, 'poll_votes', `${pollId}_${uid}`), { pollId, optionIndex, userId: uid, createdAt: serverTimestamp() });
}
export function watchMyRsvps(uid: string, cb: (ids: string[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'event_rsvps'), where('userId', '==', uid)), (s) => cb(s.docs.map((d) => d.data().eventId)), () => cb([]));
}
export async function setRsvp(eventId: string, going: boolean, p: { name: string; purok: string }, uid: string) {
  const ref = doc(db, 'event_rsvps', `${eventId}_${uid}`);
  if (going) await setDoc(ref, { eventId, userId: uid, name: p.name, purok: p.purok, status: 'Going', createdAt: serverTimestamp() });
  else await deleteDoc(ref);
}
export function watchMyAcks(uid: string, cb: (ids: string[]) => void): Unsub {
  return onSnapshot(query(collection(db, 'announcement_acks'), where('userId', '==', uid)), (s) => cb(s.docs.map((d) => d.data().announcementId)), () => cb([]));
}
export async function acknowledge(a: { id: string; title: string }, uid: string) {
  await setDoc(doc(db, 'announcement_acks', `${a.id}_${uid}`), { announcementId: a.id, title: a.title, userId: uid, createdAt: serverTimestamp() });
}
