/** Bugünden geriye 6, ileriye 7 ay → 14 ay sütun */
export function buildMonthStrip(anchor = new Date()) {
  const labels = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const months = [];
  for (let i = -6; i <= 7; i++) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() + i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: `${labels[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      start: d.getTime(),
      end: end.getTime(),
    });
  }
  return months;
}

export function getNowColumnIndex(monthStrip) {
  const now = Date.now();
  for (let i = 0; i < monthStrip.length; i++) {
    if (now >= monthStrip[i].start && now <= monthStrip[i].end) return i;
  }
  if (now < monthStrip[0].start) return 0;
  return monthStrip.length - 1;
}

function parseQuarterStart(y, q) {
  const m = (q - 1) * 3;
  return new Date(y, m, 1);
}

function parseQuarterEnd(y, q) {
  const m = (q - 1) * 3 + 3;
  return new Date(y, m, 0, 23, 59, 59, 999);
}

/**
 * Zaman alanından veya ISO’dan olay aralığını çıkarır.
 */
export function parseNewsDateRange(item) {
  const timeStr = item?.time != null ? String(item.time) : '';
  const iso = item?.publishedAt || item?.ingestedAt;
  let start = null;

  if (iso) {
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) start = d;
  }

  if (!start && timeStr) {
    const qm = timeStr.match(/(20\d{2})\s*Q([1-4])/i);
    if (qm) {
      const y = Number(qm[1]);
      const q = Number(qm[2]);
      return {
        start: parseQuarterStart(y, q),
        end: parseQuarterEnd(y, q),
      };
    }
    const r = timeStr.match(/(20\d{2})\s*[–-]\s*(20\d{2})/);
    if (r) {
      return {
        start: new Date(Number(r[1]), 0, 1),
        end: new Date(Number(r[2]), 11, 31, 23, 59, 59, 999),
      };
    }
    const yOnly = timeStr.match(/\b(20\d{2})\b/);
    if (yOnly) {
      const y = Number(yOnly[1]);
      return {
        start: new Date(y, 0, 1),
        end: new Date(y, 11, 31, 23, 59, 59, 999),
      };
    }
  }

  if (!start) {
    start = new Date();
  }

  let end = new Date(start.getFullYear(), start.getMonth() + 3, 0, 23, 59, 59, 999);
  if (timeStr) {
    const r = timeStr.match(/(20\d{2})\s*[–-]\s*(20\d{2})/);
    if (r) {
      end = new Date(Number(r[2]), 11, 31, 23, 59, 59, 999);
    } else {
      const qm = timeStr.match(/(20\d{2})\s*Q([1-4])/i);
      if (qm) {
        end = parseQuarterEnd(Number(qm[1]), Number(qm[2]));
      }
    }
  }

  if (end < start) {
    end = new Date(start.getFullYear(), start.getMonth() + 2, 0, 23, 59, 59, 999);
  }

  return { start, end };
}

export function colRangeForEvent(rangeStart, rangeEnd, monthStrip) {
  const sMs = rangeStart.getTime();
  const eMs = rangeEnd.getTime();
  const gridStart = monthStrip[0].start;
  const gridEnd = monthStrip[monthStrip.length - 1].end;

  let s = Math.max(sMs, gridStart);
  let e = Math.min(eMs, gridEnd);
  if (e < s) e = s;
  if (eMs < gridStart) {
    return { colStart: 0, colSpan: 1 };
  }
  if (sMs > gridEnd) {
    return { colStart: monthStrip.length - 1, colSpan: 1 };
  }

  let colStart = 0;
  for (let i = 0; i < monthStrip.length; i++) {
    if (s <= monthStrip[i].end) {
      colStart = i;
      break;
    }
  }
  let colEnd = monthStrip.length - 1;
  for (let i = monthStrip.length - 1; i >= 0; i--) {
    if (e >= monthStrip[i].start) {
      colEnd = i;
      break;
    }
  }
  if (colEnd < colStart) colEnd = colStart;
  return { colStart, colSpan: Math.max(1, colEnd - colStart + 1) };
}

export function groupItemsByCompany(items) {
  const map = new Map();
  for (const item of items) {
    const name = (item.company && String(item.company).trim()) || 'Bilinmiyor';
    if (!map.has(name)) {
      map.set(name, { name, sector: item.sector || '—', items: [] });
    }
    const g = map.get(name);
    if (item.sector && g.sector === '—') g.sector = item.sector;
    g.items.push(item);
  }
  return Array.from(map.values());
}

export function eventBarLabel(item) {
  const f = item.from && item.from !== '—' ? item.from.split(',')[0].trim() : '';
  const t = item.to && item.to !== '—' ? item.to.split(',')[0].trim() : '';
  if (f && t) return `${f}→${t}`;
  if (t) return t;
  if (f) return f;
  return (item.title || '').slice(0, 36) + ((item.title || '').length > 36 ? '…' : '');
}

export function maxScoreInGroup(groupItems) {
  if (!groupItems.length) return 0;
  return Math.max(...groupItems.map((i) => Number(i.score) || 0));
}
