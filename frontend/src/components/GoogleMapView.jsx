import { useEffect, useMemo, useRef, useState } from 'react';

const GOOGLE_MAPS_SCRIPT_ID = 'google-maps-js';

function loadGoogleMaps(apiKey) {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.maps) return Promise.resolve(window.google.maps);

  if (!apiKey) {
    return Promise.reject(new Error('Missing VITE_GOOGLE_MAPS_API_KEY'));
  }

  // Reuse a single in-flight promise
  if (window.__googleMapsLoadingPromise) return window.__googleMapsLoadingPromise;

  window.__googleMapsLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google.maps));
      existing.addEventListener('error', () => reject(new Error('Google Maps script load failed')));
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_MAPS_SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => reject(new Error('Google Maps script load failed'));
    document.head.appendChild(script);
  });

  return window.__googleMapsLoadingPromise;
}

function pickLocationText(card) {
  const to = (card?.to || '').trim();
  const from = (card?.from || '').trim();
  if (to && to !== '—') return to;
  if (from && from !== '—') return from;
  return null;
}

function scoreColor(score) {
  if (score >= 80) return '#639922';
  if (score >= 65) return '#378ADD';
  if (score >= 50) return '#EF9F27';
  return '#888780';
}

export default function GoogleMapView({
  cards,
  selectedId,
  onSelectCard,
  onMarkerHover,
  onMarkerLeave,
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const geocoderRef = useRef(null);
  const locationCacheRef = useRef(new Map());
  const [loadError, setLoadError] = useState(null);

  const visibleCards = useMemo(() => (cards || []).slice(0, 60), [cards]);

  useEffect(() => {
    let cancelled = false;

    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (cancelled) return;

        if (!mapRef.current && mapElRef.current) {
          mapRef.current = new maps.Map(mapElRef.current, {
            center: { lat: 50.1109, lng: 8.6821 }, // Central-ish Europe
            zoom: 4,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            gestureHandling: 'greedy',
          });
          geocoderRef.current = new maps.Geocoder();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Google Maps yüklenemedi');
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    const geocoder = geocoderRef.current;
    if (!maps || !map || !geocoder) return;

    const nextMarkerIds = new Set();

    const ensureMarkerForCard = async (card) => {
      const id = card?.id;
      if (!id) return;

      const locText = pickLocationText(card);
      if (!locText) return;

      nextMarkerIds.add(id);

      let position = locationCacheRef.current.get(locText);
      if (!position) {
        const res = await geocoder.geocode({ address: locText });
        const first = res?.results?.[0]?.geometry?.location;
        if (!first) return;
        position = { lat: first.lat(), lng: first.lng() };
        locationCacheRef.current.set(locText, position);
      }

      let marker = markersRef.current.get(id);
      if (!marker) {
        marker = new maps.Marker({
          map,
          position,
          title: card.title,
          label: {
            text: String(card.score ?? ''),
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: '600',
          },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            fillColor: scoreColor(card.score || 0),
            fillOpacity: 0.95,
            strokeColor: '#ffffff',
            strokeOpacity: 1,
            strokeWeight: 2,
            scale: id === selectedId ? 10 : 8,
          },
        });

        marker.addListener('click', () => onSelectCard?.(id));
        marker.addListener('mouseover', (e) => onMarkerHover?.(e, id));
        marker.addListener('mouseout', () => onMarkerLeave?.());

        markersRef.current.set(id, marker);
      } else {
        marker.setPosition(position);
        marker.setLabel({
          text: String(card.score ?? ''),
          color: '#ffffff',
          fontSize: '10px',
          fontWeight: '600',
        });
        marker.setIcon({
          path: maps.SymbolPath.CIRCLE,
          fillColor: scoreColor(card.score || 0),
          fillOpacity: 0.95,
          strokeColor: '#ffffff',
          strokeOpacity: 1,
          strokeWeight: 2,
          scale: id === selectedId ? 10 : 8,
        });
      }
    };

    // Update markers (sequential geocoding to keep it simple)
    (async () => {
      for (const card of visibleCards) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await ensureMarkerForCard(card);
        } catch {
          // ignore per-card failures
        }
      }

      // Remove markers that are no longer visible
      for (const [id, marker] of markersRef.current.entries()) {
        if (!nextMarkerIds.has(id)) {
          marker.setMap(null);
          markersRef.current.delete(id);
        }
      }
    })();
  }, [visibleCards, selectedId, onSelectCard, onMarkerHover, onMarkerLeave]);

  if (loadError) {
    return (
      <div className="flex-1 bg-background-primary border border-border-tertiary rounded-md p-3 text-xs text-text-secondary">
        Google Maps yüklenemedi: {loadError}
        <div className="mt-1 text-[11px] text-text-tertiary">
          `.env` içine `VITE_GOOGLE_MAPS_API_KEY=...` ekleyip Vite'ı yeniden başlat.
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative bg-background-primary">
      <div ref={mapElRef} className="w-full h-full min-h-[360px] sm:min-h-[520px]" />
    </div>
  );
}
