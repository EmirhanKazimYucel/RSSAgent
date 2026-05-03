import { Search, Moon, Sun, FileSpreadsheet } from 'lucide-react';

export default function Topbar({ darkMode, setDarkMode, onRefresh, isRefreshing, viewMode, setViewMode, onClearCache, searchTerm, setSearchTerm, onExportCsv, exportDisabled }) {
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-5 py-4 px-6 bg-background-primary border-b border-border-tertiary">
      <div className="text-xl font-bold text-text-primary whitespace-nowrap">
        <span className="text-[#185FA5] dark:text-[#378ADD]">BIOS</span> Haber Ajan<span className="text-red-500">s</span>ı
      </div>
      
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
        <input 
          type="text" 
          placeholder="Haber, şirket veya lokasyon ara..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full py-2.5 px-4 pl-10 text-sm border border-border-secondary rounded-lg bg-background-secondary text-text-primary focus:outline-none focus:border-[#378ADD] shadow-sm transition-colors"
        />
      </div>
      
      <div className="text-xs font-medium text-text-tertiary whitespace-nowrap hidden sm:block">
        Son güncelleme: {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
      </div>
      
      <button 
        onClick={toggleDarkMode}
        className="p-2.5 border border-border-secondary rounded-lg bg-background-primary text-text-primary hover:bg-background-secondary transition-colors shadow-sm"
        title={darkMode ? "Aydınlık Mod" : "Karanlık Mod"}
      >
        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <button 
        onClick={onClearCache}
        className="flex items-center gap-2 text-xs font-semibold py-2.5 px-4 border border-border-secondary rounded-lg bg-background-primary text-[#E24B4A] hover:bg-[#FCEBEB] dark:hover:bg-red-900/20 transition-colors whitespace-nowrap shadow-sm"
        title="Tüm haber geçmişini temizler"
      >
        Temizle
      </button>

      <button
        type="button"
        onClick={onExportCsv}
        disabled={exportDisabled}
        className={`flex items-center gap-1.5 text-[11px] py-1.5 px-3 border border-border-secondary rounded bg-background-primary text-text-primary hover:bg-background-secondary transition-colors whitespace-nowrap ${exportDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        title="Filtrelenmiş listeyi CSV olarak indirir (Excel ile açılabilir)"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
        Excel / CSV
      </button>

      <button 
        onClick={onRefresh}
        disabled={isRefreshing}
        className={`flex items-center gap-1.5 text-[11px] py-1.5 px-3 border border-border-secondary rounded bg-background-primary text-text-primary hover:bg-background-secondary transition-colors whitespace-nowrap ${isRefreshing ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isRefreshing ? 'Yenileniyor...' : 'Yenile'}
      </button>
    </div>

      <div className="flex gap-0 border-b border-border-tertiary bg-background-primary px-2">
        <span 
          className={`py-1.5 px-4 text-xs cursor-pointer border-b-2 select-none transition-colors ${viewMode === 'list' ? 'text-[#185FA5] border-[#185FA5] dark:text-[#378ADD] dark:border-[#378ADD]' : 'text-text-secondary border-transparent hover:text-text-primary'}`}
          onClick={() => setViewMode('list')}
        >
          Liste görünümü
        </span>
        <span 
          className={`py-1.5 px-4 text-xs cursor-pointer border-b-2 select-none transition-colors ${viewMode === 'map' ? 'text-[#185FA5] border-[#185FA5] dark:text-[#378ADD] dark:border-[#378ADD]' : 'text-text-secondary border-transparent hover:text-text-primary'}`}
          onClick={() => setViewMode('map')}
        >
          Harita görünümü
        </span>
        <span 
          className={`py-1.5 px-4 text-xs cursor-pointer border-b-2 select-none transition-colors ${viewMode === 'timeline' ? 'text-[#185FA5] border-[#185FA5] dark:text-[#378ADD] dark:border-[#378ADD]' : 'text-text-secondary border-transparent hover:text-text-primary'}`}
          onClick={() => setViewMode('timeline')}
        >
          Zaman çizelgesi
        </span>
      </div>
    </div>
  );
}
