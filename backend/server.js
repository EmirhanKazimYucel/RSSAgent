import express from 'express';
import cors from 'cors';
import Parser from 'rss-parser';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { buildCorpusForLlm } from './articleFetch.js';
import { finalizeBiosFit, normalizeEventType } from './biosFit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- UTILITIES ---
function normalizeTitle(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/[^\w\sığüşöç]/g, '') // Keep Turkish characters
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeLink(link) {
  if (!link) return '';
  try {
    const url = new URL(link);
    url.search = ''; // Remove query parameters
    url.hash = '';   // Remove fragments
    return url.toString().toLowerCase().replace(/\/$/, ''); // Remove trailing slash
  } catch {
    return link.toLowerCase().replace(/\/$/, '');
  }
}

function isDuplicate(newItem, existingItems) {
  const normTitle = normalizeTitle(newItem.title);
  const normLink = normalizeLink(newItem.link);

  return existingItems.some(existing => {
    // Check link match
    if (normalizeLink(existing.link) === normLink) return true;
    // Check title match (high confidence)
    if (normTitle && normalizeTitle(existing.title) === normTitle) return true;
    return false;
  });
}


dotenv.config();

const app = express();
const parser = new Parser({
  customFields: {
    item: [['content:encoded', 'contentEncoded']],
  },
});

// Gemini setup
// Assumes GEMINI_API_KEY is in .env
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

app.use(cors());
app.use(express.json());

// --- IN MEMORY & PERSISTENT DATA ---
const RSS_FILE = path.join(__dirname, 'rss_sources.json');
let rssSources = [];

if (fs.existsSync(RSS_FILE)) {
  try {
    rssSources = JSON.parse(fs.readFileSync(RSS_FILE, 'utf-8'));
  } catch (e) {
    console.error("RSS kaynakları dosyası okunamadı:", e.message);
  }
}

if (rssSources.length === 0) {
  rssSources = [
    { id: 1, name: "Supply Chain 24/7", url: "https://www.supplychain247.com/rss", status: "ok" },
    { id: 2, name: "Area Development", url: "https://www.areadevelopment.com/rss/master.xml", status: "ok" }
  ];
  fs.writeFileSync(RSS_FILE, JSON.stringify(rssSources, null, 2));
}

const NEWS_FILE = path.join(__dirname, 'news_cache.json');
const GEOCODE_FILE = path.join(__dirname, 'geocode_cache.json');
let newsItems = [];

if (fs.existsSync(NEWS_FILE)) {
  try {
    newsItems = JSON.parse(fs.readFileSync(NEWS_FILE, 'utf-8'));
  } catch (e) {
    console.error("News cache dosyası okunamadı:", e.message);
  }
}

let geocodeCache = {};
if (fs.existsSync(GEOCODE_FILE)) {
  try {
    geocodeCache = JSON.parse(fs.readFileSync(GEOCODE_FILE, 'utf-8')) || {};
  } catch {
    geocodeCache = {};
  }
}

let nextNewsId = newsItems.length > 0 ? Math.max(...newsItems.map(n => n.id)) + 1 : 2;
let nextSourceId = rssSources.length > 0 ? Math.max(...rssSources.map(s => s.id)) + 1 : 1;

// --- STARTUP CLEANUP: Remove duplicates from existing cache ---
const originalCount = newsItems.length;
const uniqueItems = [];
const seenTitles = new Set();
const seenLinks = new Set();

for (const item of newsItems) {
  const nt = normalizeTitle(item.title);
  const nl = normalizeLink(item.link);
  if (!seenTitles.has(nt) && !seenLinks.has(nl)) {
    uniqueItems.push(item);
    if (nt) seenTitles.add(nt);
    seenLinks.add(nl);
  }
}

if (uniqueItems.length < originalCount) {
  console.log(`[Cleanup] ${originalCount - uniqueItems.length} mükerrer haber temizlendi.`);
  newsItems = uniqueItems;
  fs.writeFileSync(NEWS_FILE, JSON.stringify(newsItems, null, 2));
}


let lastNominatimAt = 0;
const geocodeInFlight = new Map();

async function geocodeNominatim(query) {
  const normalized = (query || '').toString().trim();
  const key = normalized.toLowerCase();
  if (!key) return null;

  if (geocodeCache[key]) return geocodeCache[key];
  if (geocodeInFlight.has(key)) return geocodeInFlight.get(key);

  const promise = (async () => {
    // Throttle: Nominatim is a free service; space out requests.
    const elapsed = Date.now() - lastNominatimAt;
    if (elapsed < 1100) {
      await new Promise((r) => setTimeout(r, 1100 - elapsed));
    }
    lastNominatimAt = Date.now();

    const ua = process.env.NOMINATIM_USER_AGENT || 'RSSAgent/1.0 (local dev)';
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'json');
    url.searchParams.set('q', normalized);
    url.searchParams.set('limit', '1');
    url.searchParams.set('addressdetails', '0');

    const resp = await fetch(url.toString(), {
      headers: {
        'User-Agent': ua,
        'Accept-Language': 'tr,en;q=0.8',
      },
    });

    if (!resp.ok) return null;
    const data = await resp.json();
    const first = Array.isArray(data) ? data[0] : null;
    if (!first?.lat || !first?.lon) return null;

    const result = {
      lat: Number(first.lat),
      lng: Number(first.lon),
      provider: 'nominatim',
      query: normalized,
      ts: new Date().toISOString(),
    };

    geocodeCache[key] = result;
    try {
      fs.writeFileSync(GEOCODE_FILE, JSON.stringify(geocodeCache, null, 2));
    } catch {
      // ignore persistence errors
    }

    return result;
  })();

  geocodeInFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    geocodeInFlight.delete(key);
  }
}

// --- ENDPOINTS ---

// Get all RSS sources
app.get('/api/rss', (req, res) => {
  res.json(rssSources);
});

// Add new RSS source
app.post('/api/rss', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "URL is required" });

  try {
    const feed = await parser.parseURL(url);
    const newSource = {
      id: nextSourceId++,
      name: feed.title || "Unknown Source",
      url,
      status: "ok"
    };
    rssSources.push(newSource);
    fs.writeFileSync(RSS_FILE, JSON.stringify(rssSources, null, 2));
    res.json(newSource);
  } catch (error) {
    res.status(400).json({ error: "Geçersiz RSS bağlantısı veya erişim reddedildi." });
  }
});

// Delete RSS source
app.delete('/api/rss/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const deletedSource = rssSources.find(s => s.id === id);
  rssSources = rssSources.filter(s => s.id !== id);
  fs.writeFileSync(RSS_FILE, JSON.stringify(rssSources, null, 2));

  // Eğer silinen kaynak bulunduysa o kaynaktan gelen haberleri de temizle
  if (deletedSource) {
    newsItems = newsItems.filter(item => item.sourceName !== deletedSource.name);
    fs.writeFileSync(NEWS_FILE, JSON.stringify(newsItems, null, 2));
  }

  res.json({ success: true });
});

// Get news
app.get('/api/news', (req, res) => {
  res.json(newsItems);
});

// Free geocoding for the map (OSM Nominatim + local cache)
app.get('/api/geocode', async (req, res) => {
  const query = (req.query.query || '').toString();
  if (!query.trim()) return res.status(400).json({ error: 'query is required' });

  try {
    const result = await geocodeNominatim(query);
    if (!result) return res.status(404).json({ error: 'not found' });
    return res.json(result);
  } catch (e) {
    return res.status(500).json({ error: 'geocode_failed' });
  }
});

// Clear cache
app.post('/api/news/clear', (req, res) => {
  newsItems = [];
  fs.writeFileSync(NEWS_FILE, JSON.stringify(newsItems, null, 2));
  res.json({ success: true, count: newsItems.length });
});

// Refresh news from all sources and process via Gemini
app.post('/api/news/refresh', async (req, res) => {
  if (!ai) {
    return res.status(500).json({ error: "GEMINI_API_KEY ayarlanmamış." });
  }

  async function translateAutoToTr(text) {
    if (!text || typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (!trimmed) return null;

    try {
      const q = encodeURIComponent(trimmed);
      const trRes = await fetch(
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=' + q
      );
      const trJson = await trRes.json();
      const translated = trJson?.[0]?.map(segment => segment?.[0]).join('');
      return translated || null;
    } catch {
      return null;
    }
  }

  let sourceQueues = [];

  for (const source of rssSources) {
    try {
      const feed = await parser.parseURL(source.url);
      source.status = "ok";
      let queue = [];

      for (const item of feed.items) {
        if (!isDuplicate(item, newsItems) && !isDuplicate(item, queue)) {
          queue.push({
            title: item.title,
            link: item.link,
            content: item.contentSnippet || item.content || item.contentEncoded || item.title,
            contentSnippet: item.contentSnippet,
            contentEncoded: item.contentEncoded,
            sourceName: source.name,
            pubDate: item.pubDate,
          });
        }
      }
      if (queue.length > 0) sourceQueues.push(queue);
    } catch (e) {
      console.error(`Error parsing ${source.url}:`, e.message);
      source.status = "err";
    }
  }

  try {
    fs.writeFileSync(RSS_FILE, JSON.stringify(rssSources, null, 2));
  } catch {
    // ignore
  }

  // En az her kaynaktan 1 haber işle (varsa). Bunun için hedef sayıyı,
  // kaynak kuyruğu sayısı ile karşılaştırıp yüksek olanı seçiyoruz.
  const targetArticleCount = Math.max(6, sourceQueues.length);

  // Kaynaklardan sırayla (round-robin) al
  const newArticles = [];
  let added = true;
  while (added && newArticles.length < targetArticleCount) {
    added = false;
    for (let i = 0; i < sourceQueues.length; i++) {
      if (sourceQueues[i].length > 0 && newArticles.length < targetArticleCount) {
        const item = sourceQueues[i].shift();
        if (!isDuplicate(item, newArticles)) {
          newArticles.push(item);
        }
        added = true;
      }
    }
  }

  // Process via Gemini (BIOS-Fit rubriği + isteğe bağlı tam metin çekimi)
  for (const article of newArticles) {
    const ingestedAt = new Date().toISOString();
    let publishedAt = null;
    try {
      const d = article.pubDate ? new Date(article.pubDate) : null;
      if (d && !Number.isNaN(d.getTime())) publishedAt = d.toISOString();
    } catch {
      publishedAt = null;
    }

    const corpus = await buildCorpusForLlm(article);
    const rawSummaryText = corpus.replace(/^BAŞLIK:\s*[^\n]+\n\n/, '').slice(0, 1400);

    const prompt = `Sen BIOS sisteminin endüstriyel satış ve fiziksel operasyon haber analistisin.

HEDEF KİTLE: Avrupa ve yakın coğrafyada üretim tesisi, depo, fabrika, montaj hattı — somut operasyonel olaylar.

GÖREV: Aşağıdaki metni analiz et. Yalnızca GEÇERLİ bir JSON nesnesi döndür (markdown yok, açıklama yok).

METİN:
${corpus}

JSON alanları:
{
  "event_type": "relocation | closure | expansion | new_plant | tender | other",
  "title_tr": "Akıcı Türkçe başlık",
  "summary_tr": "En az 3–4 cümle; somut operasyonel detayları profesyonel Türkçe yaz",
  "company": "Şirket veya null",
  "from_location": "Çıkış veya null",
  "to_location": "Varış veya null",
  "sector": "Sektör veya null",
  "time_span_tr": "Örn. 2026 Q1 veya Mar–Haz 2025; bilinmiyorsa kısa tahmin",
  "confidence": 0 ile 1 arası model güveni,
  "rubric": {
    "operational_clarity_30": 0-30,
    "geography_fit_25": 0-25,
    "sales_opportunity_25": 0-25,
    "extraction_quality_20": 0-20
  },
  "score": 0-100 TAM SAYI — rubric dört bileşeninin matematiksel TOPLAMI ile AYNI olmalı
}

RUBRIC (BIOS-Fit — doc/bios-fit-skor-isterleri.txt):
- operational_clarity_30: Somut fabrika/tesis/depo/hat olayı ne kadar net? Konuşma, genel strateji, makro yorum → düşük.
- geography_fit_25: Fiziksel operasyonun coğrafyası ile BIOS hedefinin uyumu.
- sales_opportunity_25: Satış / ihale / CAPEX açısından değer.
- extraction_quality_20: Şirket, lokasyon, sektör çıkarımının tutarlılığı.

KURALLAR:
- event_type sadece listedekilerden; şüphede "other".
- Konuşma, panel, soyut finans/makro, basın köşesi ve somut tesis içermeyen metin → event_type "other" ve rubric düşük.
- score mutlaka rubric toplamına eşit olmalı.`;

    try {
      if (!ai) {
        throw new Error("GEMINI_API_KEY ayarlanmamış.");
      }

      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const text = response.text;
      const parsed = JSON.parse(text);

      const combinedText = `${article.title} ${corpus}`.toLowerCase();
      const looksLikeSpeechOrPolicy =
        /\b(speech|remarks|address|keynote|meeting|committee|council|parliament|commissioner|press\s*release|press\s*corner|strategy|framework|policy|summit|general\s+assembly|eesc|webinar|podcast)\b/.test(
          combinedText
        );
      const hasFacilitySignal =
        /\b(factory|plant|facility|site|warehouse|manufactur\w*|production|assembly|gigafactory|refiner\w*|mill|works|foundry|smelter|capacity)\b|\b(fabrika|tesis|üretim|imalat|depo|montaj)\b/i.test(
          combinedText
        );

      const normalizedType = normalizeEventType(parsed.event_type);
      const isOperationalEvent = ["relocation", "closure", "expansion", "new_plant", "tender"].includes(normalizedType);

      let forceOther = false;
      if (isOperationalEvent && (looksLikeSpeechOrPolicy || !hasFacilitySignal)) {
        forceOther = true;
      }

      const fit = finalizeBiosFit({ ...parsed, event_type: normalizedType }, { forceOther, maxScoreOther: 30 });

      const finalScore = fit.score;
      const calculatedConfidence = fit.conf;

      let scoreClass = "bg-[#F1EFE8] text-[#444441]";
      let label = "Düşük Alaka — Arşivle";
      let labelColor = "text-[#888780]";

      if (finalScore >= 80) {
        scoreClass = "bg-[#EAF3DE] text-[#27500A]";
        label = "Yüksek Fırsat — Hemen iletişime geç";
        labelColor = "text-[#639922]";
      } else if (finalScore >= 65) {
        scoreClass = "bg-[#E6F1FB] text-[#0C447C]";
        label = "İzlenecek — Takip listesine al";
        labelColor = "text-[#185FA5]";
      } else if (finalScore >= 50) {
        scoreClass = "bg-[#FAEEDA] text-[#633806]";
        label = "Şartlı İlgi — İhale takibi";
        labelColor = "text-[#EF9F27]";
      }

      let typeClass = "bg-white border border-transparent ";
      let typeText = "diğer";
      switch (fit.event_type) {
        case "relocation":
          typeClass += "text-[#185FA5]";
          typeText = "taşıma";
          break;
        case "closure":
          typeClass += "text-[#791F1F] !bg-[#FCEBEB]";
          typeText = "kapanış";
          break;
        case "expansion":
          typeClass += "text-[#27500A] !bg-[#EAF3DE]";
          typeText = "genişleme";
          break;
        case "new_plant":
          typeClass += "text-[#3C3489] !bg-[#EEEDFE]";
          typeText = "yeni tesis";
          break;
        case "tender":
          typeClass += "text-[#633806] !bg-[#FAEEDA]";
          typeText = "ihale";
          break;
        default:
          typeClass += "text-[#4B5563] !bg-[#F3F4F6]";
          break;
      }

      const translatedTitle = parsed.title_tr || (await translateAutoToTr(article.title)) || article.title;
      const translatedSummary =
        parsed.summary_tr || (await translateAutoToTr(rawSummaryText)) || "Özet üretilemedi.";

      const timeDisplay =
        (parsed.time_span_tr && String(parsed.time_span_tr).trim()) ||
        new Date(article.pubDate || Date.now()).toLocaleDateString("tr-TR");

      const newCard = {
        id: nextNewsId++,
        title: translatedTitle,
        link: article.link,
        publishedAt,
        ingestedAt,
        score: finalScore,
        scoreClass,
        label,
        labelColor,
        summary: translatedSummary,
        company: parsed.company || "Bilinmiyor",
        type: typeText,
        typeClass,
        from: parsed.from_location || "—",
        to: parsed.to_location || "—",
        sector: parsed.sector || "Bilinmiyor",
        time: timeDisplay,
        sourceName: article.sourceName,
        trust: `${article.sourceName} (BIOS-Fit güven: ${calculatedConfidence.toFixed(2)})`,
        conf: calculatedConfidence,
      };

      newsItems.push(newCard);
    } catch (err) {
      console.error("AI Error:", err.message);

      // FALLBACK: KURAL TABANLI "ESKİ USUL" ANALİZ (API OLMADAN)
      // İçerik ve başlık üzerinden kelime taraması yaparak veri çıkarımı yapar.
      const textToAnalyze = (article.title + " " + (corpus || article.content || "")).toLowerCase();

      let mockScore = 50; // Taban puan
      let eventType = "diğer";

      // 1. Olay Tipi ve Skor Hesaplama
      if (textToAnalyze.includes("relocat") || textToAnalyze.includes("transfer") || textToAnalyze.includes("move")) {
        eventType = "taşıma"; mockScore += 30;
      } else if (textToAnalyze.includes("clos") || textToAnalyze.includes("shut")) {
        eventType = "kapanış"; mockScore += 25;
      } else if (textToAnalyze.includes("expand") || textToAnalyze.includes("expansion")) {
        eventType = "genişleme"; mockScore += 35;
      } else if (textToAnalyze.includes("new plant") || textToAnalyze.includes("invest") || textToAnalyze.includes("open")) {
        eventType = "yeni tesis"; mockScore += 45;
      } else if (textToAnalyze.includes("tender") || textToAnalyze.includes("contract")) {
        eventType = "ihale"; mockScore += 20;
      }

      // Skor limitini 99'a çek
      mockScore = Math.min(mockScore, 99);

      let typeClass = "bg-white border border-transparent ";
      switch (eventType) {
        case "taşıma": typeClass += "text-[#185FA5]"; break;
        case "kapanış": typeClass += "text-[#791F1F] !bg-[#FCEBEB]"; break;
        case "genişleme": typeClass += "text-[#27500A] !bg-[#EAF3DE]"; break;
        case "yeni tesis": typeClass += "text-[#3C3489] !bg-[#EEEDFE]"; break;
        case "ihale": typeClass += "text-[#633806] !bg-[#FAEEDA]"; break;
        default: typeClass += "text-[#4B5563] !bg-[#F3F4F6]"; break;
      }

      // 3. Şirket Adı Bulma (Basit Kural: Başlığın ilk kelimesi genelde şirkettir)
      let company = "Bilinmiyor";
      const titleWords = article.title.split(" ");
      if (titleWords.length > 0) {
        // Eğer ilk kelime büyük harfle başlıyorsa şirket kabul et
        company = titleWords[0].replace(/[^a-zA-Z0-9]/g, '');
        if (titleWords.length > 1 && titleWords[1][0] === titleWords[1][0].toUpperCase()) {
          company += " " + titleWords[1].replace(/[^a-zA-Z0-9]/g, '');
        }
      }

      // 4. Şehir / Ülke Arama
      const cities = ["Munich", "Berlin", "Paris", "London", "Debrecen", "Warsaw", "Prague", "Madrid", "Rome", "Vienna", "Istanbul"];
      const countries = ["Germany", "France", "UK", "Hungary", "Poland", "Spain", "Italy", "Turkey", "Europe"];

      let foundFrom = "—";
      let foundTo = "—";

      const words = textToAnalyze.split(/\W+/);
      const originalWords = (article.title + " " + (corpus || article.content || "")).split(/\W+/);

      for (let w of originalWords) {
        if (cities.includes(w) || countries.includes(w)) {
          if (foundFrom === "—") foundFrom = w;
          else if (foundTo === "—" && w !== foundFrom) foundTo = w;
        }
      }

      // 5. Confidence Score
      let filledFieldsFallback = 0;
      if (company && company !== "Bilinmiyor") filledFieldsFallback++;
      if (foundFrom && foundFrom !== "—") filledFieldsFallback++;
      if (foundTo && foundTo !== "—") filledFieldsFallback++;
      if (eventType && eventType !== "diğer") filledFieldsFallback++;
      filledFieldsFallback++; // sector is hardcoded "Endüstri"

      let calculatedConfidenceFallback = filledFieldsFallback / 5;
      if (calculatedConfidenceFallback < 0.40) {
        mockScore = Math.floor(mockScore * 0.5);
      }

      // 2. Renk ve Etiket Sınıfları (Score güncellendikten sonra)
      let scoreClass = "bg-[#F1EFE8] text-[#444441]";
      let label = "Düşük Alaka — Arşivle";
      let labelColor = "text-[#888780]";

      if (mockScore >= 80) {
        scoreClass = "bg-[#EAF3DE] text-[#27500A]"; label = "Yüksek Fırsat — Hemen iletişime geç"; labelColor = "text-[#639922]";
      } else if (mockScore >= 65) {
        scoreClass = "bg-[#E6F1FB] text-[#0C447C]"; label = "İzlenecek — Takip listesine al"; labelColor = "text-[#185FA5]";
      } else if (mockScore >= 50) {
        scoreClass = "bg-[#FAEEDA] text-[#633806]"; label = "Şartlı İlgi — İhale takibi"; labelColor = "text-[#EF9F27]";
      }

      // Sadece temiz özet oluştur ve Türkçeye çevir (kaynak dili otomatik algıla)
      let rawSummary = (corpus || article.content || "")
        .substring(0, 800)
        .replace(/<[^>]*>?/gm, "");
      let cleanSummary = rawSummary;
      let finalTitle = article.title;

      try {
        const trSummary = await translateAutoToTr(rawSummary);
        if (trSummary) cleanSummary = trSummary + "...";

        const trTitle = await translateAutoToTr(article.title);
        if (trTitle) finalTitle = trTitle;
      } catch (transErr) {
        cleanSummary = rawSummary + "...";
      }

      const fallbackCard = {
        id: nextNewsId++,
        title: finalTitle,
        link: article.link,
        publishedAt,
        ingestedAt,
        score: mockScore,
        scoreClass,
        label,
        labelColor,
        summary: cleanSummary,
        company: company,
        type: eventType,
        typeClass: typeClass,
        from: foundFrom,
        to: foundTo,
        sector: "Endüstri",
        time: new Date(article.pubDate || Date.now()).toLocaleDateString('tr-TR'),
        sourceName: article.sourceName,
        trust: `${article.sourceName} (${calculatedConfidenceFallback.toFixed(2)})`,
        conf: calculatedConfidenceFallback
      };

      newsItems.push(fallbackCard);
    }

    await new Promise((r) => setTimeout(r, Number(process.env.GEMINI_CALL_GAP_MS) || 450));
  }

  fs.writeFileSync(NEWS_FILE, JSON.stringify(newsItems, null, 2));
  res.json(newsItems);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});