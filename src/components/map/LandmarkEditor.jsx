// src/components/map/LandmarkEditor.jsx
// Lets barangay officials set accurate GPS pins for the hall, MRF, and sitios.
// Saved to Firebase so they override the hardcoded cebuBarangays.js data.

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { addTileLayer } from '../../utils/mapTiles';
import {
  MapPin, Save, Plus, Trash2, Loader, CheckCircle,
  AlertCircle, Navigation, Edit2, X, Building2, Recycle, Home,
} from 'lucide-react';

// ── helpers ──────────────────────────────────────────────────────────────────

const PIN_COLORS = { hall: '#1d4ed8', mrf: '#d97706', sitio: '#059669', flood: '#dc2626' };
const PIN_LABELS = { hall: 'Barangay Hall', mrf: 'MRF Facility', sitio: 'Sitio / Zone' };

function makeSvgUrl(color, label) {
  const isSmall = label === 'sitio';
  const w = isSmall ? 22 : 26, h = isSmall ? 30 : 34, cx = w / 2, cy = isSmall ? 7.5 : 9;
  const r = isSmall ? 3 : 4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <path d="M${cx} 0C${cx - 5} 0 ${cx - 9} ${cy - 5} ${cx - 9} ${cy}c0 ${cy + 2} ${9} ${h - cy - 2} ${9} ${h - cy - 2}s${9}-${h - cy - 2 - 6} ${9}-${h - cy - 2}c0-${cy - 5}-${4}-${cy}-${9}-${cy}z" fill="${color}" stroke="#fff" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

// ── mini map for picking a single location ────────────────────────────────────

function PinPicker({ lat, lng, type, onPick, height = 240 }) {
  const mapRef    = useRef(null);
  const leafRef   = useRef(null);
  const markerRef = useRef(null);
  const [gpsLoad, setGpsLoad] = useState(false);
  const [gpsErr,  setGpsErr]  = useState('');
  const [ready,   setReady]   = useState(!!window.L);

  useEffect(() => {
    if (window.L) { setReady(true); return; }
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link');
      l.id = 'leaflet-css'; l.rel = 'stylesheet';
      l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(l);
    }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = () => setReady(true);
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || leafRef.current) return;
    const L   = window.L;
    const clat = lat || 10.3268;
    const clng = lng || 123.9068;
    const map = L.map(mapRef.current, {
      center: [clat, clng],
      zoom: lat ? 17 : 15,
      zoomControl: true,
    });
    addTileLayer(map);

    if (lat && lng) {
      const color = PIN_COLORS[type] || '#059669';
      const icon = L.icon({ iconUrl: makeSvgUrl(color, type), iconSize: [26,34], iconAnchor: [13,34], popupAnchor: [0,-34] });
      markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
    }

    map.on('click', (e) => {
      const { lat: la, lng: lo } = e.latlng;
      const color = PIN_COLORS[type] || '#059669';
      const icon = L.icon({ iconUrl: makeSvgUrl(color, type), iconSize: [26,34], iconAnchor: [13,34], popupAnchor: [0,-34] });
      if (markerRef.current) markerRef.current.setLatLng([la, lo]);
      else markerRef.current = L.marker([la, lo], { icon }).addTo(map);
      onPick(parseFloat(la.toFixed(6)), parseFloat(lo.toFixed(6)));
    });

    leafRef.current = map;
    return () => { if (leafRef.current) { leafRef.current.remove(); leafRef.current = null; markerRef.current = null; } };
  }, [ready]);

  // sync marker when lat/lng change externally
  useEffect(() => {
    if (!leafRef.current || !window.L || !lat || !lng) return;
    const color = PIN_COLORS[type] || '#059669';
    const icon = window.L.icon({ iconUrl: makeSvgUrl(color, type), iconSize: [26,34], iconAnchor: [13,34], popupAnchor: [0,-34] });
    if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
    else markerRef.current = window.L.marker([lat, lng], { icon }).addTo(leafRef.current);
    leafRef.current.setView([lat, lng], 17, { animate: true });
  }, [lat, lng]);

  const handleGPS = () => {
    if (!navigator.geolocation) { setGpsErr('Geolocation not supported.'); return; }
    setGpsLoad(true); setGpsErr('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onPick(parseFloat(pos.coords.latitude.toFixed(6)), parseFloat(pos.coords.longitude.toFixed(6)));
        setGpsLoad(false);
      },
      () => { setGpsErr('Could not get GPS. Allow location access or click on map.'); setGpsLoad(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" onClick={handleGPS} disabled={gpsLoad} style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
          borderRadius: 8, border: '1.5px solid #3b82f6', background: '#eff6ff',
          color: '#2563eb', cursor: 'pointer', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
        }}>
          {gpsLoad ? <Loader size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Navigation size={13} />}
          {gpsLoad ? 'Getting GPS...' : 'Use My Location'}
        </button>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>or click anywhere on the map to drop a pin</span>
      </div>
      {gpsErr && (
        <div style={{ fontSize: 12, color: '#dc2626', background: '#fee2e2', padding: '6px 10px', borderRadius: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
          <AlertCircle size={12} /> {gpsErr}
        </div>
      )}
      <div ref={mapRef} style={{ height, borderRadius: 10, border: '1.5px solid #e2e8f0', overflow: 'hidden' }} />
      {lat && lng ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
          <CheckCircle size={14} color="#16a34a" />
          <span style={{ fontSize: 12, color: '#166534', fontWeight: 500 }}>
            Pinned at <strong>{lat}, {lng}</strong>
          </span>
        </div>
      ) : (
        <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '6px 0' }}>
          No pin set yet — click the map or use GPS above
        </div>
      )}
    </div>
  );
}

// ── overview map showing all saved landmarks ──────────────────────────────────

function OverviewMap({ landmarks, height = 300 }) {
  const mapRef  = useRef(null);
  const leafRef = useRef(null);
  const [ready, setReady] = useState(!!window.L);

  useEffect(() => {
    if (window.L) { setReady(true); return; }
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link');
      l.id = 'leaflet-css'; l.rel = 'stylesheet';
      l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(l);
    }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = () => setReady(true);
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || leafRef.current) return;
    const L   = window.L;
    const map = L.map(mapRef.current, { center: [10.3268, 123.9068], zoom: 15, zoomControl: true });
    addTileLayer(map);
    leafRef.current = map;
    return () => { if (leafRef.current) { leafRef.current.remove(); leafRef.current = null; } };
  }, [ready]);

  // redraw markers whenever landmarks change
  useEffect(() => {
    const map = leafRef.current;
    const L   = window.L;
    if (!map || !L) return;

    // clear old
    map.eachLayer(layer => { if (layer instanceof L.Marker) map.removeLayer(layer); });

    const placed = landmarks.filter(lm => lm.lat && lm.lng);
    placed.forEach(lm => {
      const color = PIN_COLORS[lm.type] || '#059669';
      const icon = L.icon({ iconUrl: makeSvgUrl(color, lm.type), iconSize: [26,34], iconAnchor: [13,34], popupAnchor: [0,-34] });
      L.marker([lm.lat, lm.lng], { icon })
        .bindPopup(`<div style="font-family:sans-serif;font-size:13px"><strong>${lm.name}</strong><br/><span style="color:#64748b;font-size:11px">${PIN_LABELS[lm.type] || lm.type} · ${lm.lat.toFixed(5)}, ${lm.lng.toFixed(5)}</span></div>`)
        .addTo(map);
    });

    if (placed.length > 1) {
      try { map.fitBounds(L.latLngBounds(placed.map(p => [p.lat, p.lng])), { padding: [40, 40] }); }
      catch (_) {}
    } else if (placed.length === 1) {
      map.setView([placed[0].lat, placed[0].lng], 16);
    }
  }, [landmarks, ready]);

  if (!ready) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
        <Loader size={20} color="#3b82f6" style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return <div ref={mapRef} style={{ height, borderRadius: 12, border: '1.5px solid #e2e8f0', overflow: 'hidden' }} />;
}

// ── modal for editing a single landmark ──────────────────────────────────────

function LandmarkModal({ landmark, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    name: landmark?.name || '',
    type: landmark?.type || 'sitio',
    lat:  landmark?.lat  || null,
    lng:  landmark?.lng  || null,
  });

  const canSave = form.name.trim() && form.lat && form.lng;

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.35)', zIndex: 1100 }} />
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        zIndex: 1101, width: '100%', maxWidth: 560, maxHeight: '92vh',
        background: '#fff', borderRadius: 18, boxShadow: '0 24px 64px rgba(0,0,0,.18)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* header */}
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MapPin size={18} color="#2563eb" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{landmark ? 'Edit Landmark' : 'Add Landmark'}</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>Drag the pin or use GPS for accuracy</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', display: 'flex' }}><X size={20} /></button>
        </div>

        {/* body */}
        <div style={{ overflowY: 'auto', padding: '20px 22px', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Name + Type */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Landmark Name <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                className="form-input"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Apas Barangay Hall"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Type <span style={{ color: '#ef4444' }}>*</span></label>
              <select className="form-select" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                <option value="hall">Barangay Hall</option>
                <option value="mrf">MRF Facility</option>
                <option value="sitio">Sitio / Zone / Purok</option>
              </select>
            </div>
          </div>

          {/* type pill display */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: PIN_COLORS[form.type] }} />
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Will appear as a <strong style={{ color: PIN_COLORS[form.type] }}>{PIN_LABELS[form.type]}</strong> pin on the map
            </span>
          </div>

          {/* map picker */}
          <div className="form-group">
            <label className="form-label">Pin Location on Map <span style={{ color: '#ef4444' }}>*</span></label>
            <PinPicker
              lat={form.lat}
              lng={form.lng}
              type={form.type}
              onPick={(la, lo) => setForm(p => ({ ...p, lat: la, lng: lo }))}
              height={220}
            />
          </div>

          {/* manual coords */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input
                className="form-input"
                type="number"
                step="0.000001"
                value={form.lat || ''}
                onChange={e => setForm(p => ({ ...p, lat: parseFloat(e.target.value) || null }))}
                placeholder="e.g. 10.326800"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input
                className="form-input"
                type="number"
                step="0.000001"
                value={form.lng || ''}
                onChange={e => setForm(p => ({ ...p, lng: parseFloat(e.target.value) || null }))}
                placeholder="e.g. 123.906800"
              />
            </div>
          </div>
          <p style={{ fontSize: 11.5, color: '#94a3b8', margin: 0 }}>
            You can also type coordinates directly if you have them from Google Maps or a GPS device.
          </p>
        </div>

        {/* footer */}
        <div style={{ padding: '14px 22px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
          <button className="btn btn-secondary btn-md" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn btn-primary btn-md" onClick={() => onSave(form)} disabled={saving || !canSave}>
            {saving
              ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />Saving...</>
              : <><Save size={14} />Save Landmark</>
            }
          </button>
        </div>
      </div>
    </>
  );
}

// ── main exported component ───────────────────────────────────────────────────

export default function LandmarkEditor({ barangayName, landmarks, onSave }) {
  const [editingIdx, setEditingIdx] = useState(null); // null = closed, -1 = new
  const [saving, setSaving]         = useState(false);
  const [deleteIdx, setDeleteIdx]   = useState(null);
  const [toast, setToast]           = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async (form) => {
    setSaving(true);
    const updated = [...landmarks];
    const entry = {
      id:   editingIdx === -1 ? Date.now().toString() : landmarks[editingIdx]?.id || Date.now().toString(),
      name: form.name.trim(),
      type: form.type,
      lat:  form.lat,
      lng:  form.lng,
    };
    if (editingIdx === -1) updated.push(entry);
    else updated[editingIdx] = entry;

    const result = await onSave(updated);
    setSaving(false);
    if (result?.success !== false) {
      setEditingIdx(null);
      showToast('Landmark saved successfully!');
    } else {
      showToast('Failed to save. Try again.', 'error');
    }
  };

  const handleDelete = async (idx) => {
    setDeleteIdx(null);
    const updated = landmarks.filter((_, i) => i !== idx);
    const result = await onSave(updated);
    if (result?.success !== false) showToast('Landmark removed.');
    else showToast('Failed to delete.', 'error');
  };

  const typeIcon = (type) => {
    if (type === 'hall') return <Building2 size={14} color={PIN_COLORS.hall} />;
    if (type === 'mrf')  return <Recycle   size={14} color={PIN_COLORS.mrf}  />;
    return <Home size={14} color={PIN_COLORS.sitio} />;
  };

  const editingLandmark = editingIdx === -1 ? null : editingIdx != null ? landmarks[editingIdx] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* info banner */}
      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <MapPin size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#1e40af', marginBottom: 2 }}>
            Official Landmark Pins for {barangayName || 'your barangay'}
          </div>
          <div style={{ fontSize: 12, color: '#3b82f6' }}>
            These pinpoints override the default coordinates on all maps in the system. Add the barangay hall, MRF facility, and each sitio/purok. Walk to the actual spot and tap <strong>Use My Location</strong> for best accuracy.
          </div>
        </div>
      </div>

      {/* overview map */}
      {landmarks.length > 0 && (
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Live Preview</div>
          <OverviewMap landmarks={landmarks} height={280} />
        </div>
      )}

      {/* list */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>
            Saved Landmarks <span style={{ fontSize: 12, fontWeight: 400, color: '#94a3b8', marginLeft: 4 }}>({landmarks.length})</span>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setEditingIdx(-1)}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={14} /> Add Landmark
          </button>
        </div>

        {landmarks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 20px', background: '#f8fafc', borderRadius: 12, border: '2px dashed #e2e8f0' }}>
            <MapPin size={28} color="#cbd5e1" style={{ marginBottom: 10 }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 4 }}>No landmarks set yet</div>
            <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 14 }}>
              Add the barangay hall, MRF, and sitios so the map shows accurate pinpoints.
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setEditingIdx(-1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Plus size={13} /> Add First Landmark
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {landmarks.map((lm, idx) => (
              <div key={lm.id || idx} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                background: '#f8fafc', borderRadius: 10, border: '1px solid #f1f5f9',
                transition: 'border-color .15s',
              }}>
                {/* type dot */}
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#fff', border: `2px solid ${PIN_COLORS[lm.type] || '#e2e8f0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {typeIcon(lm.type)}
                </div>

                {/* info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {lm.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, color: '#fff', background: PIN_COLORS[lm.type] || '#64748b', padding: '1px 7px', borderRadius: 4, fontWeight: 500 }}>
                      {PIN_LABELS[lm.type] || lm.type}
                    </span>
                    {lm.lat && lm.lng ? (
                      <span style={{ fontSize: 11, color: '#10b981', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <CheckCircle size={10} /> {lm.lat.toFixed(5)}, {lm.lng.toFixed(5)}
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: '#f59e0b' }}>No pin set</span>
                    )}
                  </div>
                </div>

                {/* actions */}
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    onClick={() => setEditingIdx(idx)}
                    title="Edit"
                    style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => setDeleteIdx(idx)}
                    title="Delete"
                    style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #fee2e2', background: '#fff8f8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* edit/add modal */}
      {editingIdx !== null && (
        <LandmarkModal
          landmark={editingLandmark}
          onClose={() => setEditingIdx(null)}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {/* delete confirm */}
      {deleteIdx !== null && (
        <>
          <div onClick={() => setDeleteIdx(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.3)', zIndex: 1100 }} />
          <div style={{
            position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
            zIndex: 1101, background: '#fff', borderRadius: 14, padding: 24, maxWidth: 360, width: '90%',
            boxShadow: '0 16px 40px rgba(0,0,0,.15)', textAlign: 'center',
          }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Trash2 size={22} color="#dc2626" />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>Remove Landmark?</div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
              "<strong>{landmarks[deleteIdx]?.name}</strong>" will be removed from the map.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn btn-secondary btn-md" onClick={() => setDeleteIdx(null)}>Cancel</button>
              <button className="btn btn-danger btn-md" onClick={() => handleDelete(deleteIdx)}>Remove</button>
            </div>
          </div>
        </>
      )}

      {/* toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
          border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
          borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,.1)',
          fontSize: 14, fontWeight: 500,
          color: toast.type === 'error' ? '#dc2626' : '#166534',
        }}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}