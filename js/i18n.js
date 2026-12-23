/* ==========================================================================
   MCBÜ PİK Portalı v3.0 — Çoklu Dil Motoru (TR / EN)
   Tanıtım Sayfası, Teknoloji Takımları Vitrini & Portal Ana Arayüz Çevirileri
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
      nav_tasks: 'Görevler',
      nav_hub: 'Kütüphane & Ağ',
      nav_messages: 'Mesajlar',
      nav_members: 'Üyeler',
      nav_profile: 'Profil',
      landing_about: 'Hakkımızda',
      landing_teams: 'Takımlarımız',
      landing_units: 'Birimler',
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
      landing_units_kicker: 'YAPILANMA',
      landing_units_title: 'Kulüp Birimlerimiz',
      landing_act_kicker: 'ÖNE ÇIKANLAR',
      landing_act_title: 'Etkinlikler ve Mobil Uygulama',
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
      nav_tasks: 'Tasks',
      nav_hub: 'Hub & Wiki',
      nav_messages: 'Messages',
      nav_members: 'Members',
      nav_profile: 'Profile',
      landing_about: 'About Us',
      landing_teams: 'Our Teams',
      landing_units: 'Units',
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
      landing_units_kicker: 'STRUCTURE',
      landing_units_title: 'Club Units',
      landing_act_kicker: 'HIGHLIGHTS',
      landing_act_title: 'Events & Mobile App',
      portal_subtitle: 'MCBU PIK Portal',
      btn_apply_team: '✋ Apply to Team',
      btn_calendar_sub: '📅 Subscribe Full Calendar (.ics)',
      workshop_title: '🏭 MCBU PIK Workshop Operations Center',
      workshop_sub: 'Live check-in/out, HSE checklist, 24h advance reservations, machine booking & inventory',
      hub_title: '📚 Knowledge, Pitches, Milestones & Alumni',
      hub_sub: 'Technical Wiki, MECHATHON Pitch Board, Competition Milestones, Live Polls & Alumni Career Network'
    }
  };

  let currentLang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'tr';

  function getLang() {
    return currentLang;
  }

  function t(key, fallback) {
    return (DICT[currentLang] && DICT[currentLang][key]) || (DICT.tr && DICT.tr[key]) || fallback || key;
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
    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      btn.textContent = currentLang === 'tr' ? '🌐 EN' : '🌐 TR';
      btn.title = currentLang === 'tr' ? 'Switch to English' : 'Türkçeye Geç';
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

  global.PikI18n = {
    getLang,
    setLang,
    toggleLang,
    t,
    applyStaticDom
  };
})(window);
