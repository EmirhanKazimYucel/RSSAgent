import NewsCard from './NewsCard';
import { useRef, useEffect } from 'react';

export default function NewsList({ cards, selectedId, onSelectCard, onLoadMore, isRefreshing }) {
  const listRef = useRef(null);
  const prevCount = useRef(cards.length);

  useEffect(() => {
    if (cards.length > prevCount.current && prevCount.current > 0) {
      if (listRef.current) {
        // Scroll down slightly so they can see the new items smoothly
        listRef.current.scrollBy({ top: 300, behavior: 'smooth' });
      }
    }
    prevCount.current = cards.length;
  }, [cards.length]);

  return (
    <div ref={listRef} className="flex-1 flex flex-col gap-2 p-2.5 overflow-y-auto">
      {cards.map(card => (
        <NewsCard 
          key={card.id} 
          card={card} 
          isSelected={card.id === selectedId} 
          onClick={() => onSelectCard(card.id)} 
        />
      ))}
      <button 
        onClick={onLoadMore} 
        disabled={isRefreshing}
        className="mt-2 py-2 w-full bg-background-secondary border border-border-secondary rounded-md text-text-secondary text-xs font-medium hover:bg-background-tertiary transition-colors disabled:opacity-50"
      >
        {isRefreshing ? 'Yükleniyor...' : 'Daha Fazla Yükle (Sonraki 6)'}
      </button>
    </div>
  );
}
