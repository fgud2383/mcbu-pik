<div align="center">
  <img src="./assets/icon-512.png" alt="MCBÜ PİK — Proje ve İnovasyon Kulübü Logosu" width="136" style="border-radius: 26px;" />

  <h1>MCBÜ PİK — Proje ve İnovasyon Kulübü</h1>
  <p><strong>Manisa Celal Bayar Üniversitesi • Resmi Web Sitesi, Dijital Üye Portalı ve iOS/Android PWA Uygulaması (2021)</strong></p>

  <p>
    <a href="https://fgud2383.github.io/mcbu-pik/">
      <img src="https://img.shields.io/badge/Canl%C4%B1%20Site-MCB%C3%9C%20P%C4%B0K-1a47c2?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Canlı Site" />
    </a>
    <a href="https://fgud2383.github.io/mcbu-pik/?portal=1">
      <img src="https://img.shields.io/badge/%C3%9Cye%20Portal%C4%B1-Giri%C5%9F%20Yap-2563eb?style=for-the-badge" alt="Üye Portalı" />
    </a>
    <a href="https://fgud2383.github.io/mcbu-pik/?kayit=1">
      <img src="https://img.shields.io/badge/Yeni%20%C3%9Cye-Hemen%20Kat%C4%B1l-059669?style=for-the-badge" alt="Hemen Katıl" />
    </a>
    <img src="https://img.shields.io/badge/Platform-Web%20%7C%20Android%20%7C%20iOS-0f172a?style=for-the-badge" alt="Platform Desteği" />
    <img src="https://img.shields.io/badge/S%C3%BCr%C3%BCm-v2.5.0-6d28d9?style=for-the-badge" alt="Sürüm v2.5.0" />
  </p>

  <p>
    🌐 <a href="https://fgud2383.github.io/mcbu-pik/"><strong>Resmi Web Sitesi</strong></a> &nbsp;•&nbsp;
    🔑 <a href="https://fgud2383.github.io/mcbu-pik/?portal=1"><strong>Üye Portalı</strong></a> &nbsp;•&nbsp;
    🚀 <a href="https://fgud2383.github.io/mcbu-pik/?kayit=1"><strong>Yeni Üye Kaydı</strong></a>
  </p>
</div>

---

## 🎯 Proje Hakkında

**MCBÜ PİK Portalı**, Manisa Celal Bayar Üniversitesi **Proje ve İnovasyon Kulübü (2021)** için geliştirilmiş hepsi bir arada **resmi tanıtım sitesi, teknoloji takımları başvuru merkezi ve mobil-öncelikli üye yönetim sistemidir**.

Ziyaretçiler için kulübü ve teknoloji takımlarını (**Vorion Robotics**, **A2 Stardust**, **UARTEK Rover Team**) tanıtan herkese açık bir vitrin sunarken; kulüp üyeleri ve yetkilileri için dijital QR üye kartı, gezi QR yoklama & dijital imza, canlı sohbet, akış, etkinlik/görev takibi, resmi sertifika doğrulama ve yönetim kontrol merkezi özelliklerini tek bir çatı altında toplar.

<div align="center">
  <img src="./assets/preview-portal.png" alt="MCBÜ PİK Yönetim Portalı Arayüzü" width="100%" style="border-radius: 14px;" />
</div>

---

## ✨ Özellikler (v2.5.0)

| Modül | Açıklama |
| :--- | :--- |
| **🌐 Herkese Açık Tanıtım & Takım Vitrini** | Kulüp vizyonu, **Vorion Robotics**, **A2 Stardust** ve **UARTEK Rover Team** teknik kartları, alt ekipleri, sponsorluk ihtiyaçları ve doğrudan takım başvuru akışı (`?kayit=1&takim=<slug>`). |
| **🚀 Teknoloji Takımları Merkezi & Rozetler** | Portal içi alt ekip seçmeli takım başvurusu, kaptan/yönetim değerlendirme paneli (`Bekliyor` / `Mülakat` / `Kabul Edildi`) ve kabulde profil + Dijital QR Kartına otomatik takım rozeti. |
| **📲 iOS & Android Uygulama Kurulumu (PWA)** | Mağaza veya APK dosyası olmadan **Android** (tek dokunuşla kurulum) ve **iOS** (`Paylaş → Ana Ekrana Ekle`) cihazlara tam ekran uygulama olarak kurulur; web tarayıcısından da birebir aynı deneyimle girilir. |
| **🚌 Gidiş + Dönüş Çift QR Yoklama & Dijital İmza** | Gidişte **Bireysel Sorumluluk Taahhütnamesi**, **Acil Durum İletişim** ve parmakla **dijital imza** PII-korumalı `event_waivers` tablosunda saklanır; dönüşte **Dönüş QR** (`?donus=...`) ile **"Dönüşte Eksik Olanlar"** listesi anında görülür. |
| **📊 Geçmiş Etkinlikler & Katılım Verileri** | Yalnızca **Admin, Başkan ve Başkan Yardımcısı** geçmiş etkinlik arşivini, kimin katıldığını, bölüm/sınıf/takım dağılımlarını, imza tutanaklarını ve **Excel (CSV)** raporlarını görüntüleyebilir. |
| **🛡️ Liderliğe Özel Rol Oluşturma & Yetki Ekranı** | **Takım Kaptanı**, **Kaptan Yardımcısı**, takım bazlı kaptanlıklar ve özel roller oluşturma/düzenleme/atama ekranı yalnızca **Admin, Başkan ve Başkan Yardımcısı** yetkisine açıktır. |
| **🏆 Resmi Katılım Sertifikası & QR Doğrulama** | QR yoklama ile katılınan her etkinlik/gezi için otomatik sertifika üretilir; `?dogrula=PIK-...` bağlantısıyla herkes belgeyi resmi olarak doğrulayabilir. |
| **🔒 KVKK & Güvenlik Sertleştirmesi** | CSP politikası, HTTPS-only harici link doğrulama, standart üyelere maskelenmiş PII (`public_profiles`), 8+ karakter şifre & KVKK onayı, yetki yükseltme engelleyici DB trigger'ları ve atomik RPC'ler. |
| **💬 Canlı Kulüp Sohbeti, Akış & DM** | Fotoğraflı kulüp akışı, emoji tepkileri, genel sohbet, grup sohbeti, birebir DM ve yönetim onaylı sohbet fotoğrafı paylaşımı. |
| **🏛️ Admin Kontrol Merkezi** | Canlı istatistikler, geçmiş etkinlik verileri, üye/rol onayları, fotoğraf moderasyonu, bakım modu, kayıt açma/kapama ve CSV/JSON yedekleme. |

---

## 📱 Telefona Uygulama Gibi Nasıl Kurulur?

### 🤖 Android (Chrome / Edge)
1. [fgud2383.github.io/mcbu-pik](https://fgud2383.github.io/mcbu-pik/) adresini açın.
2. Üst menüdeki **"📲 Uygulamayı Kur"** butonuna dokunun (veya sağ üst `⋮` menüsünden **"Uygulamayı yükle"** seçin).
3. **Yükle** onayı verin — MCBÜ PİK telefonunuzun uygulama menüsüne kurulur.

### 🍎 iOS (iPhone / iPad — Safari)
1. Siteyi **Safari** ile açın.
2. Ekranın altındaki **Paylaş (↑)** simgesine dokunun.
3. **"Ana Ekrana Ekle"** → **"Ekle"** adımlarını tamamlayın — tam ekran uygulama olarak ana ekranınızda hazır olur.

### 💻 Web Tarayıcısı (Masaüstü & Mobil)
Herhangi bir kurulum yapmadan aynı adres üzerinden mevcut hesabınızla giriş yaparak tüm özellikleri kullanabilirsiniz.

---

## 🚌 Gezi QR Yoklama ve İmza Akışı

1. **Yetkili / Başkan**, ilgili etkinlik kartında **`📷 Gezi QR`** butonuna basarak geziye özel QR kodu ekranda açar (veya WhatsApp grubunda paylaşır).
2. **Katılımcı üye**, kendi telefon kamerasıyla QR kodu okutur.
3. Açılan ekranda **Gezi Katılım ve Bireysel Sorumluluk Taahhütnamesi**ni okuyup onay kutusunu işaretler ve parmağıyla **dijital imzasını** atar.
4. **Başkan ve Admin**, etkinlik kartındaki **`📋 Yoklama`** butonundan kimlerin QR okutup imzaladığını, imza görselleriyle birlikte anlık takip eder ve tek tıkla **CSV / Yazdırılabilir Tutanak** alır.

---

## 🛠️ Teknoloji Yığını

- **Arayüz:** Vanilla HTML5, Modern CSS3 (Dark/Light Tema, iOS Safe-Area, Responsive), Vanilla JavaScript (ES6+)
- **PWA:** `manifest.json` (`192×192`, `512×512`, `180×180 Apple Touch Icon`) + `sw.js` (Network-First Service Worker)
- **Backend & Auth:** Supabase (PostgreSQL + RLS, Auth, Realtime, Storage)
- **QR & Çıktı:** `qrcode-generator`, HTML5 Canvas (Profil Kırpıcı & Dijital İmza), UTF-8 BOM CSV Dışa Aktarım

---

## 🔒 Güvenlik ve Gizlilik

- **Row Level Security (RLS):** Tüm veritabanı tabloları ve özel mesajlar PostgreSQL RLS politikalarıyla korunur.
- **Kayıt Kontrolü:** Yönetim panelinden yeni üye kayıtları kapatıldığında kayıt formu anında kilitlenir ve bilgilendirme gösterilir.
- **Sadece Başkan & Admin Erişimi:** Gezi imza tutanakları ve yönetim işlemleri yalnızca tam yetkili (Başkan/Admin) roller tarafından görüntülenebilir.

---

## © Telif Hakkı ve Özel Lisans

**Copyright © 2026 MCBÜ PİK (Manisa Celal Bayar Üniversitesi Proje ve İnovasyon Kulübü) — Tüm Hakları Saklıdır (All Rights Reserved).**

Bu depo açık kaynak (MIT vb.) değildir. Yazılı ve açık izin olmaksızın kaynak kodları ve görselleri kopyalanamaz, çoğaltılamaz, değiştirilemez veya başka projelerde kullanılamaz. Ayrıntılar için [LICENSE](./LICENSE) dosyasına bakınız.
