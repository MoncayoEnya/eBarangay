// src/components/map/PurokBoundaryEditor.jsx
// Lets barangay admins draw polygon boundaries for each Purok on the map.
// Saved to Firestore → used by ResidentFormModal to auto-detect Purok from GPS.

import React, { useEffect, useRef, useState } from 'react';
import { addTileLayer } from '../../utils/mapTiles';
import { savePurokBoundaries } from '../../services/purokBoundaryService';
import {
  MapPin, Save, Plus, Trash2, Loader, CheckCircle,
  AlertCircle, X, Edit2, Layers, MousePointer, Info,
} from 'lucide-react';

const PUROK_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1',
];

// ── Map with polygon drawing ──────────────────────────────────────────────────
function BoundaryMap({ boundaries, activePurok, onPolygonUpdate, center }) {
  const mapRef    = useRef(null);
  const leafRef   = useRef(null);
  const layersRef = useRef({});   // purokId → L.polygon
  const tempRef   = useRef([]);   // temp markers while drawing
  const [ready,   setReady]   = useState(!!window.L);
  const [drawing, setDrawing] = useState(false);
  const drawingRef = useRef(false);
  const pointsRef  = useRef([]);

  // Load Leaflet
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

  // Init map
  useEffect(() => {
    if (!ready || !mapRef.current || leafRef.current) return;
    const L   = window.L;
    const lat = center?.lat || 10.3268;
    const lng = center?.lng || 123.9068;
    const map = L.map(mapRef.current, { center: [lat, lng], zoom: 15, zoomControl: true });
    addTileLayer(map);
    leafRef.current = map;

    map.on('click', (e) => {
      if (!drawingRef.current) return;
      const { lat: la, lng: lo } = e.latlng;
      pointsRef.current.push({ lat: la, lng: lo });
      // Draw a small marker for each click
      const dot = L.circleMarker([la, lo], {
        radius: 5, color: '#fff', weight: 2,
        fillColor: drawingRef.currentColor || '#3b82f6', fillOpacity: 1,
      }).addTo(map);
      tempRef.current.push(dot);
      // Preview polyline
      if (pointsRef.current.length > 1) {
        if (drawingRef.previewLine) map.removeLayer(drawingRef.previewLine);
        drawingRef.previewLine = L.polyline(
          pointsRef.current.map(p => [p.lat, p.lng]),
          { color: drawingRef.currentColor || '#3b82f6', weight: 2, dashArray: '5,5' }
        ).addTo(map);
      }
    });

    return () => {
      if (leafRef.current) { leafRef.current.remove(); leafRef.current = null; }
    };
  }, [ready]);

  // Redraw all saved polygons whenever boundaries change
  useEffect(() => {
    const map = leafRef.current;
    const L   = window.L;
    if (!map || !L) return;

    // Remove old polygon layers
    Object.values(layersRef.current).forEach(l => map.removeLayer(l));
    layersRef.current = {};

    boundaries.forEach(b => {
      if (!b.polygon || b.polygon.length < 3) return;
      const latlngs = b.polygon.map(p => [p.lat, p.lng]);
      const poly = L.polygon(latlngs, {
        color:       b.color || '#3b82f6',
        weight:      2,
        fillColor:   b.color || '#3b82f6',
        fillOpacity: activePurok === b.id ? 0.25 : 0.12,
      }).addTo(map);
      poly.bindTooltip(`<strong>${b.name}</strong>`, { permanent: true, direction: 'center', className: 'purok-label' });
      layersRef.current[b.id] = poly;
    });
  }, [boundaries, activePurok, ready]);

  const startDrawing = (purok) => {
    if (!leafRef.current) return;
    // Clear any previous temp markers/lines
    tempRef.current.forEach(m => leafRef.current.removeLayer(m));
    tempRef.current = [];
    if (drawingRef.previewLine) leafRef.current.removeLayer(drawingRef.previewLine);
    pointsRef.current = [];
    drawingRef.current = true;
    drawingRef.currentColor = purok.color;
    setDrawing(true);
    leafRef.current.getContainer().style.cursor = 'crosshair';
  };

  const finishDrawing = (purokId) => {
    if (pointsRef.current.length < 3) {
      alert('Draw at least 3 points to form a polygon.');
      return;
    }
    // Clean up temp layers
    tempRef.current.forEach(m => leafRef.current.removeLayer(m));
    tempRef.current = [];
    if (drawingRef.previewLine) { leafRef.current.removeLayer(drawingRef.previewLine); drawingRef.previewLine = null; }
    drawingRef.current = false;
    setDrawing(false);
    leafRef.current.getContainer().style.cursor = '';
    onPolygonUpdate(purokId, [...pointsRef.current]);
    pointsRef.current = [];
  };

  const cancelDrawing = () => {
    tempRef.current.forEach(m => leafRef.current?.removeLayer(m));
    tempRef.current = [];
    if (drawingRef.previewLine) { leafRef.current?.removeLayer(drawingRef.previewLine); drawingRef.previewLine = null; }
    drawingRef.current = false;
    setDrawing(false);
    if (leafRef.current) leafRef.current.getContainer().style.cursor = '';
    pointsRef.current = [];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <style>{`
        .purok-label {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          font-size: 11px;
          font-weight: 700;
          color: #1e293b;
          text-shadow: 0 0 3px #fff, 0 0 3px #fff;
        }
      `}</style>

      {/* Drawing mode toolbar */}
      {activePurok && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 14px', background: drawing ? '#fef3c7' : '#eff6ff', borderRadius: 8, border: `1.5px solid ${drawing ? '#fde68a' : '#bfdbfe'}` }}>
          {drawing ? (
            <>
              <MousePointer size={14} color="#d97706" />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#92400e', flex: 1 }}>
                Click on the map to place boundary points. Place 3+ points then click "Finish".
              </span>
              <button onClick={() => finishDrawing(activePurok.id)}
                style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                <CheckCircle size={12} /> Finish
              </button>
              <button onClick={cancelDrawing}
                style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: 12, cursor: 'pointer' }}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <div style={{ width: 12, height: 12, borderRadius: 2, background: activePurok.color, flexShrink: 0 }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#1e40af', flex: 1 }}>
                {activePurok.name} selected
                {activePurok.polygon?.length >= 3 ? ' — boundary saved' : ' — no boundary yet'}
              </span>
              <button onClick={() => startDrawing(activePurok)}
                style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Edit2 size={12} /> {activePurok.polygon?.length >= 3 ? 'Redraw' : 'Draw Boundary'}
              </button>
            </>
          )}
        </div>
      )}

      <div ref={mapRef} style={{ height: 380, borderRadius: 12, border: '1.5px solid #e2e8f0', overflow: 'hidden' }} />
      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, textAlign: 'center' }}>
        Select a purok from the list, then click "Draw Boundary" and click around its edges on the map
      </p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function PurokBoundaryEditor({ center, initialBoundaries = [] }) {
  const [boundaries,    setBoundaries]    = useState(initialBoundaries);
  const [activePurok,   setActivePurok]   = useState(null);
  const [saving,        setSaving]        = useState(false);
  const [saved,         setSaved]         = useState(false);
  const [newName,       setNewName]       = useState('');
  const [adding,        setAdding]        = useState(false);

  // Sync if parent passes updated initialBoundaries
  useEffect(() => { setBoundaries(initialBoundaries); }, [initialBoundaries]);

  const handleAddPurok = () => {
    if (!newName.trim()) return;
    const id    = Date.now().toString();
    const color = PUROK_COLORS[boundaries.length % PUROK_COLORS.length];
    const entry = { id, name: newName.trim(), color, polygon: [] };
    setBoundaries(p => [...p, entry]);
    setActivePurok(entry);
    setNewName('');
    setAdding(false);
  };

  const handlePolygonUpdate = (purokId, polygon) => {
    setBoundaries(prev =>
      prev.map(b => b.id === purokId ? { ...b, polygon } : b)
    );
    setSaved(false);
  };

  const handleDelete = (id) => {
    setBoundaries(prev => prev.filter(b => b.id !== id));
    if (activePurok?.id === id) setActivePurok(null);
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await savePurokBoundaries(boundaries);
    setSaving(false);
    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      alert('Failed to save: ' + result.error);
    }
  };

  const activeObj = activePurok ? boundaries.find(b => b.id === activePurok.id) || null : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Info banner */}
      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Info size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#1e40af', marginBottom: 2 }}>
            How to set up Purok boundaries
          </div>
          <div style={{ fontSize: 12, color: '#3b82f6', lineHeight: 1.6 }}>
            1. Add each Purok by name below. &nbsp;
            2. Select a Purok, then click "Draw Boundary". &nbsp;
            3. Click around the edges of that Purok on the map. &nbsp;
            4. Click "Finish" when done. &nbsp;
            5. Save all when finished. &nbsp;
            Once saved, Purok will auto-fill when a resident is geotagged.
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, alignItems: 'start' }}>

        {/* Left — Purok list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 2 }}>
            Puroks <span style={{ fontSize: 12, fontWeight: 400, color: '#94a3b8' }}>({boundaries.length})</span>
          </div>

          {boundaries.length === 0 && !adding && (
            <div style={{ textAlign: 'center', padding: '24px 12px', background: '#f8fafc', borderRadius: 10, border: '2px dashed #e2e8f0' }}>
              <Layers size={24} color="#cbd5e1" style={{ marginBottom: 8 }} />
              <div style={{ fontSize: 12, color: '#94a3b8' }}>No puroks added yet</div>
            </div>
          )}

          {boundaries.map(b => (
            <div key={b.id}
              onClick={() => setActivePurok(b)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                borderRadius: 10, border: `1.5px solid ${activeObj?.id === b.id ? b.color : '#e2e8f0'}`,
                background: activeObj?.id === b.id ? `${b.color}10` : '#f8fafc',
                cursor: 'pointer', transition: 'all .15s',
              }}>
              <div style={{ width: 12, height: 12, borderRadius: 2, background: b.color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.name}
                </div>
                <div style={{ fontSize: 11, color: b.polygon?.length >= 3 ? '#10b981' : '#f59e0b', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}>
                  {b.polygon?.length >= 3
                    ? <><CheckCircle size={10} /> {b.polygon.length} points</>
                    : <><AlertCircle size={10} /> No boundary</>
                  }
                </div>
              </div>
              <button onClick={e => { e.stopPropagation(); handleDelete(b.id); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e1', padding: 2, display: 'flex' }}
                title="Remove purok">
                <Trash2 size={13} />
              </button>
            </div>
          ))}

          {/* Add purok row */}
          {adding ? (
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddPurok(); if (e.key === 'Escape') { setAdding(false); setNewName(''); } }}
                placeholder="e.g. Purok 1"
                className="form-input"
                style={{ flex: 1, fontSize: 13 }}
              />
              <button onClick={handleAddPurok}
                style={{ padding: '0 10px', borderRadius: 7, border: 'none', background: '#2563eb', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                Add
              </button>
              <button onClick={() => { setAdding(false); setNewName(''); }}
                style={{ padding: '0 8px', borderRadius: 7, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer' }}>
                <X size={13} />
              </button>
            </div>
          ) : (
            <button onClick={() => setAdding(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1.5px dashed #bfdbfe', background: '#f0f9ff', color: '#2563eb', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
              <Plus size={14} /> Add Purok
            </button>
          )}

          {/* Save button */}
          <button onClick={handleSave} disabled={saving || boundaries.length === 0}
            style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, border: 'none', background: saved ? '#16a34a' : '#2563eb', color: '#fff', cursor: boundaries.length === 0 ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 700, opacity: boundaries.length === 0 ? 0.5 : 1, transition: 'background .3s' }}>
            {saving
              ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving...</>
              : saved
                ? <><CheckCircle size={14} /> Saved!</>
                : <><Save size={14} /> Save All Boundaries</>
            }
          </button>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>

        {/* Right — Map */}
        <BoundaryMap
          boundaries={boundaries}
          activePurok={activeObj}
          onPolygonUpdate={handlePolygonUpdate}
          center={center}
        />
      </div>
    </div>
  );
}