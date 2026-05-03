import { ArrowRight } from 'lucide-react';

export default function NewsCard({ card, isSelected, onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`bg-background-primary border rounded-lg p-2.5 cursor-pointer transition-all ${isSelected ? 'border-[#378ADD] border' : 'border-border-tertiary hover:border-border-secondary'}`}
    >
      <div className="flex items-start gap-2 mb-1.5">
        <div className={`w-8 h-8 rounded flex items-center justify-center text-xs font-medium shrink-0 ${card.scoreClass}`}>
          {card.score}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium text-text-primary leading-snug mb-0.5 line-clamp-2">
            {card.title}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-text-tertiary">{card.trust.split(' ')[0]}</span>
            <span className="text-border-primary">·</span>
            <span className="text-[11px] text-text-tertiary">{card.time}</span>
            <span className={`text-[10px] py-px px-1.5 rounded-full ${card.typeClass}`}>
              {card.type}
            </span>
          </div>
        </div>
      </div>
      
      <div className="text-xs text-text-secondary leading-relaxed mt-1.5 line-clamp-2">
        {card.summary}
      </div>
      
      <div className="text-[11px] text-text-secondary mt-1 flex items-center gap-1">
        {card.from !== '—' && (
          <>
            {card.from.split(',')[0]}
            <ArrowRight className="w-3 h-3 text-text-tertiary" />
          </>
        )}
        {card.to !== '—' ? card.to.split(',')[0] : ''}
      </div>
    </div>
  );
}
