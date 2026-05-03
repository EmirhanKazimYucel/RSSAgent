import { useMemo, useState } from 'react';
import DetailPanel from './DetailPanel';
import { canonicalToLaneId } from '../utils/eventType';
import {
  buildMonthStrip,
  getNowColumnIndex,
  parseNewsDateRange,
  colRangeForEvent,
  groupItemsByCompany,
  eventBarLabel,
  maxScoreInGroup,
} from '../utils/timelineModel';

const COL_FRAC = 100 / 14;

function scoreDotClass(score) {
  const n = Number(score) || 0;
  if (n >= 80) return 'score-green';
  if (n >= 65) return 'score-blue';
  if (n >= 50) return 'score-amber';
  return 'score-gray';
}

export default function CompanyTimeline({
  newsItems,
  searchTerm,
  selectedTag,
  setSelectedTag,
  onLoadMore,
  isRefreshing,
  selectedCardId,
  onSelectCard,
}) {
  const [sortBy, setSortBy] = useState('score');

  const monthStrip = useMemo(() => buildMonthStrip(new Date()), []);
  const nowIdx = useMemo(() => getNowColumnIndex(monthStrip), [monthStrip]);

  const companyGroups = useMemo(() => {
    let groups = groupItemsByCompany(Array.isArray(newsItems) ? newsItems : []);
    groups = groups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (selectedTag === 'all') return true;
          return canonicalToLaneId(item.type) === selectedTag;
        }),
      }))
      .filter((g) => g.items.length > 0);

    if (sortBy === 'score') {
      groups.sort((a, b) => maxScoreInGroup(b.items) - maxScoreInGroup(a.items));
    } else if (sortBy === 'name') {
      groups.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    } else {
      groups.sort((a, b) => b.items.length - a.items.length);
    }
    return groups;
  }, [newsItems, selectedTag, sortBy]);

  const q = (searchTerm || '').trim().toLocaleLowerCase('tr-TR');
  const rowDimmed = (group) => {
    if (!q) return false;
    const hit =
      group.name.toLocaleLowerCase('tr-TR').includes(q) ||
      (group.sector || '').toLocaleLowerCase('tr-TR').includes(q) ||
      group.items.some(
        (it) =>
          (it.title || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (it.summary || '').toLocaleLowerCase('tr-TR').includes(q)
      );
    return !hit;
  };

  const selectedCard =
    (Array.isArray(newsItems) ? newsItems : []).find((x) => x.id === selectedCardId) || null;

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden bg-background-tertiary">
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-background-primary border-b lg:border-b-0 lg:border-r border-border-tertiary">
        <div className="flex items-stretch border-b border-border-tertiary bg-background-secondary sticky top-0 z-[2] py-2 pl-4 pr-2">
          <div className="w-[130px] shrink-0 text-[10px] font-medium text-text-tertiary uppercase tracking-wider flex items-center">
            Şirket
          </div>
          <div className="flex-1 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-0 min-w-[560px]">
            {monthStrip.map((m, i) => (
              <div
                key={m.key}
                className={`text-[10px] text-center px-0.5 ${i === nowIdx ? 'text-[#185FA5] dark:text-[#378ADD] font-medium' : 'text-text-tertiary'}`}
              >
                {m.label}
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-auto min-h-[280px]">
          {companyGroups.length === 0 ? (
            <div className="text-text-tertiary text-xs text-center py-12 px-4">
              Bu filtrelere uyan şirket / olay yok.
            </div>
          ) : (
            companyGroups.map((group) => (
              <div
                key={group.name}
                className={`flex items-stretch py-1.5 pl-4 pr-2 border-b border-border-tertiary min-h-[52px] transition-opacity ${
                  rowDimmed(group) ? 'opacity-30' : 'opacity-100'
                } ${
                  group.items.some((i) => i.id === selectedCardId)
                    ? 'bg-[#E6F1FB] dark:bg-[#1e3a5f]'
                    : 'hover:bg-background-secondary'
                }`}
              >
                <div className="w-[130px] shrink-0 py-0.5">
                  <div className="text-xs font-medium text-text-primary leading-tight">{group.name}</div>
                  <div className="text-[10px] text-text-tertiary mt-0.5">{group.sector}</div>
                  <div className="text-[10px] text-text-secondary mt-0.5">{group.items.length} olay</div>
                </div>
                <div className="flex-1 relative min-w-[560px] h-9 self-center">
                  {monthStrip.map((_, gi) => (
                    <div
                      key={monthStrip[gi].key}
                      className="tl-gridline"
                      style={{ left: `${gi * COL_FRAC}%` }}
                    />
                  ))}
                  <div className="tl-now-line" style={{ left: `${nowIdx * COL_FRAC}%` }} />
                  {group.items.map((item) => {
                    const range = parseNewsDateRange(item);
                    const { colStart, colSpan } = colRangeForEvent(range.start, range.end, monthStrip);
                    const lane = canonicalToLaneId(item.type);
                    const left = colStart * COL_FRAC;
                    const width = Math.max(colSpan * COL_FRAC - 0.4, 2.5);
                    const sd = scoreDotClass(item.score);
                    const label = eventBarLabel(item);
                    const active = item.id === selectedCardId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`tl-evt tl-evt-${lane} ${active ? 'ring-2 ring-[#378ADD] ring-offset-1 z-[3]' : ''}`}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        onClick={() => onSelectCard(item.id)}
                        title={item.title}
                      >
                        <div className={`w-4 h-4 rounded text-[8px] font-medium flex items-center justify-center shrink-0 mr-1 ${sd}`}>
                          {item.score}
                        </div>
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 px-4 py-1.5 border-t border-border-tertiary bg-background-secondary text-[10px] text-text-secondary">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#E6F1FB] border border-[#85B7EB]" />
            Taşıma
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EEEDFE] border border-[#AFA9EC]" />
            Yeni tesis
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EAF3DE] border border-[#97C459]" />
            Genişleme
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#FAEEDA] border border-[#EF9F27]" />
            İhale
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#FCEBEB] border border-[#F09595]" />
            Kapanış
          </span>
          <span className="flex items-center gap-1 ml-1">
            <span className="inline-block w-3 h-px bg-[#378ADD] opacity-60 align-middle" />
            Bugün
          </span>
        </div>

        <button
          type="button"
          onClick={onLoadMore}
          disabled={isRefreshing}
          className="py-2 mx-2 mb-2 text-[11px] border border-border-secondary rounded bg-background-secondary text-text-secondary hover:bg-background-tertiary disabled:opacity-50"
        >
          {isRefreshing ? 'Yükleniyor...' : 'Daha fazla yükle'}
        </button>
      </div>

      <div className="w-full lg:w-[300px] shrink-0 flex flex-col bg-background-primary border-t lg:border-t-0 lg:border-l border-border-tertiary max-h-[70vh] lg:max-h-none">
        <div className="p-2.5 border-b border-border-tertiary shrink-0">
          <div className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1.5">
            Filtrele
          </div>
          <div className="flex flex-wrap gap-1 mb-2">
            <span
              role="button"
              tabIndex={0}
              onClick={() => setSelectedTag('all')}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedTag('all')}
              className={`fpill fp-all ${selectedTag === 'all' ? 'active' : ''}`}
            >
              Tümü
            </span>
            <span
              role="button"
              className={`fpill fp-relocation ${selectedTag === 'relocation' ? 'active' : ''}`}
              onClick={() => setSelectedTag('relocation')}
            >
              Taşıma
            </span>
            <span
              role="button"
              className={`fpill fp-new_plant ${selectedTag === 'new_plant' ? 'active' : ''}`}
              onClick={() => setSelectedTag('new_plant')}
            >
              Yeni tesis
            </span>
            <span
              role="button"
              className={`fpill fp-expansion ${selectedTag === 'expansion' ? 'active' : ''}`}
              onClick={() => setSelectedTag('expansion')}
            >
              Genişleme
            </span>
            <span
              role="button"
              className={`fpill fp-tender ${selectedTag === 'tender' ? 'active' : ''}`}
              onClick={() => setSelectedTag('tender')}
            >
              İhale
            </span>
            <span
              role="button"
              className={`fpill fp-closure ${selectedTag === 'closure' ? 'active' : ''}`}
              onClick={() => setSelectedTag('closure')}
            >
              Kapanış
            </span>
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full py-1 px-1.5 text-[11px] border border-border-tertiary rounded-md bg-background-secondary text-text-primary outline-none focus:border-[#378ADD]"
          >
            <option value="score">Skora göre sırala</option>
            <option value="name">Şirkete göre</option>
            <option value="count">Olay sayısına göre</option>
          </select>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          {selectedCard ? (
            <DetailPanel card={selectedCard} />
          ) : (
            <div className="text-text-tertiary text-xs text-center leading-relaxed py-8 px-2">
              Detay görmek için
              <br />
              bir olaya tıklayın
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
