/** CSV satırı için hücre kaçışı (Excel uyumlu). */
function escapeCell(value, sep) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (s.includes('"')) return `"${s.replace(/"/g, '""')}"`;
  if (s.includes(sep) || s.includes('\n') || s.includes('\r')) return `"${s}"`;
  return s;
}

const SEP = ';';

const HEADERS = [
  'Başlık',
  'Skor',
  'Etiket',
  'Özet',
  'Şirket',
  'Olay tipi',
  'Nereden',
  'Nereye',
  'Sektör',
  'Zaman',
  'Kaynak güveni',
  'Güven (0-1)',
  'RSS / Kaynak',
  'Bağlantı',
  'Yayın tarihi',
  'Alınma tarihi',
  'Kimlik',
];

function rowFromItem(item) {
  const conf =
    typeof item.conf === 'number' && !Number.isNaN(item.conf)
      ? item.conf.toFixed(2)
      : item.conf != null
        ? String(item.conf)
        : '';
  return [
    item.title,
    item.score,
    item.label,
    item.summary,
    item.company,
    item.type,
    item.from,
    item.to,
    item.sector,
    item.time,
    item.trust,
    conf,
    item.sourceName,
    item.link,
    item.publishedAt,
    item.ingestedAt,
    item.id,
  ];
}

/**
 * Haberleri Excel'de açılabilir CSV olarak indirir (UTF-8 BOM, ayırıcı `;` — TR Excel için uygun).
 * @param {object[]} items
 */
export function downloadNewsAsExcelCsv(items) {
  if (!Array.isArray(items) || items.length === 0) {
    window.alert('Dışa aktarılacak haber yok. Filtreleri gevşetmeyi deneyin.');
    return;
  }

  const lines = [
    HEADERS.map((h) => escapeCell(h, SEP)).join(SEP),
    ...items.map((item) =>
      rowFromItem(item)
        .map((cell) => escapeCell(cell, SEP))
        .join(SEP)
    ),
  ];
  const csv = lines.join('\r\n');

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const filename = `bios-haberler_${stamp}.csv`;

  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
