import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';

function isValidLocText(text) {
  const t = (text || '').toString().trim();
  return Boolean(t && t !== '—');
}

function getLocText(card, role) {
  if (role === 'from') return isValidLocText(card?.from) ? card.from.trim() : null;
  if (role === 'to') return isValidLocText(card?.to) ? card.to.trim() : null;
  return null;
}

function getCoordFromCard(card, role) {
  const latKey = role === 'from' ? 'fromLat' : 'toLat';
  const lngKey = role === 'from' ? 'fromLng' : 'toLng';
  const lat = card?.[latKey];
  const lng = card?.[lngKey];
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return [lat, lng];
  }
  return null;
}

function stableParity(value) {
  const s = String(value ?? '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h % 2;
}

function buildBezierPoints(p0, p1, p2, segments) {
  const pts = [];
  const seg = Math.max(12, Math.min(48, Number(segments) || 24));

  for (let i = 0; i <= seg; i += 1) {
    const t = i / seg;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    const lat = a * p0[0] + b * p1[0] + c * p2[0];
    const lng = a * p0[1] + b * p1[1] + c * p2[1];
    pts.push([lat, lng]);
  }

  return pts;
}

function buildCurvedLatLngs(fromPos, toPos, seed) {
  const lat1 = fromPos[0];
  const lng1 = fromPos[1];
  const lat2 = toPos[0];
  const lng2 = toPos[1];

  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;

  const dx = lng2 - lng1;
  const dy = lat2 - lat1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;

  // Perpendicular unit vector (lng,lat space)
  const nx = -dy / len;
  const ny = dx / len;

  // Alternate curve side for visual variety
  const sign = stableParity(seed) === 0 ? 1 : -1;

  // Strength in degrees; keep it softer/oval to avoid sharp bends
  const strength = Math.min(1.2, Math.max(0.10, len * 0.12));

  const ctrlLat = midLat + ny * strength * sign;
  const ctrlLng = midLng + nx * strength * sign;

  // More points => smoother curve
  const segments = Math.round(Math.min(40, Math.max(16, len * 18)));
  return buildBezierPoints(fromPos, [ctrlLat, ctrlLng], toPos, segments);
}

function eventTypeColor(type) {
  const t = (type || '').toString().toLowerCase().trim();
  if (t === 'taşıma' || t === 'tasma' || t === 'relocation') return '#185FA5';
  if (t === 'kapanış' || t === 'kapanis' || t === 'closure') return '#791F1F';
  if (t === 'genişleme' || t === 'genisleme' || t === 'expansion') return '#27500A';
  if (t === 'yeni tesis' || t === 'new_plant' || t === 'new plant') return '#3C3489';
  if (t === 'ihale' || t === 'tender') return '#633806';
  return '#4B5563';
}

export default function LeafletMapView({
  cards,
  selectedId,
  onSelectCard,
  onMarkerHover,
  onMarkerLeave,
}) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const linesRef = useRef(new Map());
  const locationCacheRef = useRef(new Map());
  const [error, setError] = useState(null);

  const visibleCards = useMemo(() => (Array.isArray(cards) ? cards : []), [cards]);

  useEffect(() => {
    if (mapRef.current || !mapElRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [50.1109, 8.6821],
      zoom: 4,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    // Leaflet sometimes measures size before layout settles; ensure it stays in its panel.
    const t = setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {
        // ignore
      }
    }, 0);

    const onResize = () => {
      try {
        map.invalidateSize();
      } catch {
        // ignore
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextMarkerKeys = new Set();
    const nextLineKeys = new Set();

    const resolvePosition = async (locText, coordOverride) => {
      if (coordOverride) return coordOverride;
      if (!locText) return null;

      let position = locationCacheRef.current.get(locText);
      if (position) return position;

      const url = `http://localhost:3001/api/geocode?query=${encodeURIComponent(locText)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.lat || !data?.lng) return null;
      position = [Number(data.lat), Number(data.lng)];
      locationCacheRef.current.set(locText, position);
      return position;
    };

    const ensureMarker = (key, position, style, id, tooltipText) => {
      nextMarkerKeys.add(key);

      let marker = markersRef.current.get(key);
      if (!marker) {
        marker = L.circleMarker(position, style).addTo(map);
        marker.on('click', () => onSelectCard?.(id));
        marker.on('mouseover', (e) => onMarkerHover?.(e?.originalEvent || e, id));
        marker.on('mouseout', () => onMarkerLeave?.());
        if (tooltipText != null) {
          marker.bindTooltip(String(tooltipText), {
            direction: 'top',
            opacity: 0.9,
            offset: [0, -8],
          });
        }
        markersRef.current.set(key, marker);
      } else {
        marker.setLatLng(position);
        marker.setStyle(style);
      }
    };

    const ensureLine = (key, latlngs, style, id) => {
      nextLineKeys.add(key);

      let line = linesRef.current.get(key);
      if (!line) {
        line = L.polyline(latlngs, style).addTo(map);
        line.on('click', () => onSelectCard?.(id));
        line.on('mouseover', (e) => onMarkerHover?.(e?.originalEvent || e, id));
        line.on('mouseout', () => onMarkerLeave?.());
        linesRef.current.set(key, line);
      } else {
        line.setLatLngs(latlngs);
        line.setStyle(style);
      }
    };

    const ensureLayersForCard = async (card) => {
      const id = card?.id;
      if (!id) return;

      const fromText = getLocText(card, 'from');
      const toText = getLocText(card, 'to');
      const fromCoord = getCoordFromCard(card, 'from');
      const toCoord = getCoordFromCard(card, 'to');

      const score = Number(card?.score || 0);
      const selected = id === selectedId;
      const mainColor = eventTypeColor(card?.type);

      const posFrom = await resolvePosition(fromText, fromCoord);
      const posTo = await resolvePosition(toText, toCoord);

      // From → To path
      if (posFrom && posTo) {
        ensureLine(
          `${id}:line`,
          buildCurvedLatLngs(posFrom, posTo, id),
          {
            color: mainColor,
            weight: selected ? 4 : 3,
            opacity: 0.8,
            dashArray: selected ? '2 8' : '2 10',
            lineCap: 'round',
          },
          id
        );

        ensureMarker(
          `${id}:from`,
          posFrom,
          {
            radius: selected ? 8 : 6,
            color: '#ffffff',
            weight: 2,
            fillColor: mainColor,
            fillOpacity: 0.9,
          },
          id,
          null
        );

        ensureMarker(
          `${id}:to`,
          posTo,
          {
            radius: selected ? 10 : 8,
            color: '#ffffff',
            weight: 2,
            fillColor: mainColor,
            fillOpacity: 0.95,
          },
          id,
          card.score ?? ''
        );
        return;
      }

      // Single point (only one of endpoints resolved)
      const singlePos = posTo || posFrom;
      if (singlePos) {
        ensureMarker(
          `${id}:single`,
          singlePos,
          {
            radius: selected ? 10 : 8,
            color: '#ffffff',
            weight: 2,
            fillColor: mainColor,
            fillOpacity: 0.95,
          },
          id,
          card.score ?? ''
        );
      }
    };

    (async () => {
      for (const card of visibleCards) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await ensureLayersForCard(card);
        } catch {
          // ignore per-card
        }
      }

      for (const [key, marker] of markersRef.current.entries()) {
        if (!nextMarkerKeys.has(key)) {
          marker.remove();
          markersRef.current.delete(key);
        }
      }

      for (const [key, line] of linesRef.current.entries()) {
        if (!nextLineKeys.has(key)) {
          line.remove();
          linesRef.current.delete(key);
        }
      }
    })().catch((e) => setError(e?.message || 'Harita güncellenemedi'));
  }, [visibleCards, selectedId, onSelectCard, onMarkerHover, onMarkerLeave]);

  return (
    <div className="flex-1 relative bg-background-primary overflow-hidden min-h-0">
      {error && (
        <div className="absolute top-2 left-2 z-10 bg-background-primary border border-border-secondary rounded px-2 py-1 text-[11px] text-text-secondary">
          {error}
        </div>
      )}
      <div ref={mapElRef} className="w-full h-full min-h-[360px] sm:min-h-[520px]" />
    </div>
  );
}
