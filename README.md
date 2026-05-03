# 🚀 BIOS Haber Ajansı

**BIOS Haber Ajansı**, Avrupa ve yakın coğrafyadaki endüstriyel operasyonları (fabrika taşınmaları, tesis kapanışları, kapasite artırımları, yeni yatırımlar ve ihaleler) RSS kaynaklarından otomatik olarak toplayan, **Gemini AI** ile analiz eden ve interaktif bir dashboard üzerinde sunan akıllı bir haber takip asistanıdır.

---

## 🛠 Teknoloji Yığını

- **Frontend:** React, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express, RSS-Parser
- **AI/LLM:** Google Gemini API (gemini-2.0-flash)
- **Harita:** Leaflet.js / OpenStreetMap (Nominatim Geocoding)
- **Veri Saklama:** JSON tabanlı yerel cache (Hafif ve hızlı taşınabilirlik)

---

## 🚀 Hızlı Başlangıç

### 1. Gereksinimler
- Node.js (v18+)
- Gemini API Key (Google AI Studio'dan ücretsiz alınabilir)

### 2. Kurulum
```bash
# Projeyi klonlayın
git clone <repo-url>
cd RSSAgent

# Backend bağımlılıklarını kurun
cd backend
npm install

# Frontend bağımlılıklarını kurun
cd ../frontend
npm install
```

### 3. Yapılandırma
`backend` klasöründe bir `.env` dosyası oluşturun:
```env
PORT=3001
GEMINI_API_KEY=YOUR_API_KEY_HERE
GEMINI_MODEL=gemini-2.0-flash
```

### 4. Çalıştırma
```bash
# Backend'i başlatın (backend klasöründe)
node server.js

# Frontend'i başlatın (frontend klasöründe)
npm run dev
```

---

## 🧠 AI Analiz ve Prompt Mühendisliği

Sistem, her haberi BIOS-Fit™ adı verilen özel bir skorlama algoritması ile analiz eder. Bu süreçte Gemini AI, haberin operasyonel değerini, coğrafi uygunluğunu ve satış potansiyelini ölçer.

### Kullanılan Sistem Promptu
Sistem her makale için aşağıdaki yapılandırılmış promptu kullanır:

```text
Sen BIOS sisteminin endüstriyel satış ve fiziksel operasyon haber analistisin.
HEDEF KİTLE: Avrupa ve yakın coğrafyada üretim tesisi, depo, fabrika, montaj hattı — somut operasyonel olaylar.

GÖREV: Aşağıdaki metni analiz et. Yalnızca GEÇERLİ bir JSON nesnesi döndür.

JSON Şeması:
{
  "event_type": "relocation | closure | expansion | new_plant | tender | other",
  "title_tr": "Akıcı Türkçe başlık",
  "summary_tr": "3-4 cümlelik profesyonel Türkçe özet",
  "company": "Şirket adı",
  "from_location": "Çıkış lokasyonu",
  "to_location": "Hedef lokasyonu",
  "sector": "Sektör bilgisi",
  "score": 0-100 (BIOS-Fit Skoru)
}
```

### BIOS-Fit™ Skorlama Kriterleri
1.  **Operasyonel Netlik (30 Puan):** Olay ne kadar somut? (Fabrika açılışı vs. Genel strateji)
2.  **Coğrafi Uyumluluk (25 Puan):** BIOS hedef bölgeleriyle (Avrupa/Türkiye) uyum.
3.  **Satış Fırsatı (25 Puan):** CAPEX veya lojistik hizmet ihtiyacı doğurma potansiyeli.
4.  **Veri Kalitesi (20 Puan):** Şirket ve lokasyon bilgilerinin netliği.

---

## 📊 Özellikler

- **Akıllı Filtreleme:** Haberleri BIOS-Fit skoruna, tarihine veya bölgesine göre filtreleyin.
- **Harita Görünümü:** Lojistik operasyonları (Nereden -> Nereye) harita üzerinde çizgilerle takip edin.
- **Otomatik Yenileme:** 5 dakikadan 1 saate kadar değişen periyotlarla haber havuzunu güncel tutun.
- **Excel/CSV Export:** Filtrelenmiş haberleri analiz için dışa aktarın.
- **Karanlık Mod:** Göz yormayan, modern gece arayüzü.

---

## 📄 Lisans
Bu proje eğitim ve demo amaçlı geliştirilmiştir. Tüm hakları saklıdır.
