// src/services/smsService.js
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

const loadSMSConfig = async () => {
  try {
    const snap = await getDoc(doc(db, 'settings', 'sms_gateway'));
    if (snap.exists()) return snap.data();
  } catch (_) {}
  return null;
};

const fill = (template, vars = {}) =>
  Object.entries(vars).reduce(
    (str, [k, v]) => str.replace(new RegExp(`\\{${k}\\}`, 'g'), v ?? ''),
    template
  );

// ============================================
// Core SMS sender — uses Semaphore API
// ============================================
export const sendSMS = async (numbers, message) => {
  try {
    const config = await loadSMSConfig();
    if (!config || !config.enabled || !config.apiKey)
      return { success: true, sent: 0, skipped: true };

    const list  = Array.isArray(numbers) ? numbers : [numbers];
    const valid = list
      .map(n => String(n || '').replace(/\s|-/g, ''))
      .filter(n => /^(09|\+639)\d{9}$/.test(n));

    if (!valid.length) return { success: true, sent: 0 };

    const body = new URLSearchParams({
      apikey:     config.apiKey,
      number:     valid.join(','),
      message:    message.slice(0, 480),
      sendername: config.senderName || 'EBARANGAY',
    });

    const res = await fetch('https://api.semaphore.co/api/v4/messages', {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    body.toString(),
    });

    if (!res.ok) return { success: false, error: await res.text() };
    return { success: true, sent: valid.length };
  } catch (e) {
    console.warn('[SMS]', e.message);
    return { success: false, error: e.message };
  }
};

// ============================================
// Document Approved — sends resident a download link
//
// If downloadUrl is provided the message includes a link so the resident
// can open and print the document themselves.
// If there is no URL (upload failed) it falls back to the pickup message.
// ============================================
export const sendDocumentReadySMS = async (contactNumber, docType, refNo, downloadUrl = '') => {
  const config = await loadSMSConfig();

  let message;

  if (downloadUrl) {
    // Template supports {docType}, {refNo}, {downloadUrl}
    const template =
      config?.templates?.documentDownload ||
      'Your {docType} has been approved. Download your official document here: {downloadUrl} | Ref: {refNo} — eBarangay';
    message = fill(template, { docType, refNo, downloadUrl });
  } else {
    // Fallback to pickup message when no URL is available
    const template =
      config?.templates?.document ||
      'Your {docType} has been approved and is ready for pickup at the Barangay Hall. Ref: {refNo} — eBarangay';
    message = fill(template, { docType, refNo });
  }

  return sendSMS(contactNumber, message);
};

// ============================================
// Event reminder
// ============================================
export const sendEventReminderSMS = async (numbers, eventName, date, location) => {
  const config = await loadSMSConfig();
  const template =
    config?.templates?.event ||
    'Reminder: {eventName} on {date} at {location}. — eBarangay';
  return sendSMS(numbers, fill(template, { eventName, date, location }));
};

// ============================================
// Feedback reply — sends SMS reply to resident
// ============================================
export const sendFeedbackReplySMS = async (contactNumber, replyMessage, barangayName = 'eBarangay') => {
  const config = await loadSMSConfig();
  const template =
    config?.templates?.feedbackReply ||
    '[{barangayName}] Reply to your feedback: {replyMessage}';
  return sendSMS(contactNumber, fill(template, { barangayName, replyMessage }));
};
export const sendEmergencyAlertSMS = async (numbers, message) => {
  const config = await loadSMSConfig();
  const template =
    config?.templates?.alert || 'EMERGENCY ALERT: {message}';
  return sendSMS(numbers, fill(template, { message }));
};