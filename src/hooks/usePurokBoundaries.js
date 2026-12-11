// src/hooks/usePurokBoundaries.js
import { useState, useEffect } from 'react';
import { subscribePurokBoundaries, detectPurok } from '../services/purokBoundaryService';

export const usePurokBoundaries = () => {
  const [boundaries, setBoundaries] = useState([]);
  const [loaded, setLoaded]         = useState(false);

  useEffect(() => {
    const unsub = subscribePurokBoundaries((list) => {
      setBoundaries(list);
      setLoaded(true);
    });
    return () => unsub();
  }, []);

  const getPurokForCoords = (lat, lng) => detectPurok(lat, lng, boundaries);

  return { boundaries, loaded, getPurokForCoords };
};