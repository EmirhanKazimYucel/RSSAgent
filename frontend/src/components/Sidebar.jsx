import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function Sidebar({
  rssSources,
  onAddRss,
  onDeleteRss,
  newsItems,
  minScore,
  setMinScore,
  sourceFilter,
  setSourceFilter,
  dateRange,
  setDateRange,
  regionFilter,
  setRegionFilter,
  refreshInterval,
  setRefreshInterval
}) {
  const [newRss, setNewRss] = useState("");

  const newsCount = newsItems.length;
  const highOpportunityCount = newsItems.filter(item => item.score >= 80).length;
  const toWatchCount = newsItems.filter(item => item.score >= 65 && item.score < 80).length;

  const sourceCounts = {};
  newsItems.forEach(item => {
    if (item.sourceName) {
      sourceCounts[item.sourceName] = (sourceCounts[item.sourceName] || 0) + 1;
    }
  });

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && newRss.trim()) {
      onAddRss(newRss.trim());
      setNewRss("");
    }
  };

  return (
    <div className="w-full md:w-[250px] shrink-0 bg-background-primary border-b md:border-b-0 md:border-r border-border-tertiary flex flex-col h-full overflow-hidden">
      
      {/* Fixed Top: Filters (Ultra-Condensed) */}
      <div className="p-2.5 border-b border-border-tertiary flex flex-col gap-2 shrink-0 bg-background-primary z-10">
        <div className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider">
          Filtreler
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center px-0.5">
            <span className="text-[10px] font-medium text-text-tertiary">Skor</span>
            <span className="text-[10px] font-bold text-[#A855F7]">{minScore}+</span>
          </div>
          <input 
            type="range" min="0" max="100" 
            value={minScore} 
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="w-full h-1 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-[#A855F7]" 
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-col">
            <span className="text-[9px] font-medium text-text-tertiary ml-1 mb-0.5">Tarih</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full py-0.5 px-1.5 text-[11px] border border-border-tertiary rounded bg-background-secondary text-text-primary outline-none focus:border-[#378ADD]"
            >
              <option value="all">Tümü</option>
              <option value="1h">1 Saat</option>
              <option value="24h">24 Saat</option>
              <option value="7d">7 Gün</option>
              <option value="30d">30 Gün</option>
            </select>
          </div>

          <div className="flex flex-col">
            <span className="text-[9px] font-medium text-text-tertiary ml-1 mb-0.5">Bölge & Kaynak</span>
            <div className="flex flex-col gap-1">
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="w-full py-0.5 px-1.5 text-[11px] border border-border-tertiary rounded bg-background-secondary text-text-primary outline-none focus:border-[#378ADD]"
              >
                <option value="all">Bölgeler (Tümü)</option>
                <option value="europe">Avrupa</option>
                <option value="turkey">Türkiye</option>
                <option value="uk">UK</option>
                <option value="germany">Almanya</option>
                <option value="france">Fransa</option>
                <option value="italy">İtalya</option>
                <option value="spain">İspanya</option>
                <option value="poland">Polonya</option>
                <option value="hungary">Macaristan</option>
              </select>
              <select 
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="w-full py-0.5 px-1.5 text-[11px] border border-border-tertiary rounded bg-background-secondary text-text-primary outline-none focus:border-[#378ADD]"
              >
                <option>Kaynaklar (Tümü)</option>
                {rssSources.map(src => (
                  <option key={src.id}>{src.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Middle: RSS Sources */}
      <div className="flex-1 overflow-y-auto p-2.5 scrollbar-thin">
        <div className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider mb-2">
          RSS Kaynakları
        </div>
        
        <div className="flex flex-col gap-2">
          {rssSources.map(source => (
            <div key={source.id} className="relative group pr-6">
              <div className="flex items-start gap-1.5">
                <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${source.status === 'ok' ? 'bg-[#639922]' : 'bg-[#E24B4A]'}`}></div>
                <div className="flex-1 min-w-0">
                  <div className={`text-[11px] font-semibold truncate leading-tight ${source.status === 'err' ? 'text-text-danger' : 'text-text-primary'}`}>
                    {source.name}
                  </div>
                  <div className="text-[8px] text-text-tertiary truncate opacity-50">
                    {source.url}
                  </div>
                </div>
                <div className="absolute top-0 right-0 flex items-center">
                  <span className="text-[8px] font-bold text-text-tertiary bg-background-tertiary w-3.5 h-3.5 flex items-center justify-center rounded-full border border-border-tertiary">
                    {sourceCounts[source.name] || 0}
                  </span>
                  <X 
                    className="w-2.5 h-2.5 text-text-tertiary opacity-0 group-hover:opacity-100 transition-opacity hover:text-text-danger cursor-pointer ml-0.5" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onDeleteRss(source.id); 
                    }}
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="mt-1">
            <input 
              type="text"
              placeholder="+ RSS Ekle..."
              value={newRss}
              onChange={(e) => setNewRss(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full py-1 px-2 text-[10px] border border-dashed border-border-tertiary rounded bg-transparent text-text-secondary hover:bg-background-secondary focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Fixed Bottom: Auto Refresh & Stats (Ultra-Condensed) */}
      <div className="p-2.5 border-t border-border-tertiary shrink-0 bg-background-primary">
        <div className="mb-2">
          <div className="text-[9px] font-bold text-text-tertiary uppercase tracking-wider mb-1">
            Otomatik Yenileme
          </div>
          <select 
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(e.target.value)}
            className="w-full py-0.5 px-1.5 text-[11px] border border-border-tertiary rounded bg-background-secondary text-text-primary outline-none focus:border-[#378ADD] shadow-sm appearance-none cursor-pointer"
            style={{ backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.5rem center', backgroundSize: '1em' }}
          >
            <option value="off">Kapalı</option>
            <option value="5">5 Dakika</option>
            <option value="15">15 Dakika</option>
            <option value="30">30 Dakika</option>
            <option value="60">1 Saat</option>
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-text-tertiary">Toplam haber</span>
            <span className="text-text-primary font-medium">{newsCount}</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-text-tertiary">Yüksek fırsat</span>
            <span className="text-[#639922] font-medium">{highOpportunityCount}</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-text-tertiary">İzlenecek</span>
            <span className="text-[#378ADD] font-medium">{toWatchCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
