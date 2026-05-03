import { useState, useEffect, useMemo } from 'react';
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import FilterBar from './components/FilterBar';
import NewsList from './components/NewsList';
import DetailPanel from './components/DetailPanel';
import MapDashboard from './components/MapDashboard';
import CompanyTimeline from './components/CompanyTimeline';
import Notification from './components/Notification';
import ConfirmModal from './components/ConfirmModal';

import { downloadNewsAsExcelCsv } from './utils/exportNews';
import { canonicalEventType } from './utils/eventType';

function deduplicate(items) {
  if (!Array.isArray(items)) return [];
  const unique = [];
  const seen = new Set();
  
  items.forEach(item => {
    // Basic normalization for frontend deduplication
    const titleKey = (item.title || '').toLowerCase().replace(/[^\w\s]/g, '').trim();
    const linkKey = (item.link || '').toLowerCase().split('?')[0].replace(/\/$/, '');
    
    if (!seen.has(titleKey) && !seen.has(linkKey)) {
      unique.push(item);
      if (titleKey) seen.add(titleKey);
      if (linkKey) seen.add(linkKey);
    }
  });
  return unique;
}

function App() {
  const [newsItems, setNewsItems] = useState([]);
  const [rssSources, setRssSources] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('list');

  // Filtre durumları
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTag, setSelectedTag] = useState("all");
  const [minScore, setMinScore] = useState(0);
  const [sourceFilter, setSourceFilter] = useState("Tüm kaynaklar");
  const [dateRange, setDateRange] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [notification, setNotification] = useState(null);
  const [confirm, setConfirm] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
  const [refreshInterval, setRefreshInterval] = useState("off");

  useEffect(() => {
    if (refreshInterval === "off") return;
    
    const minutes = parseInt(refreshInterval);
    if (isNaN(minutes)) return;

    const intervalId = setInterval(() => {
      handleRefresh();
    }, minutes * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [refreshInterval]);

  const notify = (message, type = 'info') => {
    setNotification({ message, type });
  };

  const showConfirm = (title, message, onConfirm) => {
    setConfirm({ isOpen: true, title, message, onConfirm });
  };

  const closeConfirm = () => {
    setConfirm(prev => ({ ...prev, isOpen: false }));
  };



  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('http://localhost:3001/api/news/refresh', { method: 'POST' });
      const data = await res.json();
      if (!data.error) {
        setNewsItems(deduplicate(data));
        if (data.length > 0 && !selectedCardId) setSelectedCardId(data[0].id);
        notify("Haber havuzu başarıyla güncellendi.", "success");
        return true;
      } else {
        notify("Tarama sırasında bir hata oluştu: " + data.error, "error");
        return false;
      }
    } catch(err) {
      notify("Sunucuya bağlanılamadı. Lütfen API servisinin çalıştığından emin olun.", "error");
      return false;
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const rssRes = await fetch('http://localhost:3001/api/rss');
        const rssData = await rssRes.json();
        setRssSources(Array.isArray(rssData) ? rssData : []);
      } catch {
        setRssSources([]);
      }

      try {
        const newsRes = await fetch('http://localhost:3001/api/news');
        const newsData = await newsRes.json();

        if (Array.isArray(newsData) && newsData.length > 0) {
          const uniqueNews = deduplicate(newsData);
          setNewsItems(uniqueNews);
          if (uniqueNews.length > 0) setSelectedCardId(uniqueNews[0].id);
        } else {
          // Önbellek boşsa yenilemeyi dene
          await handleRefresh();
        }
      } catch {
        setNewsItems([]);
        setSelectedCardId(null);
      }
    })();

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const handleClearCache = async () => {
    showConfirm(
      "Önbelleği Temizle",
      "Tüm haber havuzu kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?",
      async () => {
        try {
          const res = await fetch('http://localhost:3001/api/news/clear', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            setNewsItems([]);
            setSelectedCardId(null);
            notify("Haber havuzu tamamen boşaltıldı ve sistem sıfırlandı.", "success");
          }
        } catch(err) {
          notify("Önbellek temizlenirken teknik bir hata oluştu.", "error");
        }
        closeConfirm();
      }
    );
  };

  const handleAddRss = async (url) => {
    try {
      const res = await fetch('http://localhost:3001/api/rss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (data.error) {
        notify(data.error, "error");
      } else {
        setRssSources([...rssSources, data]);
        notify(`Yeni haber kaynağı (${data.name}) başarıyla tanımlandı.`, "success");
      }
    } catch (err) {
      notify("RSS kaynağı eklenirken beklenmedik bir hata oluştu.", "error");
    }
  };

  const handleDeleteRss = (id) => {
    const source = rssSources.find(s => s.id === id);
    if (!source) return;

    showConfirm(
      "Kaynağı Sil",
      `"${source.name}" kaynağını ve bu kaynağa ait tüm haberleri silmek istediğinize emin misiniz?`,
      async () => {
        try {
          const res = await fetch(`http://localhost:3001/api/rss/${id}`, { method: 'DELETE' });
          const data = await res.json();
          if (data.success) {
            setRssSources(rssSources.filter(s => s.id !== id));
            notify(`${source.name} kaynağı ve bağlı tüm içerikler sistemden kaldırıldı.`, "success");
            const newsRes = await fetch('http://localhost:3001/api/news');
            const newsData = await newsRes.json();
            setNewsItems(deduplicate(newsData));
          } else {
            notify(data.error || "Kaynak silme işlemi başarısız oldu.", "error");
          }
        } catch (err) {
          notify("Kaynak silinirken bir ağ hatası oluştu.", "error");
        }
        closeConfirm();
      }
    );
  };

  const getItemTimestampMs = (item) => {
    // Prefer backend-provided ISO timestamps
    const iso = item?.publishedAt || item?.ingestedAt;
    if (iso) {
      const d = new Date(iso);
      if (!Number.isNaN(d.getTime())) return d.getTime();
    }

    // Fallback: try parsing dd.mm.yyyy format from existing cache
    if (typeof item?.time === 'string') {
      const m = item.time.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
      if (m) {
        const day = Number(m[1]);
        const month = Number(m[2]);
        const year = Number(m[3]);
        const d = new Date(year, month - 1, day, 12, 0, 0);
        if (!Number.isNaN(d.getTime())) return d.getTime();
      }
    }
    return null;
  };

  const matchesRegion = (item, region) => {
    if (!region || region === 'all') return true;
    const text = `${item?.from || ''} ${item?.to || ''} ${item?.title || ''} ${item?.summary || ''}`.toLowerCase();

    const hasAny = (patterns) => patterns.some((p) => p.test(text));

    switch (region) {
      case 'turkey':
        return hasAny([/\bturkey\b/, /\bt\u00fcrkiye\b/, /\bistanbul\b/, /\bankara\b/, /\bizmir\b/]);
      case 'uk':
        return hasAny([/\buk\b/, /\bunited\s*kingdom\b/, /\bbritain\b/, /\bengland\b/, /\blondon\b/]);
      case 'germany':
        return hasAny([/\bgermany\b/, /\bdeutschland\b/, /\bberlin\b/, /\bmunich\b/, /\bm\u00fcnchen\b/, /\bhamburg\b/]);
      case 'france':
        return hasAny([/\bfrance\b/, /\bparis\b/, /\blyon\b/, /\bmarseille\b/]);
      case 'italy':
        return hasAny([/\bitaly\b/, /\bitalia\b/, /\brome\b/, /\bmilan\b/, /\bmilano\b/]);
      case 'spain':
        return hasAny([/\bspain\b/, /\bespa\u00f1a\b/, /\bmadrid\b/, /\bbarcelona\b/]);
      case 'poland':
        return hasAny([/\bpoland\b/, /\bpolska\b/, /\bwarsaw\b/, /\bkrak\u00f3w\b/, /\bkrakow\b/]);
      case 'hungary':
        return hasAny([/\bhungary\b/, /\bmagyarorsz\u00e1g\b/, /\bbudapest\b/, /\bdebrecen\b/]);
      case 'europe':
        return hasAny([
          /\beurope\b/, /\beu\b/, /\beuropean\b/, /\bavrupa\b/,
          /\bgermany\b/, /\bfrance\b/, /\bitaly\b/, /\bspain\b/, /\bpoland\b/, /\bhungary\b/, /\bunited\s*kingdom\b/,
          /\bberlin\b/, /\bparis\b/, /\blondon\b/, /\brome\b/, /\bmadrid\b/, /\bwarsaw\b/, /\bprague\b/, /\bvienna\b/
        ]);
      default:
        return true;
    }
  };

  const filteredNewsItems = useMemo(() => newsItems.filter(item => {
    // 1. Arama Terimi (Başlık, özet, şirket vs.)
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      const match = [item.title, item.summary, item.company, item.from, item.to, item.sourceName].some(field => 
         field && field.toLowerCase().includes(lowerSearch)
      );
      if (!match) return false;
    }
    
    // 2. Minimum Skor
    if (item.score < minScore) return false;
    
    // 3. Kaynak Filtresi
    if (sourceFilter !== "Tüm kaynaklar" && item.sourceName !== sourceFilter) return false;

    // 3.5 Tarih aralığı filtresi
    if (dateRange && dateRange !== 'all') {
      const ms = getItemTimestampMs(item);
      if (!ms) return false;

      const now = Date.now();
      const ranges = {
        '1h': 1 * 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
      };
      const windowMs = ranges[dateRange];
      if (windowMs && ms < now - windowMs) return false;
    }

    // 3.6 Bölge filtresi
    if (!matchesRegion(item, regionFilter)) return false;
    
    // 4. Etiket (Kategori) Filtresi
    if (selectedTag !== 'all') {
      const tagKeyMap = {
        relocation: 'taşıma',
        closure: 'kapanış',
        expansion: 'genişleme',
        new_plant: 'yeni tesis',
        tender: 'ihale',
      };
      const want = tagKeyMap[selectedTag];
      if (!want || canonicalEventType(item.type) !== want) return false;
    }

    return true;
  }), [newsItems, searchTerm, minScore, sourceFilter, selectedTag, dateRange, regionFilter]);

  useEffect(() => {
    if (filteredNewsItems.length === 0) return;
    const stillVisible = filteredNewsItems.some(item => item.id === selectedCardId);
    if (!stillVisible) setSelectedCardId(filteredNewsItems[0].id);
  }, [filteredNewsItems, selectedCardId]);

  // Seçili kartı filtrelenmiş listeden veya orijinal listeden bul
  const selectedCard = filteredNewsItems.find(c => c.id === selectedCardId) || newsItems.find(c => c.id === selectedCardId);

  return (
    <div className="h-screen bg-background-tertiary dark:bg-[#111827] font-sans overflow-hidden">
      <div className="w-full h-full flex flex-col bg-background-tertiary transition-colors">
        
        <Topbar 
          darkMode={darkMode} 
          setDarkMode={setDarkMode} 
          onRefresh={handleRefresh} 
          isRefreshing={isRefreshing} 
          viewMode={viewMode} 
          setViewMode={setViewMode} 
          onClearCache={handleClearCache}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onExportCsv={() => downloadNewsAsExcelCsv(filteredNewsItems)}
          exportDisabled={filteredNewsItems.length === 0}
        />
        
        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-visible">
          <Sidebar 
            rssSources={rssSources} 
            onAddRss={handleAddRss} 
            onDeleteRss={handleDeleteRss} 
            newsItems={filteredNewsItems} 
            minScore={minScore}
            setMinScore={setMinScore}
            sourceFilter={sourceFilter}
            setSourceFilter={setSourceFilter}
            dateRange={dateRange}
            setDateRange={setDateRange}
            regionFilter={regionFilter}
            setRegionFilter={setRegionFilter}
            refreshInterval={refreshInterval}
            setRefreshInterval={setRefreshInterval}
          />
          
          <div className="flex flex-1 flex-col min-h-0 overflow-visible">
            {viewMode === 'list' ? (
              <>
                <FilterBar selectedTag={selectedTag} setSelectedTag={setSelectedTag} />
                
                <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-visible">
                  <div className="flex-1 flex flex-col min-h-0 overflow-visible">
                    <NewsList 
                      cards={filteredNewsItems} 
                      selectedId={selectedCardId} 
                      onSelectCard={setSelectedCardId} 
                      onLoadMore={handleRefresh}
                      isRefreshing={isRefreshing}
                    />
                  </div>
                  
                  <DetailPanel card={selectedCard} />
                </div>
              </>
            ) : viewMode === 'map' ? (
              <MapDashboard 
                newsItems={filteredNewsItems} 
                onLoadMore={handleRefresh} 
                isRefreshing={isRefreshing} 
                selectedTag={selectedTag} 
                setSelectedTag={setSelectedTag} 
                selectedId={selectedCardId}
                onSelectCard={setSelectedCardId}
              />
            ) : (
              <CompanyTimeline
                newsItems={filteredNewsItems}
                searchTerm={searchTerm}
                selectedTag={selectedTag}
                setSelectedTag={setSelectedTag}
                onLoadMore={handleRefresh}
                isRefreshing={isRefreshing}
                selectedCardId={selectedCardId}
                onSelectCard={setSelectedCardId}
              />
            )}
          </div>
        </div>
      </div>
      {notification && (
        <Notification 
          message={notification.message} 
          type={notification.type} 
          onClose={() => setNotification(null)} 
        />
      )}

      <ConfirmModal 
        isOpen={confirm.isOpen}
        title={confirm.title}
        message={confirm.message}
        onConfirm={confirm.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}

export default App;
