/* ==========================================================================
   MCBÜ PİK — Mobil Yönetim Portalı (v2: Özel Roller, E-posta OTP & Karanlık Tema)
   ========================================================================== */

(function () {
  let state = window.PikData.loadState();

  const ui = {
    activeTab: 'dashboard',
    eventFilter: 'all',
    taskFilter: 'all',
    memberSubTab: 'list', // 'list' | 'roles'
    memberTeamFilter: 'all',
    memberQuery: '',
    pendingVerifyUserId: null,
    pendingResetUserId: null
  };

  // ========================================================================
  // İKON KÜTÜPHANESİ (Inline SVG)
  // ========================================================================
  const ICONS = {
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    tasks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    megaphone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`,
    card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`
  };

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Ana Sayfa', icon: ICONS.home },
    { id: 'events', label: 'Etkinlikler', icon: ICONS.calendar },
    { id: 'tasks', label: 'Görevler', icon: ICONS.tasks },
    { id: 'members', label: 'Üyeler', icon: ICONS.users },
    { id: 'profile', label: 'Profil', icon: ICONS.profile }
  ];

  // ========================================================================
  // YARDIMCI FONKSİYONLAR & YETKİ SİSTEMİ
  // ========================================================================
  function persist() {
    window.PikData.saveState(state);
  }

  function currentUser() {
    return state.users.find((u) => u.id === state.currentUserId) || null;
  }

  function getRoleById(roleId) {
    return state.roles.find((r) => r.id === roleId) || state.roles[state.roles.length - 1];
  }

  function getUserRoles(user) {
    if (!user) return [getRoleById('role-member')];
    const ids = Array.isArray(user.roleIds) && user.roleIds.length ? user.roleIds : [user.roleId || 'role-member'];
    const found = ids.map((id) => state.roles.find((r) => r.id === id)).filter(Boolean);
    return found.length ? found : [getRoleById('role-member')];
  }

  function getUserPrimaryRole(user) {
    const roles = getUserRoles(user);
    return (
      roles.find((r) => r.id === 'role-admin') ||
      roles.find((r) => r.id === 'role-baskan') ||
      roles.find((r) => r.id !== 'role-member') ||
      roles[0]
    );
  }

  function formatUserRoleNames(user) {
    return getUserRoles(user)
      .map((r) => r.name)
      .join(', ');
  }

  function isFullAccessRole(role) {
    return !!(role && (role.id === 'role-admin' || role.id === 'role-baskan' || role.fullAccess));
  }

  function hasPerm(permId) {
    const u = currentUser();
    if (!u) return false;
    const roles = getUserRoles(u);
    if (roles.some((r) => isFullAccessRole(r))) return true;
    if (permId === 'manage_members' || permId === 'manage_roles') return false;
    return roles.some((r) => Array.isArray(r.permissions) && r.permissions.includes(permId));
  }

  function isSiteAdmin() {
    const u = currentUser();
    return u ? getUserRoles(u).some((r) => isFullAccessRole(r)) : false;
  }

  function getSettings() {
    state.settings = Object.assign(
      {
        clubName: 'MCBÜ PİK',
        clubSubtitle: 'Manisa Celal Bayar Üniversitesi • Yönetim Portalı',
        allowRegistration: true,
        requireApproval: false,
        maintenanceBanner: ''
      },
      state.settings || {}
    );
    return state.settings;
  }

  function logAudit(action, detail) {
    const u = currentUser();
    state.auditLogs = state.auditLogs || [];
    state.auditLogs.unshift({
      id: 'log-' + Date.now(),
      action,
      detail,
      actor: u ? u.name : 'Sistem',
      time: new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    });
    if (state.auditLogs.length > 40) state.auditLogs.pop();
  }

  function getNavItems() {
    const items = NAV_ITEMS.slice();
    if (isSiteAdmin()) {
      items.splice(1, 0, { id: 'admin', label: 'Admin', icon: ICONS.shield });
    }
    return items;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportMembersCsv() {
    const headers = ['Ogrenci No', 'Ad Soyad', 'Bolum', 'Birim', 'E-posta', 'Rol', 'Durum', 'E-posta Dogrulandi', 'Kayit Tarihi'];
    const rows = state.users.map((u) => [
      u.studentNo,
      u.name,
      u.department,
      u.team || '-',
      u.email,
      formatUserRoleNames(u),
      u.status === 'active' ? 'Aktif' : 'Onay Bekliyor',
      u.emailVerified ? 'Evet' : 'Hayir',
      u.joinedAt || ''
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    downloadFile('mcbu-pik-uyeler.csv', csv, 'text/csv;charset=utf-8;');
    logAudit('Dışa Aktarım', `${state.users.length} üye CSV olarak indirildi.`);
    persist();
    if (ui.activeTab === 'admin') renderCurrentView();
    showToast('Üye listesi Excel (CSV) olarak indirildi.');
  }

  function exportBackupJson() {
    const backup = JSON.stringify(state, null, 2);
    downloadFile(`mcbu-pik-yedek-${new Date().toISOString().slice(0, 10)}.json`, backup, 'application/json');
    logAudit('Sistem Yedeği', 'Tam portal yedeği (JSON) indirildi.');
    persist();
    if (ui.activeTab === 'admin') renderCurrentView();
    showToast('Sistem yedeği (JSON) indirildi.');
  }

  function roleBadgeClass(color) {
    const valid = ['blue', 'purple', 'green', 'amber', 'red', 'gray'];
    return 'badge-' + (valid.includes(color) ? color : 'blue');
  }

  function getInitials(name) {
    return (name || 'PİK')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function maskEmail(email) {
    const parts = (email || '').split('@');
    if (parts.length !== 2) return email;
    const name = parts[0];
    const masked = name.length <= 2 ? name[0] + '*' : name.slice(0, 2) + '***';
    return masked + '@' + parts[1];
  }

  function generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function sendSimulatedEmail(toEmail, subject, code, purposeText) {
    const mail = {
      id: 'm-' + Date.now(),
      to: toEmail,
      subject,
      code,
      body: `MCBÜ PİK hesabınız için ${purposeText} doğrulama kodunuz: ${code}. Bu kod 10 dakika geçerlidir.`,
      sentAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      read: false
    };
    state.mailbox = state.mailbox || [];
    state.mailbox.unshift(mail);
    if (state.mailbox.length > 15) state.mailbox.pop();
    persist();
    updateMailboxButtons();
    return mail;
  }

  function formatDateTR(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + (isoDate.length === 10 ? 'T12:00:00' : ''));
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function getDayMonth(isoDate) {
    const d = new Date(isoDate + 'T12:00:00');
    const months = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];
    if (Number.isNaN(d.getTime())) return { day: '01', month: 'OCA' };
    return {
      day: String(d.getDate()).padStart(2, '0'),
      month: months[d.getMonth()]
    };
  }

  function generateQrSvg(seedStr) {
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const size = 9;
    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const isCorner =
          (x < 3 && y < 3) ||
          (x >= size - 3 && y < 3) ||
          (x < 3 && y >= size - 3);
        const bit = isCorner || (((hash >> ((x + y * size) % 24)) ^ (x * 7 + y * 13)) & 1);
        if (bit) {
          rects += `<rect x="${x * 7}" y="${y * 7}" width="6" height="6" rx="1.2" fill="#0f172a"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 ${size * 7} ${size * 7}" width="66" height="66" aria-label="Üye QR Kodu">${rects}</svg>`;
  }

  function showToast(message) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="color:#38bdf8">●</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');
    const iconHtml = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
    const btn1 = document.getElementById('btn-theme');
    const btn2 = document.getElementById('auth-theme-btn');
    if (btn1) btn1.innerHTML = iconHtml;
    if (btn2) btn2.innerHTML = iconHtml;
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    persist();
    applyTheme();
    if (ui.activeTab === 'profile' && currentUser()) renderCurrentView();
  }

  function updateMailboxButtons() {
    const unread = (state.mailbox || []).filter((m) => !m.read).length;
    const html = ICONS.mail + (unread > 0 ? `<span class="notif-dot">${unread}</span>` : '');
    const b1 = document.getElementById('btn-mailbox');
    const b2 = document.getElementById('auth-mailbox-btn');
    if (b1) b1.innerHTML = html;
    if (b2) b2.innerHTML = html;
  }

  function setupPasswordToggles(rootEl) {
    (rootEl || document).querySelectorAll('[data-toggle-pass]').forEach((btn) => {
      btn.innerHTML = ICONS.eye;
      btn.onclick = () => {
        const input = document.getElementById(btn.getAttribute('data-toggle-pass'));
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? ICONS.eyeOff : ICONS.eye;
      };
    });
  }

  // ========================================================================
  // MODAL YÖNETİMİ
  // ========================================================================
  function openModal(title, bodyHtml) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <div class="modal-handle"></div>
          <div class="modal-header">
            <h3 class="modal-title">${escapeHtml(title)}</h3>
            <button type="button" class="icon-btn" id="modal-close" aria-label="Kapat">${ICONS.close}</button>
          </div>
          <div id="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    setupPasswordToggles(root);
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  function openMailboxModal() {
    const mails = state.mailbox || [];
    const html = mails.length
      ? mails
          .map(
            (m) => `
          <div class="ann-card" style="margin-bottom:10px">
            <div class="ann-header">
              <span class="badge badge-blue">Kime: ${escapeHtml(m.to)}</span>
              <span style="font-size:0.74rem;color:var(--text-muted)">${escapeHtml(m.sentAt)}</span>
            </div>
            <div class="ann-title">${escapeHtml(m.subject)}</div>
            <p class="ann-body">${escapeHtml(m.body)}</p>
            <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span class="mail-sim-code">${escapeHtml(m.code)}</span>
              <button type="button" class="btn btn-secondary btn-sm" data-copy-otp="${escapeHtml(m.code)}">Kodu Kopyala</button>
            </div>
          </div>
        `
          )
          .join('')
      : `<div class="empty-state">Henüz doğrulama e-postası gönderilmedi.<br/><span style="font-size:0.78rem">Yeni hesap açtığınızda veya şifre sıfırladığınızda doğrulama kodları burada görünür.</span></div>`;

    openModal(
      'Test E-posta Kutusu (Simülasyon)',
      `<p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:12px">Bu uygulama yerel çalıştığı için gönderilen doğrulama e-postaları burada simüle edilir. Gerçek sunucuda (SMTP/Supabase) doğrudan öğrencinin gelen kutusuna gider.</p>${html}`
    );

    mails.forEach((m) => (m.read = true));
    persist();
    updateMailboxButtons();

    document.querySelectorAll('[data-copy-otp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-copy-otp');
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
        showToast(`Kod kopyalandı: ${code}`);
      });
    });
  }

  // ========================================================================
  // KİMLİK DOĞRULAMA (ÖĞRENCİ NO KAYIT, E-POSTA OTP & ŞİFRE SIFIRLAMA)
  // ========================================================================
  function showAuthPanel(panel) {
    const panels = ['login-form', 'register-form', 'verify-email-form', 'forgot-step1-form', 'forgot-step2-form'];
    panels.forEach((id) => document.getElementById(id).classList.add('hidden'));
    document.getElementById(panel).classList.remove('hidden');

    const tabs = document.getElementById('auth-tabs');
    const isMain = panel === 'login-form' || panel === 'register-form';
    tabs.classList.toggle('hidden', !isMain);

    document.getElementById('tab-login').classList.toggle('active', panel === 'login-form');
    document.getElementById('tab-register').classList.toggle('active', panel === 'register-form');
    setAuthAlert('');
  }

  function setAuthAlert(msg, type = 'error') {
    const box = document.getElementById('auth-alert');
    if (!msg) {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    box.className = `alert-box alert-${type}`;
    box.textContent = msg;
  }

  function startEmailVerificationFlow(user) {
    const code = generateOtp();
    user.verificationCode = code;
    user.verificationExpiry = Date.now() + 10 * 60 * 1000;
    persist();

    const mail = sendSimulatedEmail(user.email, 'MCBÜ PİK — E-posta Doğrulama Kodu', code, 'hesap aktivasyonu');
    ui.pendingVerifyUserId = user.id;

    document.getElementById('verify-email-desc').textContent =
      `${maskEmail(user.email)} adresine 6 haneli doğrulama kodu gönderildi.`;
    document.getElementById('verify-mail-sim').innerHTML = `
      <div><strong>📬 Test E-posta Önizlemesi</strong> (${escapeHtml(mail.to)})</div>
      <div style="color:var(--text-muted);margin-top:2px">Doğrulama kodunuz:</div>
      <span class="mail-sim-code">${code}</span>
    `;
    document.getElementById('verify-otp-input').value = '';
    showAuthPanel('verify-email-form');
  }

  function setupAuthEvents() {
    document.getElementById('tab-login').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('tab-register').addEventListener('click', () => showAuthPanel('register-form'));
    document.getElementById('btn-forgot-password').addEventListener('click', () => showAuthPanel('forgot-step1-form'));
    document.getElementById('btn-back-to-login-1').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('btn-back-to-login-2').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('btn-back-to-login-3').addEventListener('click', () => showAuthPanel('login-form'));

    // Şifre güç göstergesi
    const regPassInput = document.getElementById('reg-password');
    const strengthFill = document.getElementById('reg-pass-strength');
    regPassInput.addEventListener('input', () => {
      const v = regPassInput.value;
      let score = 0;
      if (v.length >= 6) score += 1;
      if (/[A-Z]/.test(v) || /[0-9]/.test(v)) score += 1;
      if (v.length >= 10 || /[^A-Za-z0-9]/.test(v)) score += 1;
      const colors = ['transparent', '#ef4444', '#f59e0b', '#10b981'];
      const widths = ['0%', '35%', '68%', '100%'];
      strengthFill.style.width = widths[score];
      strengthFill.style.backgroundColor = colors[score];
    });

    // Giriş Formu
    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const idVal = document.getElementById('login-identifier').value.trim().toLowerCase();
      const passVal = document.getElementById('login-password').value;

      const user = state.users.find(
        (u) =>
          (u.studentNo.toLowerCase() === idVal || u.email.toLowerCase() === idVal) &&
          u.password === passVal
      );

      if (!user) {
        setAuthAlert('Öğrenci numarası/e-posta veya şifre hatalı.');
        return;
      }

      if (!user.emailVerified) {
        startEmailVerificationFlow(user);
        setAuthAlert('Giriş yapabilmek için önce e-posta adresinizi doğrulamanız gerekiyor.', 'info');
        return;
      }

      loginAs(user.id);
    });

    // Kayıt Formu
    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const settings = getSettings();
      if (state.users.length > 0 && !settings.allowRegistration) {
        setAuthAlert('Yeni üye kayıtları şu anda site yönetimi tarafından geçici olarak kapatılmıştır.');
        return;
      }
      const studentNo = document.getElementById('reg-student-no').value.trim();
      const team = document.getElementById('reg-team').value;
      const name = document.getElementById('reg-name').value.trim();
      const department = document.getElementById('reg-dept').value.trim();
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const password = document.getElementById('reg-password').value;
      const confirmPass = document.getElementById('reg-password-confirm').value;

      if (!/^\d{8,12}$/.test(studentNo)) {
        setAuthAlert('Öğrenci numarası 8 ile 12 haneli sadece rakamlardan oluşmalıdır.');
        return;
      }
      if (!name || !department) {
        setAuthAlert('Lütfen ad soyad ve bölüm bilgilerinizi eksiksiz girin.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthAlert('Lütfen geçerli bir e-posta adresi girin.');
        return;
      }
      if (password.length < 6) {
        setAuthAlert('Şifreniz en az 6 karakter uzunluğunda olmalıdır.');
        return;
      }
      if (password !== confirmPass) {
        setAuthAlert('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
        return;
      }
      if (state.users.some((u) => u.studentNo === studentNo)) {
        setAuthAlert('Bu öğrenci numarası ile zaten kayıtlı bir hesap var.');
        return;
      }
      if (state.users.some((u) => u.email.toLowerCase() === email)) {
        setAuthAlert('Bu e-posta adresi zaten başka bir hesapta kullanılıyor.');
        return;
      }

      const newUser = {
        id: 'u-' + Date.now(),
        name,
        email,
        password,
        studentNo,
        department,
        team: team || 'Üye',
        roleIds: ['role-member'],
        status: getSettings().requireApproval ? 'pending' : 'active',
        emailVerified: false,
        phone: '',
        bio: 'MCBÜ PİK üyesi.',
        joinedAt: new Date().toISOString().slice(0, 10)
      };

      state.users.unshift(newUser);
      logAudit('Yeni Kayıt', `${name} (${studentNo}) hesap oluşturdu.`);
      state.notifications.unshift({
        id: 'n-' + Date.now(),
        text: `${name} (${studentNo}) MCBÜ PİK portalına kayıt oldu!`,
        time: 'Az önce',
        read: false
      });
      persist();
      e.target.reset();
      strengthFill.style.width = '0%';
      startEmailVerificationFlow(newUser);
      showToast('Doğrulama kodu e-posta adresinize gönderildi!');
    });

    // E-posta OTP Doğrulama
    document.getElementById('verify-email-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('verify-otp-input').value.trim();
      const user = state.users.find((u) => u.id === ui.pendingVerifyUserId);
      if (!user) return showAuthPanel('login-form');

      if (!code || code !== user.verificationCode) {
        setAuthAlert('Doğrulama kodu hatalı. Lütfen 6 haneli kodu kontrol edin.');
        return;
      }
      if (Date.now() > (user.verificationExpiry || 0)) {
        setAuthAlert('Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin.');
        return;
      }

      user.emailVerified = true;
      delete user.verificationCode;
      delete user.verificationExpiry;
      persist();
      loginAs(user.id);
      showToast('E-posta adresiniz doğrulandı, hoş geldiniz! 🎉');
    });

    document.getElementById('btn-resend-verify').addEventListener('click', () => {
      const user = state.users.find((u) => u.id === ui.pendingVerifyUserId);
      if (user) {
        startEmailVerificationFlow(user);
        showToast('Yeni doğrulama kodu gönderildi.');
      }
    });

    // Şifremi Unuttum Adım 1
    document.getElementById('forgot-step1-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('forgot-identifier').value.trim().toLowerCase();
      const user = state.users.find(
        (u) => u.studentNo.toLowerCase() === val || u.email.toLowerCase() === val
      );
      if (!user) {
        setAuthAlert('Bu öğrenci numarası veya e-posta ile kayıtlı hesap bulunamadı.');
        return;
      }

      const code = generateOtp();
      user.resetCode = code;
      user.resetExpiry = Date.now() + 10 * 60 * 1000;
      persist();

      const mail = sendSimulatedEmail(user.email, 'MCBÜ PİK — Şifre Sıfırlama Kodu', code, 'şifre sıfırlama');
      ui.pendingResetUserId = user.id;

      document.getElementById('forgot-desc').textContent =
        `${maskEmail(user.email)} adresine 6 haneli şifre sıfırlama kodu gönderildi.`;
      document.getElementById('forgot-mail-sim').innerHTML = `
        <div><strong>📬 Test E-posta Önizlemesi</strong> (${escapeHtml(mail.to)})</div>
        <div style="color:var(--text-muted);margin-top:2px">Şifre sıfırlama kodunuz:</div>
        <span class="mail-sim-code">${code}</span>
      `;
      document.getElementById('forgot-otp-input').value = '';
      document.getElementById('forgot-new-pass').value = '';
      document.getElementById('forgot-new-pass-confirm').value = '';
      showAuthPanel('forgot-step2-form');
    });

    // Şifremi Unuttum Adım 2
    document.getElementById('forgot-step2-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const user = state.users.find((u) => u.id === ui.pendingResetUserId);
      if (!user) return showAuthPanel('login-form');

      const code = document.getElementById('forgot-otp-input').value.trim();
      const p1 = document.getElementById('forgot-new-pass').value;
      const p2 = document.getElementById('forgot-new-pass-confirm').value;

      if (!code || code !== user.resetCode) {
        setAuthAlert('E-posta doğrulama kodu hatalı.');
        return;
      }
      if (Date.now() > (user.resetExpiry || 0)) {
        setAuthAlert('Kodun süresi dolmuş, lütfen tekrar deneyin.');
        return;
      }
      if (p1.length < 6) {
        setAuthAlert('Yeni şifreniz en az 6 karakter olmalıdır.');
        return;
      }
      if (p1 !== p2) {
        setAuthAlert('Yeni şifreler eşleşmiyor.');
        return;
      }

      user.password = p1;
      user.emailVerified = true;
      delete user.resetCode;
      delete user.resetExpiry;
      persist();
      showAuthPanel('login-form');
      setAuthAlert('Şifreniz e-posta doğrulaması ile güncellendi. Yeni şifrenizle giriş yapabilirsiniz.', 'success');
      showToast('Şifreniz başarıyla güncellendi!');
    });
  }

  function loginAs(userId) {
    state.currentUserId = userId;
    persist();
    ui.activeTab = 'dashboard';
    renderApp();
    const u = currentUser();
    if (u) showToast(`Hoş geldin, ${u.name.split(' ')[0]}!`);
  }

  function logout() {
    state.currentUserId = null;
    persist();
    closeModal();
    showAuthPanel('login-form');
    renderApp();
    showToast('Oturum kapatıldı.');
  }

  // ========================================================================
  // UYGULAMA KABUĞU VE NAVİGASYON
  // ========================================================================
  function renderShellChrome() {
    const user = currentUser();
    if (!user) return;
    const roleLabelText = formatUserRoleNames(user);

    const openTasksCount = state.tasks.filter((t) => t.status !== 'done').length;
    const pendingMembersCount = state.users.filter((u) => u.status === 'pending').length;
    const pendingRoleReqsCount = (state.roleRequests || []).filter((rq) => rq.status === 'pending').length;
    const adminPendingTotal = pendingMembersCount + pendingRoleReqsCount;
    const navItems = getNavItems();

    const sidebarNav = document.getElementById('sidebar-nav');
    sidebarNav.innerHTML = navItems.map((item) => {
      let badge = '';
      if (item.id === 'tasks' && openTasksCount > 0) {
        badge = `<span class="nav-badge">${openTasksCount}</span>`;
      } else if (item.id === 'admin' && adminPendingTotal > 0) {
        badge = `<span class="nav-badge" style="background:var(--warning)">${adminPendingTotal}</span>`;
      } else if (item.id === 'members' && hasPerm('manage_members') && pendingMembersCount > 0) {
        badge = `<span class="nav-badge" style="background:var(--warning)">${pendingMembersCount}</span>`;
      }
      return `
        <button type="button" class="nav-item ${ui.activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">
          ${item.icon}
          <span>${item.label}</span>
          ${badge}
        </button>
      `;
    }).join('');

    document.getElementById('sidebar-user').innerHTML = `
      <div class="avatar">${escapeHtml(getInitials(user.name))}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${escapeHtml(user.name)}</div>
        <div class="sidebar-user-role">${escapeHtml(roleLabelText)}</div>
      </div>
      <button type="button" class="icon-btn" id="sidebar-logout" title="Çıkış Yap" style="width:34px;height:34px">
        ${ICONS.logout}
      </button>
    `;
    document.getElementById('sidebar-logout').addEventListener('click', logout);

    const bottomNav = document.getElementById('bottom-nav');
    bottomNav.classList.toggle('cols-6', navItems.length === 6);
    bottomNav.innerHTML = navItems.map(
      (item) => `
      <button type="button" class="bottom-nav-btn ${ui.activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">
        ${item.icon}
        <span>${item.label}</span>
      </button>
    `
    ).join('');

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.activeTab = btn.getAttribute('data-nav');
        renderShellChrome();
        renderCurrentView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const activeItem = navItems.find((n) => n.id === ui.activeTab) || navItems[0];
    document.getElementById('topbar-title').textContent = activeItem.id === 'admin' ? 'Admin Kontrol Merkezi' : activeItem.label;
    document.getElementById('topbar-subtitle').textContent = `MCBÜ PİK • ${getUserPrimaryRole(user).name}`;

    const unreadCount = state.notifications.filter((n) => !n.read).length;
    document.getElementById('btn-notifs').innerHTML =
      ICONS.bell + (unreadCount > 0 ? `<span class="notif-dot">${unreadCount}</span>` : '');

    document.getElementById('btn-profile-shortcut').textContent = getInitials(user.name);
    updateMailboxButtons();
    applyTheme();
  }

  // ========================================================================
  // SAYFA 0: SİTE ADMİNİ ÖZEL DASHBOARD (YÖNETİM MERKEZİ)
  // ========================================================================
  function renderAdminDashboard() {
    if (!isSiteAdmin()) {
      return `<div class="empty-state">Bu alana erişim için site yöneticisi yetkisi gereklidir.</div>`;
    }

    const settings = getSettings();
    const totalUsers = state.users.length;
    const verifiedUsers = state.users.filter((u) => u.emailVerified).length;
    const verifiedPct = totalUsers ? Math.round((verifiedUsers / totalUsers) * 100) : 0;
    const pendingUsers = state.users.filter((u) => u.status === 'pending');

    const totalRsvps = state.events.reduce((acc, ev) => acc + (ev.attendees ? ev.attendees.length : 0), 0);
    const todoTasks = state.tasks.filter((t) => t.status === 'todo').length;
    const inProgTasks = state.tasks.filter((t) => t.status === 'in_progress').length;
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const totalTasks = state.tasks.length;
    const donePct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const inProgPct = totalTasks ? Math.round((inProgTasks / totalTasks) * 100) : 0;
    const todoPct = totalTasks ? Math.max(0, 100 - donePct - inProgPct) : 0;

    const colorVarMap = {
      purple: '#a78bfa',
      blue: '#3b82f6',
      green: '#10b981',
      amber: '#f59e0b',
      red: '#ef4444',
      gray: '#64748b'
    };

    const roleChartHtml = state.roles
      .map((r) => {
        const count = state.users.filter((u) => getUserRoles(u).some((ur) => ur.id === r.id)).length;
        const pct = totalUsers ? Math.round((count / totalUsers) * 100) : 0;
        return `
          <div class="chart-row">
            <div class="chart-label">
              <span>${escapeHtml(r.name)}</span>
              <span style="color:var(--text-muted)">${count} üye (%${pct})</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width:${pct}%;background:${colorVarMap[r.color] || '#3b82f6'}"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const pendingRoleReqs = (state.roleRequests || []).filter((rq) => rq.status === 'pending');
    const logs = state.auditLogs || [];

    return `
      <section class="admin-hero">
        <div class="hero-top">
          <div>
            <div style="font-size:0.74rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#fde047;margin-bottom:4px">★ SİTE YÖNETİCİSİ ÖZEL PANELİ</div>
            <div class="hero-greeting">MCBÜ PİK Kontrol Merkezi</div>
            <div class="hero-sub">Tüm üyeler, özel roller, site güvenlik ayarları ve canlı sistem istatistikleri</div>
          </div>
          <span class="hero-pill" style="background:rgba(16,185,129,0.22);color:#6ee7b7">● Sistem Aktif</span>
        </div>

        <div class="admin-actions-row">
          ${hasPerm('manage_roles') ? `<button type="button" class="admin-chip-btn" id="adm-new-role">+ Yeni Rol</button>` : ''}
          ${hasPerm('manage_announcements') ? `<button type="button" class="admin-chip-btn" id="adm-new-ann">+ Duyuru</button>` : ''}
          ${hasPerm('manage_events') ? `<button type="button" class="admin-chip-btn" id="adm-new-event">+ Etkinlik</button>` : ''}
          <button type="button" class="admin-chip-btn" id="adm-export-csv">📊 Üyeleri Excel (CSV) İndir</button>
          <button type="button" class="admin-chip-btn" id="adm-export-json">💾 Yedek Al (JSON)</button>
        </div>
      </section>

      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Toplam Üye</span>
            <div class="stat-icon" style="background:var(--purple-soft);color:var(--purple)">${ICONS.users}</div>
          </div>
          <div class="stat-value">${totalUsers}</div>
          <div class="stat-trend">${pendingUsers.length} onay bekliyor</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">E-posta Doğrulama</span>
            <div class="stat-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.mail}</div>
          </div>
          <div class="stat-value">%${verifiedPct}</div>
          <div class="stat-trend">${verifiedUsers}/${totalUsers} doğrulanmış hesap</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Etkinlik & Katılım</span>
            <div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.calendar}</div>
          </div>
          <div class="stat-value">${state.events.length}</div>
          <div class="stat-trend">Toplam ${totalRsvps} kayıtlı katılım</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Aktif Roller</span>
            <div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.shield}</div>
          </div>
          <div class="stat-value">${state.roles.length}</div>
          <div class="stat-trend">${logs.length} sistem kaydı</div>
        </div>
      </section>

      <div class="grid-2" style="margin-bottom:14px">
        <!-- Rol Dağılımı -->
        <div class="card">
          <div class="section-header" style="margin-bottom:14px">
            <h3 class="section-title">Rol Dağılımı</h3>
            <button type="button" class="section-link" id="adm-goto-roles">Rolleri Yönet →</button>
          </div>
          ${roleChartHtml}
        </div>

        <!-- Görev Performansı -->
        <div class="card">
          <div class="section-header" style="margin-bottom:8px">
            <h3 class="section-title">Görev İlerleme Durumu</h3>
            <span class="badge badge-green">%${donePct} Tamamlandı</span>
          </div>
          <p style="font-size:0.78rem;color:var(--text-muted)">Toplam ${totalTasks} görevin durum dağılımı</p>
          <div class="segmented-bar">
            <div style="width:${donePct}%;background:var(--success)" title="Tamamlandı"></div>
            <div style="width:${inProgPct}%;background:var(--brand-primary)" title="Devam Ediyor"></div>
            <div style="width:${todoPct}%;background:var(--warning)" title="Yapılacak"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-secondary)">
            <span>🟢 Biten: <strong>${doneTasks}</strong></span>
            <span>🔵 Süren: <strong>${inProgTasks}</strong></span>
            <span>🟡 Bekleyen: <strong>${todoTasks}</strong></span>
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.86rem">Bekleyen Rol İstekleri</strong>
              <span class="badge ${pendingRoleReqs.length ? 'badge-amber' : 'badge-green'}">${pendingRoleReqs.length} istek</span>
            </div>
            ${
              pendingRoleReqs.length
                ? pendingRoleReqs
                    .map((rq) => {
                      const reqUser = state.users.find((u) => u.id === rq.userId);
                      const reqRole = getRoleById(rq.roleId);
                      return `
                  <div class="audit-item">
                    <div>
                      <strong>${escapeHtml(reqUser ? reqUser.name : 'Üye')}</strong>
                      <span class="badge ${roleBadgeClass(reqRole.color)}" style="margin-left:6px">${escapeHtml(reqRole.name)}</span>
                      ${rq.note ? `<div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px">"${escapeHtml(rq.note)}"</div>` : ''}
                    </div>
                    <div style="display:flex;gap:6px;flex-shrink:0">
                      <button type="button" class="btn btn-primary btn-sm" data-approve-rolereq="${rq.id}">Kabul Et</button>
                      <button type="button" class="btn btn-danger btn-sm" data-reject-rolereq="${rq.id}">Reddet</button>
                    </div>
                  </div>
                `;
                    })
                    .join('')
                : `<div style="font-size:0.8rem;color:var(--text-muted)">Bekleyen rol isteği bulunmuyor.</div>`
            }
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.86rem">Onay Bekleyen Üyeler</strong>
              <span class="badge ${pendingUsers.length ? 'badge-amber' : 'badge-green'}">${pendingUsers.length} kişi</span>
            </div>
            ${
              pendingUsers.length
                ? pendingUsers
                    .map(
                      (u) => `
                  <div class="audit-item">
                    <div>
                      <strong>${escapeHtml(u.name)}</strong> <span style="color:var(--text-muted)">(${escapeHtml(u.studentNo)})</span>
                      <div style="font-size:0.74rem;color:var(--text-muted)">${escapeHtml(u.department)}</div>
                    </div>
                    <div style="display:flex;gap:6px">
                      <button type="button" class="btn btn-primary btn-sm" data-approve-member="${u.id}">Onayla</button>
                      <button type="button" class="btn btn-danger btn-sm" data-remove-member="${u.id}">Reddet</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
                : `<div style="font-size:0.8rem;color:var(--text-muted)">Onay bekleyen yeni üyelik başvurusu yok.</div>`
            }
          </div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Site Yönetimi & Güvenlik Kontrolleri -->
        <div class="card">
          <h3 class="section-title" style="margin-bottom:10px">Site Ayarları & Kayıt Kontrolü</h3>
          <div class="settings-list" style="margin-bottom:12px">
            <div class="settings-row">
              <div>
                <div style="font-weight:600;font-size:0.86rem">Yeni Üye Kayıtları Açık</div>
                <div style="font-size:0.75rem;color:var(--text-muted)">Kapatılırsa dışarıdan yeni hesap açılamaz</div>
              </div>
              <button type="button" id="adm-toggle-reg" class="switch ${settings.allowRegistration ? 'on' : ''}" aria-label="Yeni Kayıtlar"></button>
            </div>
            <div class="settings-row">
              <div>
                <div style="font-weight:600;font-size:0.86rem">Üyelik Onayı Zorunlu</div>
                <div style="font-size:0.75rem;color:var(--text-muted)">Yeni kayıtlar admin onayına düşsün</div>
              </div>
              <button type="button" id="adm-toggle-approval" class="switch ${settings.requireApproval ? 'on' : ''}" aria-label="Üyelik Onayı"></button>
            </div>
          </div>

          <form id="adm-settings-form">
            <div class="form-group">
              <label class="form-label" for="adm-banner-input">Site Üst Duyuru Bandı (İsteğe Bağlı)</label>
              <input id="adm-banner-input" class="form-input" type="text" value="${escapeHtml(settings.maintenanceBanner || '')}" placeholder="Örn: Genel kurul Cuma 16:00'da yapılacaktır." />
            </div>
            <button type="submit" class="btn btn-primary btn-full btn-sm">Site Ayarlarını Kaydet</button>
          </form>
        </div>

        <!-- Canlı İşlem Kayıtları (Audit Log) -->
        <div class="card">
          <div class="section-header" style="margin-bottom:8px">
            <h3 class="section-title">Son İşlem Kayıtları</h3>
            <span class="badge badge-gray">Son ${Math.min(logs.length, 8)}</span>
          </div>
          ${
            logs.length
              ? logs
                  .slice(0, 8)
                  .map(
                    (l) => `
                <div class="audit-item">
                  <div>
                    <span class="badge badge-blue" style="margin-right:6px">${escapeHtml(l.action)}</span>
                    <span>${escapeHtml(l.detail)}</span>
                    <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px">İşlemi yapan: ${escapeHtml(l.actor)}</div>
                  </div>
                  <span style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap">${escapeHtml(l.time)}</span>
                </div>
              `
                  )
                  .join('')
              : `<div class="empty-state" style="padding:20px">Henüz sistem hareketi kaydedilmedi.</div>`
          }
        </div>
      </div>
    `;
  }

  // ========================================================================
  // SAYFA 1: ANA SAYFA
  // ========================================================================
  function renderDashboard() {
    const user = currentUser();
    const userRoles = getUserRoles(user);
    const activeMembers = state.users.filter((u) => u.status === 'active').length;
    const upcomingEvents = state.events.filter((e) => e.status === 'upcoming');
    const openTasks = state.tasks.filter((t) => t.status !== 'done');
    const myTasks = openTasks.filter((t) => t.assigneeId === user.id);
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const completionRate = state.tasks.length ? Math.round((doneTasks / state.tasks.length) * 100) : 100;
    const nextEvent = upcomingEvents[0];
    const banner = getSettings().maintenanceBanner;

    return `
      ${banner ? `<div class="site-banner"><span>📢</span><span>${escapeHtml(banner)}</span></div>` : ''}
      <section class="hero-banner">
        <div class="hero-top">
          <div>
            <div class="hero-greeting">Merhaba, ${escapeHtml(user.name.split(' ')[0])} 👋</div>
            <div class="hero-sub">MCBÜ PİK • ${escapeHtml(user.department)}${user.team ? ' (' + escapeHtml(user.team) + ')' : ''}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end">
            ${userRoles.map((r) => `<span class="hero-pill">${escapeHtml(r.name)}</span>`).join('')}
          </div>
        </div>
      </section>

      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Aktif Üye</span>
            <div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.users}</div>
          </div>
          <div class="stat-value">${activeMembers}</div>
          <div class="stat-trend">Toplam ${state.users.length} kayıt • ${state.roles.length} rol</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Yaklaşan Etkinlik</span>
            <div class="stat-icon" style="background:var(--purple-soft);color:var(--purple)">${ICONS.calendar}</div>
          </div>
          <div class="stat-value">${upcomingEvents.length}</div>
          <div class="stat-trend">Aktif dönem takvimi</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Açık Görev</span>
            <div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.tasks}</div>
          </div>
          <div class="stat-value">${openTasks.length}</div>
          <div class="stat-trend">Sana atanan: ${myTasks.length}</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-label">Tamamlanma</span>
            <div class="stat-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.check}</div>
          </div>
          <div class="stat-value">%${completionRate}</div>
          <div class="stat-trend">${doneTasks}/${state.tasks.length} görev bitti</div>
        </div>
      </section>

      <section class="quick-actions">
        <button type="button" class="quick-btn" id="qa-task">
          <div class="quick-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.tasks}</div>
          <span>Yeni Görev</span>
        </button>
        <button type="button" class="quick-btn" id="qa-event">
          <div class="quick-icon" style="background:var(--purple-soft);color:var(--purple)">${ICONS.calendar}</div>
          <span>${hasPerm('manage_events') ? 'Etkinlik Ekle' : 'Etkinlikler'}</span>
        </button>
        <button type="button" class="quick-btn" id="qa-ann">
          <div class="quick-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.megaphone}</div>
          <span>${hasPerm('manage_announcements') ? 'Duyuru Yap' : 'Bildirimler'}</span>
        </button>
        <button type="button" class="quick-btn" id="qa-card">
          <div class="quick-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.shield}</div>
          <span>${hasPerm('manage_roles') ? 'Roller' : 'Rol İste'}</span>
        </button>
      </section>

      <div class="grid-2">
        <div>
          <div class="section-header">
            <h2 class="section-title">Son Duyurular</h2>
            ${hasPerm('manage_announcements') ? `<button type="button" class="section-link" id="btn-new-ann">+ Duyuru Ekle</button>` : ''}
          </div>
          <div class="stack">
            ${state.announcements.map((a) => renderAnnouncementCard(a)).join('') || `<div class="empty-state">Henüz duyuru yok.</div>`}
          </div>
        </div>

        <div class="stack">
          <div>
            <div class="section-header">
              <h2 class="section-title">Sıradaki Etkinlik</h2>
              <button type="button" class="section-link" data-jump="events">Tümü →</button>
            </div>
            ${nextEvent ? renderEventCard(nextEvent) : `<div class="empty-state">Yaklaşan etkinlik bulunmuyor.</div>`}
          </div>

          <div>
            <div class="section-header">
              <h2 class="section-title">Açık Görevler</h2>
              <button type="button" class="section-link" data-jump="tasks">Tümü →</button>
            </div>
            <div class="stack">
              ${openTasks.slice(0, 3).map((t) => renderTaskCard(t)).join('') || `<div class="empty-state">Tüm görevler tamamlandı! 🎉</div>`}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAnnouncementCard(ann) {
    const user = currentUser();
    const author = state.users.find((u) => u.id === ann.authorId);
    const liked = ann.likes.includes(user.id);
    const badgeMap = {
      important: ['badge-red', 'Önemli'],
      event: ['badge-purple', 'Etkinlik'],
      general: ['badge-blue', 'Genel']
    };
    const [bClass, bText] = badgeMap[ann.priority] || badgeMap.general;

    return `
      <article class="ann-card">
        <div class="ann-header">
          <span class="badge ${bClass}">${bText}</span>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:0.74rem;color:var(--text-muted)">${formatDateTR(ann.createdAt)}</span>
            ${hasPerm('manage_announcements') ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-ann="${ann.id}" title="Sil">${ICONS.trash}</button>` : ''}
          </div>
        </div>
        <h3 class="ann-title">${escapeHtml(ann.title)}</h3>
        <p class="ann-body">${escapeHtml(ann.body)}</p>
        <div class="ann-footer">
          <span>Yayınlayan: <strong>${escapeHtml(author ? author.name : 'MCBÜ PİK')}</strong></span>
          <button type="button" class="btn btn-sm ${liked ? 'btn-primary' : 'btn-secondary'}" data-like-ann="${ann.id}">
            👍 ${ann.likes.length}
          </button>
        </div>
      </article>
    `;
  }

  // ========================================================================
  // SAYFA 2: ETKİNLİKLER
  // ========================================================================
  function renderEvents() {
    const user = currentUser();
    let list = state.events.slice();
    if (ui.eventFilter === 'upcoming') list = list.filter((e) => e.status === 'upcoming');
    if (ui.eventFilter === 'joined') list = list.filter((e) => e.attendees.includes(user.id));
    if (ui.eventFilter === 'completed') list = list.filter((e) => e.status === 'completed');

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Kulüp Etkinlikleri</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">Katılım durumunu tek dokunuşla yönet</p>
        </div>
        ${hasPerm('manage_events') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-event">+ Etkinlik</button>` : ''}
      </div>

      <div class="filter-row">
        ${[
          ['all', 'Tümü'],
          ['upcoming', 'Yaklaşan'],
          ['joined', 'Katıldıklarım'],
          ['completed', 'Tamamlanan']
        ]
          .map(
            ([id, label]) =>
              `<button type="button" class="chip ${ui.eventFilter === id ? 'active' : ''}" data-efilter="${id}">${label}</button>`
          )
          .join('')}
      </div>

      <div class="grid-2">
        ${list.map((e) => renderEventCard(e)).join('') || `<div class="empty-state">Bu filtrede etkinlik bulunamadı.</div>`}
      </div>
    `;
  }

  function renderEventCard(ev) {
    const user = currentUser();
    const joined = ev.attendees.includes(user.id);
    const { day, month } = getDayMonth(ev.date);
    const pct = Math.min(100, Math.round((ev.attendees.length / Math.max(1, ev.capacity)) * 100));

    return `
      <article class="event-card">
        <div class="event-top">
          <div class="event-date-box">
            <span class="event-date-day">${day}</span>
            <span class="event-date-month">${month}</span>
          </div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
              <span class="badge ${ev.status === 'completed' ? 'badge-gray' : 'badge-blue'}">${escapeHtml(ev.category)}</span>
              ${hasPerm('manage_events') ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-event="${ev.id}" title="Sil">${ICONS.trash}</button>` : ''}
            </div>
            <h3 style="font-size:0.98rem;font-weight:800;line-height:1.3">${escapeHtml(ev.title)}</h3>
            <div class="event-meta">
              <span>${ICONS.clock} ${escapeHtml(ev.time)}</span>
              <span>${ICONS.pin} ${escapeHtml(ev.location)}</span>
            </div>
          </div>
        </div>

        <p style="font-size:0.83rem;color:var(--text-secondary)">${escapeHtml(ev.description)}</p>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);margin-bottom:5px">
            <span>Katılımcı Doluluk</span>
            <strong>${ev.attendees.length} / ${ev.capacity} kişi</strong>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>

        <div class="event-footer">
          <span class="badge ${joined ? 'badge-green' : 'badge-gray'}">
            ${joined ? '✓ Kayıtlısın' : ev.status === 'completed' ? 'Tamamlandı' : 'Kayıt Açık'}
          </span>
          ${
            ev.status === 'upcoming'
              ? `<button type="button" class="btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}" data-rsvp="${ev.id}">
                  ${joined ? 'Katılımı İptal Et' : 'Etkinliğe Katıl'}
                </button>`
              : ''
          }
        </div>
      </article>
    `;
  }

  // ========================================================================
  // SAYFA 3: GÖREVLER
  // ========================================================================
  function renderTasks() {
    let list = state.tasks.slice();
    if (ui.taskFilter !== 'all') list = list.filter((t) => t.status === ui.taskFilter);

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Görev & Proje Takibi</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">Birim görevlerini takip et ve tamamla</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-create-task">+ Yeni Görev</button>
      </div>

      <div class="filter-row">
        ${[
          ['all', 'Tümü'],
          ['todo', 'Yapılacak'],
          ['in_progress', 'Devam Ediyor'],
          ['done', 'Tamamlandı']
        ]
          .map(
            ([id, label]) =>
              `<button type="button" class="chip ${ui.taskFilter === id ? 'active' : ''}" data-tfilter="${id}">${label}</button>`
          )
          .join('')}
      </div>

      <div class="stack">
        ${list.map((t) => renderTaskCard(t)).join('') || `<div class="empty-state">Bu kategoride görev bulunmuyor.</div>`}
      </div>
    `;
  }

  function renderTaskCard(task) {
    const assignee = state.users.find((u) => u.id === task.assigneeId);
    const isDone = task.status === 'done';
    const prioMap = {
      high: ['badge-red', 'Yüksek Öncelik'],
      medium: ['badge-amber', 'Orta'],
      low: ['badge-gray', 'Düşük']
    };
    const [pClass, pText] = prioMap[task.priority] || prioMap.medium;
    const statusText =
      task.status === 'done' ? 'Tamamlandı' : task.status === 'in_progress' ? 'Devam Ediyor' : 'Yapılacak';

    return `
      <div class="task-card ${isDone ? 'done' : ''}">
        <button type="button" class="task-check ${isDone ? 'checked' : ''}" data-toggle-task="${task.id}" aria-label="Görevi tamamla">
          ${isDone ? ICONS.check : ''}
        </button>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${
              hasPerm('manage_tasks') || task.assigneeId === currentUser().id
                ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-task="${task.id}" title="Sil">${ICONS.trash}</button>`
                : ''
            }
          </div>
          ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-tags">
            <span class="badge ${pClass}">${pText}</span>
            ${task.team ? `<span class="badge badge-blue">${escapeHtml(task.team)}</span>` : ''}
            <span class="badge ${isDone ? 'badge-green' : 'badge-gray'}">${statusText}</span>
            <span style="font-size:0.74rem;color:var(--text-muted)">👤 ${escapeHtml(assignee ? assignee.name : 'Atanmadı')}</span>
            <span style="font-size:0.74rem;color:var(--text-muted)">📅 ${formatDateTR(task.dueDate)}</span>
          </div>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // SAYFA 4: ÜYELER & ÖZEL ROL YÖNETİMİ
  // ========================================================================
  function renderMembers() {
    const canRoles = hasPerm('manage_roles');
    const canMembers = hasPerm('manage_members');

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Üyeler & Rol Yönetimi</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">Üye listesi, özel rol oluşturma ve yetki atama</p>
        </div>
        <div style="display:flex;gap:8px">
          ${!isSiteAdmin() ? `<button type="button" class="btn btn-primary btn-sm" id="btn-request-role">+ Rol İste</button>` : ''}
          ${canRoles && ui.memberSubTab === 'roles' ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-role">+ Rol Oluştur</button>` : ''}
          ${canMembers && ui.memberSubTab === 'list' ? `<button type="button" class="btn btn-primary btn-sm" id="btn-add-member">+ Üye Ekle</button>` : ''}
        </div>
      </div>

      <div class="sub-tabs">
        <button type="button" class="sub-tab ${ui.memberSubTab === 'list' ? 'active' : ''}" data-msub="list">Üye Listesi (${state.users.length})</button>
        <button type="button" class="sub-tab ${ui.memberSubTab === 'roles' ? 'active' : ''}" data-msub="roles">Roller & Yetkiler (${state.roles.length})</button>
      </div>

      ${ui.memberSubTab === 'roles' ? renderRolesSection() : renderMembersListSection()}
    `;
  }

  function renderMembersListSection() {
    const q = ui.memberQuery.trim().toLowerCase();
    const teams = ['all', 'Üye', 'Yönetim Kurulu', 'Proje & Ar-Ge', 'Organizasyon', 'İletişim & Medya', 'Sponsorluk & Dış İlişkiler'];

    const filtered = state.users.filter((u) => {
      const teamOk = ui.memberTeamFilter === 'all' || (u.team || 'Üye') === ui.memberTeamFilter;
      const roleName = formatUserRoleNames(u).toLowerCase();
      const queryOk =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.studentNo.toLowerCase().includes(q) ||
        u.team.toLowerCase().includes(q) ||
        roleName.includes(q);
      return teamOk && queryOk;
    });

    return `
      <div class="search-box">
        ${ICONS.search}
        <input type="search" id="member-search" placeholder="İsim, öğrenci no, bölüm veya rol ile ara..." value="${escapeHtml(ui.memberQuery)}" />
      </div>

      <div class="filter-row">
        ${teams
          .map(
            (t) =>
              `<button type="button" class="chip ${ui.memberTeamFilter === t ? 'active' : ''}" data-mteam="${escapeHtml(t)}">${
                t === 'all' ? 'Tüm Birimler' : escapeHtml(t)
              }</button>`
          )
          .join('')}
      </div>

      <div class="grid-2">
        ${filtered.map((m) => renderMemberCard(m)).join('') || `<div class="empty-state">Aramanızla eşleşen üye bulunamadı.</div>`}
      </div>
    `;
  }

  function renderMemberCard(m) {
    const me = currentUser();
    const isSelf = m.id === me.id;
    const roles = getUserRoles(m);
    const canAssignRole = hasPerm('manage_roles');
    const canManageMembers = hasPerm('manage_members');

    return `
      <div class="member-card">
        <div class="avatar">${escapeHtml(getInitials(m.name))}</div>
        <div class="member-info">
          <div class="member-name">
            <span>${escapeHtml(m.name)}</span>
            ${roles.map((r) => `<span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>`).join('')}
            ${m.status === 'pending' ? `<span class="badge badge-amber">Onay Bekliyor</span>` : ''}
            ${m.emailVerified ? `<span class="badge badge-green" title="E-posta doğrulandı">✓ Doğrulanmış</span>` : `<span class="badge badge-red">E-posta Onaysız</span>`}
          </div>
          <div class="member-sub">${escapeHtml(m.department)}${m.team ? ' • ' + escapeHtml(m.team) : ''}</div>
          <div class="member-sub">Öğrenci No: <strong>${escapeHtml(m.studentNo)}</strong> • ${escapeHtml(m.email)}</div>
          ${
            !isSelf && (canAssignRole || canManageMembers)
              ? `<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;align-items:center">
                  ${
                    canManageMembers && m.status === 'pending'
                      ? `<button type="button" class="btn btn-primary btn-sm" data-approve-member="${m.id}">Üyeliği Onayla</button>`
                      : ''
                  }
                  ${
                    canAssignRole
                      ? `<button type="button" class="btn btn-secondary btn-sm" data-assign-role="${m.id}">Rolleri Yönet</button>`
                      : ''
                  }
                  ${
                    canManageMembers
                      ? `<button type="button" class="btn btn-danger btn-sm" data-remove-member="${m.id}">Çıkar</button>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderRolesSection() {
    const canRoles = hasPerm('manage_roles');
    const permMap = Object.fromEntries(window.PikData.PERMISSION_DEFS.map((p) => [p.id, p.label]));

    return `
      <div class="grid-2">
        ${state.roles
          .map((r) => {
            const count = state.users.filter((u) => getUserRoles(u).some((ur) => ur.id === r.id)).length;
            return `
              <div class="card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
                  <span class="badge ${roleBadgeClass(r.color)}" style="font-size:0.8rem;padding:5px 11px">${escapeHtml(r.name)}</span>
                  <span style="font-size:0.78rem;color:var(--text-muted)"><strong>${count}</strong> üye</span>
                </div>
                <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:10px">
                  ${
                    r.permissions.length
                      ? r.permissions.map((pid) => `• ${escapeHtml(permMap[pid] || pid)}`).join('<br/>')
                      : 'Standart üye yetkileri (etkinliklere katılım, görev takibi, dijital üye kartı)'
                  }
                </div>
                ${
                  canRoles
                    ? `<div style="display:flex;gap:8px;padding-top:10px;border-top:1px solid var(--border)">
                        <button type="button" class="btn btn-secondary btn-sm" data-edit-role="${r.id}">Düzenle</button>
                        ${!r.system ? `<button type="button" class="btn btn-danger btn-sm" data-del-role="${r.id}">Sil</button>` : `<span style="font-size:0.74rem;color:var(--text-muted);align-self:center">Sistem Rolü</span>`}
                      </div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // ========================================================================
  // SAYFA 5: PROFİL, DİJİTAL KART & E-POSTA DOĞRULAMALI ŞİFRE DEĞİŞTİRME
  // ========================================================================
  function renderProfile() {
    const u = currentUser();
    const userRoles = getUserRoles(u);
    const myEvents = state.events.filter((e) => e.attendees.includes(u.id)).length;
    const myDoneTasks = state.tasks.filter((t) => t.assigneeId === u.id && t.status === 'done').length;
    const myRoleReqs = (state.roleRequests || []).filter((rq) => rq.userId === u.id);

    return `
      <div class="grid-2">
        <div class="stack">
          <div class="id-card">
            <div class="id-card-top">
              <div style="display:flex;align-items:center;gap:10px">
                <img src="./assets/logo.jpg?v=5" alt="PİK" style="width:38px;height:38px;border-radius:10px;object-fit:cover;border:1px solid rgba(255,255,255,0.2)" />
                <div>
                  <div style="font-weight:800;font-size:0.95rem;letter-spacing:0.02em">MCBÜ PİK</div>
                  <div style="font-size:0.7rem;opacity:0.85">DİJİTAL ÜYE KARTI</div>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end">
                ${userRoles.map((r) => `<span class="hero-pill">${escapeHtml(r.name)}</span>`).join('')}
              </div>
            </div>

            <div class="id-card-body">
              <div>
                <div style="font-size:1.15rem;font-weight:800;margin-bottom:2px">${escapeHtml(u.name)}</div>
                <div style="font-size:0.8rem;opacity:0.9">${escapeHtml(u.department)}</div>
                <div style="font-size:0.75rem;opacity:0.82;margin-top:8px">
                  Öğrenci No: <strong>${escapeHtml(u.studentNo)}</strong>${u.team ? `<br/>Birim: <strong>${escapeHtml(u.team)}</strong>` : ''}
                </div>
              </div>
              <div class="id-qr">${generateQrSvg(u.studentNo + u.id)}</div>
            </div>
          </div>

          <div class="card" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:center">
            <div>
              <div style="font-size:1.4rem;font-weight:800;color:var(--brand-primary)">${myEvents}</div>
              <div style="font-size:0.78rem;color:var(--text-muted)">Katıldığın Etkinlik</div>
            </div>
            <div style="border-left:1px solid var(--border)">
              <div style="font-size:1.4rem;font-weight:800;color:var(--success)">${myDoneTasks}</div>
              <div style="font-size:0.78rem;color:var(--text-muted)">Tamamlanan Görev</div>
            </div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-bottom:8px">
              <h3 style="font-size:0.95rem;font-weight:800">Rollerim & Rol İsteği</h3>
              <button type="button" id="btn-profile-req-role" class="btn btn-primary btn-sm">+ Rol İste</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
              ${userRoles.map((r) => `<span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>`).join('')}
            </div>
            ${
              myRoleReqs.length
                ? `<div style="border-top:1px solid var(--border);padding-top:8px">
                    ${myRoleReqs
                      .slice(0, 4)
                      .map((rq) => {
                        const rr = getRoleById(rq.roleId);
                        const stMap = {
                          pending: ['badge-amber', 'Bekliyor'],
                          approved: ['badge-green', 'Onaylandı'],
                          rejected: ['badge-red', 'Reddedildi']
                        };
                        const [sc, st] = stMap[rq.status] || stMap.pending;
                        return `<div class="audit-item"><span>${escapeHtml(rr.name)}</span><span class="badge ${sc}">${st}</span></div>`;
                      })
                      .join('')}
                  </div>`
                : `<div style="font-size:0.78rem;color:var(--text-muted)">Yeni bir kulüp rolü için istek gönderdiğinizde Admin / Başkan onayına düşer.</div>`
            }
          </div>

          <div class="card">
            <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:6px">Güvenlik & Uygulama Ayarları</h3>
            <div class="settings-list">
              <div class="settings-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem">Karanlık Tema (Dark Mode)</div>
                  <div style="font-size:0.76rem;color:var(--text-muted)">Göz yormayan modern gece görünümü</div>
                </div>
                <button type="button" id="profile-theme-switch" class="switch ${state.theme === 'dark' ? 'on' : ''}" aria-label="Karanlık Tema"></button>
              </div>
              <div class="settings-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem">Şifre Değiştir (E-posta Doğrulamalı)</div>
                  <div style="font-size:0.76rem;color:var(--text-muted)">${escapeHtml(maskEmail(u.email))} adresine kod gönderilir</div>
                </div>
                <button type="button" id="btn-change-pass-otp" class="btn btn-secondary btn-sm">Değiştir</button>
              </div>
              <div class="settings-row">
                <div>
                  <div style="font-weight:600;font-size:0.88rem;color:var(--danger)">Oturumu Kapat</div>
                  <div style="font-size:0.76rem;color:var(--text-muted)">Farklı bir hesapla giriş yap</div>
                </div>
                <button type="button" id="btn-profile-logout" class="btn btn-danger btn-sm">Çıkış Yap</button>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
            <h3 style="font-size:1rem;font-weight:800">Hesap Bilgilerim</h3>
            <span class="badge badge-green">✓ E-posta Doğrulandı</span>
          </div>
          <form id="profile-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Öğrenci Numarası</label>
                <input class="form-input" type="text" value="${escapeHtml(u.studentNo)}" disabled style="opacity:0.7" />
              </div>
              <div class="form-group">
                <label class="form-label">E-posta</label>
                <input class="form-input" type="email" value="${escapeHtml(u.email)}" disabled style="opacity:0.7" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-name">Ad Soyad</label>
              <input id="prof-name" class="form-input" type="text" value="${escapeHtml(u.name)}" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="prof-dept">Bölüm</label>
                <input id="prof-dept" class="form-input" type="text" value="${escapeHtml(u.department)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-team">Birim</label>
                <select id="prof-team" class="form-select">
                  ${['Üye', 'Yönetim Kurulu', 'Proje & Ar-Ge', 'Organizasyon', 'İletişim & Medya', 'Sponsorluk & Dış İlişkiler']
                    .map((t) => `<option value="${t}" ${(u.team || 'Üye') === t ? 'selected' : ''}>${t}</option>`)
                    .join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-phone">Telefon</label>
              <input id="prof-phone" class="form-input" type="tel" value="${escapeHtml(u.phone || '')}" placeholder="05XX XXX XX XX" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-bio">Hakkımda</label>
              <textarea id="prof-bio" class="form-textarea">${escapeHtml(u.bio || '')}</textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-full">Bilgileri Güncelle</button>
          </form>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // MODALLAR (ROL OLUŞTURMA, ROL ATAMA, ŞİFRE DEĞİŞTİRME OTP, GÖREV, ETKİNLİK)
  // ========================================================================
  function openRoleModal(existingRole) {
    const isEdit = !!existingRole;
    const role = existingRole || { name: '', color: 'blue', permissions: [] };
    const isSuper = isFullAccessRole(role);
    const colors = [
      ['blue', 'Kobalt Mavi'],
      ['purple', 'Siyah / Mavi (Yönetici)'],
      ['green', 'Yeşil'],
      ['amber', 'Altın / Sarı'],
      ['red', 'Kırmızı'],
      ['gray', 'Gri']
    ];
    const editablePerms = window.PikData.PERMISSION_DEFS.filter((p) => !p.superOnly);

    openModal(
      isEdit ? 'Rolü Düzenle' : 'Yeni Özel Rol Oluştur',
      `
      <form id="modal-role-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Rol Adı *</label>
            <input name="name" class="form-input" placeholder="Örn: Teknofest Kaptanı" value="${escapeHtml(role.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Rozet Rengi</label>
            <select name="color" class="form-select">
              ${colors.map(([val, lbl]) => `<option value="${val}" ${role.color === val ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
        </div>
        ${
          isSuper
            ? `<div class="alert-box alert-info"><strong>Tam Yetkili Sistem Rolü:</strong> Admin ve Başkan rolleri her zaman tüm yetkilere sahiptir.</div>`
            : `<div class="form-group">
                <label class="form-label">Bu Rolün Yetkileri</label>
                <div class="perm-grid">
                  ${editablePerms
                    .map(
                      (p) => `
                    <label class="perm-item">
                      <input type="checkbox" name="perms" value="${p.id}" ${role.permissions.includes(p.id) ? 'checked' : ''} />
                      <span>${escapeHtml(p.label)}</span>
                    </label>
                  `
                    )
                    .join('')}
                </div>
                <div class="form-hint">Not: Üye ve Rol Yönetimi (Tam Yetki) yalnızca Admin ve Başkan rollerine özeldir.</div>
              </div>`
        }
        <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Rolü Güncelle' : 'Rolü Oluştur'}</button>
      </form>
      `
    );

    document.getElementById('modal-role-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = fd.get('name').toString().trim();
      const color = fd.get('color').toString();
      const permissions = isSuper
        ? ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles']
        : fd.getAll('perms').map((x) => x.toString()).filter((p) => p !== 'manage_members' && p !== 'manage_roles');
      if (!name) return;

      if (isEdit) {
        role.name = name;
        role.color = color;
        role.permissions = permissions;
        logAudit('Rol Düzenlendi', `"${name}" rolü güncellendi.`);
        showToast(`"${name}" rolü güncellendi.`);
      } else {
        state.roles.push({
          id: 'role-' + Date.now(),
          name,
          color,
          system: false,
          permissions
        });
        logAudit('Rol Oluşturuldu', `"${name}" özel rolü eklendi.`);
        showToast(`"${name}" rolü oluşturuldu!`);
      }
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
    });
  }

  function openAssignRoleModal(member) {
    const currentIds = getUserRoles(member).map((r) => r.id);
    openModal(
      'Üyeye Roller Ata (Çoklu Seçim)',
      `
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px">
        <strong>${escapeHtml(member.name)}</strong> (${escapeHtml(member.studentNo)}) için birden fazla rol seçebilirsiniz:
      </p>
      <form id="modal-assign-role-form">
        <div class="form-group">
          <div class="perm-grid">
            ${state.roles
              .map(
                (r) => `
              <label class="perm-item">
                <input type="checkbox" name="roleIds" value="${r.id}" ${currentIds.includes(r.id) ? 'checked' : ''} />
                <span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>
              </label>
            `
              )
              .join('')}
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Rolleri Kaydet</button>
      </form>
      `
    );

    document.getElementById('modal-assign-role-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const selected = fd.getAll('roleIds').map((x) => x.toString());
      member.roleIds = selected.length ? selected : ['role-member'];
      const names = formatUserRoleNames(member);
      logAudit('Rol Atandı', `${member.name} → ${names}`);
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast(`${member.name} rolleri güncellendi: ${names}`);
    });
  }

  function openRoleRequestModal() {
    const u = currentUser();
    const myRoleIds = getUserRoles(u).map((r) => r.id);
    const available = state.roles.filter((r) => r.id !== 'role-admin' && !myRoleIds.includes(r.id));

    if (!available.length) {
      showToast('İsteyebileceğiniz yeni bir rol bulunmuyor.');
      return;
    }

    openModal(
      'Rol İsteği Gönder',
      `
      <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:12px">
        Talep ettiğiniz rol Admin veya Başkan tarafından onaylandığında hesabınıza eklenir.
      </p>
      <form id="modal-rolereq-form">
        <div class="form-group">
          <label class="form-label">İstenen Rol</label>
          <select name="roleId" class="form-select">
            ${available.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Kısa Açıklama (İsteğe Bağlı)</label>
          <textarea name="note" class="form-textarea" placeholder="Örn: Proje geliştirme ve etkinlik ekibinde yer almak istiyorum."></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">İsteği Admin Onayına Gönder</button>
      </form>
      `
    );

    document.getElementById('modal-rolereq-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const roleId = fd.get('roleId').toString();
      const note = fd.get('note').toString().trim();
      const exists = (state.roleRequests || []).some(
        (rq) => rq.userId === u.id && rq.roleId === roleId && rq.status === 'pending'
      );
      if (exists) {
        showToast('Bu rol için zaten bekleyen bir isteğiniz var.');
        return;
      }

      state.roleRequests = state.roleRequests || [];
      state.roleRequests.unshift({
        id: 'rq-' + Date.now(),
        userId: u.id,
        roleId,
        note,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      const rName = getRoleById(roleId).name;
      state.notifications.unshift({
        id: 'n-' + Date.now(),
        text: `${u.name}, "${rName}" rolü için istek gönderdi.`,
        time: 'Az önce',
        read: false
      });
      logAudit('Rol İsteği', `${u.name} → "${rName}" rolünü talep etti.`);
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast(`"${rName}" rol isteğiniz gönderildi!`);
    });
  }

  function openChangePasswordOtpModal() {
    const u = currentUser();
    const code = generateOtp();
    u.changePassCode = code;
    u.changePassExpiry = Date.now() + 10 * 60 * 1000;
    persist();

    const mail = sendSimulatedEmail(u.email, 'MCBÜ PİK — Şifre Değiştirme Doğrulaması', code, 'şifre değişikliği');

    openModal(
      'E-posta Doğrulamalı Şifre Değiştir',
      `
      <div class="alert-box alert-info">${escapeHtml(maskEmail(u.email))} adresine 6 haneli doğrulama kodu gönderildi.</div>
      <div class="mail-sim-card">
        <div><strong>📬 Test E-posta Önizlemesi</strong> (${escapeHtml(mail.to)})</div>
        <span class="mail-sim-code">${code}</span>
      </div>
      <div id="cp-error" class="alert-box alert-error hidden"></div>
      <form id="modal-cp-form">
        <div class="form-group">
          <label class="form-label">E-postadaki 6 Haneli Kod</label>
          <input name="otp" class="form-input otp-input" maxlength="6" inputmode="numeric" placeholder="000000" required />
        </div>
        <div class="form-group">
          <label class="form-label">Mevcut Şifreniz</label>
          <div class="input-wrap">
            <input id="cp-current" name="currentPass" type="password" class="form-input" required />
            <button type="button" class="pass-toggle" data-toggle-pass="cp-current"></button>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Yeni Şifre (en az 6 karakter)</label>
            <div class="input-wrap">
              <input id="cp-new" name="newPass" type="password" class="form-input" required />
              <button type="button" class="pass-toggle" data-toggle-pass="cp-new"></button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Yeni Şifre Tekrar</label>
            <div class="input-wrap">
              <input id="cp-confirm" name="confirmPass" type="password" class="form-input" required />
              <button type="button" class="pass-toggle" data-toggle-pass="cp-confirm"></button>
            </div>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Doğrula ve Şifreyi Değiştir</button>
      </form>
      `
    );

    document.getElementById('modal-cp-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const otp = fd.get('otp').toString().trim();
      const cur = fd.get('currentPass').toString();
      const np = fd.get('newPass').toString();
      const cf = fd.get('confirmPass').toString();
      const err = document.getElementById('cp-error');

      function fail(msg) {
        err.textContent = msg;
        err.classList.remove('hidden');
      }

      if (otp !== u.changePassCode || Date.now() > (u.changePassExpiry || 0)) {
        return fail('Doğrulama kodu geçersiz veya süresi dolmuş.');
      }
      if (cur !== u.password) {
        return fail('Mevcut şifreniz hatalı.');
      }
      if (np.length < 6) {
        return fail('Yeni şifre en az 6 karakter olmalıdır.');
      }
      if (np !== cf) {
        return fail('Yeni şifreler eşleşmiyor.');
      }

      u.password = np;
      delete u.changePassCode;
      delete u.changePassExpiry;
      persist();
      closeModal();
      showToast('Şifreniz e-posta doğrulaması ile güncellendi! 🔒');
    });
  }

  function openNewTaskModal() {
    const userOptions = state.users
      .map((u) => `<option value="${u.id}" ${u.id === currentUser().id ? 'selected' : ''}>${escapeHtml(u.name)}${u.team ? ' (' + escapeHtml(u.team) + ')' : ''}</option>`)
      .join('');

    openModal(
      'Yeni Görev Oluştur',
      `
      <form id="modal-task-form">
        <div class="form-group">
          <label class="form-label">Görev Başlığı</label>
          <input name="title" class="form-input" placeholder="Örn: Zirve kayıt masasını hazırla" required />
        </div>
        <div class="form-group">
          <label class="form-label">Açıklama</label>
          <textarea name="description" class="form-textarea" placeholder="Görev detayları..."></textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Birim</label>
            <select name="team" class="form-select">
              <option value="Üye">Üye / Genel</option>
              <option>Proje & Ar-Ge</option>
              <option>Organizasyon</option>
              <option>İletişim & Medya</option>
              <option>Sponsorluk & Dış İlişkiler</option>
              <option>Yönetim Kurulu</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Öncelik</label>
            <select name="priority" class="form-select">
              <option value="high">Yüksek</option>
              <option value="medium" selected>Orta</option>
              <option value="low">Düşük</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Sorumlu Kişi</label>
            <select name="assigneeId" class="form-select">${userOptions}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Son Tarih</label>
            <input name="dueDate" type="date" class="form-input" value="2026-12-30" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Görevi Kaydet</button>
      </form>
      `
    );

    document.getElementById('modal-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.tasks.unshift({
        id: 't-' + Date.now(),
        title: fd.get('title').toString().trim(),
        description: fd.get('description').toString().trim(),
        team: fd.get('team').toString(),
        assigneeId: fd.get('assigneeId').toString(),
        priority: fd.get('priority').toString(),
        status: 'todo',
        dueDate: fd.get('dueDate').toString()
      });
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Yeni görev eklendi.');
    });
  }

  function openNewEventModal() {
    openModal(
      'Yeni Etkinlik Planla',
      `
      <form id="modal-event-form">
        <div class="form-group">
          <label class="form-label">Etkinlik Adı</label>
          <input name="title" class="form-input" placeholder="Örn: Kariyer Günleri 2027" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select name="category" class="form-select">
              <option>Seminer</option>
              <option>Atölye</option>
              <option>Teknik Gezi</option>
              <option>Toplantı</option>
              <option>Sosyal</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kontenjan</label>
            <input name="capacity" type="number" min="5" max="1000" value="60" class="form-input" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tarih</label>
            <input name="date" type="date" value="2027-01-10" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label">Saat</label>
            <input name="time" type="time" value="14:00" class="form-input" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Konum</label>
          <input name="location" class="form-input" placeholder="Örn: Muradiye Kampüsü Konferans Salonu" required />
        </div>
        <div class="form-group">
          <label class="form-label">Açıklama</label>
          <textarea name="description" class="form-textarea" placeholder="Etkinlik hakkında kısa bilgi..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Etkinliği Yayınla</button>
      </form>
      `
    );

    document.getElementById('modal-event-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.events.unshift({
        id: 'e-' + Date.now(),
        title: fd.get('title').toString().trim(),
        category: fd.get('category').toString(),
        date: fd.get('date').toString(),
        time: fd.get('time').toString(),
        location: fd.get('location').toString().trim(),
        capacity: Number(fd.get('capacity')) || 50,
        description: fd.get('description').toString().trim(),
        attendees: [currentUser().id],
        status: 'upcoming'
      });
      state.notifications.unshift({
        id: 'n-' + Date.now(),
        text: `Yeni etkinlik yayınlandı: ${fd.get('title')}`,
        time: 'Az önce',
        read: false
      });
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Etkinlik yayınlandı!');
    });
  }

  function openNewAnnouncementModal() {
    openModal(
      'Duyuru Yayınla',
      `
      <form id="modal-ann-form">
        <div class="form-group">
          <label class="form-label">Duyuru Başlığı</label>
          <input name="title" class="form-input" placeholder="Örn: Genel Kurul Toplantısı" required />
        </div>
        <div class="form-group">
          <label class="form-label">Önem Derecesi</label>
          <select name="priority" class="form-select">
            <option value="important">Önemli</option>
            <option value="event">Etkinlik</option>
            <option value="general" selected>Genel</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">İçerik</label>
          <textarea name="body" class="form-textarea" placeholder="Üyelere iletilecek duyuru metni..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Duyuruyu Paylaş</button>
      </form>
      `
    );

    document.getElementById('modal-ann-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.announcements.unshift({
        id: 'a-' + Date.now(),
        title: fd.get('title').toString().trim(),
        body: fd.get('body').toString().trim(),
        priority: fd.get('priority').toString(),
        authorId: currentUser().id,
        createdAt: new Date().toISOString(),
        likes: [currentUser().id]
      });
      persist();
      closeModal();
      renderCurrentView();
      showToast('Duyuru paylaşıldı.');
    });
  }

  function openAddMemberModal() {
    openModal(
      'Yeni Üye Ekle',
      `
      <form id="modal-member-form">
        <div class="form-group">
          <label class="form-label">Ad Soyad</label>
          <input name="name" class="form-input" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Öğrenci No</label>
            <input name="studentNo" class="form-input" inputmode="numeric" required />
          </div>
          <div class="form-group">
            <label class="form-label">Rol</label>
            <select name="roleId" class="form-select">
              ${state.roles.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Bölüm</label>
            <input name="department" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label">Birim</label>
            <select name="team" class="form-select">
              <option value="Üye" selected>Üye</option>
              <option>Proje & Ar-Ge</option>
              <option>Organizasyon</option>
              <option>İletişim & Medya</option>
              <option>Sponsorluk & Dış İlişkiler</option>
              <option>Yönetim Kurulu</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">E-posta</label>
          <input name="email" type="email" class="form-input" required />
        </div>
        <div class="form-group">
          <label class="form-label">Başlangıç Şifresi</label>
          <input name="password" type="text" class="form-input" value="pik2026" required />
        </div>
        <button type="submit" class="btn btn-primary btn-full">Üyeyi Kaydet</button>
      </form>
      `
    );

    document.getElementById('modal-member-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.users.push({
        id: 'u-' + Date.now(),
        name: fd.get('name').toString().trim(),
        studentNo: fd.get('studentNo').toString().trim(),
        roleIds: [fd.get('roleId').toString()],
        department: fd.get('department').toString().trim(),
        team: fd.get('team').toString(),
        email: fd.get('email').toString().trim().toLowerCase(),
        password: fd.get('password').toString(),
        status: 'active',
        emailVerified: true,
        phone: '',
        bio: 'MCBÜ PİK üyesi.',
        joinedAt: new Date().toISOString().slice(0, 10)
      });
      persist();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Yeni üye başarıyla eklendi.');
    });
  }

  function openNotificationsModal() {
    const itemsHtml = state.notifications
      .map(
        (n) => `
      <div class="settings-row">
        <div>
          <div style="font-size:0.86rem;font-weight:${n.read ? '500' : '700'}">${escapeHtml(n.text)}</div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px">${escapeHtml(n.time)}</div>
        </div>
        ${!n.read ? `<span class="badge badge-blue">Yeni</span>` : ''}
      </div>
    `
      )
      .join('');

    openModal(
      'Bildirimler',
      `
      <div class="settings-list">${itemsHtml || '<div class="empty-state">Bildirim yok.</div>'}</div>
      ${
        state.notifications.some((n) => !n.read)
          ? `<button type="button" id="mark-all-read" class="btn btn-secondary btn-full" style="margin-top:14px">Tümünü Okundu İşaretle</button>`
          : ''
      }
      `
    );

    const markBtn = document.getElementById('mark-all-read');
    if (markBtn) {
      markBtn.addEventListener('click', () => {
        state.notifications.forEach((n) => (n.read = true));
        persist();
        renderShellChrome();
        closeModal();
        showToast('Tüm bildirimler okundu.');
      });
    }
  }

  // ========================================================================
  // SAYFA OLAY DİNLEYİCİLERİ
  // ========================================================================
  function bindViewEvents() {
    const content = document.getElementById('app-content');

    // Site Admin Dashboard olayları
    const admNewRole = document.getElementById('adm-new-role');
    if (admNewRole) admNewRole.addEventListener('click', () => openRoleModal(null));
    const admNewAnn = document.getElementById('adm-new-ann');
    if (admNewAnn) admNewAnn.addEventListener('click', openNewAnnouncementModal);
    const admNewEvent = document.getElementById('adm-new-event');
    if (admNewEvent) admNewEvent.addEventListener('click', openNewEventModal);
    const admExportCsv = document.getElementById('adm-export-csv');
    if (admExportCsv) admExportCsv.addEventListener('click', exportMembersCsv);
    const admExportJson = document.getElementById('adm-export-json');
    if (admExportJson) admExportJson.addEventListener('click', exportBackupJson);
    const admGotoRoles = document.getElementById('adm-goto-roles');
    if (admGotoRoles) {
      admGotoRoles.addEventListener('click', () => {
        ui.activeTab = 'members';
        ui.memberSubTab = 'roles';
        renderShellChrome();
        renderCurrentView();
      });
    }
    const admToggleReg = document.getElementById('adm-toggle-reg');
    if (admToggleReg) {
      admToggleReg.addEventListener('click', () => {
        const s = getSettings();
        s.allowRegistration = !s.allowRegistration;
        logAudit('Site Ayarı', `Yeni üye kayıtları ${s.allowRegistration ? 'açıldı' : 'kapatıldı'}.`);
        persist();
        renderCurrentView();
        showToast(`Yeni kayıtlar ${s.allowRegistration ? 'açıldı' : 'kapatıldı'}.`);
      });
    }
    const admToggleApp = document.getElementById('adm-toggle-approval');
    if (admToggleApp) {
      admToggleApp.addEventListener('click', () => {
        const s = getSettings();
        s.requireApproval = !s.requireApproval;
        logAudit('Site Ayarı', `Üyelik onayı zorunluluğu ${s.requireApproval ? 'açıldı' : 'kapatıldı'}.`);
        persist();
        renderCurrentView();
        showToast(`Üyelik onayı ${s.requireApproval ? 'zorunlu yapıldı' : 'kaldırıldı'}.`);
      });
    }
    const admSettingsForm = document.getElementById('adm-settings-form');
    if (admSettingsForm) {
      admSettingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const s = getSettings();
        s.maintenanceBanner = document.getElementById('adm-banner-input').value.trim();
        logAudit('Site Ayarı', s.maintenanceBanner ? 'Üst duyuru bandı güncellendi.' : 'Üst duyuru bandı kaldırıldı.');
        persist();
        renderCurrentView();
        showToast('Site ayarları kaydedildi.');
      });
    }

    const qaTask = document.getElementById('qa-task');
    if (qaTask) qaTask.addEventListener('click', openNewTaskModal);

    const qaEvent = document.getElementById('qa-event');
    if (qaEvent) {
      qaEvent.addEventListener('click', () => {
        if (hasPerm('manage_events')) openNewEventModal();
        else {
          ui.activeTab = 'events';
          renderShellChrome();
          renderCurrentView();
        }
      });
    }

    const qaAnn = document.getElementById('qa-ann');
    if (qaAnn) {
      qaAnn.addEventListener('click', () => {
        if (hasPerm('manage_announcements')) openNewAnnouncementModal();
        else openNotificationsModal();
      });
    }

    const qaCard = document.getElementById('qa-card');
    if (qaCard) {
      qaCard.addEventListener('click', () => {
        if (hasPerm('manage_roles')) {
          ui.activeTab = 'members';
          ui.memberSubTab = 'roles';
          renderShellChrome();
          renderCurrentView();
        } else {
          openRoleRequestModal();
        }
      });
    }

    const btnReqRole = document.getElementById('btn-request-role');
    if (btnReqRole) btnReqRole.addEventListener('click', openRoleRequestModal);

    const btnProfReqRole = document.getElementById('btn-profile-req-role');
    if (btnProfReqRole) btnProfReqRole.addEventListener('click', openRoleRequestModal);

    // Rol isteği kabul / reddet
    content.querySelectorAll('[data-approve-rolereq]').forEach((el) => {
      el.addEventListener('click', () => {
        const rq = (state.roleRequests || []).find((x) => x.id === el.getAttribute('data-approve-rolereq'));
        if (!rq) return;
        const member = state.users.find((u) => u.id === rq.userId);
        if (member) {
          member.roleIds = Array.isArray(member.roleIds) ? member.roleIds : ['role-member'];
          if (!member.roleIds.includes(rq.roleId)) member.roleIds.push(rq.roleId);
        }
        rq.status = 'approved';
        const rName = getRoleById(rq.roleId).name;
        logAudit('Rol Onaylandı', `${member ? member.name : 'Üye'} → ${rName}`);
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast(`Rol isteği onaylandı: ${rName}`);
      });
    });

    content.querySelectorAll('[data-reject-rolereq]').forEach((el) => {
      el.addEventListener('click', () => {
        const rq = (state.roleRequests || []).find((x) => x.id === el.getAttribute('data-reject-rolereq'));
        if (!rq) return;
        rq.status = 'rejected';
        logAudit('Rol Reddedildi', `${getRoleById(rq.roleId).name} rol isteği reddedildi.`);
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast('Rol isteği reddedildi.');
      });
    });

    const btnNewAnn = document.getElementById('btn-new-ann');
    if (btnNewAnn) btnNewAnn.addEventListener('click', openNewAnnouncementModal);

    const btnCreateEvent = document.getElementById('btn-create-event');
    if (btnCreateEvent) btnCreateEvent.addEventListener('click', openNewEventModal);

    const btnCreateTask = document.getElementById('btn-create-task');
    if (btnCreateTask) btnCreateTask.addEventListener('click', openNewTaskModal);

    const btnAddMember = document.getElementById('btn-add-member');
    if (btnAddMember) btnAddMember.addEventListener('click', openAddMemberModal);

    const btnCreateRole = document.getElementById('btn-create-role');
    if (btnCreateRole) btnCreateRole.addEventListener('click', () => openRoleModal(null));

    content.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.activeTab = el.getAttribute('data-jump');
        renderShellChrome();
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-like-ann]').forEach((el) => {
      el.addEventListener('click', () => {
        const ann = state.announcements.find((a) => a.id === el.getAttribute('data-like-ann'));
        if (!ann) return;
        const uid = currentUser().id;
        const idx = ann.likes.indexOf(uid);
        if (idx >= 0) ann.likes.splice(idx, 1);
        else ann.likes.push(uid);
        persist();
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-del-ann]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!confirm('Bu duyuruyu silmek istediğinize emin misiniz?')) return;
        state.announcements = state.announcements.filter((a) => a.id !== el.getAttribute('data-del-ann'));
        persist();
        renderCurrentView();
        showToast('Duyuru silindi.');
      });
    });

    content.querySelectorAll('[data-efilter]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.eventFilter = el.getAttribute('data-efilter');
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-rsvp]').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = state.events.find((e) => e.id === el.getAttribute('data-rsvp'));
        if (!ev) return;
        const uid = currentUser().id;
        const idx = ev.attendees.indexOf(uid);
        if (idx >= 0) {
          ev.attendees.splice(idx, 1);
          showToast('Etkinlik kaydınız iptal edildi.');
        } else {
          if (ev.attendees.length >= ev.capacity) return showToast('Kontenjan dolu.');
          ev.attendees.push(uid);
          showToast('Etkinliğe kaydınız alındı! 🎉');
        }
        persist();
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-del-event]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!confirm('Bu etkinliği silmek istediğinize emin misiniz?')) return;
        state.events = state.events.filter((e) => e.id !== el.getAttribute('data-del-event'));
        persist();
        renderCurrentView();
        showToast('Etkinlik silindi.');
      });
    });

    content.querySelectorAll('[data-tfilter]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.taskFilter = el.getAttribute('data-tfilter');
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-toggle-task]').forEach((el) => {
      el.addEventListener('click', () => {
        const t = state.tasks.find((item) => item.id === el.getAttribute('data-toggle-task'));
        if (!t) return;
        t.status = t.status === 'done' ? 'todo' : 'done';
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast(t.status === 'done' ? 'Görev tamamlandı!' : 'Görev tekrar açıldı.');
      });
    });

    content.querySelectorAll('[data-del-task]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!confirm('Bu görevi silmek istediğinize emin misiniz?')) return;
        state.tasks = state.tasks.filter((t) => t.id !== el.getAttribute('data-del-task'));
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast('Görev silindi.');
      });
    });

    // Üyeler & Roller alt sekmeleri
    content.querySelectorAll('[data-msub]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.memberSubTab = el.getAttribute('data-msub');
        renderCurrentView();
      });
    });

    const searchInput = document.getElementById('member-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        ui.memberQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderCurrentView();
        const nextInput = document.getElementById('member-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    content.querySelectorAll('[data-mteam]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.memberTeamFilter = el.getAttribute('data-mteam');
        renderCurrentView();
      });
    });

    content.querySelectorAll('[data-approve-member]').forEach((el) => {
      el.addEventListener('click', () => {
        const m = state.users.find((u) => u.id === el.getAttribute('data-approve-member'));
        if (!m) return;
        m.status = 'active';
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast(`${m.name} üyeliği onaylandı.`);
      });
    });

    content.querySelectorAll('[data-assign-role]').forEach((el) => {
      el.addEventListener('click', () => {
        const m = state.users.find((u) => u.id === el.getAttribute('data-assign-role'));
        if (m) openAssignRoleModal(m);
      });
    });

    content.querySelectorAll('[data-remove-member]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!confirm('Bu üyeyi kulüp listesinden çıkarmak istediğinize emin misiniz?')) return;
        state.users = state.users.filter((u) => u.id !== el.getAttribute('data-remove-member'));
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast('Üye listeden çıkarıldı.');
      });
    });

    content.querySelectorAll('[data-edit-role]').forEach((el) => {
      el.addEventListener('click', () => {
        const r = state.roles.find((item) => item.id === el.getAttribute('data-edit-role'));
        if (r) openRoleModal(r);
      });
    });

    content.querySelectorAll('[data-del-role]').forEach((el) => {
      el.addEventListener('click', () => {
        const rid = el.getAttribute('data-del-role');
        if (!confirm('Bu rolü silmek istediğinize emin misiniz? Bu roldeki üyeler "Üye" rolüne aktarılacaktır.')) return;
        state.users.forEach((u) => {
          u.roleIds = (Array.isArray(u.roleIds) ? u.roleIds : ['role-member']).filter((id) => id !== rid);
          if (!u.roleIds.length) u.roleIds = ['role-member'];
        });
        state.roles = state.roles.filter((r) => r.id !== rid);
        persist();
        renderCurrentView();
        showToast('Rol silindi.');
      });
    });

    // Profil olayları
    const profForm = document.getElementById('profile-form');
    if (profForm) {
      profForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const u = currentUser();
        u.name = document.getElementById('prof-name').value.trim() || u.name;
        u.department = document.getElementById('prof-dept').value.trim() || u.department;
        u.team = document.getElementById('prof-team').value;
        u.phone = document.getElementById('prof-phone').value.trim();
        u.bio = document.getElementById('prof-bio').value.trim();
        persist();
        renderShellChrome();
        renderCurrentView();
        showToast('Profil bilgileriniz güncellendi.');
      });
    }

    const themeSwitch = document.getElementById('profile-theme-switch');
    if (themeSwitch) themeSwitch.addEventListener('click', toggleTheme);

    const cpBtn = document.getElementById('btn-change-pass-otp');
    if (cpBtn) cpBtn.addEventListener('click', openChangePasswordOtpModal);

    const profLogout = document.getElementById('btn-profile-logout');
    if (profLogout) profLogout.addEventListener('click', logout);
  }

  function renderCurrentView() {
    const content = document.getElementById('app-content');
    if (ui.activeTab === 'admin') content.innerHTML = renderAdminDashboard();
    else if (ui.activeTab === 'dashboard') content.innerHTML = renderDashboard();
    else if (ui.activeTab === 'events') content.innerHTML = renderEvents();
    else if (ui.activeTab === 'tasks') content.innerHTML = renderTasks();
    else if (ui.activeTab === 'members') content.innerHTML = renderMembers();
    else if (ui.activeTab === 'profile') content.innerHTML = renderProfile();

    bindViewEvents();
  }

  function renderApp() {
    applyTheme();
    updateMailboxButtons();
    const authScreen = document.getElementById('auth-screen');
    const appShell = document.getElementById('app-shell');

    if (!currentUser()) {
      authScreen.classList.remove('hidden');
      appShell.classList.add('hidden');
      return;
    }

    authScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
    renderShellChrome();
    renderCurrentView();
  }

  // ========================================================================
  // BAŞLATMA
  // ========================================================================
  function init() {
    setupAuthEvents();
    setupPasswordToggles(document);

    document.getElementById('btn-theme').addEventListener('click', toggleTheme);
    document.getElementById('auth-theme-btn').addEventListener('click', toggleTheme);
    document.getElementById('btn-mailbox').addEventListener('click', openMailboxModal);
    document.getElementById('auth-mailbox-btn').addEventListener('click', openMailboxModal);
    document.getElementById('btn-notifs').addEventListener('click', openNotificationsModal);
    document.getElementById('btn-profile-shortcut').addEventListener('click', () => {
      ui.activeTab = 'profile';
      renderShellChrome();
      renderCurrentView();
    });

    document.getElementById('fab-btn').addEventListener('click', () => {
      if (ui.activeTab === 'events' && hasPerm('manage_events')) openNewEventModal();
      else if (ui.activeTab === 'members' && ui.memberSubTab === 'roles' && hasPerm('manage_roles')) openRoleModal(null);
      else if (ui.activeTab === 'members' && hasPerm('manage_members')) openAddMemberModal();
      else openNewTaskModal();
    });

    renderApp();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
