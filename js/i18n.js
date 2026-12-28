/* ==========================================================================
   MCBÜ PİK Portalı v4.1 — Çoklu Dil Motoru (TR / EN)
   Tanıtım Sayfası, Teknoloji Takımları Vitrini, Auth & Tüm Portal Çevirileri
   ========================================================================== */

(function (global) {
  const LANG_KEY = 'mcbu_pik_lang';

  const DICT = {
    tr: {
      nav_dashboard: 'Ana Sayfa',
      nav_admin: 'Admin',
      nav_feed: 'Akış',
      nav_teams: 'Takımlar',
      nav_workshop: 'Atölye',
      nav_events: 'Etkinlikler',
      nav_events_short: 'Etkinlik',
      nav_tasks: 'Görevler',
      nav_hub: 'Kütüphane & Ağ',
      nav_messages: 'Mesajlar',
      nav_members: 'Üyeler',
      nav_profile: 'Profil',
      topbar_admin: 'Admin Kontrol Merkezi',
      logout_label: 'Çıkış Yap',
      landing_about: 'Hakkımızda',
      landing_teams: 'Takımlarımız',
      landing_units: 'Birimler',
      landing_sponsor_nav: 'Sponsorluk',
      landing_activities: 'Faaliyetler',
      landing_contact: 'İletişim',
      landing_portal_btn: 'Üye Portalı',
      landing_install_btn: '📲 Uygulamayı Kur',
      landing_pill: 'Manisa Celal Bayar Üniversitesi • Kuruluş 2021',
      landing_hero_title: 'Fikirden Prototipe,<br /><span>Birlikte Üretiyoruz.</span>',
      landing_hero_desc: '<strong>MCBÜ Proje ve İnovasyon Kulübü (PİK)</strong>; disiplinlerarası proje takımları, MECHATHON maratonları, ÜNİDES destekli girişimler ve güçlü topluluk ağıyla öğrencileri geleceğe hazırlar.',
      landing_cta_login: 'Üye Portalına Giriş Yap',
      landing_cta_pwa: '📲 Telefona Uygulama Olarak Kur',
      landing_teams_kicker: 'TEKNOLOJİ TAKIMLARIMIZ',
      landing_teams_title: 'Ulusal ve Uluslararası Arenada Üreten Takımlar',
      landing_teams_sub: 'Robotikten roketçiliğe, gezegen keşif aracından astrobiyolojiye — MCBÜ PİK bünyesinde disiplinlerarası mühendislik takımlarımıza katıl.',
      landing_about_kicker: 'BİZ KİMİZ?',
      landing_about_title: 'Mühendislik, Girişimcilik ve İnovasyon Kültürü',
      landing_about_sub: 'Teorik eğitimi gerçek proje deneyimiyle birleştiren, paylaşımcı ve üretken öğrenci topluluğu.',
      landing_units_kicker: 'YAPILANMA',
      landing_units_title: 'Kulüp Birimlerimiz',
      landing_sponsor_kicker: 'KURUMSAL SPONSORLUK & DESTEK',
      landing_sponsor_title: 'Geleceğin Mühendislerine Sponsor Olun',
      landing_sponsor_sub: 'Vorion Robotics (İHA), A2 Stardust (Roket) ve UARTEK Rover Team projelerimize nakdi, malzeme (filament, PCB, sensör, kompozit) veya eğitim desteği sağlamak için teklifinizi doğrudan kulüp yönetimine iletin.',
      landing_sponsor_submit: '🤝 Sponsorluk Teklifini Gönder',
      landing_act_kicker: 'ÖNE ÇIKANLAR',
      landing_act_title: 'Etkinlikler ve Mobil Uygulama',
      landing_app_title: 'MCBÜ PİK Mobil Uygulamasını Telefonuna Kur',
      landing_app_desc: 'Mağaza aramadan, APK dosyasıyla uğraşmadan doğrudan tarayıcı üzerinden telefonuna uygulama gibi kur; hem webden hem telefondan aynı deneyimle giriş yap.',
      landing_app_install: '📲 Uygulamayı İndir / Kur',
      landing_app_web: 'Webden Giriş Yap',
      feedback_trigger: 'Tavsiye & Yorum',
      portal_subtitle: 'MCBÜ PİK Yönetim',
      btn_apply_team: '✋ Takıma Başvur',
      btn_calendar_sub: '📅 Tüm Takvime Abone Ol (.ics)',
      workshop_title: '🏭 MCBÜ PİK Atölye Operasyon Merkezi',
      workshop_sub: 'Canlı giriş/çıkış, İSG kontrol listesi, 24 saat önceden rezervasyon, cihaz randevusu ve envanter',
      hub_title: '📚 Bilgi, Fikir, Yarışma & Mezun Ağı',
      hub_sub: 'Teknik Wiki, MECHATHON Fikir Pazarı, Yarışma Milestone Takibi, Canlı Anketler ve Alumni Kariyer Panosu'
    },
    en: {
      nav_dashboard: 'Home',
      nav_admin: 'Admin',
      nav_feed: 'Feed',
      nav_teams: 'Teams',
      nav_workshop: 'Workshop',
      nav_events: 'Events',
      nav_events_short: 'Events',
      nav_tasks: 'Tasks',
      nav_hub: 'Hub & Wiki',
      nav_messages: 'Messages',
      nav_members: 'Members',
      nav_profile: 'Profile',
      topbar_admin: 'Admin Control Center',
      logout_label: 'Sign Out',
      landing_about: 'About Us',
      landing_teams: 'Our Teams',
      landing_units: 'Units',
      landing_sponsor_nav: 'Sponsorship',
      landing_activities: 'Activities',
      landing_contact: 'Contact',
      landing_portal_btn: 'Member Portal',
      landing_install_btn: '📲 Install App',
      landing_pill: 'Manisa Celal Bayar University • Est. 2021',
      landing_hero_title: 'From Idea to Prototype,<br /><span>We Build Together.</span>',
      landing_hero_desc: '<strong>MCBU Project & Innovation Club (PIK)</strong> empowers students through interdisciplinary engineering teams, MECHATHON hackathons, UNIDES-backed ventures, and an active industry network.',
      landing_cta_login: 'Sign In to Member Portal',
      landing_cta_pwa: '📲 Install as Mobile App (PWA)',
      landing_teams_kicker: 'OUR TECHNOLOGY TEAMS',
      landing_teams_title: 'Competing Nationally and Internationally',
      landing_teams_sub: 'From robotics and high-power rocketry to planetary rovers and astrobiology — join MCBU PIK interdisciplinary engineering teams.',
      landing_about_kicker: 'WHO WE ARE',
      landing_about_title: 'Engineering, Entrepreneurship & Innovation Culture',
      landing_about_sub: 'A collaborative, hands-on student community bridging engineering theory with real-world prototypes.',
      landing_units_kicker: 'STRUCTURE',
      landing_units_title: 'Club Units',
      landing_sponsor_kicker: 'CORPORATE SPONSORSHIP & SUPPORT',
      landing_sponsor_title: 'Sponsor Tomorrow\'s Engineers',
      landing_sponsor_sub: 'Support Vorion Robotics (UAV), A2 Stardust (Rocketry), and UARTEK Rover Team with financial, material (filament, PCB, sensors, composites), or mentorship sponsorship.',
      landing_sponsor_submit: '🤝 Submit Sponsorship Proposal',
      landing_act_kicker: 'HIGHLIGHTS',
      landing_act_title: 'Events & Mobile App',
      landing_app_title: 'Install MCBU PIK Mobile App on Your Phone',
      landing_app_desc: 'Install directly from your browser as a native-like PWA without app stores or APKs — enjoy the same fast experience on web and mobile.',
      landing_app_install: '📲 Install App',
      landing_app_web: 'Sign In on Web',
      feedback_trigger: 'Feedback',
      portal_subtitle: 'MCBU PIK Portal',
      btn_apply_team: '✋ Apply to Team',
      btn_calendar_sub: '📅 Subscribe Full Calendar (.ics)',
      workshop_title: '🏭 MCBU PIK Workshop Operations Center',
      workshop_sub: 'Live check-in/out, HSE checklist, 24h advance reservations, machine booking & inventory',
      hub_title: '📚 Knowledge, Pitches, Milestones & Alumni',
      hub_sub: 'Technical Wiki, MECHATHON Pitch Board, Competition Milestones, Live Polls & Alumni Career Network'
    }
  };

  // Kapsamlı TR → EN arayüz ifade sözlüğü (tam eşleşme, veri kayıpsız geri dönüşlü)
  const PHRASE_MAP = {
    // Genel / Navigasyon / Üst Çubuk
    'Proje ve İnovasyon Kulübü': 'Project & Innovation Club',
    'Proje ve İnovasyon Kulübü • 2021': 'Project & Innovation Club • 2021',
    '← Ana Sayfa': '← Home',
    'Kur': 'Install',
    'Kuruluş Yılı': 'Founded',
    'Aktif Departman': 'Active Departments',
    'Öğrenci Odaklı': 'Student-Driven',
    'MOBİL & WEB PORTAL': 'MOBILE & WEB PORTAL',
    'Tek Uygulamayla Tüm Kulüp Yönetimi': 'All Club Operations in One App',
    'Web tarayıcısından veya telefonuna tek dokunuşla kurarak anında eriş:': 'Access instantly from your browser or install on your phone in one tap:',
    '🪪 Dijital QR Üye Kartı ve etkinlik yoklaması': '🪪 Digital QR Member Card & event check-in',
    '📅 Etkinlik takvimi, duyurular ve görev takibi': '📅 Event calendar, announcements & task tracking',
    '💬 Kulüp genel sohbet ve üyelere özel mesajlaşma': '💬 Club general chat & direct messaging',
    '🔐 Üye onaylı kayıt ve rol bazlı yetki sistemi': '🔐 Member approval & role-based permissions',

    // Auth / Giriş / Kayıt / Şifre Sıfırlama
    'Giriş Yap': 'Sign In',
    'Hesap Oluştur': 'Create Account',
    'Hesaba Giriş Yap': 'Sign In to Account',
    'Öğrenci Numarası veya E-posta': 'Student Number or Email',
    'Örn: 230301045 veya e-posta': 'e.g. 230301045 or email',
    'Ad soyad yazmayın — yalnızca öğrenci numaranızı veya e-posta adresinizi girin.': 'Do not enter your name — enter only your student number or email address.',
    'Şifre': 'Password',
    'Şifremi Unuttum?': 'Forgot Password?',
    'Öğrenci Numarası *': 'Student Number *',
    'Örn: 230301045': 'e.g. 230301045',
    'Ad Soyad *': 'Full Name *',
    'Ad Soyad': 'Full Name',
    'Örn: Zeynep Kaya': 'e.g. Zeynep Kaya',
    'Bölüm *': 'Department *',
    'Bölüm seçin...': 'Select department...',
    'Sınıf *': 'Grade / Year *',
    'Sınıf seçin...': 'Select year...',
    'Sınıf seç...': 'Select year...',
    'Hazırlık': 'Prep Year',
    '1. Sınıf': '1st Year',
    '2. Sınıf': '2nd Year',
    '3. Sınıf': '3rd Year',
    '4. Sınıf': '4th Year',
    'Yüksek Lisans / Mezun': 'Graduate / Alumni',
    'E-posta Adresi *': 'Email Address *',
    'Örn: ad@ogr.cbu.edu.tr': 'e.g. name@ogr.cbu.edu.tr',
    'Şifreniz *': 'Password *',
    'En az 8 karakter': 'At least 8 characters',
    'Şifre Tekrar *': 'Confirm Password *',
    'Tekrar yazın': 'Re-enter password',
    'KVKK Aydınlatma Metni': 'KVKK Privacy Notice',
    'KVKK Aydınlatma Metni — MCBÜ PİK': 'KVKK Privacy Notice — MCBU PIK',
    '✓ Okudum ve Onaylıyorum': '✓ I Have Read & Accept',
    'E-posta Doğrulama': 'Email Verification',
    '6 Haneli Doğrulama Kodu *': '6-Digit Verification Code *',
    'Doğrula ve Giriş Yap': 'Verify & Sign In',
    'Tekrar Gönder': 'Resend Code',
    'Giriş Ekranına Dön': 'Back to Sign In',
    'Şifre Sıfırlama': 'Reset Password',
    'Sıfırlama Bağlantısı Gönder': 'Send Reset Link',
    'Yeni Şifre Belirle': 'Set New Password',
    'Yeni Şifreyi Kaydet': 'Save New Password',

    // Feedback Widget
    'Tavsiye & Yorum': 'Feedback',
    'Site Hakkında Tavsiye & Yorum': 'Site Feedback & Comments',
    'Görüşlerini paylaş, kulübümüzü birlikte geliştirelim.': 'Share your ideas to help improve our club.',
    'Son Yorumlar & Tavsiyeler': 'Recent Comments & Feedback',
    'Gönder': 'Send',
    'Yükleniyor...': 'Loading...',

    // Ortak Butonlar & Aksiyonlar
    'Kaydet': 'Save',
    'Kaydet ✓': 'Save ✓',
    'İptal': 'Cancel',
    'Vazgeç': 'Cancel',
    'Kapat': 'Close',
    'Sil': 'Delete',
    'Düzenle': 'Edit',
    'Onayla': 'Approve',
    'Reddet': 'Reject',
    'Çıkar': 'Remove',
    'Paylaş': 'Share',
    'Oluştur': 'Create',
    'Güncelle': 'Update',
    'Ara': 'Search',
    'Tümü': 'All',
    'Hepsi': 'All',
    'Detay': 'Details',
    'Detaylar': 'Details',
    'İndir': 'Download',
    'Yazdır': 'Print',
    'Anladım': 'Got It',
    'Çıkış Yap': 'Sign Out',
    'Evet, Devam Et': 'Yes, Continue',

    // Dashboard / Ana Sayfa
    'Aktif Üye': 'Active Members',
    'Aktif Görev': 'Active Tasks',
    'Açık Görev': 'Open Tasks',
    'Açık Görevler': 'Open Tasks',
    'Yaklaşan Etkinlik': 'Upcoming Events',
    'Yaklaşan Etkinlikler': 'Upcoming Events',
    'Duyurular': 'Announcements',
    'Son Duyurular': 'Latest Announcements',
    '+ Duyuru': '+ Announcement',
    '+ Duyuru Ekle': '+ Add Announcement',
    '+ Etkinlik': '+ Event',
    '+ Yeni Görev': '+ New Task',
    '+ Fotoğraf Paylaş': '+ Share Photo',
    '+ Yeni Grup': '+ New Group',
    '+ Yeni Rol': '+ New Role',
    '+ Yeni Rol Oluştur': '+ Create Role',
    '+ Rol İste': '+ Request Role',
    '+ Yeni Anket': '+ New Poll',
    '+ Fikir / Proje Aç': '+ New Pitch / Idea',
    '+ Proje İlanı': '+ Project Post',
    '+ Teslim Ekle': '+ Add Milestone',
    '+ Malzeme Ekle': '+ Add Item',
    '+ Cihaz Ekle': '+ Add Machine',
    '+ Yeni Makara': '+ New Spool',
    '+ Bildir': '+ Report',
    '+ Nöbet Ata': '+ Assign Duty',
    '+ Eşleştir': '+ Match',
    '+ Link Ekle': '+ Add Link',
    '+ İlan / Danışmanlık Paylaş': '+ Post Job / Mentorship',
    'Henüz duyuru yok.': 'No announcements yet.',
    'Henüz etkinlik yok.': 'No events yet.',
    'Henüz görev yok.': 'No tasks yet.',
    'Henüz paylaşım yok.': 'No posts yet.',
    'Henüz puan verisi yok.': 'No score data yet.',

    // Mesajlar
    'MCBÜ PİK — Genel Sohbet': 'MCBU PIK — General Chat',
    'Canlı topluluk kanalı': 'Live community channel',
    '• Canlı': '• Live',
    'Genel Sohbet': 'General Chat',
    'Sohbet Kanalları': 'Chat Channels',
    'Grup Sohbetleri': 'Group Chats',
    'Özel Mesajlar': 'Direct Messages',
    'Kulüp genel sohbetine mesaj yaz...': 'Write a message to general chat...',
    'Mesaj yaz...': 'Write a message...',
    'Sohbette ara...': 'Search in chat...',
    '📡 İnternet bağlantısı yok — çevrimdışı önbellek görüntüleniyor.': '📡 No internet connection — viewing offline cache.',
    'Fotoğraf Gönder': 'Send Photo',
    'Emoji Ekle': 'Add Emoji',

    // Takımlar
    'Teknoloji Takımlarımız': 'Our Technology Teams',
    'Takıma Başvur': 'Apply to Team',
    '✋ Takıma Başvur': '✋ Apply to Team',
    'Başvuruyu Geri Çek': 'Withdraw Application',
    'Alt Ekipler': 'Subteams',
    'Başvurular': 'Applications',
    'Takım Üyeleri': 'Team Members',
    'Takım Üyesi': 'Team Member',
    'Takım Kaptanı': 'Team Captain',
    'Başvuru Bekliyor': 'Pending Review',
    'Onaylandı': 'Approved',
    'Reddedildi': 'Rejected',
    'Mülakat': 'Interview',

    // Etkinlikler
    'Etkinlikler & Geziler': 'Events & Trips',
    'Katılacağım': 'RSVP / Join',
    'Katılıyorum ✓': 'Attending ✓',
    'Katılımı İptal Et': 'Cancel RSVP',
    'Geçmiş Etkinlikler': 'Past Events',
    'QR Yoklama': 'QR Check-in',
    'Katılım Belgesi': 'Participation Certificate',
    'Toplu Katılım Belgesi': 'Bulk Certificates',
    'Etkinlik Takvimi': 'Event Calendar',

    // Görevler
    'Yapılacak': 'To Do',
    'Devam Ediyor': 'In Progress',
    'Tamamlandı': 'Completed',
    'Görev Panosu': 'Task Board',
    'Proje Panoları': 'Project Boards',
    'Yüksek': 'High',
    'Orta': 'Medium',
    'Düşük': 'Low',

    // Atölye
    'Canlı Durum': 'Live Status',
    'Rezervasyon': 'Reservations',
    'Cihazlar & 3D': 'Machines & 3D',
    'Envanter': 'Inventory',
    'Arıza & Nöbet': 'Issues & Duty',
    'Atölyeye Giriş Yap': 'Check In to Workshop',
    'Atölyeden Çıkış Yap': 'Check Out of Workshop',
    'Atölye Erişimi Kısıtlı': 'Workshop Access Restricted',
    'Açık arıza veya sarf bildirimi yok.': 'No open issues or consumable reports.',

    // Kütüphane & Ağ (Hub)
    'Teknik Wiki': 'Tech Wiki',
    'Fikir Pazarı': 'Pitch Board',
    'Yarışmalar': 'Competitions',
    'Anketler': 'Polls',
    'Liderlik': 'Leaderboard',
    'Mezun & Kariyer': 'Alumni & Career',

    // Üyeler & Roller
    'Üye Listesi': 'Member Directory',
    'Roller & Yetkiler': 'Roles & Permissions',
    'Rol İstekleri': 'Role Requests',
    'Bekleyen Rol İstekleri': 'Pending Role Requests',
    'Bekleyen rol isteği yok.': 'No pending role requests.',
    'Onay Bekliyor': 'Pending Approval',
    '👤 Profili Gör': '👤 View Profile',
    '💬 Mesaj': '💬 Message',
    'Rol & Takım': 'Role & Team',
    'Üye ara (ad, bölüm, numara)...': 'Search members (name, dept, ID)...',

    // Profil
    'Profili Düzenle': 'Edit Profile',
    'Dijital Üye Kartım': 'My Digital Member Card',
    '📲 Gerçek Mobil Push Bildirimleri (VAPID)': '📲 Real Mobile Push Notifications (VAPID)',
    '🔔 Bu Cihazda Push Aç': '🔔 Enable Push on This Device',
    '🔑 VAPID Anahtarı Ayarla': '🔑 Configure VAPID Key',
    'Kapalı': 'Off',
    'Bildirim Tercihleri': 'Notification Preferences',
    'Güvenlik & KVKK': 'Security & Privacy',
    'Hesabımı Sil': 'Delete My Account',

    // Admin
    'Admin Kontrol Merkezi': 'Admin Control Center',
    'Onay Bekleyen Üyeler': 'Pending Member Approvals',
    'Site Ayarları': 'Site Settings',
    'Denetim Kayıtları': 'Audit Logs',
    'Güvenlik Uyarıları': 'Security Alerts',
    'Sponsorluk Teklifleri': 'Sponsorship Proposals',
    'Yeni Üye Kayıtları': 'New Member Registrations',
    'Üyelik Onayı': 'Member Approval',
    'Veri Saklama & KVKK': 'Data Retention & KVKK',

    // Sponsorluk Formu (Landing)
    'Firma / Kurum Adı *': 'Company / Organization *',
    'Yetkili Ad Soyad *': 'Contact Full Name *',
    'E-posta *': 'Email *',
    'Telefon': 'Phone',
    'Destek Türü': 'Support Type',
    'Hedef Takım': 'Target Team',
    'Mesaj / Teklif Detayı *': 'Message / Proposal Details *'
  };

  let currentLang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'tr';

  function getLang() {
    return currentLang;
  }

  function t(key, fallback) {
    return (DICT[currentLang] && DICT[currentLang][key]) || (DICT.tr && DICT.tr[key]) || fallback || key;
  }

  function translateTextValue(rawText) {
    if (!rawText) return null;
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    const mapped = PHRASE_MAP[trimmed];
    if (!mapped) return null;
    const lead = rawText.match(/^\s*/)[0];
    const trail = rawText.match(/\s*$/)[0];
    return lead + mapped + trail;
  }

  function translateSubtree(root) {
    if (!root) return;
    const isEn = currentLang === 'en';
    const skipTags = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

    // 1. Metin düğümleri (veri kayıpsız TR <-> EN)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || skipTags.has(parent.tagName)) continue;
      if (parent.hasAttribute('data-i18n') || parent.hasAttribute('data-lang-toggle')) continue;

      if (isEn) {
        const src = node.__pikTr !== undefined ? node.__pikTr : node.nodeValue;
        const translated = translateTextValue(src);
        if (translated && translated !== node.nodeValue) {
          if (node.__pikTr === undefined) node.__pikTr = src;
          node.nodeValue = translated;
        }
      } else if (node.__pikTr !== undefined) {
        node.nodeValue = node.__pikTr;
      }
    }

    // 2. placeholder ve title öznitelikleri
    root.querySelectorAll('input[placeholder], textarea[placeholder], [title]').forEach((el) => {
      if (el.hasAttribute('data-lang-toggle')) return;
      if (el.hasAttribute('placeholder')) {
        if (isEn) {
          const orig = el.dataset.pikTrPh !== undefined ? el.dataset.pikTrPh : el.getAttribute('placeholder');
          const mapped = PHRASE_MAP[(orig || '').trim()];
          if (mapped) {
            if (el.dataset.pikTrPh === undefined) el.dataset.pikTrPh = orig;
            el.setAttribute('placeholder', mapped);
          }
        } else if (el.dataset.pikTrPh !== undefined) {
          el.setAttribute('placeholder', el.dataset.pikTrPh);
        }
      }
      if (el.hasAttribute('title')) {
        if (isEn) {
          const orig = el.dataset.pikTrTitle !== undefined ? el.dataset.pikTrTitle : el.getAttribute('title');
          const mapped = PHRASE_MAP[(orig || '').trim()];
          if (mapped) {
            if (el.dataset.pikTrTitle === undefined) el.dataset.pikTrTitle = orig;
            el.setAttribute('title', mapped);
          }
        } else if (el.dataset.pikTrTitle !== undefined) {
          el.setAttribute('title', el.dataset.pikTrTitle);
        }
      }
    });
  }

  function applyStaticDom() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key, '');
      if (!val) return;
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = val;
      else el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = t(key, '');
      if (val) el.setAttribute('placeholder', val);
    });
    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      btn.textContent = currentLang === 'tr' ? '🌐 EN' : '🌐 TR';
      btn.title = currentLang === 'tr' ? 'Switch to English' : 'Türkçeye Geç';
    });
    // Statik ekranları ve açık modalları da seçili dile senkronize et
    ['landing-screen', 'auth-screen', 'site-feedback-wrap', 'modal-root'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) translateSubtree(el);
    });
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'tr';
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
    applyStaticDom();
    global.dispatchEvent(new CustomEvent('pik:langchange', { detail: { lang: currentLang } }));
  }

  function toggleLang() {
    setLang(currentLang === 'tr' ? 'en' : 'tr');
  }

  // ========================================================================
  // ÖZEL ONAY & GİRDİ MODALI (Tarayıcı confirm/prompt yerine koyu/açık tema uyumlu)
  // ========================================================================
  function escDialog(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showCustomDialog({ mode, title, message, defaultValue = '', confirmText, cancelText, danger = false }) {
    const isEn = currentLang === 'en';
    const okLabel = confirmText || (isEn ? 'Confirm' : 'Onayla');
    const cancelLabel = cancelText || (isEn ? 'Cancel' : 'İptal');
    const defaultTitle = mode === 'prompt' ? (isEn ? 'Input' : 'Bilgi Girişi') : (isEn ? 'Confirm' : 'Onay');
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'pik-dialog-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.innerHTML = `
        <div class="pik-dialog-card">
          <div class="pik-dialog-title">${escDialog(title || defaultTitle)}</div>
          <div class="pik-dialog-msg">${escDialog(message)}</div>
          ${mode === 'prompt' ? `<input type="text" class="form-input pik-dialog-input" value="${escDialog(defaultValue)}" />` : ''}
          <div class="pik-dialog-actions">
            <button type="button" class="btn btn-secondary btn-sm pik-dialog-cancel">${escDialog(cancelLabel)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm pik-dialog-ok">${escDialog(okLabel)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      const inp = overlay.querySelector('.pik-dialog-input');
      const okBtn = overlay.querySelector('.pik-dialog-ok');
      const cancelBtn = overlay.querySelector('.pik-dialog-cancel');

      const cleanup = (val) => {
        document.removeEventListener('keydown', onKey);
        overlay.remove();
        resolve(val);
      };

      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(mode === 'prompt' ? null : false);
        if (e.key === 'Enter' && mode === 'prompt') {
          e.preventDefault();
          cleanup(inp ? inp.value : '');
        }
      };

      document.addEventListener('keydown', onKey);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) cleanup(mode === 'prompt' ? null : false);
      });
      cancelBtn.addEventListener('click', () => cleanup(mode === 'prompt' ? null : false));
      okBtn.addEventListener('click', () => cleanup(mode === 'prompt' ? (inp ? inp.value : '') : true));

      setTimeout(() => {
        if (inp) { inp.focus(); inp.select(); }
        else okBtn.focus();
      }, 20);
    });
  }

  global.PikDialog = {
    confirm(message, opts = {}) {
      const isEn = currentLang === 'en';
      const isDanger = opts.danger !== undefined ? opts.danger : /sil|çıkar|imha|anonim|iptal|çıkış|delete|remove/i.test(String(message));
      return showCustomDialog({
        mode: 'confirm',
        title: opts.title || (isDanger ? (isEn ? '⚠️ Confirm Action' : '⚠️ İşlem Onayı') : (isEn ? '✓ Confirm' : '✓ Onay')),
        message,
        confirmText: opts.confirmText || (isDanger ? (isEn ? 'Yes, Continue' : 'Evet, Devam Et') : (isEn ? 'Confirm' : 'Onayla')),
        cancelText: opts.cancelText || (isEn ? 'Cancel' : 'Vazgeç'),
        danger: isDanger
      });
    },
    prompt(message, defaultValue = '', opts = {}) {
      const isEn = currentLang === 'en';
      return showCustomDialog({
        mode: 'prompt',
        title: opts.title || (isEn ? '✏️ Enter Value' : '✏️ Bilgi Girişi'),
        message,
        defaultValue,
        confirmText: opts.confirmText || (isEn ? 'Save' : 'Kaydet'),
        cancelText: opts.cancelText || (isEn ? 'Cancel' : 'Vazgeç'),
        danger: false
      });
    }
  };

  global.PikI18n = {
    getLang,
    setLang,
    toggleLang,
    t,
    applyStaticDom,
    translateSubtree
  };
})(window);
