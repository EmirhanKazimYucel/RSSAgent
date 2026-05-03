import React, { useState } from 'react';
import LeafletMapView from './LeafletMapView';
import MapSidebar from './MapSidebar';

export default function MapDashboard({ newsItems, onLoadMore, isRefreshing, selectedTag, setSelectedTag, selectedId, onSelectCard }) {
  const [hoverTip, setHoverTip] = useState(null);

  // We rely on parent's selectedId now


  const handlePinHover = (e, id) => {
    const card = newsItems.find(c => c.id === id);
    if (!card) return;
    
    // Very simple tooltip positioning based on mouse event
    setHoverTip({
      card,
      x: e.clientX + 10,
      y: e.clientY + 10
    });
  };

  const handlePinLeave = () => {
    setHoverTip(null);
  };

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden relative">
      <LeafletMapView
        cards={newsItems}
        selectedId={selectedId}
        onSelectCard={onSelectCard}
        onMarkerHover={handlePinHover}
        onMarkerLeave={handlePinLeave}
      />
      <MapSidebar 
        cards={newsItems}
        selectedId={selectedId}
        onSelectCard={onSelectCard}
        onLoadMore={onLoadMore}
        isRefreshing={isRefreshing}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
      />
      
      {/* Tooltip Overlay */}
      {hoverTip && hoverTip.card && (
        <div 
          className="fixed bg-background-primary border border-border-secondary rounded-md p-2 text-[11px] pointer-events-none z-50 shadow-lg"
          style={{ left: hoverTip.x, top: hoverTip.y, minWidth: '140px' }}
        >
          <div className="font-medium text-text-primary mb-1 leading-tight">{hoverTip.card.company}</div>
          <div className="text-text-secondary leading-relaxed">
            <div>Sektör: {hoverTip.card.sector}</div>
            <div>Olay: {hoverTip.card.type}</div>
            <div>Lokasyon: {hoverTip.card.to !== '—' ? hoverTip.card.to : hoverTip.card.from}</div>
          </div>
          <div className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium mt-1 ${hoverTip.card.scoreClass}`}>
            Skor: {hoverTip.card.score}
          </div>
        </div>
      )}
    </div>
  );
}
