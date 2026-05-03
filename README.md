# 🚀 BIOS Haber Ajansı (Industrial Intelligence Agent)

**BIOS Haber Ajansı**, Avrupa ve Türkiye odaklı endüstriyel operasyonları (fabrika taşınmaları, tesis açılışları, genişleme projeleri ve ihaleler) takip eden, **Gemini 2.0 AI** destekli bir haber toplama ve analiz platformudur.

Sistem, RSS kaynaklarından beslenen verileri anlık olarak analiz eder, operasyonel olayları ayıklar ve her habere özgün bir **BIOS-Fit™** skoru atayarak satış ve lojistik fırsatlarını önceliklendirir.

---

## 📸 Genel Bakış

- **Akıllı Dashboard:** Haber havuzundaki gelişmeleri "Yüksek Fırsat", "İzlenecek" ve "Düşük Alaka" kategorilerinde görün.
- **Harita Entegrasyonu:** Endüstriyel taşınmaları (Nereden -> Nereye) interaktif harita üzerinde lojistik rotalarla takip edin.
- **Zaman Çizelgesi:** Şirketlerin yatırım ve taşınma takvimlerini kronolojik olarak inceleyin.
- **Excel Export:** Verileri analiz için tek tıkla dışa aktarın.

---

## 🛠 Teknik Mimari

```mermaid
graph TD
    A[RSS Kaynakları] -->|Fetch| B[Node.js Backend]
    B -->|Preprocessing| C[buildCorpus]
    C -->|AI Analysis| D[Gemini 2.0 API]
    D -->|Structured JSON| E[BIOS-Fit Skor Motoru]
    E -->|Persistence| F[Local JSON Cache]
    F -->|REST API| G[React Frontend]
    G -->|Interactive UI| H[Dashboard / Map / Timeline]
```

### Teknoloji Yığını
- **Frontend:** React 18, Tailwind CSS, Lucide Icons, Leaflet (Maps).
- **Backend:** Node.js (Express), RSS-Parser, Google Generative AI SDK.
- **Veri:** Dosya tabanlı JSON depolama (Hız ve taşınabilirlik için).
- **Geocoding:** OpenStreetMap (Nominatim API) + Yerel Cache.

---

## 🧠 AI & BIOS-Fit™ Skorlama Algoritması

Sistem, her haberi deterministik bir formülle 0-100 arasında puanlar:
**Skor = 100 × (0.30·E + 0.25·A + 0.20·G + 0.15·T + 0.10·C)**

| Bileşen | Açıklama | Puanlama Mantığı |
| :--- | :--- | :--- |
| **E (Event Type)** | Olayın Tipi | Taşıma (1.0), Yeni Tesis (0.9), Genişleme (0.75), Kapanış (0.45) |
| **A (Actor Clarity)** | Veri Netliği | Şirket, lokasyon ve sektör bilgilerinin tamlığına göre. |
| **G (Geography)** | Coğrafi Uyum | Avrupa ve Türkiye (1.0), Komşu Ülkeler (0.5), Diğer (0.1). |
| **T (Timeline)** | Zamanlama | Yakın tarih (1.0), Orta vade (0.7), Uzun vade (0.4). |
| **C (Confidence)** | Kaynak Güveni | Reuters/Bloomberg (0.85), Sektörel Yayınlar (0.7), BIOS (1.0). |

### AI Prompt Mühendisliği
Gemini 2.0'a gönderilen ana prompt, metinden varlık (entity) çıkarımı yaparken aynı zamanda profesyonel Türkçe özetler üretir. "Other" tipi haberler (basın bültenleri, makro yorumlar) otomatik olarak filtrelenir veya düşük puanlanır.

---

## 📂 Proje Yapısı

```text
RSSAgent/
├── backend/
│   ├── server.js           # Ana API ve AI entegrasyonu
│   ├── biosFit.js          # Skorlama motoru mantığı
│   ├── articleFetch.js     # Tam metin çekme modülü
│   ├── news_cache.json     # Analiz edilmiş haberler
│   └── rss_sources.json    # Kaynak listesi
├── frontend/
│   ├── src/
│   │   ├── components/     # UI Bileşenleri (Sidebar, Map, List vb.)
│   │   └── App.jsx         # Ana uygulama mantığı
├── doc/                    # Teknik isterler ve metodoloji
└── README.md               # Bu dosya
```

---

## 🚀 Kurulum ve Çalıştırma

### 1. Ortam Değişkenleri
`backend/.env` dosyasını oluşturun:
```env
PORT=3001
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.0-flash
GEMINI_CALL_GAP_MS=500
```

### 2. Backend Başlatma
```bash
cd backend
npm install
node server.js
```

### 3. Frontend Başlatma
```bash
cd frontend
npm install
npm run dev
```

---

## 📡 API Endpoints

| Method | Endpoint | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/api/news` | Tüm analiz edilmiş haberleri getirir. |
| `POST` | `/api/news/refresh` | Kaynakları tarar, AI analizini başlatır. |
| `GET` | `/api/rss` | Mevcut RSS kaynaklarını listeler. |
| `POST` | `/api/rss` | Yeni bir RSS kaynağı ekler (ve doğrular). |
| `GET` | `/api/geocode` | Lokasyon adını koordinatlara çevirir. |

---

