import React, { useEffect, useRef } from 'react';

export default function MapSidebar({ cards, selectedId, onSelectCard, onLoadMore, isRefreshing, selectedTag, setSelectedTag }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (selectedId) {
      const activeEl = listRef.current?.querySelector('.news-row.active');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [selectedId]);
  return (
    <div className="w-full lg:w-[264px] bg-background-primary border-t lg:border-t-0 lg:border-l border-border-tertiary flex flex-col shrink-0">
      <div className="p-2.5 border-b border-border-tertiary">
        <div className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1.5">
          Etiket filtresi
        </div>
        <div className="flex flex-wrap gap-1">
          {/** Tag pills: map selectedTag to active classes and call setSelectedTag on click */}
          <span
            role="button"
            onClick={() => setSelectedTag('all')}
            className={`fpill fp-all ${selectedTag === 'all' ? 'active' : ''}`}
          >Tümü</span>
          <span
            role="button"
            onClick={() => setSelectedTag('relocation')}
            className={`fpill fp-relocation ${selectedTag === 'relocation' ? 'active' : ''}`}
          >Taşıma</span>
          <span
            role="button"
            onClick={() => setSelectedTag('closure')}
            className={`fpill fp-closure ${selectedTag === 'closure' ? 'active' : ''}`}
          >Kapanış</span>
          <span
            role="button"
            onClick={() => setSelectedTag('expansion')}
            className={`fpill fp-expansion ${selectedTag === 'expansion' ? 'active' : ''}`}
          >Genişleme</span>
          <span
            role="button"
            onClick={() => setSelectedTag('new_plant')}
            className={`fpill fp-new_plant ${selectedTag === 'new_plant' ? 'active' : ''}`}
          >Yeni Tesis</span>
          <span
            role="button"
            onClick={() => setSelectedTag('tender')}
            className={`fpill fp-tender ${selectedTag === 'tender' ? 'active' : ''}`}
          >İhale</span>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-visible lg:overflow-y-auto p-2 flex flex-col gap-1.5">
        {cards.map(card => {
          const isActive = card.id === selectedId;
          return (
            <div 
              key={card.id} 
              className={`news-row rounded-md ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCard(card.id)}
            >
              <div className="nr-top">
                <div className={`nr-score ${card.scoreClass}`}>{card.score}</div>
                <div className="nr-title">{card.title}</div>
              </div>
              <div className="nr-meta">
                {(typeof card.trust === 'string' ? card.trust.split(' ')[0] : '')} · {card.time ?? ''} · <span className={(card.typeClass || '').split(' ').find((c) => c.startsWith('text-'))}>{card.type}</span>
              </div>
              <div className="nr-loc">{card.from !== '—' && card.to !== '—' ? `${card.from} → ${card.to}` : (card.to !== '—' ? card.to : card.from)}</div>
              {isActive && (
                <div className="mt-1.5 pt-1.5 border-t border-border-tertiary">
                  <div className="text-[11px] text-text-secondary leading-relaxed line-clamp-4">
                    {card.summary}
                  </div>
                  <a 
                    href={card.link} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="inline-block mt-1.5 text-[10px] text-[#185FA5] font-medium hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Haberi Oku →
                  </a>
                </div>
              )}
            </div>
          );
        })}
        <button 
          onClick={onLoadMore} 
          disabled={isRefreshing}
          className="mt-1 py-1.5 w-full bg-background-secondary border border-border-secondary rounded text-text-secondary text-[11px] font-medium hover:bg-background-tertiary transition-colors disabled:opacity-50"
        >
          {isRefreshing ? 'Yükleniyor...' : 'Daha Fazla Yükle '}
        </button>
      </div>
    </div>
  );
}
