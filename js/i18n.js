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
      nav_tasks: 'Tasks',
      nav_hub: 'Hub & Wiki',
      nav_messages: 'Messages',
      nav_members: 'Members',
      nav_profile: 'Profile',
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

  function showCustomDialog({ mode, title, message, defaultValue = '', confirmText = 'Onayla', cancelText = 'İptal', danger = false }) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'pik-dialog-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.innerHTML = `
        <div class="pik-dialog-card">
          <div class="pik-dialog-title">${escDialog(title || (mode === 'prompt' ? 'Bilgi Girişi' : 'Onay'))}</div>
          <div class="pik-dialog-msg">${escDialog(message)}</div>
          ${mode === 'prompt' ? `<input type="text" class="form-input pik-dialog-input" value="${escDialog(defaultValue)}" />` : ''}
          <div class="pik-dialog-actions">
            <button type="button" class="btn btn-secondary btn-sm pik-dialog-cancel">${escDialog(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm pik-dialog-ok">${escDialog(confirmText)}</button>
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
      const isDanger = opts.danger !== undefined ? opts.danger : /sil|çıkar|imha|anonim|iptal|çıkış/i.test(String(message));
      return showCustomDialog({
        mode: 'confirm',
        title: opts.title || (isDanger ? '⚠️ İşlem Onayı' : '✓ Onay'),
        message,
        confirmText: opts.confirmText || (isDanger ? 'Evet, Devam Et' : 'Onayla'),
        cancelText: opts.cancelText || 'Vazgeç',
        danger: isDanger
      });
    },
    prompt(message, defaultValue = '', opts = {}) {
      return showCustomDialog({
        mode: 'prompt',
        title: opts.title || '✏️ Bilgi Girişi',
        message,
        defaultValue,
        confirmText: opts.confirmText || 'Kaydet',
        cancelText: opts.cancelText || 'Vazgeç',
        danger: false
      });
    }
  };

  global.PikI18n = {
    getLang,
    setLang,
    toggleLang,
    t,
    applyStaticDom
  };
})(window);
