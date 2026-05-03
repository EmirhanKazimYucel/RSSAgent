export default function DetailPanel({ card }) {
  if (!card) return null;

  return (
    <div className="w-full lg:w-[300px] shrink-0 bg-background-primary border-t lg:border-t-0 lg:border-l border-border-tertiary p-3.5 flex flex-col gap-3 overflow-visible lg:overflow-y-auto">
      <div className="text-sm font-medium text-text-primary leading-snug">
        {card.title}
      </div>

      <div className="flex items-center gap-2">
        <div className={`w-10 h-10 rounded flex items-center justify-center text-[15px] font-medium shrink-0 ${card.scoreClass}`}>
          {card.score}
        </div>
        <div>
          <div className="text-[11px] text-text-secondary">BIOS-Fit skoru</div>
          <div className={`text-[11px] font-medium ${card.labelColor}`}>
            {card.label}
          </div>
        </div>
      </div>

      <div>
        <div className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Güven puanı</div>
        <div className="flex items-center gap-1.5">
          <div className="flex-1 h-1 bg-background-tertiary rounded-full overflow-hidden">
            <div 
              className="h-full rounded-full transition-all" 
              style={{ 
                width: `${Math.round(card.conf * 100)}%`,
                backgroundColor: card.score >= 80 ? '#639922' : card.score >= 65 ? '#378ADD' : card.score >= 50 ? '#EF9F27' : '#888780'
              }}
            />
          </div>
          <span className="text-[11px] text-text-secondary">{card.conf.toFixed(2)}</span>
        </div>
      </div>

      <div>
        <div className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Türkçe özet</div>
        <div className="text-xs text-text-primary leading-relaxed">
          {card.summary}
        </div>
      </div>

      <div>
        <div className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Çıkarılan bilgiler</div>
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Şirket</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.company}</span>
          </div>
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Olay tipi</span>
            <span className={`text-[10px] py-px px-1.5 rounded-full ${card.typeClass}`}>{card.type}</span>
          </div>
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Nereden</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.from}</span>
          </div>
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Nereye</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.to}</span>
          </div>
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Sektör</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.sector}</span>
          </div>
          <div className="flex justify-between items-baseline py-1 border-b border-border-tertiary">
            <span className="text-[11px] text-text-secondary">Zaman</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.time}</span>
          </div>
          <div className="flex justify-between items-baseline py-1">
            <span className="text-[11px] text-text-secondary">Kaynak güveni</span>
            <span className="text-xs text-text-primary text-right truncate max-w-[160px]">{card.trust}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pt-2">
        <a 
          href={card.link} 
          target="_blank" 
          rel="noopener noreferrer"
          className="w-full py-2 text-sm font-semibold border border-[#185FA5] rounded bg-[#185FA5] text-white hover:bg-[#0C447C] transition-colors text-center block shadow-sm"
        >
          Siteye git ↗
        </a>
      </div>
    </div>
  );
}
