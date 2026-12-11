// src/services/documentsService.js
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import qrcode from 'qrcode-generator';
import { db, storage } from './firebase';

const COLLECTION_NAME = 'documents';

// ============================================
// Document Types Configuration
// ============================================
export const DOCUMENT_TYPES = {
  BARANGAY_CLEARANCE: {
    id: 'barangay_clearance',
    name: 'Barangay Clearance',
    description: 'Certificate of good moral character and residency',
    fee: 50,
    processingTime: '1-2 days',
    requirements: ['Valid ID', 'Proof of Residency']
  },
  CERTIFICATE_OF_RESIDENCY: {
    id: 'certificate_of_residency',
    name: 'Certificate of Residency',
    description: 'Proof of residence in the barangay',
    fee: 30,
    processingTime: '1 day',
    requirements: ['Valid ID']
  },
  CERTIFICATE_OF_INDIGENCY: {
    id: 'certificate_of_indigency',
    name: 'Certificate of Indigency',
    description: 'For financially disadvantaged residents',
    fee: 0,
    processingTime: '2-3 days',
    requirements: ['Valid ID', 'Proof of Income', 'Endorsement']
  },
  BUSINESS_CLEARANCE: {
    id: 'business_clearance',
    name: 'Business Clearance',
    description: 'Required for business permit application',
    fee: 100,
    processingTime: '2-3 days',
    requirements: ['Valid ID', 'Business Documents', 'Lease Contract']
  },
  GOOD_MORAL_CHARACTER: {
    id: 'good_moral_character',
    name: 'Certificate of Good Moral Character',
    description: 'Character reference certificate',
    fee: 50,
    processingTime: '1-2 days',
    requirements: ['Valid ID', 'Blotter Check']
  },
  CEDULA: {
    id: 'cedula',
    name: 'Community Tax Certificate (Cedula)',
    description: 'Annual community tax certificate',
    fee: 50,
    processingTime: '1 day',
    requirements: ['Valid ID', 'Proof of Income']
  },
  BUILDING_CLEARANCE: {
    id: 'building_clearance',
    name: 'Barangay Building Clearance',
    description: 'Required for building permit',
    fee: 150,
    processingTime: '3-5 days',
    requirements: ['Valid ID', 'Building Plans', 'Lot Title']
  },
  FIRST_TIME_JOB_SEEKER: {
    id: 'first_time_job_seeker',
    name: 'First Time Job Seeker Certificate',
    description: 'For first-time job applicants',
    fee: 0,
    processingTime: '1 day',
    requirements: ['Valid ID', 'Birth Certificate', 'School Diploma']
  }
};

// ============================================
// Generate Request ID
// ============================================
const generateRequestId = async () => {
  const year = new Date().getFullYear();
  const docsRef = collection(db, COLLECTION_NAME);
  const q = query(docsRef, orderBy('systemInfo.createdAt', 'desc'), limit(1));
  const querySnapshot = await getDocs(q);

  let lastNumber = 0;
  if (!querySnapshot.empty) {
    const lastDoc = querySnapshot.docs[0].data();
    const lastRequestId = lastDoc.requestId || 'DC-2024-000';
    lastNumber = parseInt(lastRequestId.split('-')[2]) || 0;
  }

  const newNumber = (lastNumber + 1).toString().padStart(3, '0');
  return `DC-${year}-${newNumber}`;
};

// ============================================
// BUILD DOCUMENT-TYPE-SPECIFIC BODY TEXT
// ============================================
const buildBodyParagraphs = (docData, name, gender, address, purpose, brgyName) => {
  const typeId = docData.documentTypeId || '';

  switch (typeId) {
    case 'certificate_of_indigency':
      return `
        <p>This is to certify that <strong>${name}</strong>, of legal age, ${gender}, residing at ${address}, is a bona fide resident of Barangay ${brgyName}.</p>
        <p>Based on personal knowledge and verification, the above-named individual belongs to an indigent family and does not have sufficient income to meet basic family needs.</p>
        <p>This certification is issued upon the request of the above-named person for the purpose of <strong>${purpose}</strong>.</p>
      `;
    case 'business_clearance':
      return `
        <p>This is to certify that the business establishment operated by <strong>${name}</strong>, located at ${address}, has been duly registered and cleared by Barangay ${brgyName}.</p>
        <p>To the best of our knowledge, said establishment has no pending complaints or violations on record with this barangay office.</p>
        <p>This clearance is issued upon the request of the above-named person for the purpose of <strong>${purpose}</strong>.</p>
      `;
    case 'good_moral_character':
      return `
        <p>This is to certify that <strong>${name}</strong>, of legal age, ${gender}, residing at ${address}, is personally known to us as a person of good moral character and standing in the community.</p>
        <p>Based on existing records and personal knowledge, the above-named individual has no derogatory record in this barangay and is known to be law-abiding and of good reputation.</p>
        <p>This certification is issued upon the request of the above-named person for the purpose of <strong>${purpose}</strong>.</p>
      `;
    case 'first_time_job_seeker':
      return `
        <p>This is to certify that <strong>${name}</strong>, of legal age, ${gender}, residing at ${address}, is a bona fide resident of Barangay ${brgyName}.</p>
        <p>Based on our records, the above-named individual is a first-time job seeker who has never been employed in any government or private establishment.</p>
        <p>This certification is issued in accordance with Republic Act No. 11261 (First Time Jobseekers Assistance Act) for the purpose of <strong>${purpose}</strong>.</p>
      `;
    case 'certificate_of_residency':
      return `
        <p>This is to certify that <strong>${name}</strong>, of legal age, ${gender}, is a bona fide resident of ${address}, Barangay ${brgyName}.</p>
        <p>The above-named individual has been residing in this barangay and is duly registered in our records.</p>
        <p>This certification is issued upon the request of the above-named person for the purpose of <strong>${purpose}</strong>.</p>
      `;
    default:
      // Barangay Clearance (default)
      return `
        <p>This is to certify that <strong>${name}</strong>, of legal age, ${gender}, residing at ${address}, is a bona fide resident of Barangay ${brgyName}.</p>
        <p>Based on existing records, the above-named individual has no pending case, complaint, or derogatory record on file with this office, and is known to be a law-abiding and peaceful member of this community.</p>
        <p>This clearance is issued upon the request of the above-named person for the purpose of <strong>${purpose}</strong>.</p>
      `;
  }
};

// ============================================
// BUILD OFFICIAL DOCUMENT HTML
// Generates a self-contained, print-ready HTML file for the document.
// This is uploaded to Firebase Storage and the URL is sent to the resident.
// ============================================
const buildDocumentHtml = (docData, controlNumber, signatory, validityMonths = 12, signatureImage = '') => {
  const brgyName    = localStorage.getItem('brgy_name')    || 'eBarangay';
  const brgyAddress = localStorage.getItem('brgy_address') || 'Cebu City, Philippines';
  const captain     = signatory
    || localStorage.getItem('brgy_captain')
    || 'HON. BARANGAY CAPTAIN';

  const today = new Date().toLocaleDateString('en-PH', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const validUntil = new Date();
  validUntil.setMonth(validUntil.getMonth() + validityMonths);
  const validUntilStr = validUntil.toLocaleDateString('en-PH', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const residentName = docData.requester?.name    || '';
  const gender       = docData.requester?.gender  || 'Filipino';
  const address      = docData.requester?.address || brgyAddress;
  const purpose      = docData.purpose            || 'general purposes';
  const docType      = (docData.documentType      || 'Document').toUpperCase();
  const requestId    = docData.requestId          || '';

  const qrVal = [
    `BRGY:${brgyName}`,
    `TYPE:${docData.documentType || ''}`,
    `CTRL:${controlNumber}`,
    `REF:${requestId}`,
    `DATE:${new Date().toISOString().split('T')[0]}`
  ].join('|');
  // Inline QR (the old Google Charts QR service no longer works, and an inline image also prints reliably on phones)
  const qrUrl = (() => {
    try { const qr = qrcode(0, 'M'); qr.addData(qrVal); qr.make(); return qr.createDataURL(4, 0); }
    catch { return ''; }
  })();

  const bodyParagraphs = buildBodyParagraphs(
    docData, residentName, gender, address, purpose, brgyName
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${docType} — ${residentName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 13pt;
      color: #000;
      background: #e8e8e4;
      padding: 32px 16px;
    }
    .page {
      max-width: 780px;
      margin: 0 auto;
      background: #fff;
      padding: 64px 80px;
      border: 1px solid #bbb;
      box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      position: relative;
    }
    .page::before {
      content: 'OFFICIAL DOCUMENT';
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-35deg);
      font-size: 52pt;
      font-weight: bold;
      color: rgba(37,99,235,0.05);
      white-space: nowrap;
      pointer-events: none;
      letter-spacing: 4px;
    }
    .header {
      text-align: center;
      border-bottom: 3px double #1a1a1a;
      padding-bottom: 20px;
      margin-bottom: 28px;
    }
    .header h1 { font-size: 17pt; margin: 4px 0; text-transform: uppercase; letter-spacing: 1px; }
    .header h2 { font-size: 12pt; font-weight: normal; margin: 3px 0; }
    .header h3 { font-size: 10pt; font-weight: normal; margin: 3px 0; color: #444; }
    .doc-title { text-align: center; margin: 24px 0 32px; }
    .doc-title h2 {
      font-size: 15pt;
      font-weight: bold;
      text-decoration: underline;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .meta-strip {
      display: flex;
      justify-content: space-between;
      background: #f5f5f5;
      border: 1px solid #ddd;
      border-radius: 5px;
      padding: 10px 18px;
      margin-bottom: 32px;
      font-size: 10pt;
      color: #444;
    }
    .meta-strip .item { display: flex; flex-direction: column; }
    .meta-strip .lbl { font-size: 9pt; color: #888; margin-bottom: 2px; }
    .meta-strip .val { font-weight: bold; color: #111; }
    .body { line-height: 2.2; margin-bottom: 48px; }
    .body p { margin-bottom: 10px; text-align: justify; }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 60px;
    }
    .sig-block { text-align: center; }
    .sig-line { border-top: 1px solid #000; width: 240px; margin: 0 auto 6px; }
    .sig-name { font-weight: bold; font-size: 12pt; }
    .sig-title { font-size: 10pt; color: #333; }
    .qr-block { text-align: right; }
    .qr-block img { display: block; margin-left: auto; margin-bottom: 5px; }
    .qr-caption { font-size: 9pt; color: #666; }
    .notice-bar {
      margin-top: 36px;
      border-top: 1px solid #e0e0e0;
      padding-top: 14px;
      text-align: center;
      font-size: 9pt;
      color: #555;
      line-height: 1.6;
    }
    .download-bar {
      margin-top: 20px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 6px;
      padding: 12px 18px;
      text-align: center;
      font-size: 10pt;
      color: #1d4ed8;
    }
    .print-btn {
      display: inline-block;
      margin-top: 12px;
      padding: 8px 24px;
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 11pt;
      cursor: pointer;
      font-family: Arial, sans-serif;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .page { box-shadow: none; border: none; padding: 0.5in; }
      .page::before { display: none; }
      .download-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="page">

    <div class="header">
      <h1>${brgyName}</h1>
      <h2>Office of the Punong Barangay</h2>
      <h3>${brgyAddress}</h3>
    </div>

    <div class="doc-title">
      <h2>${docType}</h2>
    </div>

    <div class="meta-strip">
      <div class="item">
        <span class="lbl">Control No.</span>
        <span class="val">${controlNumber}</span>
      </div>
      <div class="item">
        <span class="lbl">Date Issued</span>
        <span class="val">${today}</span>
      </div>
      <div class="item">
        <span class="lbl">Valid Until</span>
        <span class="val">${validUntilStr}</span>
      </div>
      <div class="item">
        <span class="lbl">Request Ref</span>
        <span class="val">${requestId}</span>
      </div>
    </div>

    <div class="body">
      <p>TO WHOM IT MAY CONCERN:</p>
      ${bodyParagraphs}
      <p>Issued this <strong>${today}</strong> at Barangay ${brgyName}, ${brgyAddress}.</p>
    </div>

    <div class="footer">
      <div class="sig-block">
        ${signatureImage
          ? `<img src="${signatureImage}" style="height:60px;max-width:220px;object-fit:contain;display:block;margin:0 auto 4px;" alt="Signature" />`
          : `<div class="sig-line"></div>`
        }
        <div class="sig-name">${captain}</div>
        <div class="sig-title">Punong Barangay</div>
        <div class="sig-title">Barangay ${brgyName}</div>
      </div>
      <div class="qr-block">
        <img src="${qrUrl}" width="110" height="110" alt="Verification QR Code" />
        <div class="qr-caption">Ctrl: ${controlNumber}</div>
        <div class="qr-caption">Scan to verify authenticity</div>
      </div>
    </div>

    <div class="notice-bar">
      This document is issued by Barangay ${brgyName} and is valid until ${validUntilStr}.<br>
      Any tampering or unauthorized alteration of this document is punishable by law.<br>
      To verify authenticity, scan the QR code or contact the Barangay Hall.
    </div>

    <div class="download-bar">
      This is an official digital copy. You may print this page for submission to government agencies and private establishments.
      <br>
      <button class="print-btn" onclick="window.print()">Print This Document</button>
    </div>

  </div>
</body>
</html>`;
};

// ============================================
// UPLOAD DOCUMENT HTML TO FIREBASE STORAGE
// Returns { success, url } or { success: false, error }
// ============================================
const uploadDocumentHtml = async (documentId, controlNumber, htmlContent) => {
  try {
    const path = `documents/${documentId}/${controlNumber}.html`;
    const storageRef = ref(storage, path);

    // 10-second timeout per operation to prevent hanging on Storage permission errors
    const withTimeout = (promise, ms, label) =>
      Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), ms)),
      ]);

    await withTimeout(
      uploadString(storageRef, htmlContent, 'raw', { contentType: 'text/html' }),
      10000, 'uploadString'
    );
    const url = await withTimeout(getDownloadURL(storageRef), 10000, 'getDownloadURL');
    return { success: true, url };
  } catch (e) {
    console.error('[uploadDocumentHtml]', e);
    return { success: false, error: e.message };
  }
};

// ============================================
// CREATE - Submit Document Request
// ============================================
export const createDocumentRequest = async (requestData, currentUserId) => {
  try {
    const docsRef = collection(db, COLLECTION_NAME);
    const requestId = await generateRequestId();

    const documentType = DOCUMENT_TYPES[requestData.documentTypeId];

    const newRequest = {
      requestId,
      documentType:  documentType.name,
      documentTypeId: requestData.documentTypeId,

      requester: {
        residentId:    requestData.residentId || null,
        name:          requestData.requesterName,
        address:       requestData.requesterAddress,
        contactNumber: requestData.contactNumber,
        email:         requestData.email || '',
      },

      purpose:           requestData.purpose || '',
      additionalDetails: requestData.additionalDetails || '',
      status:            'Pending',

      payment: {
        amount:          documentType.fee,
        method:          requestData.paymentMethod || 'Cash',
        referenceNumber: requestData.paymentReferenceNumber || '',
        isPaid:          requestData.paymentMethod === 'Cash' ? false : true,
        paidAt:          requestData.paymentMethod !== 'Cash' ? serverTimestamp() : null,
      },

      processing: {
        assignedTo:   null,
        processedBy:  null,
        approvedBy:   null,
        notes:        '',
        denialReason: '',
      },

      document: {
        generatedPdfUrl: '',
        qrCode:          '',
        controlNumber:   '',
        validUntil:      null,
        signatory:       '',
      },

      timeline: [{
        status:    'Pending',
        timestamp: Timestamp.now(),
        userId:    currentUserId,
        notes:     'Request submitted'
      }],

      systemInfo: {
        requestDate:   serverTimestamp(),
        processedDate: null,
        approvedDate:  null,
        releasedDate:  null,
        createdAt:     serverTimestamp(),
        updatedAt:     serverTimestamp(),
        createdBy:     currentUserId,
        updatedBy:     currentUserId,
      }
    };

    const docRef = await addDoc(docsRef, newRequest);
    return { success: true, id: docRef.id, requestId, message: 'Document request submitted successfully' };
  } catch (error) {
    console.error('Error creating document request:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// READ - Get Document by ID
// ============================================
export const getDocumentById = async (documentId) => {
  try {
    const docRef  = doc(db, COLLECTION_NAME, documentId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return { success: false, error: 'Document not found' };
    return { success: true, data: { id: docSnap.id, ...docSnap.data() } };
  } catch (error) {
    console.error('Error getting document:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// READ - Get All Document Requests
// ============================================
export const getAllDocuments = async (filters = {}) => {
  try {
    const docsRef   = collection(db, COLLECTION_NAME);
    const pageLimit = filters.limit || 50;
    let q = query(docsRef, orderBy('systemInfo.createdAt', 'desc'), limit(pageLimit));

    // FIX B-007: Combining where() + orderBy() on different fields requires a
    // composite Firestore index. To avoid that requirement, we filter by the
    // where clause only and sort client-side instead.
    if (filters.status) {
      q = query(docsRef, where('status', '==', filters.status), limit(pageLimit));
    }
    if (filters.documentType) {
      q = query(docsRef, where('documentTypeId', '==', filters.documentType), limit(pageLimit));
    }

    const querySnapshot = await getDocs(q);
    let documents = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    // Sort client-side by createdAt descending
    documents.sort((a, b) => {
      const aTime = a.systemInfo?.createdAt?.toMillis?.() || 0;
      const bTime = b.systemInfo?.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

    return { success: true, data: documents, count: documents.length };
  } catch (error) {
    console.error('Error getting documents:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// READ - Search Documents
// ============================================
export const searchDocuments = async (searchTerm) => {
  try {
    const docsRef       = collection(db, COLLECTION_NAME);
    const q             = query(docsRef, orderBy('systemInfo.createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    let documents = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      documents = documents.filter(doc =>
        doc.requestId?.toLowerCase().includes(searchLower) ||
        doc.requester?.name?.toLowerCase().includes(searchLower) ||
        doc.documentType?.toLowerCase().includes(searchLower)
      );
    }
    return { success: true, data: documents, count: documents.length };
  } catch (error) {
    console.error('Error searching documents:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Update Document Status (timeline helper)
// ============================================
export const updateDocumentStatus = async (documentId, newStatus, userId, notes = '') => {
  try {
    const docRef  = doc(db, COLLECTION_NAME, documentId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return { success: false, error: 'Document not found' };

    const timeline = [...(docSnap.data().timeline || [])];
    timeline.push({ status: newStatus, timestamp: Timestamp.now(), userId, notes });

    const updates = {
      status:                 newStatus,
      timeline,
      'systemInfo.updatedAt': serverTimestamp(),
      'systemInfo.updatedBy': userId
    };

    if (newStatus === 'Processing') {
      updates['processing.processedBy']   = userId;
      updates['systemInfo.processedDate'] = serverTimestamp();
    } else if (newStatus === 'Approved') {
      updates['processing.approvedBy']    = userId;
      updates['systemInfo.approvedDate']  = serverTimestamp();
    } else if (newStatus === 'Released') {
      updates['systemInfo.releasedDate']  = serverTimestamp();
    }

    await updateDoc(docRef, updates);
    return { success: true, message: `Document status updated to ${newStatus}` };
  } catch (error) {
    console.error('Error updating document status:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Approve Document
//
// Flow:
//   1. Fetch the document data from Firestore
//   2. Build the official HTML file (with QR, signatory, validity)
//   3. Upload the HTML to Firebase Storage → get a public URL
//   4. Save the URL to document.generatedPdfUrl in Firestore
//   5. Return { success, downloadUrl } so the caller can SMS it
// ============================================
export const approveDocument = async (
  documentId,
  userId,
  controlNumber,
  signatory      = '',
  validityMonths = 12,
  signatureImage = ''
) => {
  try {
    const docRef  = doc(db, COLLECTION_NAME, documentId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return { success: false, error: 'Document not found' };

    const docData = { id: docSnap.id, ...docSnap.data() };

    // 1 — calculate validity date
    const validUntil = new Date();
    validUntil.setMonth(validUntil.getMonth() + validityMonths);

    // 2 — generate the HTML document and upload to Storage
    let downloadUrl = '';
    let html = '';
    try {
      html = buildDocumentHtml(docData, controlNumber, signatory, validityMonths, signatureImage);
      const upload = await uploadDocumentHtml(documentId, controlNumber, html);
      if (upload.success) {
        downloadUrl = upload.url;
      } else {
        console.warn('[approveDocument] Storage upload failed:', upload.error);
      }
    } catch (uploadErr) {
      // Non-fatal — approval still completes, link will just be empty
      console.warn('[approveDocument] Could not upload document file:', uploadErr.message);
    }

    // 3 — write all updates to Firestore in one call
    const updates = {
      status:                      'Approved',
      'document.controlNumber':    controlNumber,
      'document.validUntil':       Timestamp.fromDate(validUntil),
      'document.signatory':        signatory || '',
      'document.generatedPdfUrl':  downloadUrl,
      // Full signed document kept in Firestore so the resident's phone can turn it into a PDF (no Storage needed)
      'document.html':             html && html.length < 900000 ? html : '',
      'processing.approvedBy':     userId,
      'systemInfo.approvedDate':   serverTimestamp(),
      'systemInfo.updatedAt':      serverTimestamp(),
      'systemInfo.updatedBy':      userId
    };
    await updateDoc(docRef, updates);

    // 4 — add timeline entry
    await updateDocumentStatus(
      documentId, 'Approved', userId,
      downloadUrl
        ? 'Document approved. Download link generated and sent to resident.'
        : 'Document approved.'
    );

    return { success: true, downloadUrl, message: 'Document approved successfully' };
  } catch (error) {
    console.error('Error approving document:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Deny Document
// ============================================
export const denyDocument = async (documentId, userId, reason) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, documentId);
    await updateDoc(docRef, {
      status:                    'Denied',
      'processing.denialReason': reason,
      'systemInfo.updatedAt':    serverTimestamp(),
      'systemInfo.updatedBy':    userId
    });
    await updateDocumentStatus(documentId, 'Denied', userId, `Denied: ${reason}`);
    return { success: true, message: 'Document request denied' };
  } catch (error) {
    console.error('Error denying document:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Confirm Payment
// ============================================
export const confirmPayment = async (documentId, userId, paymentData) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, documentId);
    await updateDoc(docRef, {
      'payment.isPaid':          true,
      'payment.method':          paymentData.method,
      'payment.referenceNumber': paymentData.referenceNumber || '',
      'payment.paidAt':          serverTimestamp(),
      'systemInfo.updatedAt':    serverTimestamp(),
      'systemInfo.updatedBy':    userId
    });
    return { success: true, message: 'Payment confirmed' };
  } catch (error) {
    console.error('Error confirming payment:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Release Document
// ============================================
export const releaseDocument = async (documentId, userId, pdfUrl) => {
  try {
    const docRef = doc(db, COLLECTION_NAME, documentId);
    await updateDoc(docRef, {
      status:                      'Released',
      'document.generatedPdfUrl':  pdfUrl || '',
      'systemInfo.releasedDate':   serverTimestamp(),
      'systemInfo.updatedAt':      serverTimestamp(),
      'systemInfo.updatedBy':      userId
    });
    await updateDocumentStatus(documentId, 'Released', userId, 'Document released to requester');
    // Free the resident's place in the pickup queue
    try {
      const slots = await getDocs(query(collection(db, 'pickup_slots'), where('documentId', '==', documentId)));
      await Promise.all(slots.docs.map((d) => updateDoc(d.ref, { status: 'Served' })));
    } catch (e) { console.warn('pickup slot update failed', e); }
    return { success: true, message: 'Document released successfully' };
  } catch (error) {
    console.error('Error releasing document:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// DELETE - Delete Document Request
// ============================================
export const deleteDocument = async (documentId) => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, documentId));
    return { success: true, message: 'Document request deleted' };
  } catch (error) {
    console.error('Error deleting document:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// STATISTICS - Get Document Statistics
// ============================================
export const getDocumentStatistics = async () => {
  try {
    const querySnapshot = await getDocs(query(collection(db, COLLECTION_NAME)));

    const stats = {
      total: 0, pending: 0, processing: 0, approved: 0,
      denied: 0, released: 0, byType: {}, totalRevenue: 0, avgProcessingTime: 0
    };
    let totalProcessingDays = 0;
    let processedCount      = 0;

    querySnapshot.forEach((d) => {
      const data = d.data();
      stats.total++;

      const status = (data.status || 'pending').toLowerCase();
      if (stats[status] !== undefined) stats[status]++;

      if (data.documentTypeId) {
        stats.byType[data.documentTypeId] = (stats.byType[data.documentTypeId] || 0) + 1;
      }
      if (data.payment?.isPaid) stats.totalRevenue += data.payment.amount || 0;

      if (data.systemInfo?.approvedDate && data.systemInfo?.requestDate) {
        try {
          const diffMs   = Math.abs(data.systemInfo.approvedDate.toDate() - data.systemInfo.requestDate.toDate());
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          totalProcessingDays += diffDays;
          processedCount++;
        } catch (_) {}
      }
    });

    if (processedCount > 0) {
      stats.avgProcessingTime = (totalProcessingDays / processedCount).toFixed(1);
    }
    return { success: true, data: stats };
  } catch (error) {
    console.error('Error getting document statistics:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// UPDATE - Cancel Document Request (by resident/staff)
// ============================================
export const cancelDocument = async (documentId, userId, reason = '') => {
  try {
    const docRef = doc(db, COLLECTION_NAME, documentId);
    await updateDoc(docRef, {
      status:                       'Cancelled',
      'processing.cancellationReason': reason,
      'systemInfo.updatedAt':       serverTimestamp(),
      'systemInfo.updatedBy':       userId
    });
    await updateDocumentStatus(
      documentId,
      'Cancelled',
      userId,
      reason ? `Cancelled: ${reason}` : 'Request cancelled by resident'
    );
    return { success: true, message: 'Document request cancelled' };
  } catch (error) {
    console.error('Error cancelling document:', error);
    return { success: false, error: error.message };
  }
};

export default {
  DOCUMENT_TYPES,
  createDocumentRequest,
  getDocumentById,
  getAllDocuments,
  searchDocuments,
  updateDocumentStatus,
  approveDocument,
  denyDocument,
  cancelDocument,
  confirmPayment,
  releaseDocument,
  deleteDocument,
  getDocumentStatistics,
};