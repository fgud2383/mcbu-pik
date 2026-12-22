/* ==========================================================================
   MCBÜ PİK — Veri Modeli (v3: Temiz Başlangıç, Özel Roller & İsteğe Bağlı Birim)
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = 'mcbu_pik_portal_v3';

  const PERMISSION_DEFS = [
    { id: 'manage_events', label: 'Etkinlik oluşturma ve silme' },
    { id: 'manage_announcements', label: 'Duyuru yayınlama ve silme' },
    { id: 'manage_tasks', label: 'Tüm görevleri yönetme ve silme' },
    { id: 'manage_members', label: 'Üye onaylama, ekleme ve çıkarma' },
    { id: 'manage_roles', label: 'Özel rol oluşturma, düzenleme ve atama' }
  ];

  const DEFAULT_DATA = {
    currentUserId: null,
    theme: 'dark',
    settings: {
      clubName: 'MCBÜ PİK',
      clubSubtitle: 'Manisa Celal Bayar Üniversitesi • Yönetim Portalı',
      allowRegistration: true,
      requireApproval: false,
      maintenanceBanner: ''
    },
    auditLogs: [],
    roles: [
      {
        id: 'role-admin',
        name: 'Yönetim Kurulu Başkanı',
        color: 'purple',
        system: true,
        permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles']
      },
      {
        id: 'role-coord',
        name: 'Koordinatör',
        color: 'blue',
        system: false,
        permissions: ['manage_events', 'manage_announcements', 'manage_tasks']
      },
      {
        id: 'role-member',
        name: 'Üye',
        color: 'gray',
        system: true,
        permissions: []
      }
    ],
    users: [],
    mailbox: [],
    announcements: [],
    events: [],
    tasks: [],
    notifications: []
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return Object.assign(clone(DEFAULT_DATA), parsed);
    } catch (e) {
      return clone(DEFAULT_DATA);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage kayıt hatası:', e);
    }
  }

  function resetState() {
    const fresh = clone(DEFAULT_DATA);
    saveState(fresh);
    return fresh;
  }

  global.PikData = {
    STORAGE_KEY,
    PERMISSION_DEFS,
    DEFAULT_DATA,
    loadState,
    saveState,
    resetState
  };
})(window);
