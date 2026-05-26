// src/components/residents/ResidentFormModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import { addTileLayer } from '../../utils/mapTiles';
import {
  X, Save, Loader, User, MapPin, Phone, Briefcase, Heart, Shield,
  ChevronRight, ChevronLeft, Navigation, Search, CheckCircle,
  AlertCircle, Info, Lightbulb, Target
} from 'lucide-react';
import { useResidents } from '../../hooks/useResidents';
import { usePurokBoundaries } from '../../hooks/usePurokBoundaries';

const PUROKS = ['Purok 1','Purok 2','Purok 3','Purok 4','Purok 5',
                'Purok 6','Purok 7','Purok 8','Purok 9','Purok 10'];

const tabs = [
  { id: 'personal',   label: 'Personal Info',     icon: User,     desc: 'Name, birthday, gender' },
  { id: 'contact',    label: 'Contact & Location', icon: MapPin,   desc: 'Phone, address, GPS' },
  { id: 'status',     label: 'Status & IDs',       icon: Shield,   desc: 'Voter, PWD, 4Ps, Senior' },
  { id: 'employment', label: 'Employment',          icon: Briefcase,desc: 'Job, income' },
  { id: 'emergency',  label: 'Emergency Contact',  icon: Heart,    desc: 'Who to call in crisis' },
];

// Smart recommendation tips per tab
const TAB_TIPS = {
  personal: [
    'Birthday auto-calculates age and flags Senior Citizen (60+)',
    'All fields marked * are required to save',
    'Nickname is optional but helps staff identify the resident',
  ],
  contact: [
    'Click "Use My Location" to auto-fill GPS coordinates',
    'Or search an address below the map to pin the exact location',
    'Mobile number format: 09XX XXX XXXX or +639XX XXX XXXX',
  ],
  status: [
    'Senior Citizen is auto-checked if birthday shows age 60+',
    'Check all that apply — each tag enables targeted aid programs',
    'ID numbers appear only after checking the matching status',
  ],
  employment: [
    'Income data helps determine eligibility for indigency certificates',
    '"Student" — enter school name in the Institution field',
    'OFW status links to special welfare programs',
  ],
  emergency: [
    'This contact is used during DRRM emergencies and health alerts',
    'Make sure the phone number is active and reachable',
  ],
};

const Field = ({ label, required, error, hint, children }) => (
  <div className="form-group" style={{ margin: 0 }}>
    <label className="form-label">
      {label}{required && <span style={{ color: '#ef4444' }}> *</span>}
    </label>
    {children}
    {hint && !error && (
      <span style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3, display: 'block' }}>{hint}</span>
    )}
    {error && (
      <span style={{ fontSize: 11.5, color: '#ef4444', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
        <AlertCircle size={11} /> {error}
      </span>
    )}
  </div>
);

const G2 = ({ children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>{children}</div>
);

// Mini map component using Leaflet
function LocationMapPicker({ lat, lng, onPick, boundariesLoaded }) {
  const mapRef    = useRef(null);
  const leafletRef = useRef(null);
  const markerRef  = useRef(null);
  const [search, setSearch]   = useState('');
  const [searching, setSrch]  = useState(false);
  const [gpsLoading, setGps]  = useState(false);
  const [gpsErr, setGpsErr]   = useState('');

  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = () => {
      if (!window.L) return;
      if (leafletRef.current) return;

      const centerLat = lat || 10.3157;
      const centerLng = lng || 123.8854;

      const map = window.L.map(mapRef.current, { zoomControl: true }).setView([centerLat, centerLng], lat ? 17 : 14);
      addTileLayer(map);

      leafletRef.current = map;

      if (lat && lng) {
        markerRef.current = window.L.marker([lat, lng]).addTo(map);
      }

      map.on('click', async (e) => {
        const { lat: la, lng: lo } = e.latlng;
        if (markerRef.current) markerRef.current.setLatLng([la, lo]);
        else markerRef.current = window.L.marker([la, lo]).addTo(map);
        const laStr = la.toFixed(6), loStr = lo.toFixed(6);
        try {
          const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${laStr}&lon=${loStr}&addressdetails=1`);
          const data = await res.json();
          if (data && data.address) {
            const a = data.address;
            const street = [a.road, a.pedestrian, a.footway].filter(Boolean)[0] || '';
            const full = [a.house_number, street, a.suburb || a.neighbourhood || a.village, a.city || a.town || a.municipality].filter(Boolean).join(', ');
            onPick(laStr, loStr, { street, fullAddress: full });
          } else { onPick(laStr, loStr, {}); }
        } catch { onPick(laStr, loStr, {}); }
      });
    };

    if (!window.L) {
      // Load Leaflet CSS
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id   = 'leaflet-css';
        link.rel  = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }
      // Load Leaflet JS
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }

    return () => {
      if (leafletRef.current) {
        leafletRef.current.remove();
        leafletRef.current = null;
        markerRef.current  = null;
      }
    };
  }, []);

  // Update marker when lat/lng props change externally
  useEffect(() => {
    if (!leafletRef.current || !lat || !lng) return;
    const ll = [parseFloat(lat), parseFloat(lng)];
    if (markerRef.current) markerRef.current.setLatLng(ll);
    else markerRef.current = window.L.marker(ll).addTo(leafletRef.current);
    leafletRef.current.setView(ll, 17);
  }, [lat, lng]);

  const reverseGeocode = async (la, lo) => {
    try {
      const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${la}&lon=${lo}&addressdetails=1`);
      const data = await res.json();
      if (data && data.address) {
        const a = data.address;
        const street = [a.road, a.pedestrian, a.footway].filter(Boolean)[0] || '';
        const full = [a.house_number, street, a.suburb || a.neighbourhood || a.village, a.city || a.town || a.municipality].filter(Boolean).join(', ');
        onPick(la, lo, { street, fullAddress: full });
      } else { onPick(la, lo, {}); }
    } catch { onPick(la, lo, {}); }
  };

  const handleGPS = () => {
    setGpsErr('');
    if (!navigator.geolocation) { setGpsErr('Geolocation not supported by your browser.'); return; }
    setGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const la = pos.coords.latitude.toFixed(6);
        const lo = pos.coords.longitude.toFixed(6);
        await reverseGeocode(la, lo);
        setGps(false);
      },
      () => {
        setGpsErr('Could not get location. Please allow location access or pin manually.');
        setGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearch = async () => {
    if (!search.trim()) return;
    setSrch(true);
    try {
      const res  = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(search + ', Cebu, Philippines')}&limit=1`);
      const data = await res.json();
      if (data.length > 0) {
        const la = parseFloat(data[0].lat).toFixed(6);
        const lo = parseFloat(data[0].lon).toFixed(6);
        await reverseGeocode(la, lo);
      } else {
        setGpsErr('Address not found. Try a more specific address.');
      }
    } catch { setGpsErr('Search failed. Check internet connection.'); }
    setSrch(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* GPS + Search bar */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={handleGPS} disabled={gpsLoading}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, border: '1.5px solid #3b82f6', background: '#eff6ff', color: '#2563eb', cursor: 'pointer', fontSize: 12, fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' }}>
          {gpsLoading ? <Loader size={13} className="animate-spin" /> : <Navigation size={13} />}
          {gpsLoading ? 'Getting location...' : 'Use My Location'}
        </button>
        <div style={{ flex: 1, display: 'flex', gap: 6 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Search address (e.g. Purok 3, Labangon)" className="form-input" style={{ flex: 1, fontSize: 12 }} />
          <button type="button" onClick={handleSearch} disabled={searching}
            style={{ padding: '7px 10px', borderRadius: 8, border: 'none', background: '#1d4ed8', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {searching ? <Loader size={13} className="animate-spin" /> : <Search size={13} />}
          </button>
        </div>
      </div>

      {gpsErr && (
        <div style={{ fontSize: 11.5, color: '#dc2626', background: '#fee2e2', padding: '6px 10px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <AlertCircle size={11} /> {gpsErr}
        </div>
      )}

      {/* Map container */}
      <div ref={mapRef} style={{ height: 200, borderRadius: 10, border: '1.5px solid #e2e8f0', overflow: 'hidden', zIndex: 0 }} />

      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, textAlign: 'center' }}>
        Click anywhere on the map to pin the exact location
      </p>

      {/* Coordinate display */}
      {lat && lng && (
        <div style={{ display: 'flex', gap: 8, padding: '8px 12px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
          <CheckCircle size={14} color="#16a34a" style={{ flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 12, color: '#166534' }}>
            Location pinned: <strong>{lat}, {lng}</strong> — address and purok auto-filled above
            {!boundariesLoaded && ' (loading purok boundaries…)'}
          </span>
        </div>
      )}
    </div>
  );
}

const ResidentFormModal = ({ isOpen, onClose, resident = null, onSuccess }) => {
  const { create, update, loading } = useResidents();
  const { getPurokForCoords, loaded: boundariesLoaded } = usePurokBoundaries();
  const isEdit    = !!resident;
  const [activeTab, setActiveTab] = useState('personal');
  const [errors,    setErrors]    = useState({});
  const [showTip,   setShowTip]   = useState(true);

  const emptyForm = {
    firstName: '', middleName: '', lastName: '', suffix: '', nickname: '',
    birthDate: '', gender: '', civilStatus: '', nationality: 'Filipino', religion: '', bloodType: '',
    email: '', mobileNumber: '', landlineNumber: '',
    purok: '', block: '', lot: '', street: '', fullAddress: '',
    isVoter: false, voterIdNumber: '', isPWD: false, pwdIdNumber: '',
    isSeniorCitizen: false, seniorCitizenIdNumber: '', is4Ps: false, isIndigent: false, isOFW: false,
    employmentStatus: 'Unemployed', occupation: '', employer: '', monthlyIncome: '',
    emergencyContactName: '', emergencyContactRelationship: '', emergencyContactNumber: '',
    latitude: '', longitude: '',
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (resident) {
      const p = resident.personalInfo || {}, c = resident.contactInfo || {},
            a = resident.address || {}, sf = resident.statusFlags || {},
            em = resident.employment || {}, ec = resident.emergencyContact || {};
      setForm({
        firstName: p.firstName||'', middleName: p.middleName||'', lastName: p.lastName||'',
        suffix: p.suffix||'', nickname: p.nickname||'',
        birthDate: p.birthDate?.toDate?.()?.toISOString().split('T')[0] || '',
        gender: p.gender||'', civilStatus: p.civilStatus||'',
        nationality: p.nationality||'Filipino', religion: p.religion||'', bloodType: p.bloodType||'',
        email: c.email||'', mobileNumber: c.mobileNumber||'', landlineNumber: c.landlineNumber||'',
        purok: a.purok||'', block: a.block||'', lot: a.lot||'', street: a.street||'', fullAddress: a.fullAddress||'',
        latitude:  a.coordinates?.latitude  || '',
        longitude: a.coordinates?.longitude || '',
        isVoter: sf.isVoter||false, voterIdNumber: sf.voterIdNumber||'',
        isPWD: sf.isPWD||false, pwdIdNumber: sf.pwdIdNumber||'',
        isSeniorCitizen: sf.isSeniorCitizen||false, seniorCitizenIdNumber: sf.seniorCitizenIdNumber||'',
        is4Ps: sf.is4Ps||false, isIndigent: sf.isIndigent||false, isOFW: sf.isOFW||false,
        employmentStatus: em.status||'Unemployed', occupation: em.occupation||'',
        employer: em.employer||'', monthlyIncome: em.monthlyIncome||'',
        emergencyContactName: ec.name||'', emergencyContactRelationship: ec.relationship||'',
        emergencyContactNumber: ec.contactNumber||'',
      });
    } else {
      setForm(emptyForm);
    }
    setActiveTab('personal');
    setErrors({});
    setShowTip(true);
  }, [resident, isOpen]);

  // Auto-calc senior
  useEffect(() => {
    if (!form.birthDate) return;
    const bd = new Date(form.birthDate), today = new Date();
    let age = today.getFullYear() - bd.getFullYear();
    if (today.getMonth() < bd.getMonth() || (today.getMonth() === bd.getMonth() && today.getDate() < bd.getDate())) age--;
    if (age >= 60 && !form.isSeniorCitizen) setForm(p => ({ ...p, isSeniorCitizen: true }));
  }, [form.birthDate]);

  // Auto-build address
  useEffect(() => {
    const parts = [form.lot && `Lot ${form.lot}`, form.block && `Block ${form.block}`, form.street, form.purok].filter(Boolean);
    if (parts.length) setForm(p => ({ ...p, fullAddress: parts.join(', ') }));
  }, [form.purok, form.block, form.lot, form.street]);

  const set = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }));
  };

  const calcAge = () => {
    if (!form.birthDate) return 0;
    const bd = new Date(form.birthDate), today = new Date();
    let age = today.getFullYear() - bd.getFullYear();
    if (today.getMonth() < bd.getMonth() || (today.getMonth() === bd.getMonth() && today.getDate() < bd.getDate())) age--;
    return age;
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim())  e.lastName  = 'Last name is required';
    if (!form.birthDate)        e.birthDate  = 'Birth date is required';
    if (!form.gender)           e.gender     = 'Please select gender';
    if (!form.civilStatus)      e.civilStatus = 'Please select civil status';
    if (!form.purok)            e.purok      = 'Please select a Purok';
    if (form.mobileNumber && !/^(09|\+639)\d{9}$/.test(form.mobileNumber.replace(/\s|-/g, '')))
      e.mobileNumber = 'Invalid format — use 09XX XXX XXXX';
    setErrors(e);
    if (Object.keys(e).length) {
      const tabMap = { firstName:'personal', lastName:'personal', birthDate:'personal', gender:'personal', civilStatus:'personal', purok:'contact', mobileNumber:'contact' };
      const first = Object.keys(e)[0];
      if (tabMap[first]) setActiveTab(tabMap[first]);
    }
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = { ...form, age: calcAge() };
    const result = isEdit
      ? await update(resident.id, {
          'personalInfo.firstName': payload.firstName, 'personalInfo.middleName': payload.middleName,
          'personalInfo.lastName': payload.lastName, 'personalInfo.suffix': payload.suffix,
          'personalInfo.nickname': payload.nickname,
          'personalInfo.birthDate': payload.birthDate ? new Date(payload.birthDate) : null,
          'personalInfo.age': payload.age, 'personalInfo.gender': payload.gender,
          'personalInfo.civilStatus': payload.civilStatus, 'personalInfo.nationality': payload.nationality,
          'personalInfo.religion': payload.religion, 'personalInfo.bloodType': payload.bloodType,
          'contactInfo.email': payload.email, 'contactInfo.mobileNumber': payload.mobileNumber,
          'contactInfo.landlineNumber': payload.landlineNumber,
          'address.purok': payload.purok, 'address.block': payload.block, 'address.lot': payload.lot,
          'address.street': payload.street, 'address.fullAddress': payload.fullAddress,
          'address.coordinates.latitude':  payload.latitude  ? Number(payload.latitude)  : null,
          'address.coordinates.longitude': payload.longitude ? Number(payload.longitude) : null,
          'statusFlags.isVoter': payload.isVoter, 'statusFlags.voterIdNumber': payload.voterIdNumber,
          'statusFlags.isPWD': payload.isPWD, 'statusFlags.pwdIdNumber': payload.pwdIdNumber,
          'statusFlags.isSeniorCitizen': payload.isSeniorCitizen, 'statusFlags.seniorCitizenIdNumber': payload.seniorCitizenIdNumber,
          'statusFlags.is4Ps': payload.is4Ps, 'statusFlags.isIndigent': payload.isIndigent, 'statusFlags.isOFW': payload.isOFW,
          'employment.status': payload.employmentStatus, 'employment.occupation': payload.occupation,
          'employment.employer': payload.employer, 'employment.monthlyIncome': payload.monthlyIncome || 0,
          'emergencyContact.name': payload.emergencyContactName,
          'emergencyContact.relationship': payload.emergencyContactRelationship,
          'emergencyContact.contactNumber': payload.emergencyContactNumber,
        })
      : await create(payload);

    if (result.success) { onSuccess?.(); onClose(); }
    else alert('Error: ' + result.error);
  };

  if (!isOpen) return null;

  const inp = (name, placeholder, type = 'text', extra = {}) => (
    <input type={type} name={name} value={form[name]} onChange={set} disabled={loading}
      className={`form-input ${errors[name] ? 'error' : ''}`} placeholder={placeholder} {...extra} />
  );

  const sel = (name, opts, placeholder = 'Select...') => (
    <select name={name} value={form[name]} onChange={set} disabled={loading}
      className={`form-select ${errors[name] ? 'error' : ''}`}>
      <option value="">{placeholder}</option>
      {opts.map(o => <option key={o.v || o} value={o.v || o}>{o.l || o}</option>)}
    </select>
  );

  const chk = (name, label, description = '') => (
    <label style={{ display:'flex', alignItems:'flex-start', gap:10, cursor:'pointer', padding:'10px 12px', borderRadius:10, background: form[name] ? '#eff6ff' : '#f8fafc', border:`1.5px solid ${form[name] ? '#bfdbfe' : '#e2e8f0'}`, transition:'all 0.15s' }}>
      <input type="checkbox" name={name} checked={form[name]} onChange={set} style={{ width:16, height:16, cursor:'pointer', marginTop:2, flexShrink:0 }} />
      <div>
        <span style={{ fontSize:13, fontWeight:600, color: form[name] ? '#1d4ed8' : '#374151', display:'block' }}>{label}</span>
        {description && <span style={{ fontSize:11, color:'#94a3b8' }}>{description}</span>}
      </div>
    </label>
  );

  const age = calcAge();
  const tabIdx = tabs.findIndex(t => t.id === activeTab);
  const tips   = TAB_TIPS[activeTab] || [];

  const tabContent = {
    personal: (
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <G2>
          <Field label="First Name" required error={errors.firstName}>{inp('firstName','Juan')}</Field>
          <Field label="Last Name" required error={errors.lastName}>{inp('lastName','Dela Cruz')}</Field>
        </G2>
        <G2>
          <Field label="Middle Name">{inp('middleName','Santos')}</Field>
          <Field label="Suffix">{sel('suffix',['Jr.','Sr.','II','III','IV'])}</Field>
        </G2>
        <G2>
          <Field label="Nickname / Alias">{inp('nickname','Juan')}</Field>
          <Field label="Blood Type">{sel('bloodType',['A+','A-','B+','B-','AB+','AB-','O+','O-'])}</Field>
        </G2>
        <G2>
          <Field label="Birth Date" required error={errors.birthDate} hint={form.birthDate ? `Age: ${age} years old${age >= 60 ? ' · Auto-tagged Senior Citizen' : ''}` : 'Used to auto-calculate age'}>
            {inp('birthDate','','date')}
          </Field>
          <Field label="Gender" required error={errors.gender}>
            {sel('gender',['Male','Female'],'Select gender...')}
          </Field>
        </G2>
        <G2>
          <Field label="Civil Status" required error={errors.civilStatus}>
            {sel('civilStatus',['Single','Married','Widowed','Separated','Annulled'])}
          </Field>
          <Field label="Nationality">{inp('nationality','Filipino')}</Field>
        </G2>
        <G2>
          <Field label="Religion">{inp('religion','Roman Catholic')}</Field>
        </G2>
      </div>
    ),

    contact: (
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <Field label="Mobile Number" error={errors.mobileNumber} hint="Format: 09XX XXX XXXX or +639XX XXX XXXX">
          {inp('mobileNumber','09XX XXX XXXX','tel')}
        </Field>
        <G2>
          <Field label="Landline">{inp('landlineNumber','(032) XXX-XXXX','tel')}</Field>
          <Field label="Email Address">{inp('email','juan@email.com','email')}</Field>
        </G2>
        <div style={{ height:1, background:'#f1f5f9', margin:'2px 0' }} />
        <G2>
          <Field label="Purok" required error={errors.purok} hint="Which purok does this resident belong to?">
            {sel('purok', PUROKS, 'Select Purok...')}
          </Field>
          <Field label="Street">{inp('street','Sampaguita St.')}</Field>
        </G2>
        <G2>
          <Field label="Block #">{inp('block','1')}</Field>
          <Field label="Lot #">{inp('lot','5')}</Field>
        </G2>
        <Field label="Full Address" hint="Auto-generated from the fields above — you can edit manually">
          {inp('fullAddress','e.g. Lot 5, Block 1, Sampaguita St., Purok 3')}
        </Field>
        <div style={{ height:1, background:'#f1f5f9', margin:'2px 0' }} />
        {/* GPS / Map section */}
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:2 }}>
          <div style={{ width:28, height:28, borderRadius:8, background:'linear-gradient(135deg,#2563eb,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Target size={14} color="#fff"/>
          </div>
          <div>
            <p style={{ margin:0, fontWeight:700, fontSize:13, color:'#1e293b' }}>Geotagging — Pin Exact Location</p>
            <p style={{ margin:0, fontSize:11, color:'#94a3b8' }}>Optional but enables accurate household mapping</p>
          </div>
        </div>
        <LocationMapPicker
          lat={form.latitude}
          lng={form.longitude}
          boundariesLoaded={boundariesLoaded}
          onPick={(la, lo, addr = {}) => {
            const detectedPurok = getPurokForCoords(parseFloat(la), parseFloat(lo));
            setForm(p => ({
              ...p,
              latitude:  la,
              longitude: lo,
              ...(addr.street    && !p.street ? { street:      addr.street     } : {}),
              ...(addr.fullAddress            ? { fullAddress: addr.fullAddress } : {}),
              ...(detectedPurok               ? { purok:       detectedPurok   } : {}),
            }));
          }}
        />
        <G2>
          <Field label="Latitude" hint="Auto-filled by map or GPS">
            <input type="number" name="latitude" value={form.latitude||''} onChange={set}
              disabled={loading} className="form-input" placeholder="10.316300" step="0.000001" />
          </Field>
          <Field label="Longitude" hint="Auto-filled by map or GPS">
            <input type="number" name="longitude" value={form.longitude||''} onChange={set}
              disabled={loading} className="form-input" placeholder="123.885400" step="0.000001" />
          </Field>
        </G2>
      </div>
    ),

    status: (
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
          {chk('isVoter',      'Registered Voter',              'Has a voter ID registered')}
          {chk('isPWD',        'Person with Disability (PWD)',  'Entitled to PWD benefits')}
          {chk('isSeniorCitizen','Senior Citizen (60+)',         age >= 60 ? 'Auto-tagged from birthday' : 'Age 60 and above')}
          {chk('is4Ps',        '4Ps Beneficiary',               'Pantawid Pamilyang Pilipino Program')}
          {chk('isIndigent',   'Indigent',                      'Qualifies for indigency certificate')}
          {chk('isOFW',        'Overseas Filipino Worker',      'Currently working abroad')}
        </div>
        {(form.isVoter || form.isPWD || form.isSeniorCitizen) && (
          <>
            <div style={{ height:1, background:'#f1f5f9' }} />
            <p style={{ margin:0, fontSize:12, fontWeight:600, color:'#64748b' }}>ID Numbers</p>
            {form.isVoter       && <Field label="Voter ID Number" hint="Found on your voter ID card">{inp('voterIdNumber','VID-XXXXXX')}</Field>}
            {form.isPWD         && <Field label="PWD ID Number">{inp('pwdIdNumber','PWD-XXXXXX')}</Field>}
            {form.isSeniorCitizen && <Field label="Senior Citizen ID Number">{inp('seniorCitizenIdNumber','SC-XXXXXX')}</Field>}
          </>
        )}
        {!form.isVoter && !form.isPWD && !form.isSeniorCitizen && !form.is4Ps && !form.isIndigent && !form.isOFW && (
          <div style={{ textAlign:'center', padding:'20px 0', color:'#94a3b8', fontSize:13 }}>
            Check any applicable status above — ID fields will appear automatically
          </div>
        )}
      </div>
    ),

    employment: (
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <Field label="Employment Status" hint="This affects eligibility for certain barangay documents">
          {sel('employmentStatus',['Employed','Unemployed','Self-employed','Student','Retired','OFW'])}
        </Field>
        {['Employed','Self-employed','OFW'].includes(form.employmentStatus) && <>
          <Field label="Occupation / Job Title" hint="e.g. Teacher, Nurse, Farmer, Driver">
            {inp('occupation','Teacher, Farmer, etc.')}
          </Field>
          <Field label="Employer / Company Name">
            {inp('employer','Company or organization name')}
          </Field>
          <Field label="Monthly Income (₱)" hint="Used to determine eligibility for indigency documents">
            {inp('monthlyIncome','e.g. 15000','number',{ min:0 })}
          </Field>
        </>}
        {form.employmentStatus === 'Student' && (
          <Field label="School / Institution">{inp('employer','Name of school or university')}</Field>
        )}
        {form.employmentStatus === 'Unemployed' && (
          <div style={{ padding:'12px 14px', background:'#fef9c3', borderRadius:10, border:'1px solid #fde68a', fontSize:12.5, color:'#92400e' }}>
            Unemployed residents may qualify for indigency certificates and social welfare programs.
          </div>
        )}
        {form.employmentStatus === 'Retired' && (
          <div style={{ padding:'12px 14px', background:'#eff6ff', borderRadius:10, border:'1px solid #bfdbfe', fontSize:12.5, color:'#1e40af' }}>
            Retired residents above 60 are automatically tagged as Senior Citizens.
          </div>
        )}
      </div>
    ),

    emergency: (
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <div style={{ padding:'12px 16px', background:'#fef2f2', borderRadius:10, border:'1px solid #fecaca', display:'flex', gap:10, alignItems:'flex-start' }}>
          <Heart size={16} color="#dc2626" style={{ flexShrink:0, marginTop:2 }} />
          <div>
            <p style={{ margin:0, fontWeight:600, fontSize:13, color:'#991b1b' }}>Emergency Contact</p>
            <p style={{ margin:'2px 0 0', fontSize:12, color:'#b91c1c' }}>
              This person will be contacted during DRRM emergencies, medical alerts, or incidents involving this resident.
            </p>
          </div>
        </div>
        <Field label="Full Name of Contact Person" hint="e.g. Maria Santos">
          {inp('emergencyContactName','Maria Santos')}
        </Field>
        <Field label="Relationship to Resident">
          {sel('emergencyContactRelationship',['Spouse','Parent','Child','Sibling','Relative','Friend','Guardian'],'Select relationship...')}
        </Field>
        <Field label="Contact Number" hint="Make sure this number is active and reachable 24/7">
          {inp('emergencyContactNumber','09XX XXX XXXX','tel')}
        </Field>
      </div>
    ),
  };

  return (
    <div className="modal-overlay" onClick={() => !loading && onClose()}>
      <div className="modal"
        style={{ maxWidth:700, maxHeight:'94vh', overflow:'hidden', display:'flex', flexDirection:'column' }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ background:'linear-gradient(135deg,#1d4ed8,#4f46e5)', padding:'18px 24px', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:'rgba(255,255,255,0.18)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <User size={18} color="#fff"/>
          </div>
          <div style={{ flex:1 }}>
            <h3 style={{ margin:0, fontSize:15, fontWeight:700, color:'#fff' }}>
              {isEdit ? 'Edit Resident Profile' : 'Add New Resident'}
            </h3>
            <p style={{ margin:0, fontSize:11.5, color:'rgba(255,255,255,0.7)' }}>
              {isEdit ? `Editing: ${resident?.personalInfo?.firstName} ${resident?.personalInfo?.lastName}` : 'Fill in the 5 tabs — only * fields are required'}
            </p>
          </div>
          <button onClick={onClose} disabled={loading}
            style={{ background:'rgba(255,255,255,0.15)', border:'none', borderRadius:8, width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}>
            <X size={16}/>
          </button>
        </div>

        {/* Progress bar */}
        <div style={{ display:'flex', background:'#f8fafc', borderBottom:'1px solid #f1f5f9', flexShrink:0, overflowX:'auto' }}>
          {tabs.map((tab, i) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isDone   = i < tabIdx;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{ display:'flex', alignItems:'center', gap:7, padding:'11px 16px', border:'none', borderBottom:`2.5px solid ${isActive ? '#3b82f6' : isDone ? '#10b981' : 'transparent'}`, background:'none', cursor:'pointer', fontSize:12.5, fontWeight: isActive ? 700 : 500, color: isActive ? '#2563eb' : isDone ? '#059669' : '#94a3b8', whiteSpace:'nowrap', transition:'all 0.15s', flexShrink:0 }}>
                <div style={{ width:20, height:20, borderRadius:'50%', background: isActive ? '#2563eb' : isDone ? '#10b981' : '#e2e8f0', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {isDone ? <CheckCircle size={12} color="#fff"/> : <Icon size={11} color={isActive ? '#fff' : '#94a3b8'}/>}
                </div>
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', flex:1, overflow:'hidden' }}>
          <div style={{ flex:1, overflowY:'auto', padding:'20px 24px', display:'flex', flexDirection:'column', gap:16 }}>

            {/* Smart tip box */}
            {showTip && tips.length > 0 && (
              <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10, padding:'10px 14px', display:'flex', gap:10, alignItems:'flex-start' }}>
                <Lightbulb size={15} color="#16a34a" style={{ flexShrink:0, marginTop:2 }}/>
                <div style={{ flex:1 }}>
                  {tips.map((tip, i) => (
                    <p key={i} style={{ margin: i > 0 ? '4px 0 0' : 0, fontSize:12, color:'#166534', lineHeight:1.5 }}>{tip}</p>
                  ))}
                </div>
                <button type="button" onClick={() => setShowTip(false)}
                  style={{ background:'none', border:'none', cursor:'pointer', color:'#94a3b8', padding:0, flexShrink:0 }}>
                  <X size={13}/>
                </button>
              </div>
            )}

            {tabContent[activeTab]}
          </div>

          {/* Footer */}
          <div style={{ borderTop:'1px solid #f1f5f9', padding:'14px 24px', display:'flex', justifyContent:'space-between', alignItems:'center', background:'#fff', flexShrink:0 }}>
            <div style={{ display:'flex', gap:8 }}>
              {tabIdx > 0 && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab(tabs[tabIdx-1].id)}>
                  <ChevronLeft size={14}/> Back
                </button>
              )}
              {tabIdx < tabs.length - 1 && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab(tabs[tabIdx+1].id)}>
                  Next <ChevronRight size={14}/>
                </button>
              )}
              <span style={{ fontSize:11.5, color:'#94a3b8', alignSelf:'center', marginLeft:4 }}>
                Step {tabIdx+1} of {tabs.length} — {tabs[tabIdx].desc}
              </span>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}
                style={{ background:'linear-gradient(135deg,#1d4ed8,#4f46e5)', border:'none', minWidth:130 }}>
                {loading
                  ? <><Loader size={15} className="animate-spin"/>Saving...</>
                  : <><Save size={15}/>{isEdit ? 'Save Changes' : 'Add Resident'}</>
                }
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResidentFormModal;