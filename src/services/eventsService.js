// src/services/eventsService.js
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDoc, getDocs, query, orderBy, where, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { db } from './firebase';

const COLLECTION = 'events';

// CREATE
export const createEvent = async (data, userId) => {
  try {
    const ref = collection(db, COLLECTION);
    const docRef = await addDoc(ref, {
      title:        data.title,
      description:  data.description,
      category:     data.category || 'GENERAL',        // MEETING | COMMUNITY | FESTIVAL | TRAINING | GENERAL
      categoryType: (data.category || 'GENERAL').toLowerCase(),
      date:         data.date,                          // Store as "YYYY-MM-DD" string
      time:         data.time || '',
      location:     data.location || '',
      organizer:    data.organizer || 'Admin',
      rsvps:        0,
      reminderDays:  data.reminderDays ?? 1,
      linkedModule:  data.linkedModule || 'None',
      status:       'Upcoming',                        // Upcoming | Ongoing | Completed | Cancelled
      systemInfo: {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userId,
      },
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('createEvent:', error);
    return { success: false, error: error.message };
  }
};

// READ ALL
export const getAllEvents = async (filters = {}) => {
  try {
    const ref = collection(db, COLLECTION);
    let q = query(ref, orderBy('date', 'asc'));

    if (filters.category) {
      q = query(ref,
        where('categoryType', '==', filters.category.toLowerCase()),
        orderBy('date', 'asc')
      );
    }
    if (filters.status) {
      q = query(ref,
        where('status', '==', filters.status),
        orderBy('date', 'asc')
      );
    }

    const snapshot = await getDocs(q);
    const list = [];
    snapshot.forEach(d => list.push({ id: d.id, ...d.data() }));
    return { success: true, data: list };
  } catch (error) {
    console.error('getAllEvents:', error);
    return { success: false, error: error.message };
  }
};

// READ ONE
export const getEventById = async (id) => {
  try {
    const snap = await getDoc(doc(db, COLLECTION, id));
    if (!snap.exists()) return { success: false, error: 'Not found' };
    return { success: true, data: { id: snap.id, ...snap.data() } };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// UPDATE
export const updateEvent = async (id, data, userId) => {
  try {
    await updateDoc(doc(db, COLLECTION, id), {
      ...data,
      'systemInfo.updatedAt': serverTimestamp(),
      'systemInfo.updatedBy': userId,
    });
    return { success: true };
  } catch (error) {
    console.error('updateEvent:', error);
    return { success: false, error: error.message };
  }
};

// RSVP — atomic transaction (prevents count drift on concurrent RSVPs)
export const rsvpEvent = async (id) => {
  try {
    const eventRef = doc(db, COLLECTION, id);
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(eventRef);
      if (!snap.exists()) throw new Error('Event not found');
      const current = snap.data().rsvps || 0;
      transaction.update(eventRef, { rsvps: current + 1 });
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// DELETE
export const deleteEvent = async (id) => {
  try {
    await deleteDoc(doc(db, COLLECTION, id));
    return { success: true };
  } catch (error) {
    console.error('deleteEvent:', error);
    return { success: false, error: error.message };
  }
};

// STATS
export const getEventStats = async () => {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION));
    let total = 0, upcoming = 0, totalRsvps = 0;
    snapshot.forEach(d => {
      total++;
      const data = d.data();
      if (data.status === 'Upcoming') upcoming++;
      totalRsvps += data.rsvps || 0;
    });
    return { success: true, data: { total, upcoming, totalRsvps } };
  } catch (error) {
    return { success: false, error: error.message };
  }
};


// ============================================
// EVENT REMINDERS — checks today's events that need an SMS reminder
// Called on Events page load (client-side scheduler for school project)
// ============================================
export const checkAndSendEventReminders = async () => {
  try {
    const today = new Date();
    const snapshot = await getDocs(collection(db, COLLECTION));
    const remindersSent = [];

    for (const d of snapshot.docs) {
      const event = { id: d.id, ...d.data() };
      if (!event.reminderDays || event.reminderDays <= 0) continue;
      if (event.status === 'Cancelled' || event.status === 'Completed') continue;

      const eventDate = new Date(event.date);
      const diffDays = Math.round((eventDate - today) / (1000 * 60 * 60 * 24));

      if (diffDays !== event.reminderDays) continue;

      // Get all resident contact numbers
      const residentsSnap = await getDocs(
        query(collection(db, 'residents'), where('contactNumber', '!=', ''))
      );
      const numbers = [];
      residentsSnap.forEach(r => {
        const num = r.data().contactNumber;
        if (num) numbers.push(num);
      });

      if (numbers.length === 0) continue;

      await sendEventReminderSMS(
        numbers,
        event.title,
        event.date,
        event.location || 'Barangay Hall'
      );

      // Mark reminder as sent so we don't re-send on next page load today
      await updateDoc(doc(db, COLLECTION, event.id), {
        reminderSentDate: today.toISOString().split('T')[0],
      });

      remindersSent.push(event.title);
    }

    return { success: true, sent: remindersSent };
  } catch (error) {
    console.warn('[EventReminders]', error.message);
    return { success: false, error: error.message };
  }
};

export default {
  createEvent, getAllEvents, getEventById, updateEvent,
  rsvpEvent, deleteEvent, getEventStats, checkAndSendEventReminders,
};