/**
 * BIOS-Fit Deterministik Skor Motoru
 * ====================================
 * Score = 100 × (0.30·E + 0.25·A + 0.20·G + 0.15·T + 0.10·C)
 *
 * Tüm bileşenler 0–1 aralığında, kural tabanlı hesaplanır.
 * AI bu hesaplamaya katılmaz; yalnızca entity çıkarımı yapar.
 */

// ─── E: Olay Tipi ────────────────────────────────────────────────────────────
export const EVENT_TYPE_SCORES = {
  relocation: 1.00,
  new_plant:  0.90,
  expansion:  0.75,
  tender:     0.55,
  closure:    0.45,
  other:      0.10,
};

export const EVENT_TYPES = Object.keys(EVENT_TYPE_SCORES);

export function normalizeEventType(raw) {
  if (!raw) return 'other';
  const t = String(raw).trim().toLowerCase().replace(/\s+/g, '_');
  
  // Yaygın eşleşmeler ve Türkçe takma adlar
  const aliasMap = {
    // Relocation
    'relocation': 'relocation', 'tasima': 'relocation', 'taşıma': 'relocation', 'move': 'relocation', 'moving': 'relocation',
    // New Plant
    'new_plant': 'new_plant', 'newplant': 'new_plant', 'yeni_tesis': 'new_plant', 'yeni_fabrika': 'new_plant',
    // Expansion
    'expansion': 'expansion', 'genisleme': 'expansion', 'genişleme': 'expansion', 'kapasite_artisi': 'expansion', 
    'kapasite_artışı': 'expansion', 'ek_hat': 'expansion', 'devreye_alma': 'expansion', 'investment': 'expansion',
    'seri_uretim': 'expansion', 'seri_üretim': 'expansion', 'banttan_indir': 'expansion',
    // Closure
    'closure': 'closure', 'kapanis': 'closure', 'kapanış': 'closure', 'shutdown': 'closure',
    // Tender
    'tender': 'tender', 'ihale': 'tender', 'procurement': 'tender',
  };

  if (aliasMap[t]) return aliasMap[t];

  // İçerik bazlı kaba kontrol
  if (t.includes('geniş') || t.includes('kapasite') || t.includes('artış') || t.includes('expansion')) return 'expansion';
  if (t.includes('yeni') && (t.includes('tesis') || t.includes('fabrika'))) return 'new_plant';
  if (t.includes('taşı') || t.includes('reloc')) return 'relocation';
  if (t.includes('kapan') || t.includes('clos')) return 'closure';
  if (t.includes('ihale') || t.includes('tender')) return 'tender';

  return 'other';
}

export function scoreEventType(eventType) {
  return EVENT_TYPE_SCORES[normalizeEventType(eventType)] ?? 0.10;
}

// ─── A: Aktör Netliği ────────────────────────────────────────────────────────
function isNet(val) {
  if (!val) return false;
  const v = String(val).trim();
  return v !== '' && v !== '—' &&
    !/^(bilinmiyor|unknown|null|undefined)$/i.test(v);
}

export function scoreActorClarity(company, fromLocation, toLocation, sector) {
  let a = 0;
  if (isNet(company))      a += 0.40;
  if (isNet(fromLocation)) a += 0.25;
  if (isNet(toLocation))   a += 0.25;
  if (isNet(sector))       a += 0.10;
  return Math.min(1, a);
}

// ─── G: Coğrafya ─────────────────────────────────────────────────────────────
const GEO_EUROPE = [
  'almanya','fransa','italya','ispanya','polonya','hollanda','belçika','portekiz',
  'avusturya','isveç','danimarka','finlandiya','yunanistan','çekya','romanya',
  'macaristan','slovakya','bulgaristan','hırvatistan','slovenya','estonya','letonya',
  'litvanya','lüksemburg','malta','kıbrıs','irlanda',
  'birleşik krallık','ingiltere','isviçre','norveç','izlanda',
  'türkiye','turkey','sırbistan','bosna','arnavutluk','kuzey makedonya','karadağ','kosova',
  'germany','france','italy','spain','poland','netherlands','belgium','portugal',
  'austria','sweden','denmark','finland','greece','czechia','czech republic','romania',
  'hungary','slovakia','bulgaria','croatia','slovenia','estonia','latvia','lithuania',
  'luxembourg','ireland','united kingdom','uk','great britain','england','switzerland',
  'norway','iceland',
  'berlin','hamburg','munich','münchen','frankfurt','cologne','köln','stuttgart','düsseldorf',
  'paris','lyon','marseille','toulouse','bordeaux','strasbourg',
  'london','londra','manchester','birmingham','glasgow','edinburgh',
  'rome','roma','milan','milano','naples','napoli','turin','torino',
  'madrid','barcelona','valencia','seville','sevilla',
  'warsaw','varşova','kraków','krakow','wroclaw','gdansk',
  'amsterdam','rotterdam','brussels','brüksel',
  'vienna','viyana','prague','prag','budapest','budapeşte',
  'bucharest','bükreş','sofia','zagreb','belgrade','belgrad',
  'helsinki','stockholm','oslo','copenhagen','kopenhag','dublin',
  'zurich','zürih','geneva','cenevre','bern',
  'istanbul','ankara','izmir','bursa','konya',
  'debrecen','miskolc',
];

const GEO_NEIGHBOUR = [
  'rusya','russia','ukrayna','ukraine','belarus','beyaz rusya',
  'fas','morocco','tunus','tunisia','cezayir','algeria','mısır','egypt','libya',
  'azerbaycan','gürcistan','georgia',
  'suriye','syria','lübnan','lebanon','ürdün','jordan','israel','filistin',
  'suudi arabistan','saudi','dubai','riyad','riyadh','körfez','gulf','bae','uae',
];

export function scoreGeography(fromLocation, toLocation) {
  const combined = `${fromLocation || ''} ${toLocation || ''}`.toLowerCase();
  if (!combined.trim() || combined.trim() === '— —') return 0.30;
  for (const kw of GEO_EUROPE)     if (combined.includes(kw)) return 1.00;
  for (const kw of GEO_NEIGHBOUR)  if (combined.includes(kw)) return 0.50;
  return (isNet(fromLocation) || isNet(toLocation)) ? 0.10 : 0.30;
}

// ─── T: Zaman Penceresi ──────────────────────────────────────────────────────
const T_NEAR = [
  'announced','will move','is moving','moving','relocating','opens','opening',
  'launching','q1','q2','q3','q4','next quarter','this year','2025','2026',
  'duyuruldu','taşınıyor','açılıyor','başlıyor','ihale','tender',
];
const T_MID  = ['next year','2027','planned','planning','expected','planlanan','beklenen','hedeflenen'];
const T_LONG = ['2028','2029','2030','long-term','uzun vadeli'];

export function scoreTimeline(timeSpan, rawText) {
  const combined = `${timeSpan || ''} ${rawText || ''}`.toLowerCase();
  for (const kw of T_LONG) if (combined.includes(kw)) return 0.40;
  for (const kw of T_MID)  if (combined.includes(kw)) return 0.70;
  for (const kw of T_NEAR) if (combined.includes(kw)) return 1.00;
  return 0.30;
}

// ─── C: Kaynak Güveni ────────────────────────────────────────────────────────
const SOURCE_TRUST_MAP = {
  'reuters':       0.85,
  'bloomberg':     0.85,
  'financial times': 0.85,
  'ft.com':        0.85,
  'handelsblatt':  0.85,
  'ap ':           0.85,
  'dpa':           0.85,
  'supply chain 24/7': 0.70,
  'area development':  0.70,
  'industryweek':      0.70,
  'industry week':     0.70,
  'just-auto':         0.70,
  'logisticsmanager':  0.70,
  'freight waves':     0.70,
  'supplychainbrain':  0.70,
};

export function scoreSourceTrust(sourceName, sourceUrl) {
  const lowerName = (sourceName || '').toLowerCase();
  const lowerUrl  = (sourceUrl  || '').toLowerCase();

  // BIOS kendi sitesi veya BIOS kaynaklı her şey → MUTLAK GÜVEN (1.00)
  if (lowerUrl.includes('biosindustry.com') || 
      lowerName.includes('biosindustry') || 
      lowerName.includes('bios industry') ||
      lowerName.includes('bios')) {
    return 1.00;
  }

  for (const [kw, val] of Object.entries(SOURCE_TRUST_MAP)) {
    if (lowerName.includes(kw)) return val;
  }
  // IR / resmi site pattern
  if (lowerName.includes('.com/ir') || lowerName.includes('investor') || lowerName.includes('press release')) return 1.00;
  // Blog / forum
  if (lowerName.includes('blog') || lowerName.includes('forum') || lowerName.includes('reddit')) return 0.25;
  return 0.55;
}

// ─── Ana Hesaplama ───────────────────────────────────────────────────────────
/**
 * Deterministik BIOS-Fit skoru.
 * @param {{ eventType, company, fromLocation, toLocation, sector, timeSpan, sourceName, rawText }} p
 * @returns {{ score: number, scoreComponents: { E, A, G, T, C } }}
 */
export function computeBiosFitScore({ eventType, company, fromLocation, toLocation, sector, timeSpan, sourceName, sourceUrl, rawText }) {
  const E = scoreEventType(eventType);
  const A = scoreActorClarity(company, fromLocation, toLocation, sector);
  const G = scoreGeography(fromLocation, toLocation);
  const T = scoreTimeline(timeSpan, rawText);
  const C = scoreSourceTrust(sourceName, sourceUrl);

  const raw = 0.30 * E + 0.25 * A + 0.20 * G + 0.15 * T + 0.10 * C;
  const score = Math.max(0, Math.min(100, Math.round(100 * raw)));

  return { score, scoreComponents: { E, A, G, T, C } };
}

/**
 * AI çıktısı ve ek kurallara göre final skoru ve meta veriyi hazırlar.
 * @param {object} parsed AI'dan gelen JSON
 * @param {object} options forceOther, maxScoreOther vb.
 */
export function finalizeBiosFit(parsed, options = {}) {
  const { forceOther = false, maxScoreOther = 40 } = options;

  const eventType = forceOther ? 'other' : (parsed.event_type || 'other');

  const { score, scoreComponents } = computeBiosFitScore({
    eventType,
    company:      parsed.company,
    fromLocation: parsed.from_location,
    toLocation:   parsed.to_location,
    sector:       parsed.sector,
    timeSpan:     parsed.time_span_tr,
    sourceName:   parsed.sourceName,
    sourceUrl:    parsed.sourceUrl,
    rawText:      parsed.summary_tr || '',
  });

  let finalScore = score;
  if (forceOther) finalScore = Math.min(score, maxScoreOther);

  return {
    score: finalScore,
    conf: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
    event_type: eventType,
    components: scoreComponents
  };
}
