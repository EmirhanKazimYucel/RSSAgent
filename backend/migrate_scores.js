/**
 * Mevcut news_cache.json'daki tüm kartları
 * yeni deterministik BIOS-Fit formülüyle yeniden puanlar.
 *
 * Çalıştır: node migrate_scores.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computeBiosFitScore, normalizeEventType } from './biosFit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NEWS_FILE  = path.join(__dirname, 'news_cache.json');

const EVENT_LABEL_MAP = {
  relocation: 'taşıma',
  new_plant:  'yeni tesis',
  expansion:  'genişleme',
  tender:     'ihale',
  closure:    'kapanış',
  other:      'diğer',
};

function scoreMeta(score) {
  if (score >= 80) return {
    label:      'Yüksek Fırsat — Hemen iletişime geç',
    labelColor: 'text-[#639922]',
    scoreClass: 'bg-[#EAF3DE] text-[#27500A]',
  };
  if (score >= 65) return {
    label:      'İzlenecek — Takip listesine al',
    labelColor: 'text-[#185FA5]',
    scoreClass: 'bg-[#E6F1FB] text-[#0C447C]',
  };
  if (score >= 50) return {
    label:      'Şartlı İlgi — İhale takibi',
    labelColor: 'text-[#EF9F27]',
    scoreClass: 'bg-[#FAEEDA] text-[#633806]',
  };
  return {
    label:      'Düşük Alaka — Arşivle',
    labelColor: 'text-[#888780]',
    scoreClass: 'bg-[#F1EFE8] text-[#444441]',
  };
}

function typeClass(type) {
  const map = {
    relocation: 'bg-white text-[#185FA5] border border-transparent',
    new_plant:  'bg-[#EEEDFE] text-[#3C3489] border border-transparent',
    expansion:  'bg-[#EAF3DE] text-[#27500A] border border-transparent',
    tender:     'bg-[#FAEEDA] text-[#633806] border border-transparent',
    closure:    'bg-[#FCEBEB] text-[#791F1F] border border-transparent',
    other:      'bg-[#F1EFE8] text-[#444441] border border-transparent',
  };
  return map[type] ?? map.other;
}

if (!fs.existsSync(NEWS_FILE)) {
  console.log('news_cache.json bulunamadı, çıkılıyor.');
  process.exit(0);
}

const items = JSON.parse(fs.readFileSync(NEWS_FILE, 'utf8'));
console.log(`${items.length} haber yeniden puanlanıyor...`);

const updated = items.map(card => {
  // Türkçe tip etiketini İngilizce anahtar'a çevir
  const typeKeyMap = {
    'taşıma':     'relocation',
    'yeni tesis': 'new_plant',
    'genişleme':  'expansion',
    'ihale':      'tender',
    'kapanış':    'closure',
    'diğer':      'other',
  };
  let typeKey = typeKeyMap[card.type] || normalizeEventType(card.type);
  const rawText = `${card.title || ''} ${card.summary || ''}`.toLowerCase();

  // Akıllı düzeltme: Eğer 'diğer' ise ama içerikte genişleme sinyalleri varsa
  if (typeKey === 'other') {
    if (rawText.includes('devreye al') || rawText.includes('kapasite') || rawText.includes('genişleme') || rawText.includes('ek hat')) {
      typeKey = 'expansion';
    } else if (rawText.includes('yeni tesis') || rawText.includes('yeni fabrika')) {
      typeKey = 'new_plant';
    }
  }

  const { score, scoreComponents } = computeBiosFitScore({
    eventType:    typeKey,
    company:      card.company,
    fromLocation: card.from,
    toLocation:   card.to,
    sector:       card.sector,
    timeSpan:     card.time,
    sourceName:   card.sourceName,
    sourceUrl:    card.link,
    rawText,
  });

  const meta = scoreMeta(score);

  return {
    ...card,
    score,
    scoreClass:  meta.scoreClass,
    label:       meta.label,
    labelColor:  meta.labelColor,
    type:        EVENT_LABEL_MAP[typeKey] ?? card.type,
    typeClass:   typeClass(typeKey),
    trust:       `${card.sourceName || ''} (${scoreComponents.C.toFixed(2)})`,
    _bios: {
      E: scoreComponents.E,
      A: scoreComponents.A,
      G: scoreComponents.G,
      T: scoreComponents.T,
      C: scoreComponents.C,
    },
  };
});

fs.writeFileSync(NEWS_FILE, JSON.stringify(updated, null, 2));
console.log('✓ Tüm kartlar yeni BIOS-Fit formülüyle güncellendi.');

// Özet
const dist = { 0: 0, 50: 0, 65: 0, 80: 0 };
updated.forEach(c => {
  if (c.score >= 80)      dist[80]++;
  else if (c.score >= 65) dist[65]++;
  else if (c.score >= 50) dist[50]++;
  else                    dist[0]++;
});
console.log(`  Yüksek Fırsat (≥80): ${dist[80]}`);
console.log(`  İzlenecek   (65-79): ${dist[65]}`);
console.log(`  Şartlı İlgi (50-64): ${dist[50]}`);
console.log(`  Düşük Alaka  (<50):  ${dist[0]}`);
