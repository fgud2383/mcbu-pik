/* ==========================================================================
   MCBÜ PİK — Proje ve İnovasyon Kulübü Veri Modeli (v5)
   Çoklu Rol (roleIds), Rol İstekleri (roleRequests) ve Sabit Admin Hesabı
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = 'mcbu_pik_portal_v5';

  const PERMISSION_DEFS = [
    { id: 'manage_events', label: 'Etkinlik oluşturma ve silme' },
    { id: 'manage_announcements', label: 'Duyuru yayınlama ve silme' },
    { id: 'manage_tasks', label: 'Tüm görevleri yönetme ve silme' },
    { id: 'manage_members', label: 'Üye onaylama, ekleme ve çıkarma (Yalnızca Admin & Başkan)', superOnly: true },
    { id: 'manage_roles', label: 'Özel rol oluşturma, düzenleme ve atama (Yalnızca Admin & Başkan)', superOnly: true }
  ];

  const DEFAULT_DATA = {
    currentUserId: null,
    theme: 'dark',
    settings: {
      clubName: 'MCBÜ PİK',
      clubSubtitle: 'Proje ve İnovasyon Kulübü • 2021',
      allowRegistration: true,
      requireApproval: false,
      maintenanceBanner: ''
    },
    auditLogs: [],
    roleRequests: [],
    roles: [
      {
        id: 'role-admin',
        name: 'Admin',
        color: 'purple',
        system: true,
        fullAccess: true,
        permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles']
      },
      {
        id: 'role-baskan',
        name: 'Başkan',
        color: 'blue',
        system: true,
        fullAccess: true,
        permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles']
      },
      {
        id: 'role-coord',
        name: 'Koordinatör',
        color: 'amber',
        system: false,
        fullAccess: false,
        permissions: ['manage_events', 'manage_announcements', 'manage_tasks']
      },
      {
        id: 'role-member',
        name: 'Üye',
        color: 'gray',
        system: true,
        fullAccess: false,
        permissions: []
      }
    ],
    users: [
      {
        id: 'u-admin',
        name: 'MCBÜ PİK Admin',
        email: 'admin@mcbupik.org',
        password: 'PikAdmin2026!',
        studentNo: '000000000',
        department: 'Proje ve İnovasyon Kulübü',
        team: 'Yönetim Kurulu',
        roleIds: ['role-admin'],
        status: 'active',
        emailVerified: true,
        phone: '',
        bio: 'MCBÜ PİK Site Yöneticisi',
        joinedAt: '2026-12-22'
      }
    ],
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
      const merged = Object.assign(clone(DEFAULT_DATA), parsed);
      // Migrate any legacy single roleId to roleIds array
      merged.users = (merged.users || []).map((u) => {
        if (!Array.isArray(u.roleIds) || u.roleIds.length === 0) {
          u.roleIds = [u.roleId || 'role-member'];
        }
        return u;
      });
      merged.roleRequests = Array.isArray(merged.roleRequests) ? merged.roleRequests : [];
      return merged;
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
