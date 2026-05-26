// src/utils/mapTiles.js
// Central place for map tile configuration.
// Set your Maptiler key in .env as: VITE_MAPTILER_KEY=your_key_here
//
// Style options (change MAPTILER_STYLE to switch):
//   streets-v2        — detailed street map (default, best for navigation)
//   satellite         — satellite imagery
//   hybrid            — satellite + street labels (great for rural/barangay areas)
//   topo-v2           — topographic map (good for DRRM flood/elevation views)
//   outdoor-v2        — outdoor/terrain map
//   basic-v2          — clean minimal map

const MAPTILER_KEY   = import.meta.env.VITE_MAPTILER_KEY || '';
const MAPTILER_STYLE = 'streets-v2';

// Returns the correct tileLayer config for Leaflet.
// If no Maptiler key is set, falls back to OpenStreetMap automatically.
export function getTileLayer() {
  if (MAPTILER_KEY) {
    return {
      url: `https://api.maptiler.com/maps/${MAPTILER_STYLE}/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`,
      options: {
        attribution: '© <a href="https://www.maptiler.com/">MapTiler</a> © <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
        maxZoom: 22,
        crossOrigin: true,
      },
    };
  }

  // Fallback to OpenStreetMap if no key
  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    },
  };
}

// Helper — add the tile layer to a Leaflet map instance
export function addTileLayer(map) {
  const { url, options } = getTileLayer();
  window.L.tileLayer(url, options).addTo(map);
}

export const hasMaptilerKey = !!MAPTILER_KEY;