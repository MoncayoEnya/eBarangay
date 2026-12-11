// Edit these to match your barangay.
export const BARANGAY = {
  name: 'eBarangay',
  city: 'Cebu City, Philippines',
  hotline: '+639000000000', // barangay hall / tanod hotline
  emergency: '911',
};

export const PUROKS = Array.from({ length: 10 }, (_, i) => `Purok ${i + 1}`);

// Same categories as the admin Incidents form.
export const INCIDENT_CATEGORIES = [
  'Dispute', 'Theft', 'Noise Complaint', 'Property Issue', 'Physical Assault',
  'Trespassing', 'Domestic Violence', 'Vandalism', 'Drug-Related', 'Others',
];

// Keys, fees, times and requirements mirror DOCUMENT_TYPES in the admin app
// (src/services/documentsService.js). The KEY is what the admin stores as documentTypeId.
export type DocType = {
  key: string; name: string; description: string; fee: number;
  processingTime: string; requirements: string[]; icon: string;
};

export const DOCUMENT_TYPES: DocType[] = [
  { key: 'BARANGAY_CLEARANCE', name: 'Barangay Clearance', description: 'Certificate of good moral character and residency', fee: 50, processingTime: '1-2 days', requirements: ['Valid ID', 'Proof of Residency'], icon: 'shield-checkmark-outline' },
  { key: 'CERTIFICATE_OF_RESIDENCY', name: 'Certificate of Residency', description: 'Proof of residence in the barangay', fee: 30, processingTime: '1 day', requirements: ['Valid ID'], icon: 'home-outline' },
  { key: 'CERTIFICATE_OF_INDIGENCY', name: 'Certificate of Indigency', description: 'For financially disadvantaged residents', fee: 0, processingTime: '2-3 days', requirements: ['Valid ID', 'Proof of Income', 'Endorsement'], icon: 'heart-outline' },
  { key: 'BUSINESS_CLEARANCE', name: 'Business Clearance', description: 'Required for business permit application', fee: 100, processingTime: '2-3 days', requirements: ['Valid ID', 'Business Documents', 'Lease Contract'], icon: 'storefront-outline' },
  { key: 'GOOD_MORAL_CHARACTER', name: 'Certificate of Good Moral Character', description: 'Character reference certificate', fee: 50, processingTime: '1-2 days', requirements: ['Valid ID', 'Blotter Check'], icon: 'ribbon-outline' },
  { key: 'CEDULA', name: 'Community Tax Certificate (Cedula)', description: 'Annual community tax certificate', fee: 50, processingTime: '1 day', requirements: ['Valid ID', 'Proof of Income'], icon: 'card-outline' },
  { key: 'BUILDING_CLEARANCE', name: 'Barangay Building Clearance', description: 'Required for building permit', fee: 150, processingTime: '3-5 days', requirements: ['Valid ID', 'Building Plans', 'Lot Title'], icon: 'construct-outline' },
  { key: 'FIRST_TIME_JOB_SEEKER', name: 'First Time Job Seeker Certificate', description: 'For first-time job applicants', fee: 0, processingTime: '1 day', requirements: ['Valid ID', 'Birth Certificate', 'School Diploma'], icon: 'briefcase-outline' },
];

export const PAYMENT_METHODS = ['Cash', 'GCash', 'PayMaya'] as const;

// Where residents send online payments. Fill these in; leave number empty to hide.
export const PAYMENT_ACCOUNTS: Record<string, { name: string; number: string }> = {
  GCash: { name: 'Barangay Treasurer', number: '' },
  PayMaya: { name: 'Barangay Treasurer', number: '' },
};

export const RELATIONSHIPS = ['Child', 'Spouse', 'Parent', 'Sibling', 'Other'];

// Pickup queue for approved documents
export const PICKUP = { startHour: 8, endHour: 16, slotMinutes: 30, capacity: 5, daysAhead: 7 }; // Mon-Fri only
