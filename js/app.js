/* ==========================================================================
   MCBÜ PİK — Proje ve İnovasyon Kulübü Yönetim Portalı (v6: Supabase Bulut)
   Gerçek E-posta Doğrulama, Şifre Sıfırlama, Çoklu Rol, Rol İstekleri & Admin
   ========================================================================== */

(function () {
  const sb = window.PikSupabase && window.PikSupabase.client;
  const REDIRECT_URL = (window.PikSupabase && window.PikSupabase.redirectUrl) || window.location.origin + window.location.pathname;

  const CLUB_TEAMS = (window.PikData && window.PikData.CLUB_TEAMS) || ['Üye', 'Yetkili', 'A2 Stardust', 'Vorion'];
  const PROJECT_TEAMS = (window.PikData && window.PikData.PROJECT_TEAMS) || [
    { id: 'a2-stardust', name: 'A2 Stardust', badgeColor: 'purple', icon: '🚀', tagline: 'Ar-Ge, İnovasyon & Yarışma Proje Takımı', description: 'MCBÜ PİK bünyesinde disiplinlerarası mühendislik, teknoloji yarışmaları ve yenilikçi sistemler geliştiren A2 Stardust proje takımı.' },
    { id: 'vorion', name: 'Vorion', badgeColor: 'blue', icon: '⚡', tagline: 'Mühendislik, Teknoloji & Prototip Takımı', description: 'MCBÜ PİK bünyesinde yazılım, donanım ve ileri mühendislik projeleri üreten Vorion proje takımı.' }
  ];
  const DEFAULT_ROLES = (window.PikData && window.PikData.DEFAULT_DATA && window.PikData.DEFAULT_DATA.roles) || [
    { id: 'role-admin', name: 'Admin', color: 'purple', system: true, fullAccess: true, permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles'] },
    { id: 'role-baskan', name: 'Başkan', color: 'blue', system: true, fullAccess: true, permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles'] },
    { id: 'role-baskan-yardimcisi', name: 'Başkan Yardımcısı', color: 'purple', system: true, fullAccess: true, permissions: ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles'] },
    { id: 'role-coord', name: 'Koordinatör', color: 'amber', system: false, fullAccess: false, permissions: ['manage_events', 'manage_announcements', 'manage_tasks'] },
    { id: 'role-takim-kaptani', name: 'Takım Kaptanı', color: 'amber', system: false, fullAccess: false, permissions: ['manage_tasks', 'manage_announcements'] },
    { id: 'role-takim-yardimcisi', name: 'Takım Kaptan Yardımcısı', color: 'blue', system: false, fullAccess: false, permissions: ['manage_tasks'] },
    { id: 'role-a2-stardust-kaptan', name: 'A2 Stardust Kaptanı', color: 'purple', system: false, fullAccess: false, permissions: ['manage_tasks', 'manage_announcements'] },
    { id: 'role-vorion-kaptan', name: 'Vorion Kaptanı', color: 'green', system: false, fullAccess: false, permissions: ['manage_tasks', 'manage_announcements'] },
    { id: 'role-takim-uyesi', name: 'Takım Üyesi', color: 'green', system: false, fullAccess: false, permissions: [] },
    { id: 'role-member', name: 'Üye', color: 'gray', system: true, fullAccess: false, permissions: [] }
  ];

  let defaultRolesSeeded = false;

  let state = {
    currentUserId: null,
    theme: localStorage.getItem('mcbu_pik_theme') || 'dark',
    settings: {
      clubName: 'MCBÜ PİK',
      clubSubtitle: 'Proje ve İnovasyon Kulübü • 2021',
      allowRegistration: true,
      requireApproval: false,
      maintenanceBanner: ''
    },
    roles: DEFAULT_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
    users: [],
    roleRequests: [],
    announcements: [],
    events: [],
    tasks: [],
    messages: [],
    auditLogs: [],
    notifications: [],
    clubTeams: PROJECT_TEAMS.map((t) => ({ ...t })),
    teamApplications: [],
    workshop: {},
    v3: {},
    v4: {
      teamGallery: [],
      sponsorshipOffers: [],
      knowledgeProgress: [],
      filamentSpools: [],
      pushSubscriptions: []
    }
  };

  const ui = {
    activeTab: 'dashboard',
    eventFilter: 'all',
    eventViewMode: 'list',
    taskFilter: 'all',
    taskTeamFilter: 'all',
    memberSubTab: 'list',
    memberTeamFilter: 'all',
    memberAttendanceFilter: 'all',
    memberQuery: '',
    chatPeerId: null, // null = Genel Kulüp Sohbeti, uuid = Birebir DM
    pendingVerifyEmail: '',
    pendingApplyTeamSlug: '',
    pendingVerifyCertCode: '',
    isRecoveryMode: false
  };

  let realtimeChannel = null;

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
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    rocket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
    wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  };

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Ana Sayfa', i18nKey: 'nav_dashboard', icon: ICONS.home },
    { id: 'feed', label: 'Akış', i18nKey: 'nav_feed', icon: ICONS.camera },
    { id: 'teams', label: 'Takımlar', i18nKey: 'nav_teams', icon: ICONS.rocket },
    { id: 'events', label: 'Etkinlikler', i18nKey: 'nav_events', icon: ICONS.calendar },
    { id: 'tasks', label: 'Görevler', i18nKey: 'nav_tasks', icon: ICONS.tasks },
    { id: 'hub', label: 'Kütüphane & Ağ', i18nKey: 'nav_hub', icon: ICONS.book },
    { id: 'messages', label: 'Mesajlar', i18nKey: 'nav_messages', icon: ICONS.chat },
    { id: 'members', label: 'Üyeler', i18nKey: 'nav_members', icon: ICONS.users },
    { id: 'profile', label: 'Profil', i18nKey: 'nav_profile', icon: ICONS.profile }
  ];

  // ========================================================================
  // SUPABASE BULUT SENKRONİZASYONU
  // ========================================================================
  async function syncFromCloud() {
    if (!sb || !state.currentUserId) return;

    try {
      const [
        rolesRes, profilesRes, reqsRes, annRes, evRes, taskRes, setRes, logRes, metaLogsRes,
        groupsRes, postsRes, boardsRes, msgRes, waiversRes, clubTeamsRes, teamAppsRes
      ] = await Promise.all([
        sb.from('roles').select('*').order('created_at', { ascending: true }),
        sb.from('profiles').select('*').order('created_at', { ascending: false }),
        sb.from('role_requests').select('*').order('created_at', { ascending: false }),
        sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(50),
        sb.from('events').select('*').order('event_date', { ascending: true }).limit(50),
        sb.from('tasks').select('*').order('created_at', { ascending: false }).limit(100),
        sb.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        sb.from('audit_logs').select('*').not('action', 'in', '("Gezi QR İmza","Gezi Dönüş Yoklama","Etkinlik Fotoğrafı","Etkinlik Anketi")').order('created_at', { ascending: false }).limit(30),
        sb.from('audit_logs').select('*').in('action', ['Gezi QR İmza', 'Gezi Dönüş Yoklama', 'Etkinlik Fotoğrafı', 'Etkinlik Anketi']).order('created_at', { ascending: false }).limit(500),
        sb.from('chat_groups').select('*').order('created_at', { ascending: false }),
        sb.from('posts').select('*').order('created_at', { ascending: false }).limit(80),
        sb.from('project_boards').select('*').order('created_at', { ascending: false }).limit(60),
        sb.from('messages').select('*').order('created_at', { ascending: true }).limit(200),
        sb.from('event_waivers').select('*').order('signed_at', { ascending: false }).limit(500),
        sb.from('club_teams').select('*').order('created_at', { ascending: true }),
        sb.from('team_applications').select('*').order('created_at', { ascending: false }).limit(200)
      ]);

      if (rolesRes.data && rolesRes.data.length) {
        state.roles = rolesRes.data.map((r) => ({
          id: r.id,
          name: r.name,
          color: r.color,
          system: r.is_system,
          fullAccess: r.full_access,
          permissions: r.permissions || []
        }));
      }

      // Yeni varsayılan roller (Başkan Yardımcısı, Takım Kaptanı vb.) eksikse ekle
      const existingIds = new Set(state.roles.map((r) => r.id));
      const existingNames = new Set(state.roles.map((r) => (r.name || '').toLocaleLowerCase('tr-TR')));
      const missingDefaults = DEFAULT_ROLES.filter(
        (dr) => !existingIds.has(dr.id) && !existingNames.has((dr.name || '').toLocaleLowerCase('tr-TR'))
      );
      if (missingDefaults.length) {
        state.roles = [...state.roles, ...missingDefaults.map((r) => ({ ...r, permissions: [...r.permissions] }))];
      }

      if (profilesRes.data) {
        state.users = profilesRes.data.map((p) => ({
          id: p.id,
          studentNo: p.student_no,
          name: p.name,
          email: p.email,
          department: p.department,
          grade: p.grade || '',
          team: p.team || 'Üye',
          memberTeams: Array.isArray(p.member_teams) ? p.member_teams : [],
          roleIds: Array.isArray(p.role_ids) && p.role_ids.length ? p.role_ids : ['role-member'],
          status: p.status || 'active',
          emailVerified: p.email_verified !== false,
          avatarUrl: p.avatar_url || '',
          phone: p.phone || '',
          bio: p.bio || '',
          coverTheme: p.cover_theme || 'cobalt',
          instagramHandle: p.instagram_handle || '',
          linkedinUrl: p.linkedin_url || '',
          githubUrl: p.github_url || '',
          skills: p.skills || '',
          joinedAt: p.joined_at || '',
          notificationPrefs: p.notification_prefs || null,
          isAlumni: !!p.is_alumni,
          graduationYear: p.graduation_year || null,
          company: p.company || '',
          jobTitle: p.job_title || '',
          kvkkAcceptedAt: p.kvkk_accepted_at || ''
        }));
      }

      if (missingDefaults.length && !defaultRolesSeeded && isSiteAdmin()) {
        defaultRolesSeeded = true;
        sb.from('roles').upsert(
          missingDefaults.map((r) => ({
            id: r.id,
            name: r.name,
            color: r.color,
            is_system: !!r.system,
            full_access: !!r.fullAccess,
            permissions: r.permissions || []
          })),
          { onConflict: 'id', ignoreDuplicates: true }
        ).then(() => {}).catch(() => {});
      }

      if (reqsRes.data) {
        state.roleRequests = reqsRes.data.map((rq) => ({
          id: rq.id,
          userId: rq.user_id,
          roleId: rq.role_id,
          note: rq.note || '',
          status: rq.status,
          createdAt: rq.created_at
        }));
      }

      if (annRes.data) {
        state.announcements = annRes.data.map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          priority: a.priority,
          authorId: a.author_id,
          likes: a.likes || [],
          createdAt: a.created_at
        }));
      }

      if (evRes.data) {
        state.events = evRes.data.map((e) => ({
          id: e.id,
          title: e.title,
          category: e.category,
          date: e.event_date,
          time: e.event_time,
          location: e.location,
          capacity: e.capacity,
          description: e.description,
          attendees: e.attendees || [],
          waitlistCapacity: Number(e.waitlist_capacity) || 0,
          status: e.status
        }));
      }

      if (taskRes.data) {
        state.tasks = taskRes.data.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          team: t.team || 'Üye',
          assigneeId: t.assignee_id,
          priority: t.priority,
          status: t.status,
          dueDate: t.due_date || ''
        }));
      }

      if (setRes.data) {
        state.settings = {
          clubName: setRes.data.club_name,
          clubSubtitle: setRes.data.club_subtitle,
          allowRegistration: setRes.data.allow_registration,
          requireApproval: setRes.data.require_approval,
          maintenanceBanner: setRes.data.maintenance_banner || '',
          workshopReminderHour: setRes.data.workshop_reminder_hour || '22:00',
          workshopQrSecret: setRes.data.workshop_qr_secret || '',
          vapidPublicKey: setRes.data.vapid_public_key || ''
        };
      }

      if (logRes.data) {
        state.auditLogs = logRes.data.map((l) => ({
          id: l.id,
          action: l.action,
          detail: l.detail,
          actor: l.actor,
          time: new Date(l.created_at).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
        }));
      }

      state.waivers = [];
      state.returnCheckins = [];
      state.eventPhotos = [];
      state.eventSurveys = [];

      if (metaLogsRes && metaLogsRes.data) {
        metaLogsRes.data.forEach((row) => {
          try {
            const p = JSON.parse(row.detail || '{}');
            if (!p || !p.eventId) return;
            if (row.action === 'Gezi QR İmza' && p.userId) {
              state.waivers.push({
                id: row.id,
                eventId: p.eventId,
                eventTitle: p.eventTitle || '',
                userId: p.userId,
                name: p.name || row.actor || '',
                studentNo: p.studentNo || '',
                department: p.department || '',
                emergencyName: p.emergencyName || '',
                emergencyPhone: p.emergencyPhone || '',
                signedAt: p.signedAt || row.created_at,
                sigData: p.sigData || ''
              });
            } else if (row.action === 'Gezi Dönüş Yoklama' && p.userId) {
              state.returnCheckins.push({
                id: row.id,
                eventId: p.eventId,
                userId: p.userId,
                name: p.name || row.actor || '',
                returnedAt: p.returnedAt || row.created_at
              });
            } else if (row.action === 'Etkinlik Fotoğrafı' && p.url) {
              state.eventPhotos.push({
                id: row.id,
                eventId: p.eventId,
                userId: p.userId || '',
                uploaderName: p.uploaderName || row.actor || '',
                url: p.url,
                createdAt: p.createdAt || row.created_at
              });
            } else if (row.action === 'Etkinlik Anketi' && p.userId) {
              state.eventSurveys.push({
                id: row.id,
                eventId: p.eventId,
                userId: p.userId,
                name: p.name || row.actor || '',
                overall: Number(p.overall) || 5,
                org: Number(p.org) || 5,
                comment: p.comment || '',
                createdAt: p.createdAt || row.created_at
              });
            }
          } catch (_) {}
        });
      }

      if (groupsRes && groupsRes.data) {
        state.chatGroups = groupsRes.data.map((g) => ({
          id: g.id,
          name: g.name,
          createdBy: g.created_by,
          memberIds: g.member_ids || [],
          createdAt: g.created_at
        }));
      } else {
        state.chatGroups = state.chatGroups || [];
      }

      if (postsRes && postsRes.data) {
        state.posts = postsRes.data.map((p) => {
          const urls = Array.isArray(p.image_urls) && p.image_urls.length
            ? p.image_urls
            : (p.image_url ? [p.image_url] : []);
          return {
            id: p.id,
            authorId: p.author_id,
            caption: p.caption || '',
            imageUrl: urls[0] || '',
            imageUrls: urls,
            likes: Array.isArray(p.likes) ? p.likes : [],
            reactions: p.reactions && typeof p.reactions === 'object' ? p.reactions : {},
            comments: Array.isArray(p.comments) ? p.comments : [],
            createdAt: p.created_at
          };
        });
      } else {
        state.posts = state.posts || [];
      }

      if (boardsRes && boardsRes.data) {
        state.projectBoards = boardsRes.data.map((b) => ({
          id: b.id,
          authorId: b.author_id,
          title: b.title,
          category: b.category || 'TEKNOFEST',
          neededRoles: b.needed_roles || '',
          description: b.description || '',
          applicants: Array.isArray(b.applicants) ? b.applicants : [],
          status: b.status || 'open',
          createdAt: b.created_at
        }));
      } else {
        state.projectBoards = state.projectBoards || [];
      }

      if (msgRes.data) {
        state.messages = msgRes.data.map((m) => ({
          id: m.id,
          senderId: m.sender_id,
          recipientId: m.recipient_id,
          groupId: m.group_id || null,
          body: m.body || '',
          imageUrl: m.image_url || '',
          imageApproved: m.image_approved !== false,
          createdAt: m.created_at
        }));
      }

      // event_waivers tablosu varsa öncelikli olarak ekle (audit_logs ile geriye dönük uyumlu)
      if (waiversRes && !waiversRes.error && Array.isArray(waiversRes.data)) {
        const seenKey = new Set();
        const mergedWaivers = [];
        waiversRes.data.forEach((row) => {
          const key = `${row.event_id}:${row.user_id}`;
          seenKey.add(key);
          const prof = state.users.find((u) => u.id === row.user_id);
          mergedWaivers.push({
            id: row.id,
            eventId: row.event_id,
            userId: row.user_id,
            name: prof ? prof.name : 'Katılımcı',
            studentNo: prof ? prof.studentNo : '',
            department: prof ? prof.department : '',
            emergencyName: row.emergency_name || '',
            emergencyPhone: row.emergency_phone || '',
            signedAt: row.signed_at,
            sigData: row.sig_data || '',
            fromTable: true
          });
          if (row.returned_at) {
            state.returnCheckins.push({
              id: row.id,
              eventId: row.event_id,
              userId: row.user_id,
              name: prof ? prof.name : 'Katılımcı',
              returnedAt: row.returned_at
            });
          }
        });
        state.waivers.forEach((legacyW) => {
          const key = `${legacyW.eventId}:${legacyW.userId}`;
          if (!seenKey.has(key)) mergedWaivers.push(legacyW);
        });
        state.waivers = mergedWaivers;
      }

      // club_teams bulut senkronizasyonu (tablo yoksa varsayılan PROJECT_TEAMS korunur)
      if (clubTeamsRes && !clubTeamsRes.error && Array.isArray(clubTeamsRes.data) && clubTeamsRes.data.length) {
        const seedById = Object.fromEntries(PROJECT_TEAMS.map((t) => [t.id, t]));
        state.clubTeams = clubTeamsRes.data.map((ct) => {
          const seed = seedById[ct.id] || {};
          return {
            id: ct.id,
            name: ct.name,
            shortBadge: seed.shortBadge || `🚀 ${ct.name}`,
            logo: seed.logo || '',
            icon: seed.icon || '🚀',
            badgeColor: ct.accent_color || seed.badgeColor || 'blue',
            accentColor: ct.accent_color || seed.accentColor || 'blue',
            category: ct.category || seed.category || 'Teknoloji Takımı',
            tagline: ct.tagline || seed.tagline || '',
            description: ct.description || seed.description || '',
            competitions: Array.isArray(ct.competitions) ? ct.competitions : (seed.competitions || []),
            subteams: Array.isArray(ct.subteams) ? ct.subteams : (seed.subteams || []),
            techSpecs: Array.isArray(ct.tech_specs) ? ct.tech_specs : (seed.techSpecs || []),
            sponsorshipNeeds: Array.isArray(ct.sponsorship_needs) ? ct.sponsorship_needs : (seed.sponsorshipNeeds || []),
            socialLinks: ct.social_links && typeof ct.social_links === 'object' ? ct.social_links : (seed.socialLinks || {}),
            captainId: ct.captain_id || null,
            recruitingOpen: ct.recruiting_open !== false
          };
        });
      } else {
        state.clubTeams = PROJECT_TEAMS.map((t) => ({ ...t }));
      }

      if (teamAppsRes && !teamAppsRes.error && Array.isArray(teamAppsRes.data)) {
        state.teamApplications = teamAppsRes.data.map((a) => ({
          id: a.id,
          teamId: a.team_id,
          userId: a.user_id,
          subteam: a.subteam || '',
          experienceNote: a.experience_note || '',
          portfolioUrl: a.portfolio_url || '',
          status: a.status || 'pending',
          createdAt: a.created_at
        }));
      } else {
        state.teamApplications = state.teamApplications || [];
      }

      // v3.0 tabloları (002_v3_features.sql göçü uygulanmamışsa sessizce boş dizi döner)
      const safeQ = (p) => p.then((r) => (r && !r.error && Array.isArray(r.data) ? r.data : [])).catch(() => []);
      const [
        waitlist, eventFeedback, polls, pollVotes, milestones, wiki, pitches, pitchApps, mechathonScores, careers
      ] = await Promise.all([
        safeQ(sb.from('event_waitlist').select('*').order('joined_at', { ascending: true }).limit(300)),
        safeQ(sb.from('event_feedback').select('*').order('created_at', { ascending: false }).limit(300)),
        safeQ(sb.from('polls').select('*').order('created_at', { ascending: false }).limit(50)),
        safeQ(sb.from('poll_votes').select('*').limit(500)),
        safeQ(sb.from('competition_milestones').select('*').order('due_date', { ascending: true }).limit(100)),
        safeQ(sb.from('knowledge_resources').select('*').order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(100)),
        safeQ(sb.from('project_pitches').select('*').order('created_at', { ascending: false }).limit(80)),
        safeQ(sb.from('project_pitch_applicants').select('*').limit(300)),
        safeQ(sb.from('mechathon_scores').select('*').limit(300)),
        safeQ(sb.from('career_posts').select('*').order('created_at', { ascending: false }).limit(80))
      ]);
      state.v3 = { waitlist, eventFeedback, polls, pollVotes, milestones, wiki, pitches, pitchApps, mechathonScores, careers, mentorships: [], handovers: [], deletionRequests: [], securityAlerts: [] };

      if (isSiteAdmin()) {
        const [mentorships, handovers, deletionRequests, securityAlerts] = await Promise.all([
          safeQ(sb.from('mentorship_pairs').select('*').order('created_at', { ascending: false }).limit(100)),
          safeQ(sb.from('handover_packages').select('*').order('created_at', { ascending: false }).limit(30)),
          safeQ(sb.from('account_deletion_requests').select('*').order('created_at', { ascending: false }).limit(50)),
          safeQ(sb.from('security_alerts').select('*').order('created_at', { ascending: false }).limit(50))
        ]);
        state.v3.mentorships = mentorships;
        state.v3.handovers = handovers;
        state.v3.deletionRequests = deletionRequests;
        state.v3.securityAlerts = securityAlerts;
      }

      if (hasWorkshopAccess()) {
        const [sessions, reservations, keys, machines, machineCerts, machineBookings, inventoryItems, inventoryLoans, issues, cleaningRoster] = await Promise.all([
          safeQ(sb.from('workshop_sessions').select('*').order('checkin_at', { ascending: false }).limit(100)),
          safeQ(sb.from('workshop_reservations').select('*').order('start_time', { ascending: true }).limit(100)),
          safeQ(sb.from('workshop_keys').select('*').order('key_name', { ascending: true })),
          safeQ(sb.from('workshop_machines').select('*').order('name', { ascending: true })),
          safeQ(sb.from('machine_certifications').select('*').limit(200)),
          safeQ(sb.from('machine_bookings').select('*').order('start_time', { ascending: false }).limit(100)),
          safeQ(sb.from('inventory_items').select('*').order('name', { ascending: true }).limit(200)),
          safeQ(sb.from('inventory_loans').select('*').order('created_at', { ascending: false }).limit(150)),
          safeQ(sb.from('workshop_issues').select('*').order('created_at', { ascending: false }).limit(100)),
          safeQ(sb.from('workshop_cleaning_roster').select('*').order('week_start', { ascending: false }).limit(60))
        ]);
        state.workshop = { sessions, reservations, keys, machines, machineCerts, machineBookings, inventoryItems, inventoryLoans, issues, cleaningRoster };
      } else {
        state.workshop = {};
      }

      // v4.0 tabloları (003_v4_platform.sql)
      const [teamGallery, knowledgeProgress, pushSubscriptions, sponsorshipOffers, filamentSpools] = await Promise.all([
        safeQ(sb.from('team_gallery_photos').select('*').order('created_at', { ascending: false }).limit(80)),
        safeQ(sb.from('knowledge_progress').select('*').eq('user_id', state.currentUserId).limit(300)),
        safeQ(sb.from('push_subscriptions').select('*').eq('user_id', state.currentUserId).limit(20)),
        isSiteAdmin() ? safeQ(sb.from('sponsorship_offers').select('*').order('created_at', { ascending: false }).limit(100)) : Promise.resolve([]),
        hasWorkshopAccess() ? safeQ(sb.from('filament_spools').select('*').order('created_at', { ascending: false }).limit(50)) : Promise.resolve([])
      ]);
      state.v4 = { teamGallery, knowledgeProgress, pushSubscriptions, sponsorshipOffers, filamentSpools };
    } catch (err) {
      console.error('Supabase senkronizasyon hatası:', err);
    }
  }

  // Performans için modül bazlı kısmi senkronizasyon (35+ tablo yerine yalnızca ilgili 1-3 tabloyu yeniler)
  async function syncSlice(slice) {
    if (!sb || !state.currentUserId) return;
    const safeQ = (p) => p.then((r) => (r && !r.error && Array.isArray(r.data) ? r.data : null)).catch(() => null);
    try {
      if (slice === 'chat') {
        const [msgData, grpData] = await Promise.all([
          safeQ(sb.from('messages').select('*').order('created_at', { ascending: true }).limit(200)),
          safeQ(sb.from('chat_groups').select('*').order('created_at', { ascending: false }))
        ]);
        if (msgData) {
          state.messages = msgData.map((m) => ({
            id: m.id, senderId: m.sender_id, recipientId: m.recipient_id, groupId: m.group_id || null,
            body: m.body || '', imageUrl: m.image_url || '', imageApproved: m.image_approved !== false, createdAt: m.created_at
          }));
        }
        if (grpData) {
          state.chatGroups = grpData.map((g) => ({
            id: g.id, name: g.name, createdBy: g.created_by, memberIds: g.member_ids || [], createdAt: g.created_at
          }));
        }
        return;
      }
      if (slice === 'wiki') {
        const [wiki, kp] = await Promise.all([
          safeQ(sb.from('knowledge_resources').select('*').order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(100)),
          safeQ(sb.from('knowledge_progress').select('*').eq('user_id', state.currentUserId).limit(300))
        ]);
        if (wiki) state.v3.wiki = wiki;
        if (kp) state.v4.knowledgeProgress = kp;
        return;
      }
      if (slice === 'gallery') {
        const tg = await safeQ(sb.from('team_gallery_photos').select('*').order('created_at', { ascending: false }).limit(80));
        if (tg) state.v4.teamGallery = tg;
        return;
      }
      if (slice === 'sponsors' && isSiteAdmin()) {
        const so = await safeQ(sb.from('sponsorship_offers').select('*').order('created_at', { ascending: false }).limit(100));
        if (so) state.v4.sponsorshipOffers = so;
        return;
      }
      if (slice === 'workshop' && hasWorkshopAccess()) {
        const [sessions, reservations, keys, machines, machineCerts, machineBookings, inventoryItems, inventoryLoans, issues, cleaningRoster, filamentSpools] = await Promise.all([
          safeQ(sb.from('workshop_sessions').select('*').order('checkin_at', { ascending: false }).limit(100)),
          safeQ(sb.from('workshop_reservations').select('*').order('start_time', { ascending: true }).limit(100)),
          safeQ(sb.from('workshop_keys').select('*').order('key_name', { ascending: true })),
          safeQ(sb.from('workshop_machines').select('*').order('name', { ascending: true })),
          safeQ(sb.from('machine_certifications').select('*').limit(200)),
          safeQ(sb.from('machine_bookings').select('*').order('start_time', { ascending: false }).limit(100)),
          safeQ(sb.from('inventory_items').select('*').order('name', { ascending: true }).limit(200)),
          safeQ(sb.from('inventory_loans').select('*').order('created_at', { ascending: false }).limit(150)),
          safeQ(sb.from('workshop_issues').select('*').order('created_at', { ascending: false }).limit(100)),
          safeQ(sb.from('workshop_cleaning_roster').select('*').order('week_start', { ascending: false }).limit(60)),
          safeQ(sb.from('filament_spools').select('*').order('created_at', { ascending: false }).limit(50))
        ]);
        state.workshop = {
          sessions: sessions || state.workshop.sessions || [],
          reservations: reservations || state.workshop.reservations || [],
          keys: keys || state.workshop.keys || [],
          machines: machines || state.workshop.machines || [],
          machineCerts: machineCerts || state.workshop.machineCerts || [],
          machineBookings: machineBookings || state.workshop.machineBookings || [],
          inventoryItems: inventoryItems || state.workshop.inventoryItems || [],
          inventoryLoans: inventoryLoans || state.workshop.inventoryLoans || [],
          issues: issues || state.workshop.issues || [],
          cleaningRoster: cleaningRoster || state.workshop.cleaningRoster || []
        };
        if (filamentSpools) state.v4.filamentSpools = filamentSpools;
        return;
      }
      if (slice === 'hub') {
        const [polls, pollVotes, milestones, pitches, pitchApps, mechathonScores, careers] = await Promise.all([
          safeQ(sb.from('polls').select('*').order('created_at', { ascending: false }).limit(50)),
          safeQ(sb.from('poll_votes').select('*').limit(500)),
          safeQ(sb.from('competition_milestones').select('*').order('due_date', { ascending: true }).limit(100)),
          safeQ(sb.from('project_pitches').select('*').order('created_at', { ascending: false }).limit(80)),
          safeQ(sb.from('project_pitch_applicants').select('*').limit(300)),
          safeQ(sb.from('mechathon_scores').select('*').limit(300)),
          safeQ(sb.from('career_posts').select('*').order('created_at', { ascending: false }).limit(80))
        ]);
        if (polls) state.v3.polls = polls;
        if (pollVotes) state.v3.pollVotes = pollVotes;
        if (milestones) state.v3.milestones = milestones;
        if (pitches) state.v3.pitches = pitches;
        if (pitchApps) state.v3.pitchApps = pitchApps;
        if (mechathonScores) state.v3.mechathonScores = mechathonScores;
        if (careers) state.v3.careers = careers;
        return;
      }
      if (slice === 'feed') {
        const posts = await safeQ(sb.from('posts').select('*').order('created_at', { ascending: false }).limit(80));
        if (posts) {
          state.posts = posts.map((p) => {
            const urls = Array.isArray(p.image_urls) && p.image_urls.length ? p.image_urls : (p.image_url ? [p.image_url] : []);
            return {
              id: p.id, authorId: p.author_id, caption: p.caption || '', imageUrl: urls[0] || '', imageUrls: urls,
              likes: Array.isArray(p.likes) ? p.likes : [],
              reactions: p.reactions && typeof p.reactions === 'object' ? p.reactions : {},
              comments: Array.isArray(p.comments) ? p.comments : [], createdAt: p.created_at
            };
          });
        }
        return;
      }
      if (slice === 'announcements') {
        const anns = await safeQ(sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(50));
        if (anns) {
          state.announcements = anns.map((a) => ({
            id: a.id, title: a.title, body: a.body, priority: a.priority, authorId: a.author_id, likes: a.likes || [], createdAt: a.created_at
          }));
        }
        return;
      }
      if (slice === 'tasks') {
        const [tasks, boards] = await Promise.all([
          safeQ(sb.from('tasks').select('*').order('created_at', { ascending: false }).limit(100)),
          safeQ(sb.from('project_boards').select('*').order('created_at', { ascending: false }).limit(60))
        ]);
        if (tasks) {
          state.tasks = tasks.map((t) => ({
            id: t.id, title: t.title, description: t.description, team: t.team || 'Üye',
            assigneeId: t.assignee_id, priority: t.priority, status: t.status, dueDate: t.due_date || ''
          }));
        }
        if (boards) {
          state.projectBoards = boards.map((b) => ({
            id: b.id, authorId: b.author_id, title: b.title, category: b.category || 'TEKNOFEST',
            neededRoles: b.needed_roles || '', description: b.description || '',
            applicants: Array.isArray(b.applicants) ? b.applicants : [], status: b.status || 'open', createdAt: b.created_at
          }));
        }
        return;
      }
      if (slice === 'events') {
        const [evs, wl] = await Promise.all([
          safeQ(sb.from('events').select('*').order('event_date', { ascending: true }).limit(50)),
          safeQ(sb.from('event_waitlist').select('*').order('joined_at', { ascending: true }).limit(300))
        ]);
        if (evs) {
          state.events = evs.map((e) => ({
            id: e.id, title: e.title, category: e.category, date: e.event_date, time: e.event_time,
            location: e.location, capacity: e.capacity, description: e.description,
            attendees: e.attendees || [], waitlistCapacity: Number(e.waitlist_capacity) || 0, status: e.status
          }));
        }
        if (wl) state.v3.waitlist = wl;
        return;
      }
      await syncFromCloud();
    } catch (_) {
      await syncFromCloud();
    }
  }

  function isInQuietHours(prefs) {
    if (!prefs || !prefs.quiet_start || !prefs.quiet_end) return false;
    const toMins = (hhmm) => {
      const parts = String(hhmm).split(':');
      if (parts.length < 2) return null;
      return Number(parts[0]) * 60 + Number(parts[1]);
    };
    const start = toMins(prefs.quiet_start);
    const end = toMins(prefs.quiet_end);
    if (start === null || end === null || start === end) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    if (start < end) return cur >= start && cur < end;
    return cur >= start || cur < end;
  }

  function canNotifyCategory(category) {
    if (!isNotifsEnabled()) return false;
    const u = currentUser();
    const prefs = u && u.notificationPrefs;
    if (prefs) {
      if (category && prefs[category] === false) return false;
      if (isInQuietHours(prefs)) return false;
    }
    return true;
  }

  async function sendLiveNotification(title, body, category) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (category && !canNotifyCategory(category)) return;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg && reg.showNotification) {
        reg.showNotification(title, {
          body,
          icon: './assets/icon-192.png',
          badge: './assets/icon-192.png',
          vibrate: [120, 60, 120]
        });
      } else {
        new Notification(title, { body, icon: './assets/icon-192.png' });
      }
    } catch (_) {}
  }

  // Gerçek Mobil Web Push tetikleyicisi (Supabase Edge Function: send-web-push)
  function sendWebPush(userIds, title, body, url) {
    if (!sb || !state.currentUserId) return;
    try {
      sb.functions.invoke('send-web-push', {
        body: {
          user_ids: Array.isArray(userIds) ? userIds : [],
          title: String(title || 'MCBÜ PİK').slice(0, 100),
          body: String(body || '').slice(0, 240),
          url: url || './index.html?portal=1'
        }
      }).catch(() => {});
    } catch (_) {}
  }

  // Onay gerektiren durumlarda tüm Üst Yönetime (Admin / Başkan / Başkan Yrd.) anlık telefon bildirimi gönder
  function sendLeadershipPush(title, body, url) {
    if (!sb) return;
    try {
      sb.functions.invoke('send-web-push', {
        body: {
          target: 'leadership',
          title: String(title || 'MCBÜ PİK — Onay Bekliyor').slice(0, 100),
          body: String(body || '').slice(0, 240),
          url: url || './index.html?portal=1'
        }
      }).catch(() => {});
    } catch (_) {}
  }

  async function toggleBrowserNotifications() {
    if (!('Notification' in window)) {
      return showToast('Bu tarayıcı anlık bildirimleri desteklemiyor. iOS’ta önce Ana Ekrana Ekle yapın.');
    }
    if (Notification.permission === 'granted') {
      const enabled = localStorage.getItem('mcbu_pik_notifs') !== 'off';
      localStorage.setItem('mcbu_pik_notifs', enabled ? 'off' : 'on');
      renderCurrentView();
      return showToast(enabled ? 'Anlık bildirimler duraklatıldı.' : 'Anlık bildirimler aktif! 🔔');
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      localStorage.setItem('mcbu_pik_notifs', 'on');
      sendLiveNotification('MCBÜ PİK Bildirimleri Açıldı', 'Yeni duyuru, gezi ve etkinliklerden anında haberdar olacaksınız.');
      showToast('Anlık bildirimler açıldı! 🔔');
    } else {
      showToast('Bildirim izni reddedildi. Tarayıcı ayarlarından açabilirsiniz.');
    }
    renderCurrentView();
  }

  function isNotifsEnabled() {
    return ('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mcbu_pik_notifs') !== 'off';
  }

  function teardownRealtimeChat() {
    if (sb && realtimeChannel) {
      try { sb.removeChannel(realtimeChannel); } catch (_) {}
      realtimeChannel = null;
    }
  }

  function setupRealtimeChat() {
    if (!sb || realtimeChannel) return;
    realtimeChannel = sb
      .channel('pik-messages-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, async (payload) => {
        await syncSlice('chat');
        const msg = payload.new;
        if (payload.eventType === 'INSERT' && msg && msg.sender_id !== state.currentUserId) {
          const isForMe =
            (!msg.recipient_id && !msg.group_id) ||
            msg.recipient_id === state.currentUserId ||
            (msg.group_id && (state.chatGroups || []).some((g) => g.id === msg.group_id && (g.memberIds || []).includes(state.currentUserId)));
          if (isForMe) {
            const sender = state.users.find((u) => u.id === msg.sender_id);
            sendLiveNotification('MCBÜ PİK — Yeni Mesaj', `${sender ? sender.name : 'Bir üye'}: ${msg.body || '📷 Fotoğraf gönderdi'}`, 'chat');
          }
        }
        if (ui.activeTab === 'messages' || ui.activeTab === 'admin') renderCurrentView();
        renderShellChrome();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_groups' }, async () => {
        await syncSlice('chat');
        if (ui.activeTab === 'messages') renderCurrentView();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, async () => {
        await syncSlice('feed');
        if (ui.activeTab === 'feed' || ui.activeTab === 'profile') renderCurrentView();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_boards' }, async () => {
        await syncSlice('tasks');
        if (ui.activeTab === 'tasks') renderCurrentView();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' }, async (payload) => {
        await syncSlice('announcements');
        if (payload.new) {
          sendLiveNotification('MCBÜ PİK — Yeni Duyuru 📢', payload.new.title || 'Yeni kulüp duyurusu yayınlandı.', 'announcements');
        }
        if (ui.activeTab === 'dashboard') renderCurrentView();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, async (payload) => {
        await syncSlice('events');
        if (payload.new) {
          sendLiveNotification('MCBÜ PİK — Yeni Etkinlik 📅', payload.new.title || 'Yeni bir etkinlik veya gezi eklendi.', 'events');
        }
        if (ui.activeTab === 'events' || ui.activeTab === 'dashboard') renderCurrentView();
      })
      .subscribe();
  }

  async function ensureProfileRow(authUser) {
    if (!sb || !authUser) return;
    const meta = authUser.user_metadata || {};
    const { data } = await sb.from('profiles').select('id, grade').eq('id', authUser.id).maybeSingle();
    if (!data) {
      await sb.from('profiles').insert({
        id: authUser.id,
        student_no: meta.student_no || authUser.id.slice(0, 9),
        name: meta.name || (authUser.email || '').split('@')[0],
        email: (authUser.email || '').toLowerCase(),
        department: meta.department || 'MCBÜ',
        grade: meta.grade || '',
        team: meta.team || 'Üye',
        role_ids: ['role-member'],
        status: 'active',
        email_verified: Boolean(authUser.email_confirmed_at),
        kvkk_accepted_at: meta.kvkk_accepted_at || new Date().toISOString()
      });
    } else if (!data.grade && meta.grade) {
      await sb.from('profiles').update({ grade: meta.grade }).eq('id', authUser.id);
    }
  }

  async function logAudit(action, detail) {
    if (!sb) return;
    const u = currentUser();
    await sb.from('audit_logs').insert({
      action,
      detail,
      actor: u ? u.name : 'Sistem'
    });
  }

  // ========================================================================
  // YARDIMCI FONKSİYONLAR & YETKİLER
  // ========================================================================
  function currentUser() {
    return state.users.find((u) => u.id === state.currentUserId) || null;
  }

  function getRoleById(roleId) {
    return state.roles.find((r) => r.id === roleId) || state.roles[state.roles.length - 1] || { id: 'role-member', name: 'Üye', color: 'gray', permissions: [] };
  }

  function getUserRoles(user) {
    if (!user) return [getRoleById('role-member')];
    const ids = Array.isArray(user.roleIds) && user.roleIds.length ? user.roleIds : ['role-member'];
    const found = ids.map((id) => state.roles.find((r) => r.id === id)).filter(Boolean);
    return found.length ? found : [getRoleById('role-member')];
  }

  function getUserPrimaryRole(user) {
    const roles = getUserRoles(user);
    return (
      roles.find((r) => r.id === 'role-admin') ||
      roles.find((r) => r.id === 'role-baskan') ||
      roles.find((r) => isFullAccessRole(r)) ||
      roles.find((r) => r.id !== 'role-member') ||
      roles[0]
    );
  }

  function formatUserRoleNames(user) {
    return getUserRoles(user).map((r) => r.name).join(', ');
  }

  function isFullAccessRole(role) {
    if (!role) return false;
    const norm = (role.name || '').toLocaleLowerCase('tr-TR').trim();
    return !!(
      role.id === 'role-admin' ||
      role.id === 'role-baskan' ||
      role.id === 'role-baskan-yardimcisi' ||
      role.fullAccess ||
      norm === 'başkan yardımcısı' ||
      norm === 'baskan yardimcisi'
    );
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

  function hasWorkshopAccess() {
    const u = currentUser();
    if (!u) return false;
    if (isSiteAdmin()) return true;
    const roleIds = Array.isArray(u.roleIds) ? u.roleIds : [];
    return roleIds.includes('role-atolye');
  }

  function isClubStaff() {
    const u = currentUser();
    if (!u) return false;
    if (isSiteAdmin()) return true;
    return hasPerm('manage_events') || hasPerm('manage_tasks') || hasPerm('manage_announcements');
  }

  function getV3Context() {
    const i18n = window.PikI18n;
    return {
      sb,
      state,
      ui,
      currentUser,
      getUserRoles,
      isFullAccessRole,
      isSiteAdmin,
      isClubStaff,
      hasWorkshopAccess,
      escapeHtml,
      safeExternalUrl,
      formatDateTR,
      renderAvatarInner,
      renderEventCard,
      getUserEventWaiver,
      isPastEvent,
      openModal,
      closeModal,
      showToast,
      downloadFile,
      logAudit,
      syncFromCloud,
      syncSlice,
      sendWebPush,
      sendLeadershipPush,
      renderCurrentView,
      t: (k, fb) => (i18n ? i18n.t(k, fb) : (fb || k))
    };
  }

  function normalizeTeam(t) {
    const val = (t || '').trim();
    if (!val || val.toLocaleLowerCase('tr-TR') === 'üye') return 'Üye';
    const lower = val.toLocaleLowerCase('tr-TR');
    if (lower === 'vorion' || lower === 'vorion robotics' || lower === 'vorion-robotics') return 'Vorion Robotics';
    if (lower === 'a2 stardust' || lower === 'a2stardust' || lower === 'a2-stardust' || lower === 'stardust') return 'A2 Stardust';
    if (lower === 'uartek' || lower === 'uartek rover' || lower === 'uartek rover team' || lower === 'uartek-rover') return 'UARTEK Rover Team';
    if (lower === 'yetkili') return 'Yetkili';
    return val;
  }

  function getTeamSlug(nameOrSlug) {
    const lower = (nameOrSlug || '').toLocaleLowerCase('tr-TR').trim();
    if (lower.includes('vorion')) return 'vorion-robotics';
    if (lower.includes('stardust')) return 'a2-stardust';
    if (lower.includes('uartek') || lower.includes('rover')) return 'uartek-rover';
    return '';
  }

  function getClubTeamsList() {
    const raw = (state.clubTeams && state.clubTeams.length) ? state.clubTeams : PROJECT_TEAMS;
    const cloudGallery = (state.v4 && state.v4.teamGallery) || [];
    return raw.map((t) => {
      const def = PROJECT_TEAMS.find((d) => d.id === t.id) || {};
      const baseGallery = (Array.isArray(t.gallery) && t.gallery.length) ? t.gallery : (def.gallery || []);
      const livePhotos = cloudGallery
        .filter((r) => r.team_id === t.id)
        .map((r) => ({ id: r.id, url: r.image_url, caption: r.caption || '', isCloud: true }));
      return {
        ...def,
        ...t,
        gallery: [...livePhotos, ...baseGallery]
      };
    });
  }

  function userMatchesTeam(u, teamNameOrSlug) {
    if (!u || !teamNameOrSlug || teamNameOrSlug === 'all') return true;
    const targetNorm = normalizeTeam(teamNameOrSlug);
    const targetSlug = getTeamSlug(teamNameOrSlug);
    if (normalizeTeam(u.team) === targetNorm) return true;
    if (targetSlug && Array.isArray(u.memberTeams) && u.memberTeams.includes(targetSlug)) return true;
    if (targetSlug) {
      const keyword = targetSlug === 'vorion-robotics' ? 'vorion' : targetSlug === 'a2-stardust' ? 'stardust' : 'uartek';
      return getUserRoles(u).some((r) => (r.name || '').toLocaleLowerCase('tr-TR').includes(keyword));
    }
    return false;
  }

  function getUserTeamBadges(u) {
    if (!u) return [];
    const slugs = new Set(Array.isArray(u.memberTeams) ? u.memberTeams : []);
    const fromTeam = getTeamSlug(u.team);
    if (fromTeam) slugs.add(fromTeam);
    getUserRoles(u).forEach((r) => {
      const s = getTeamSlug(r.name);
      if (s) slugs.add(s);
    });
    const teams = getClubTeamsList();
    return Array.from(slugs)
      .map((slug) => teams.find((t) => t.id === slug))
      .filter(Boolean)
      .map((t) => ({ id: t.id, label: t.shortBadge || `${t.icon || '🚀'} ${t.name}`, color: t.badgeColor || t.accentColor || 'blue' }));
  }

  function canManageTeam(team) {
    const u = currentUser();
    if (!u || !team) return false;
    if (isSiteAdmin()) return true;
    if (team.captainId && team.captainId === u.id) return true;
    const roleIds = getUserRoles(u).map((r) => r.id);
    if (roleIds.includes('role-takim-kaptani') && userMatchesTeam(u, team.id)) return true;
    if (team.id === 'vorion-robotics' && roleIds.includes('role-vorion-kaptan')) return true;
    if (team.id === 'a2-stardust' && roleIds.includes('role-a2-stardust-kaptan')) return true;
    if (team.id === 'uartek-rover' && roleIds.includes('role-uartek-kaptan')) return true;
    return false;
  }

  function safeExternalUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    // Yalnızca güvenli https:// protokolüne izin ver (javascript:, data:, http: engellenir)
    const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:') return '';
      return parsed.href;
    } catch (_) {
      return '';
    }
  }

  function maskStudentNo(no) {
    const s = String(no || '').trim();
    if (!s) return '****';
    if (s.length <= 4) return '****';
    return s.slice(0, 2) + '*'.repeat(Math.max(2, s.length - 4)) + s.slice(-2);
  }

  function isPastEvent(ev) {
    if (!ev) return false;
    if (ev.status === 'completed') return true;
    if (!ev.date) return false;
    const today = new Date().toISOString().slice(0, 10);
    return ev.date < today;
  }

  function getNavItems() {
    const i18n = window.PikI18n;
    const items = NAV_ITEMS.map((it) => ({
      ...it,
      label: i18n && it.i18nKey ? i18n.t(it.i18nKey, it.label) : it.label
    }));
    if (hasWorkshopAccess()) {
      const idx = items.findIndex((i) => i.id === 'teams');
      items.splice(idx >= 0 ? idx + 1 : 3, 0, {
        id: 'workshop',
        label: i18n ? i18n.t('nav_workshop', 'Atölye') : 'Atölye',
        icon: ICONS.wrench
      });
    }
    if (isSiteAdmin()) {
      items.splice(1, 0, {
        id: 'admin',
        label: i18n ? i18n.t('nav_admin', 'Admin') : 'Admin',
        icon: ICONS.shield
      });
    }
    return items;
  }

  function roleBadgeClass(color) {
    const valid = ['blue', 'purple', 'green', 'amber', 'red', 'gray'];
    return 'badge-' + (valid.includes(color) ? color : 'blue');
  }

  function getInitials(name) {
    return (name || 'PİK').trim().split(/\s+/).slice(0, 2).map((s) => s[0].toUpperCase()).join('');
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function maskEmail(email) {
    const parts = (email || '').split('@');
    if (parts.length !== 2) return email;
    const name = parts[0];
    return (name.length <= 2 ? name[0] + '*' : name.slice(0, 2) + '***') + '@' + parts[1];
  }

  function formatDateTR(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + (isoDate.length === 10 ? 'T12:00:00' : ''));
    return Number.isNaN(d.getTime()) ? isoDate : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function getDayMonth(isoDate) {
    const d = new Date(isoDate + 'T12:00:00');
    const months = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];
    if (Number.isNaN(d.getTime())) return { day: '01', month: 'OCA' };
    return { day: String(d.getDate()).padStart(2, '0'), month: months[d.getMonth()] };
  }

  function renderAvatarInner(user) {
    if (user && user.avatarUrl) {
      return `<img src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(user.name)}" loading="lazy" />`;
    }
    return escapeHtml(getInitials(user ? user.name : 'PİK'));
  }

  function getMemberQrPayload(user) {
    return `MCBU-PIK|${user.studentNo}|${user.id}`;
  }

  function generateQrSvg(payload, sizePx = 68) {
    if (typeof window.qrcode === 'function') {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(payload);
        qr.make();
        const count = qr.getModuleCount();
        let rects = '';
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#000000"/>`;
            }
          }
        }
        return `<svg viewBox="0 0 ${count} ${count}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" aria-label="Gerçek Üye QR Kodu"><rect width="${count}" height="${count}" fill="#ffffff"/>${rects}</svg>`;
      } catch (e) {
        console.warn('QR üretim hatası:', e);
      }
    }
    return `<div style="font-size:0.65rem;color:#000;text-align:center">QR Yükleniyor</div>`;
  }

  async function compressImageToBlob(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Görsel işlenemedi'))), 'image/jpeg', 0.84);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function compressChatPhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxDim = 960;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Fotoğraf işlenemedi'))), 'image/jpeg', 0.82);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function sendChatPhoto(file) {
    const u = currentUser();
    if (!u || !sb || !file) return;
    if (!file.type.startsWith('image/')) return showToast('Lütfen JPG, PNG veya WebP görsel seçin.');
    if (file.size > 10 * 1024 * 1024) return showToast('Fotoğraf boyutu 10 MB’dan küçük olmalıdır.');

    try {
      showToast('Fotoğraf yükleniyor...');
      const blob = await compressChatPhoto(file);
      const path = `${u.id}/${Date.now()}.jpg`;
      const { error: upErr } = await sb.storage.from('chat-media').upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: false
      });
      if (upErr) throw upErr;

      const { data } = sb.storage.from('chat-media').getPublicUrl(path);
      const captionInput = document.getElementById('chat-input');
      const caption = captionInput ? captionInput.value.trim() : '';
      if (captionInput) captionInput.value = '';

      const { error: insErr } = await sb.from('messages').insert({
        sender_id: u.id,
        recipient_id: ui.chatGroupId ? null : (ui.chatPeerId || null),
        group_id: ui.chatGroupId || null,
        body: caption,
        image_url: data.publicUrl
      });
      if (insErr) throw insErr;

      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      if (isSiteAdmin()) {
        showToast('Fotoğraf paylaşıldı! 📸');
      } else {
        sendLeadershipPush('📸 Fotoğraf Onayı Bekliyor', `${u.name} sohbette onay bekleyen bir fotoğraf paylaştı.`);
        showToast('Fotoğrafınız gönderildi — Admin/Başkan onayından sonra herkese görünecek.');
      }
    } catch (err) {
      console.error('Sohbet fotoğrafı hatası:', err);
      showToast('Fotoğraf gönderilemedi: ' + (err.message || 'Bilinmeyen hata'));
    }
  }

  function openInviteModal() {
    const inviteUrl = 'https://fgud2383.github.io/mcbu-pik/?kayit=1';
    const waText = encodeURIComponent(
      `🚀 MCBÜ PİK — Proje ve İnovasyon Kulübü resmi yönetim portalına hemen katıl!\n\nÖğrenci numaranla hesabını oluştur, etkinliklere katıl ve kulüp sohbetine bağlan:\n${inviteUrl}`
    );
    const waUrl = `https://wa.me/?text=${waText}`;

    openModal('Yeni Üye Davet Et (QR & WhatsApp)', `
      <div style="text-align:center">
        <div class="qr-big-box">${generateQrSvg(inviteUrl, 210)}</div>
        <div style="font-weight:800;font-size:0.98rem;margin-bottom:4px">MCBÜ PİK Kayıt QR Kodu</div>
        <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:14px">
          Yeni üyeler bu QR kodu telefon kamerasıyla okutarak doğrudan <strong>Hesap Oluştur</strong> ekranına geçebilir.
        </p>
        <div class="form-group">
          <input class="form-input" type="text" value="${inviteUrl}" readonly style="text-align:center;font-size:0.82rem" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full" style="background:linear-gradient(135deg,#16a34a,#22c55e)">💬 WhatsApp'tan At</a>
          <button type="button" id="btn-copy-invite-url" class="btn btn-secondary btn-full">📋 Linki Kopyala</button>
        </div>
      </div>
    `);

    document.getElementById('btn-copy-invite-url').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(inviteUrl).catch(() => {});
      showToast('Davet bağlantısı kopyalandı! 🔗');
    });
  }

  async function uploadProfilePhotoBlob(blob) {
    const u = currentUser();
    if (!u || !sb || !blob) return;

    try {
      showToast('Fotoğraf yükleniyor...');
      const path = `${u.id}/avatar.jpg`;
      const { error: upErr } = await sb.storage.from('avatars').upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true
      });
      if (upErr) throw upErr;

      const { data } = sb.storage.from('avatars').getPublicUrl(path);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;
      await sb.from('profiles').update({ avatar_url: publicUrl }).eq('id', u.id);
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Profil fotoğrafınız güncellendi! 📸');
    } catch (err) {
      console.error('Avatar yükleme hatası:', err);
      showToast('Fotoğraf yüklenemedi: ' + (err.message || 'Bilinmeyen hata'));
    }
  }

  function openAvatarCropModal(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return showToast('Lütfen geçerli bir resim dosyası (JPG/PNG/WebP) seçin.');
    if (file.size > 12 * 1024 * 1024) return showToast('Görsel boyutu 12 MB’dan küçük olmalıdır.');

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      openModal('Profil Fotoğrafını Kırp', `
        <div class="cropper-wrap">
          <div class="cropper-stage" id="cropper-stage">
            <canvas id="cropper-canvas" class="cropper-canvas" width="300" height="300"></canvas>
          </div>
          <div class="cropper-hint">Sürükleyerek konumlandırın, kaydırıcıyla veya iki parmakla yakınlaştırıp küçültün.</div>
          <div class="cropper-zoom-row">
            <button type="button" class="cropper-zoom-btn" id="crop-zoom-out" aria-label="Küçült">−</button>
            <input type="range" id="crop-zoom-range" class="cropper-range" min="1" max="3.5" step="0.02" value="1" aria-label="Yakınlaştırma" />
            <button type="button" class="cropper-zoom-btn" id="crop-zoom-in" aria-label="Yakınlaştır">+</button>
            <span class="cropper-zoom-label" id="crop-zoom-label">100%</span>
          </div>
          <div class="cropper-actions">
            <button type="button" class="btn btn-secondary" id="crop-reset-btn">Sıfırla</button>
            <button type="button" class="btn btn-primary" id="crop-save-btn">Kırp ve Kaydet</button>
          </div>
        </div>
      `);

      const canvas = document.getElementById('cropper-canvas');
      const ctx = canvas.getContext('2d');
      const stage = document.getElementById('cropper-stage');
      const range = document.getElementById('crop-zoom-range');
      const zoomLabel = document.getElementById('crop-zoom-label');
      const size = canvas.width;
      const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);

      let zoom = 1;
      let offsetX = 0;
      let offsetY = 0;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let pinchStartDist = 0;
      let pinchStartZoom = 1;

      function clampOffsets() {
        const drawW = img.naturalWidth * baseScale * zoom;
        const drawH = img.naturalHeight * baseScale * zoom;
        const maxX = Math.max(0, (drawW - size) / 2);
        const maxY = Math.max(0, (drawH - size) / 2);
        offsetX = Math.min(maxX, Math.max(-maxX, offsetX));
        offsetY = Math.min(maxY, Math.max(-maxY, offsetY));
      }

      function draw() {
        clampOffsets();
        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = '#0a0e18';
        ctx.fillRect(0, 0, size, size);

        const drawW = img.naturalWidth * baseScale * zoom;
        const drawH = img.naturalHeight * baseScale * zoom;
        const dx = (size - drawW) / 2 + offsetX;
        const dy = (size - drawH) / 2 + offsetY;
        ctx.drawImage(img, dx, dy, drawW, drawH);

        // Dairesel kırpma rehberi (dışı karartılmış maske)
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
        ctx.beginPath();
        ctx.rect(0, 0, size, size);
        ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2, true);
        ctx.fill('evenodd');

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
        range.value = String(zoom);
      }

      function setZoom(nextZoom) {
        zoom = Math.min(3.5, Math.max(1, nextZoom));
        draw();
      }

      // Fare ile sürükleme
      stage.addEventListener('mousedown', (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      });
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);

      function onMouseMove(e) {
        if (!dragging) return;
        const rect = stage.getBoundingClientRect();
        const ratio = size / rect.width;
        offsetX += (e.clientX - lastX) * ratio;
        offsetY += (e.clientY - lastY) * ratio;
        lastX = e.clientX;
        lastY = e.clientY;
        draw();
      }
      function onMouseUp() { dragging = false; }

      // Fare tekerleği ile yakınlaştırma
      stage.addEventListener('wheel', (e) => {
        e.preventDefault();
        setZoom(zoom + (e.deltaY < 0 ? 0.12 : -0.12));
      }, { passive: false });

      // Dokunmatik sürükleme & iki parmakla (pinch) yakınlaştırma
      stage.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          dragging = true;
          lastX = e.touches[0].clientX;
          lastY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
          dragging = false;
          pinchStartDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          pinchStartZoom = zoom;
        }
      }, { passive: true });

      stage.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (e.touches.length === 1 && dragging) {
          const rect = stage.getBoundingClientRect();
          const ratio = size / rect.width;
          offsetX += (e.touches[0].clientX - lastX) * ratio;
          offsetY += (e.touches[0].clientY - lastY) * ratio;
          lastX = e.touches[0].clientX;
          lastY = e.touches[0].clientY;
          draw();
        } else if (e.touches.length === 2 && pinchStartDist > 0) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          setZoom(pinchStartZoom * (dist / pinchStartDist));
        }
      }, { passive: false });

      stage.addEventListener('touchend', () => {
        dragging = false;
        pinchStartDist = 0;
      });

      range.addEventListener('input', () => setZoom(parseFloat(range.value)));
      document.getElementById('crop-zoom-in').addEventListener('click', () => setZoom(zoom + 0.2));
      document.getElementById('crop-zoom-out').addEventListener('click', () => setZoom(zoom - 0.2));
      document.getElementById('crop-reset-btn').addEventListener('click', () => {
        zoom = 1;
        offsetX = 0;
        offsetY = 0;
        draw();
      });

      function cleanup() {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        URL.revokeObjectURL(objectUrl);
      }

      document.getElementById('modal-close')?.addEventListener('click', cleanup);
      document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'modal-backdrop') cleanup();
      });

      document.getElementById('crop-save-btn').addEventListener('click', () => {
        const outSize = 512;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outSize;
        outCanvas.height = outSize;
        const outCtx = outCanvas.getContext('2d');
        const scaleFactor = outSize / size;

        const drawW = img.naturalWidth * baseScale * zoom * scaleFactor;
        const drawH = img.naturalHeight * baseScale * zoom * scaleFactor;
        const dx = (outSize - drawW) / 2 + offsetX * scaleFactor;
        const dy = (outSize - drawH) / 2 + offsetY * scaleFactor;

        outCtx.fillStyle = '#000000';
        outCtx.fillRect(0, 0, outSize, outSize);
        outCtx.drawImage(img, dx, dy, drawW, drawH);

        outCanvas.toBlob(
          async (blob) => {
            cleanup();
            closeModal();
            if (blob) await uploadProfilePhotoBlob(blob);
            else showToast('Görsel kırpılamadı.');
          },
          'image/jpeg',
          0.88
        );
      });

      draw();
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      showToast('Görsel yüklenemedi. Lütfen başka bir dosya seçin.');
    };
    img.src = objectUrl;
  }

  function showToast(message) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="color:#6e9bff">●</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');
    const iconHtml = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
    ['btn-theme', 'auth-theme-btn', 'landing-theme-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.innerHTML = iconHtml;
    });
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('mcbu_pik_theme', state.theme);
    applyTheme();
    if (ui.activeTab === 'profile' && currentUser()) renderCurrentView();
  }

  function setupPasswordToggles(rootEl) {
    (rootEl || document).querySelectorAll('[data-toggle-pass]').forEach((btn) => {
      btn.innerHTML = ICONS.eye;
      btn.setAttribute('aria-label', 'Şifreyi göster');
      btn.onclick = () => {
        const input = document.getElementById(btn.getAttribute('data-toggle-pass'));
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? ICONS.eyeOff : ICONS.eye;
        btn.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
      };
    });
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

  async function exportMembersCsv() {
    const headers = ['Ogrenci No', 'Ad Soyad', 'Bolum', 'Birim', 'E-posta', 'Roller', 'Durum', 'Kayit Tarihi'];
    const rows = state.users.map((u) => [
      u.studentNo, u.name, u.department, u.team || 'Üye', u.email, formatUserRoleNames(u),
      u.status === 'active' ? 'Aktif' : 'Onay Bekliyor', u.joinedAt || ''
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    downloadFile('mcbu-pik-uyeler.csv', csv, 'text/csv;charset=utf-8;');
    await logAudit('Dışa Aktarım', `${state.users.length} üye CSV olarak indirildi.`);
    await syncFromCloud();
    if (ui.activeTab === 'admin') renderCurrentView();
    showToast('Üye listesi Excel (CSV) olarak indirildi.');
  }

  async function exportBackupJson() {
    downloadFile(`mcbu-pik-yedek-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
    await logAudit('Sistem Yedeği', 'Tam portal yedeği (JSON) indirildi.');
    await syncFromCloud();
    if (ui.activeTab === 'admin') renderCurrentView();
    showToast('Sistem yedeği (JSON) indirildi.');
  }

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
    window.PikI18n?.translateSubtree(root);
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  // ========================================================================
  // KİMLİK DOĞRULAMA (GERÇEK SUPABASE AUTH + E-POSTA DOĞRULAMA)
  // ========================================================================
  async function syncRegistrationAvailability() {
    const banner = document.getElementById('reg-closed-banner');
    const regForm = document.getElementById('register-form');
    if (!banner || !regForm || !sb) return;
    try {
      const { data: setRow } = await sb.from('site_settings').select('allow_registration').eq('id', 1).maybeSingle();
      const isClosed = Boolean(setRow && setRow.allow_registration === false);
      banner.classList.toggle('hidden', !isClosed);
      regForm.querySelectorAll('input, select, button[type="submit"]').forEach((el) => {
        el.disabled = isClosed;
      });
    } catch (_) {}
  }

  function showAuthPanel(panel) {
    const panels = ['login-form', 'register-form', 'verify-email-form', 'forgot-step1-form', 'forgot-step2-form'];
    panels.forEach((id) => document.getElementById(id).classList.add('hidden'));
    document.getElementById(panel).classList.remove('hidden');

    const tabs = document.getElementById('auth-tabs');
    const isMain = panel === 'login-form' || panel === 'register-form';
    tabs.classList.toggle('hidden', !isMain);

    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const isLogin = panel === 'login-form';
    const isRegister = panel === 'register-form';

    tabLogin.classList.toggle('active', isLogin);
    tabLogin.setAttribute('aria-selected', String(isLogin));
    tabRegister.classList.toggle('active', isRegister);
    tabRegister.setAttribute('aria-selected', String(isRegister));
    setAuthAlert('');

    if (isRegister) syncRegistrationAvailability();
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

  async function resolveLoginEmail(identifier) {
    const clean = identifier.trim().toLowerCase();
    if (clean.includes('@')) return clean;
    if (!sb) return null;
    const { data, error } = await sb.rpc('resolve_student_email', { p_student_no: clean });
    if (error || !data) return null;
    return data;
  }

  function setupAuthEvents() {
    document.getElementById('tab-login').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('tab-register').addEventListener('click', () => showAuthPanel('register-form'));
    document.getElementById('btn-forgot-password').addEventListener('click', () => showAuthPanel('forgot-step1-form'));
    document.getElementById('btn-back-to-login-1').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('btn-back-to-login-2').addEventListener('click', () => showAuthPanel('login-form'));
    document.getElementById('btn-back-to-login-3').addEventListener('click', () => {
      ui.isRecoveryMode = false;
      showAuthPanel('login-form');
    });

    const regPassInput = document.getElementById('reg-password');
    const strengthFill = document.getElementById('reg-pass-strength');
    regPassInput.addEventListener('input', () => {
      const v = regPassInput.value;
      let score = 0;
      if (v.length >= 8) score += 1;
      if (/[A-Z]/.test(v) && /[0-9]/.test(v)) score += 1;
      if (v.length >= 10 || /[^A-Za-z0-9]/.test(v)) score += 1;
      strengthFill.style.width = ['0%', '35%', '68%', '100%'][score];
      strengthFill.style.backgroundColor = ['transparent', '#ef4444', '#f59e0b', '#10b981'][score];
    });

    document.getElementById('btn-open-kvkk')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModal('6698 Sayılı KVKK Aydınlatma Metni ve Açık Rıza Beyanı', `
        <div style="font-size:0.83rem;line-height:1.6;color:var(--text-secondary)">
          <p style="margin-bottom:10px"><strong>6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK)</strong> kapsamında Manisa Celal Bayar Üniversitesi Proje ve İnovasyon Kulübü (MCBÜ PİK) üye portalında paylaştığınız ad-soyad, öğrenci numarası, bölüm, sınıf, aktif e-posta, telefon, etkinlik/gezi yoklama, atölye giriş-çıkış ve takım başvuru bilgileriniz;</p>
          <ul style="padding-left:18px;margin-bottom:10px">
            <li>Kulüp üyelik kayıtlarının, üniversite SKS bildirimlerinin ve dijital üye kartının oluşturulması,</li>
            <li>Etkinlik, teknik gezi yoklamaları, İSG sorumluluk kayıtları ve katılım belgelerinin düzenlenmesi,</li>
            <li>Vorion Robotics, A2 Stardust ve UARTEK Rover Team başvurularının ve görev süreçlerinin yürütülmesi,</li>
            <li>Acil durumlarda yetkili kulüp yönetimince iletişim kurulması</li>
          </ul>
          <p style="margin-bottom:10px">amaçlarıyla sınırlı olarak işlenmekte ve güvenli veritabanı politikaları (RLS) altında saklanmaktadır. İletişim bilgileriniz standart üyelere maskelenir; yalnızca yetkili kulüp yönetimi tarafından görüntülenebilir.</p>
          <p style="margin-bottom:14px">KVKK'nın 11. maddesi uyarınca verilerinize erişme, düzeltme, dışa aktarma (JSON) ve silme/anonimleştirme haklarınızı Profil → KVKK Self-Servis alanından veya <a href="mailto:mcbuprojeveinovasyon@gmail.com" class="link-btn">mcbuprojeveinovasyon@gmail.com</a> adresinden kullanabilirsiniz.</p>
          <button type="button" id="btn-accept-kvkk-modal" class="btn btn-primary btn-full">✓ Okudum ve Onaylıyorum</button>
        </div>
      `);
      document.getElementById('btn-accept-kvkk-modal')?.addEventListener('click', () => {
        const cb = document.getElementById('reg-kvkk-accept');
        if (cb) cb.checked = true;
        closeModal();
        showToast('KVKK Aydınlatma Metni ve Açık Rıza Beyanı onaylandı.');
      });
    });

    document.getElementById('btn-open-terms')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModal('Kullanım Koşulları, Gizlilik Politikası ve Kulüp Kuralları', `
        <div style="font-size:0.83rem;line-height:1.6;color:var(--text-secondary)">
          <ul style="padding-left:18px;margin-bottom:12px">
            <li><strong>Doğru Bilgi Beyanı:</strong> Kayıt sırasında girilen öğrenci numarası, ad-soyad, bölüm ve aktif e-posta bilgilerinin doğruluğundan üye sorumludur.</li>
            <li><strong>Hesap Güvenliği:</strong> Şifre güvenliği ve hesabın yalnızca üyenin kendisi tarafından kullanılması üyenin sorumluluğundadır.</li>
            <li><strong>Topluluk ve İletişim Kuralları:</strong> Kulüp içi sohbet, paylaşım ve yorum alanlarında hakaret, spam, izinsiz kişisel veri paylaşımı ve üniversite öğrenci disiplin yönetmeliğine aykırı davranışlar yasaktır.</li>
            <li><strong>Atölye, Cihaz ve Teknik Gezi Kuralları:</strong> Atölye kullanımında İSG kontrol listesine, 3D yazıcı/ekipman zimmet kurallarına ve teknik gezi taahhütnamelerine uymak zorunludur.</li>
            <li><strong>Gizlilik:</strong> Portal üzerinde tutulan veriler üçüncü taraflara ticari amaçla satılmaz veya devredilmez.</li>
          </ul>
          <button type="button" id="btn-accept-terms-modal" class="btn btn-primary btn-full">✓ Okudum ve Kabul Ediyorum</button>
        </div>
      `);
      document.getElementById('btn-accept-terms-modal')?.addEventListener('click', () => {
        const cb = document.getElementById('reg-terms-accept');
        if (cb) cb.checked = true;
        closeModal();
        showToast('Kullanım Koşulları ve Gizlilik Politikası onaylandı.');
      });
    });

    document.getElementById('btn-open-comms')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModal('Elektronik İletişim ve Etkinlik Medya İzni', `
        <div style="font-size:0.83rem;line-height:1.6;color:var(--text-secondary)">
          <p style="margin-bottom:10px"><strong>1. Elektronik Bilgilendirme (6563 Sayılı Kanun):</strong> Aktif olarak kullandığınız e-posta adresi ve isteğe bağlı mobil bildirimler (Web Push) üzerinden kulüp etkinlikleri, atölye rezervasyonları, şifre sıfırlama, katılım belgeleri ve duyurular hakkında bilgilendirme yapılmasını kabul edersiniz.</p>
          <p style="margin-bottom:14px"><strong>2. Etkinlik Medya ve Fotoğraf İzni:</strong> MCBÜ PİK tarafından düzenlenen etkinlik, atölye, teknik gezi ve yarışmalarda çekilen fotoğraf ve videoların kulübün resmi web sitesi, sosyal medya hesapları ve üniversite tanıtım materyallerinde kullanılmasına onay verirsiniz. Bu izni dilediğiniz zaman kulüp yönetimine başvurarak geri çekebilirsiniz.</p>
          <button type="button" id="btn-accept-comms-modal" class="btn btn-primary btn-full">✓ Okudum ve Onaylıyorum</button>
        </div>
      `);
      document.getElementById('btn-accept-comms-modal')?.addEventListener('click', () => {
        const cb = document.getElementById('reg-comms-accept');
        if (cb) cb.checked = true;
        closeModal();
        showToast('Elektronik İletişim ve Medya İzni onaylandı.');
      });
    });

    // Giriş alanı canlı uyarı (ad soyad yazılırsa anında uyar)
    const loginIdInput = document.getElementById('login-identifier');
    const loginIdHint = document.getElementById('login-id-hint');
    if (loginIdInput && loginIdHint) {
      loginIdInput.addEventListener('input', () => {
        const val = loginIdInput.value.trim();
        const looksLikeName = val.length > 0 && !val.includes('@') && /[a-zA-ZçğıöşüÇĞİÖŞÜ\s]/.test(val);
        if (looksLikeName) {
          loginIdHint.textContent = '⚠️ Buraya ad soyad yazılmaz; lütfen öğrenci numaranızı veya e-posta adresinizi girin.';
          loginIdHint.style.color = 'var(--danger)';
        } else {
          loginIdHint.textContent = 'Ad soyad yazmayın — yalnızca öğrenci numaranızı veya e-posta adresinizi girin.';
          loginIdHint.style.color = 'var(--text-muted)';
        }
      });
    }

    // 1. GİRİŞ YAP
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!sb) return setAuthAlert('Supabase bağlantısı yüklenemedi.');
      const idVal = document.getElementById('login-identifier').value.trim();
      const passVal = document.getElementById('login-password').value;
      if (!idVal || !passVal) return setAuthAlert('Lütfen tüm alanları doldurun.');

      if (!idVal.includes('@') && !/^\d{5,15}$/.test(idVal)) {
        return setAuthAlert('Lütfen ad soyad yerine öğrenci numaranızı (ör. 2528011004) veya e-posta adresinizi girin.');
      }

      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      setAuthAlert('Giriş yapılıyor...', 'info');

      try {
        const email = await resolveLoginEmail(idVal);
        if (!email) {
          return setAuthAlert('Bu öğrenci numarası ile kayıtlı hesap bulunamadı. E-posta adresinizle giriş yapmayı deneyin.');
        }

        const { data, error } = await sb.auth.signInWithPassword({ email, password: passVal });
        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            ui.pendingVerifyEmail = email;
            document.getElementById('verify-email-desc').textContent = `${maskEmail(email)} adresine doğrulama e-postası gönderildi. Giriş yapmadan önce e-postanızı onaylayın.`;
            showAuthPanel('verify-email-form');
            return setAuthAlert('E-posta adresiniz henüz doğrulanmamış.', 'info');
          }
          return setAuthAlert('Öğrenci numarası/e-posta veya şifre hatalı.');
        }

        if (data.user) {
          await handleSignedIn(data.user);
        }
      } catch (err) {
        console.error('Giriş hatası:', err);
        setAuthAlert('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // 2. KAYIT OL (HERKES 'ÜYE' OLARAK BAŞLAR + GERÇEK E-POSTA DOĞRULAMA)
    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!sb) return setAuthAlert('Supabase bağlantısı yüklenemedi.');

      const studentNo = document.getElementById('reg-student-no').value.trim();
      const team = 'Üye';
      const name = document.getElementById('reg-name').value.trim();
      const department = document.getElementById('reg-dept').value.trim();
      const grade = (document.getElementById('reg-grade')?.value || '').trim();
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const password = document.getElementById('reg-password').value;
      const confirmPass = document.getElementById('reg-password-confirm').value;

      const kvkkAccepted = !!document.getElementById('reg-kvkk-accept')?.checked;
      const termsAccepted = !!document.getElementById('reg-terms-accept')?.checked;
      const commsAccepted = !!document.getElementById('reg-comms-accept')?.checked;

      if (!/^\d{8,12}$/.test(studentNo)) return setAuthAlert('Öğrenci numarası 8–12 haneli sadece rakamlardan oluşmalıdır.');
      if (!name || !department || !grade) return setAuthAlert('Lütfen ad soyad, bölüm ve sınıf bilgilerini eksiksiz seçin.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setAuthAlert('Lütfen aktif olarak kullandığınız geçerli bir e-posta adresi girin.');
      if (password.length < 8) return setAuthAlert('Şifreniz en az 8 karakter olmalıdır.');
      if (password !== confirmPass) return setAuthAlert('Şifreler birbiriyle eşleşmiyor.');
      if (!kvkkAccepted || !termsAccepted || !commsAccepted) {
        return setAuthAlert('Devam etmek için KVKK, Kullanım Koşulları/Gizlilik ve Elektronik İletişim onay kutularının tamamını işaretlemelisiniz.');
      }

      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      setAuthAlert('Hesabınız oluşturuluyor...', 'info');

      try {
        const { data: setRow } = await sb.from('site_settings').select('allow_registration').eq('id', 1).maybeSingle();
        if (setRow && setRow.allow_registration === false) {
          return setAuthAlert('Yeni üye kayıtları şu anda yönetim tarafından geçici olarak kapatılmıştır.');
        }

        const existingStudentEmail = await resolveLoginEmail(studentNo);
        if (existingStudentEmail) {
          return setAuthAlert('Bu öğrenci numarası ile zaten kayıtlı bir hesap bulunuyor. Giriş Yap sekmesini veya Şifremi Unuttum seçeneğini kullanın.');
        }

        const kvkkAcceptedAt = new Date().toISOString();
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: REDIRECT_URL,
            data: {
              student_no: studentNo,
              name,
              department,
              grade,
              team,
              kvkk_accepted: true,
              terms_accepted: true,
              comms_accepted: true,
              legal_consent_version: '2026-v1',
              kvkk_accepted_at: kvkkAcceptedAt
            }
          }
        });

        if (error) {
          const raw = (error.message || '').toLowerCase();
          if (raw.includes('confirmation email') || raw.includes('rate limit')) {
            return setAuthAlert('E-posta gönderim limiti doldu. Yönetici Supabase panelinden "Confirm email" ayarını kapattığında veya SMTP bağladığında kayıt anında açılacaktır.');
          }
          if (raw.includes('already registered') || raw.includes('already been registered')) {
            return setAuthAlert('Bu e-posta adresiyle zaten kayıtlı bir hesap var. Giriş Yap sekmesini kullanın.');
          }
          if (raw.includes('database error saving new user') || raw.includes('duplicate key') || raw.includes('profiles_student_no_key')) {
            return setAuthAlert('Bu öğrenci numarası veya e-posta adresi ile zaten kayıtlı bir hesap bulunuyor. Giriş Yap sekmesini kullanın.');
          }
          return setAuthAlert('Kayıt hatası: ' + error.message);
        }

        e.target.reset();
        strengthFill.style.width = '0%';

        if (data.session && data.user) {
          sendLeadershipPush('🆕 Yeni Üye Kaydı / Onay Bekliyor', `${name} (${studentNo} • ${department}) kulübe kayıt oldu.`);
          await handleSignedIn(data.user);
          showToast('Hesabınız oluşturuldu ve giriş yapıldı!');
        } else {
          ui.pendingVerifyEmail = email;
          document.getElementById('verify-email-desc').textContent =
            `${maskEmail(email)} adresine gerçek doğrulama e-postası gönderildi!`;
          showAuthPanel('verify-email-form');
          showToast('Doğrulama e-postası gelen kutunuza gönderildi!');
        }
      } catch (err) {
        console.error('Kayıt hatası:', err);
        setAuthAlert('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // 3. E-POSTA 6 HANELİ OTP İLE DOĞRULAMA
    document.getElementById('verify-email-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('verify-otp-input').value.trim();
      if (!token || !ui.pendingVerifyEmail) {
        return setAuthAlert('E-postadaki doğrulama bağlantısına tıklayabilir veya 6 haneli kodu girebilirsiniz.', 'info');
      }
      setAuthAlert('Kod doğrulanıyor...', 'info');
      const { data, error } = await sb.auth.verifyOtp({
        email: ui.pendingVerifyEmail,
        token,
        type: 'signup'
      });
      if (error) return setAuthAlert('Kod hatalı veya süresi dolmuş. E-postadaki linke tıklamayı deneyin.');
      if (data.user) {
        await handleSignedIn(data.user);
        showToast('E-posta adresiniz doğrulandı! 🎉');
      }
    });

    document.getElementById('btn-resend-verify').addEventListener('click', async () => {
      if (!ui.pendingVerifyEmail) return;
      const { error } = await sb.auth.resend({
        type: 'signup',
        email: ui.pendingVerifyEmail,
        options: { emailRedirectTo: REDIRECT_URL }
      });
      if (error) setAuthAlert('Tekrar gönderilemedi: ' + error.message);
      else showToast('Doğrulama e-postası tekrar gönderildi!');
    });

    // 4. ŞİFREMİ UNUTTUM ADIM 1 (GERÇEK E-POSTA GÖNDERİMİ)
    document.getElementById('forgot-step1-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const idVal = document.getElementById('forgot-identifier').value.trim();
      if (!idVal) return setAuthAlert('Lütfen öğrenci numarası veya e-posta girin.');
      setAuthAlert('Şifre sıfırlama e-postası gönderiliyor...', 'info');

      const email = await resolveLoginEmail(idVal);
      if (!email) return setAuthAlert('Bu öğrenci numarasıyla eşleşen e-posta bulunamadı. E-posta adresinizi doğrudan yazın.');

      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: REDIRECT_URL });
      if (error) return setAuthAlert('E-posta gönderilemedi: ' + error.message);

      setAuthAlert(`${maskEmail(email)} adresine şifre sıfırlama bağlantısı gönderildi! E-postanızdaki linke tıklayarak yeni şifrenizi belirleyebilirsiniz.`, 'success');
      showToast('Şifre sıfırlama e-postası gönderildi!');
    });

    // 5. ŞİFREMİ UNUTTUM ADIM 2 (E-POSTA LİNKİNDEN DÖNÜNCE YENİ ŞİFRE)
    document.getElementById('forgot-step2-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p1 = document.getElementById('forgot-new-pass').value;
      const p2 = document.getElementById('forgot-new-pass-confirm').value;
      if (p1.length < 8) return setAuthAlert('Yeni şifreniz en az 8 karakter olmalıdır.');
      if (p1 !== p2) return setAuthAlert('Yeni şifreler eşleşmiyor.');

      setAuthAlert('Şifreniz güncelleniyor...', 'info');
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) return setAuthAlert('Şifre güncellenemedi: ' + error.message);

      ui.isRecoveryMode = false;
      showToast('Şifreniz başarıyla güncellendi! 🔒');
      const { data } = await sb.auth.getUser();
      if (data && data.user) await handleSignedIn(data.user);
      else showAuthPanel('login-form');
    });
  }

  let signingInPromise = null;
  async function handleSignedIn(authUser) {
    if (ui.isRecoveryMode || !authUser) return;
    if (signingInPromise) return signingInPromise;
    signingInPromise = (async () => {
      try {
        state.currentUserId = authUser.id;
        await ensureProfileRow(authUser);
        await syncFromCloud();
        setupRealtimeChat();
        setAuthAlert('');
        renderApp();
        if (ui.pendingYoklamaEventId) {
          const targetEv = state.events.find((x) => x.id === ui.pendingYoklamaEventId);
          ui.pendingYoklamaEventId = null;
          if (targetEv) {
            ui.activeTab = 'events';
            renderShellChrome();
            renderCurrentView();
            openTripWaiverSignModal(targetEv);
          }
        }
        if (ui.pendingDonusEventId) {
          const targetEv = state.events.find((x) => x.id === ui.pendingDonusEventId);
          ui.pendingDonusEventId = null;
          const u = currentUser();
          if (targetEv && u) {
            await markMemberReturned(targetEv, u.id, u.name);
            ui.activeTab = 'events';
            renderShellChrome();
            renderCurrentView();
            showToast(`🚌 ${targetEv.title} dönüş yoklamanız onaylandı! Hoş geldiniz.`);
          }
        }
      } catch (err) {
        console.error('Oturum açma hatası:', err);
        setAuthAlert('Profil yüklenirken bir hata oluştu, lütfen sayfayı yenileyin.');
      } finally {
        signingInPromise = null;
      }
    })();
    return signingInPromise;
  }

  function clearSensitiveState() {
    state.currentUserId = null;
    state.users = [];
    state.messages = [];
    state.chatGroups = [];
    state.waivers = [];
    state.returnCheckins = [];
    state.auditLogs = [];
    state.roleRequests = [];
    state.teamApplications = [];
    state.workshop = {};
    state.v3 = {};
    state.v4 = { teamGallery: [], sponsorshipOffers: [], knowledgeProgress: [], filamentSpools: [], pushSubscriptions: [] };
  }

  async function logout() {
    teardownRealtimeChat();
    if (sb) await sb.auth.signOut();
    clearSensitiveState();
    closeModal();
    showAuthPanel('login-form');
    renderApp();
    showToast('Oturum kapatıldı.');
  }

  // ========================================================================
  // UYGULAMA KABUĞU VE NAVİGASYON
  // ========================================================================
  function getLiveNotifications() {
    const u = currentUser();
    if (!u) return [];
    const items = [];

    if (!u.grade) {
      items.push({
        id: 'missing-grade-' + u.id,
        badge: '🎓 Bilgi Eksik',
        badgeClass: 'badge-amber',
        text: 'Sınıf bilginiz henüz seçilmemiş. Lütfen profilinizden veya üst banttan sınıfınızı seçin.',
        time: 'Şimdi',
        jumpTab: 'profile'
      });
    }

    if (isSiteAdmin()) {
      state.roleRequests
        .filter((rq) => rq.status === 'pending')
        .forEach((rq) => {
          const reqUser = state.users.find((x) => x.id === rq.userId);
          items.push({
            id: 'rq-' + rq.id,
            badge: 'Rol İsteği',
            badgeClass: 'badge-amber',
            text: `${reqUser ? reqUser.name : 'Bir üye'}, "${getRoleById(rq.roleId).name}" rolü için onay bekliyor.`,
            time: formatDateTR(rq.createdAt),
            jumpTab: 'admin'
          });
        });

      state.users
        .filter((m) => m.status === 'pending')
        .forEach((m) => {
          items.push({
            id: 'mem-' + m.id,
            badge: 'Üyelik Onayı',
            badgeClass: 'badge-amber',
            text: `${m.name} (${m.studentNo}) üyelik onayı bekliyor.`,
            time: formatDateTR(m.joinedAt),
            jumpTab: 'admin'
          });
        });

      state.messages
        .filter((m) => m.imageUrl && !m.imageApproved)
        .forEach((m) => {
          const s = state.users.find((x) => x.id === m.senderId);
          items.push({
            id: 'img-' + m.id,
            badge: 'Fotoğraf Onayı',
            badgeClass: 'badge-amber',
            text: `${s ? s.name : 'Bir üye'} sohbete fotoğraf gönderdi — onay bekliyor.`,
            time: formatDateTR(m.createdAt),
            jumpTab: 'admin'
          });
        });
    }

    state.roleRequests
      .filter((rq) => rq.userId === u.id && rq.status !== 'pending')
      .slice(0, 3)
      .forEach((rq) => {
        items.push({
          id: 'myrq-' + rq.id,
          badge: rq.status === 'approved' ? 'Rol Onaylandı' : 'Rol Reddedildi',
          badgeClass: rq.status === 'approved' ? 'badge-green' : 'badge-red',
          text: `"${getRoleById(rq.roleId).name}" rol isteğiniz ${rq.status === 'approved' ? 'onaylandı' : 'reddedildi'}.`,
          time: formatDateTR(rq.createdAt),
          jumpTab: 'profile'
        });
      });

    state.announcements.slice(0, 4).forEach((a) => {
      items.push({
        id: 'ann-' + a.id,
        badge: 'Duyuru',
        badgeClass: a.priority === 'important' ? 'badge-red' : 'badge-blue',
        text: a.title,
        time: formatDateTR(a.createdAt),
        jumpTab: 'dashboard'
      });
    });

    // Akış beğeni & yorum bildirimleri
    (state.posts || [])
      .filter((p) => p.authorId === u.id)
      .slice(0, 6)
      .forEach((p) => {
        const otherLikes = (p.likes || []).filter((uid) => uid !== u.id);
        if (otherLikes.length) {
          items.push({
            id: `post-like-${p.id}-${otherLikes.length}`,
            badge: '❤️ Beğeni',
            badgeClass: 'badge-red',
            text: `Gönderin ${otherLikes.length} kişi tarafından beğenildi.`,
            time: formatDateTR(p.createdAt),
            jumpTab: 'feed'
          });
        }
        const otherComments = (p.comments || []).filter((c) => c.userId !== u.id);
        if (otherComments.length) {
          const lastC = otherComments[otherComments.length - 1];
          items.push({
            id: `post-com-${p.id}-${otherComments.length}`,
            badge: '💬 Yorum',
            badgeClass: 'badge-blue',
            text: `${lastC.name} gönderine yorum yaptı: "${String(lastC.text || '').slice(0, 40)}"`,
            time: formatDateTR(lastC.createdAt || p.createdAt),
            jumpTab: 'feed'
          });
        }
      });

    // Yeni grup sohbetine eklenme bildirimleri
    (state.chatGroups || [])
      .filter((g) => g.createdBy !== u.id && (g.memberIds || []).includes(u.id))
      .slice(0, 3)
      .forEach((g) => {
        items.push({
          id: `grp-${g.id}`,
          badge: '👥 Grup',
          badgeClass: 'badge-green',
          text: `"${g.name}" grup sohbetine eklendin.`,
          time: formatDateTR(g.createdAt),
          jumpTab: 'messages'
        });
      });

    state.events
      .filter((e) => e.status === 'upcoming')
      .slice(0, 3)
      .forEach((e) => {
        items.push({
          id: 'ev-' + e.id,
          badge: 'Etkinlik',
          badgeClass: 'badge-blue',
          text: `${e.title} (${formatDateTR(e.date)} • ${e.time})`,
          time: e.location,
          jumpTab: 'events'
        });
      });

    state.tasks
      .filter((t) => t.assigneeId === u.id && t.status !== 'done')
      .slice(0, 3)
      .forEach((t) => {
        items.push({
          id: 'task-' + t.id,
          badge: 'Görev',
          badgeClass: 'badge-amber',
          text: `Sana atanan görev: ${t.title}`,
          time: formatDateTR(t.dueDate),
          jumpTab: 'tasks'
        });
      });

    return items;
  }

  function getSeenNotifIds() {
    try {
      return JSON.parse(localStorage.getItem('mcbu_pik_seen_notifs') || '[]');
    } catch (e) {
      return [];
    }
  }

  function openNotificationsModal() {
    const items = getLiveNotifications();
    const seen = new Set(getSeenNotifIds());

    const html = items.length
      ? `<div class="settings-list">
          ${items
            .map(
              (n) => `
            <div class="settings-row" style="cursor:pointer" data-notif-jump="${n.jumpTab}">
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
                  <span class="badge ${n.badgeClass}">${escapeHtml(n.badge)}</span>
                  ${!seen.has(n.id) ? `<span class="badge badge-blue">Yeni</span>` : ''}
                </div>
                <div style="font-size:0.86rem;font-weight:${seen.has(n.id) ? '500' : '700'}">${escapeHtml(n.text)}</div>
                ${n.time ? `<div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px">${escapeHtml(n.time)}</div>` : ''}
              </div>
              <span style="color:var(--text-muted);font-size:0.85rem">→</span>
            </div>`
            )
            .join('')}
        </div>
        <button type="button" id="btn-mark-notifs-read" class="btn btn-secondary btn-full" style="margin-top:14px">Tümünü Okundu İşaretle</button>`
      : `<div class="empty-state">Şu an yeni bir bildiriminiz bulunmuyor.<br/><span style="font-size:0.78rem">Duyurular, yaklaşan etkinlikler, görevler ve rol istekleri burada görünür.</span></div>`;

    openModal('Bildirimler', html);

    document.querySelectorAll('[data-notif-jump]').forEach((row) => {
      row.addEventListener('click', () => {
        const tab = row.getAttribute('data-notif-jump');
        localStorage.setItem('mcbu_pik_seen_notifs', JSON.stringify(items.map((x) => x.id)));
        closeModal();
        ui.activeTab = tab;
        renderShellChrome();
        renderCurrentView();
      });
    });

    const markBtn = document.getElementById('btn-mark-notifs-read');
    if (markBtn) {
      markBtn.addEventListener('click', () => {
        localStorage.setItem('mcbu_pik_seen_notifs', JSON.stringify(items.map((x) => x.id)));
        renderShellChrome();
        closeModal();
        showToast('Tüm bildirimler okundu olarak işaretlendi.');
      });
    }
  }

  const CHAT_SEEN_KEY = 'mcbu_pik_chat_seen_at';

  function getUnreadChatCount(user) {
    if (!user) return 0;
    const seenAt = localStorage.getItem(CHAT_SEEN_KEY) || '';
    if (!seenAt) return 0;
    const myGroupIds = new Set((state.chatGroups || []).filter((g) => (g.memberIds || []).includes(user.id)).map((g) => g.id));
    return (state.messages || []).filter((m) => {
      if (!m || m.senderId === user.id || !m.createdAt) return false;
      if (m.createdAt <= seenAt) return false;
      if (m.groupId) return myGroupIds.has(m.groupId);
      if (m.recipientId) return m.recipientId === user.id;
      return true;
    }).length;
  }

  function markChatSeen() {
    try {
      const latest = (state.messages || []).reduce((max, m) => (m && m.createdAt > max ? m.createdAt : max), '');
      localStorage.setItem(CHAT_SEEN_KEY, latest || new Date().toISOString());
    } catch (_) {}
  }

  function renderPendingApprovalBanner(user) {
    const banner = document.getElementById('pending-approval-banner');
    if (!banner) return;
    if (!user || user.status !== 'pending') {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }
    const isEn = window.PikI18n && window.PikI18n.getLang() === 'en';
    banner.classList.remove('hidden');
    banner.innerHTML = isEn
      ? `<div>⏳ <strong>Membership Pending Approval:</strong> Your account is awaiting club leadership approval. You will be notified as soon as it is approved.</div>`
      : `<div>⏳ <strong>Üyeliğiniz Onay Bekliyor:</strong> Hesabınız kulüp yönetimi tarafından inceleniyor. Onaylandığında bildirim alacaksınız.</div>`;
  }

  function renderShellChrome() {
    const user = currentUser();
    if (!user) return;
    if (ui.activeTab === 'messages') markChatSeen();
    else if (!localStorage.getItem(CHAT_SEEN_KEY)) markChatSeen();
    const roleLabelText = formatUserRoleNames(user);
    const openTasksCount = state.tasks.filter((t) => t.status !== 'done').length;
    const pendingMembersCount = state.users.filter((u) => u.status === 'pending').length;
    const pendingRoleReqsCount = state.roleRequests.filter((rq) => rq.status === 'pending').length;
    const pendingPhotosCount = state.messages.filter((m) => m.imageUrl && !m.imageApproved).length;
    const adminPendingTotal = pendingMembersCount + pendingRoleReqsCount + pendingPhotosCount;
    const unreadChatCount = ui.activeTab === 'messages' ? 0 : getUnreadChatCount(user);
    const navItems = getNavItems();

    document.getElementById('sidebar-nav').innerHTML = navItems.map((item) => {
      let badge = '';
      if (item.id === 'tasks' && openTasksCount > 0) badge = `<span class="nav-badge">${openTasksCount}</span>`;
      else if (item.id === 'messages' && unreadChatCount > 0) badge = `<span class="nav-badge" style="background:var(--danger)">${unreadChatCount > 99 ? '99+' : unreadChatCount}</span>`;
      else if (item.id === 'admin' && adminPendingTotal > 0) badge = `<span class="nav-badge" style="background:var(--warning)">${adminPendingTotal}</span>`;
      else if (item.id === 'members' && hasPerm('manage_members') && pendingMembersCount > 0) badge = `<span class="nav-badge" style="background:var(--warning)">${pendingMembersCount}</span>`;
      return `<button type="button" class="nav-item ${ui.activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">${item.icon}<span>${item.label}</span>${badge}</button>`;
    }).join('');

    const i18n = window.PikI18n;
    const tr = (k, fb) => (i18n ? i18n.t(k, fb) : fb);

    document.getElementById('sidebar-user').innerHTML = `
      <div class="avatar">${renderAvatarInner(user)}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${escapeHtml(user.name)}</div>
        <div class="sidebar-user-role">${escapeHtml(roleLabelText)}</div>
      </div>
      <button type="button" class="icon-btn" id="sidebar-logout" title="${tr('logout_label', 'Çıkış Yap')}" style="width:34px;height:34px">${ICONS.logout}</button>
    `;
    document.getElementById('sidebar-logout').addEventListener('click', logout);

    const mobileNavItems = isSiteAdmin()
      ? [
          { id: 'dashboard', label: tr('nav_dashboard', 'Ana Sayfa'), icon: ICONS.home },
          { id: 'admin', label: tr('nav_admin', 'Admin'), icon: ICONS.shield },
          { id: 'teams', label: tr('nav_teams', 'Takımlar'), icon: ICONS.rocket },
          { id: 'events', label: tr('nav_events_short', 'Etkinlik'), icon: ICONS.calendar },
          { id: 'messages', label: tr('nav_messages', 'Mesajlar'), icon: ICONS.chat },
          { id: 'members', label: tr('nav_members', 'Üyeler'), icon: ICONS.users }
        ]
      : [
          { id: 'dashboard', label: tr('nav_dashboard', 'Ana Sayfa'), icon: ICONS.home },
          { id: 'teams', label: tr('nav_teams', 'Takımlar'), icon: ICONS.rocket },
          { id: 'events', label: tr('nav_events_short', 'Etkinlik'), icon: ICONS.calendar },
          { id: 'messages', label: tr('nav_messages', 'Mesajlar'), icon: ICONS.chat },
          { id: 'members', label: tr('nav_members', 'Üyeler'), icon: ICONS.users },
          { id: 'profile', label: tr('nav_profile', 'Profil'), icon: ICONS.profile }
        ];

    const bottomNav = document.getElementById('bottom-nav');
    bottomNav.classList.toggle('cols-6', mobileNavItems.length === 6);
    bottomNav.innerHTML = mobileNavItems.map((item) => `
      <button type="button" class="bottom-nav-btn ${ui.activeTab === item.id ? 'active' : ''}" data-nav="${item.id}">${item.icon}<span>${item.label}</span>${item.id === 'messages' && unreadChatCount > 0 ? `<span class="bottom-nav-badge">${unreadChatCount > 9 ? '9+' : unreadChatCount}</span>` : ''}</button>
    `).join('');

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.activeTab = btn.getAttribute('data-nav');
        renderShellChrome();
        renderCurrentView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const activeItem = navItems.find((n) => n.id === ui.activeTab) || navItems[0];
    document.getElementById('topbar-title').textContent = activeItem.id === 'admin' ? tr('topbar_admin', 'Admin Kontrol Merkezi') : activeItem.label;
    document.getElementById('topbar-subtitle').textContent = `${i18n && i18n.getLang() === 'en' ? 'MCBU PIK' : 'MCBÜ PİK'} • ${getUserPrimaryRole(user).name}`;

    const seenIds = new Set(getSeenNotifIds());
    const unreadNotifsCount = getLiveNotifications().filter((n) => !seenIds.has(n.id)).length;
    document.getElementById('btn-notifs').innerHTML = ICONS.bell + (unreadNotifsCount > 0 ? `<span class="notif-dot">${unreadNotifsCount}</span>` : '');
    document.getElementById('btn-profile-shortcut').innerHTML = renderAvatarInner(user);
    renderEmailVerifyBanner(user);
    renderGradeMissingBanner(user);
    renderPendingApprovalBanner(user);
    applyTheme();
  }

  function renderGradeMissingBanner(user) {
    const banner = document.getElementById('grade-missing-banner');
    if (!banner) return;
    if (!user || user.grade) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }
    banner.classList.remove('hidden');
    banner.innerHTML = `
      <div>🎓 <strong>Sınıf bilginizi doldurmanız gerekiyor:</strong> Etkinlik, gezi ve anket istatistikleri için lütfen sınıfınızı seçin.</div>
      <div class="grade-quick-form">
        <select id="quick-grade-select" class="grade-quick-select" aria-label="Sınıf seçin">
          <option value="" disabled selected>Sınıf seç...</option>
          <option value="Hazırlık">Hazırlık</option>
          <option value="1. Sınıf">1. Sınıf</option>
          <option value="2. Sınıf">2. Sınıf</option>
          <option value="3. Sınıf">3. Sınıf</option>
          <option value="4. Sınıf">4. Sınıf</option>
          <option value="Yüksek Lisans / Mezun">Yüksek Lisans / Mezun</option>
        </select>
        <button type="button" id="btn-quick-grade-save" class="btn btn-primary btn-sm">Kaydet ✓</button>
      </div>
    `;

    document.getElementById('btn-quick-grade-save')?.addEventListener('click', async () => {
      const val = (document.getElementById('quick-grade-select')?.value || '').trim();
      if (!val) return showToast('Lütfen önce sınıfınızı seçin.');
      const { error } = await sb.from('profiles').update({ grade: val }).eq('id', user.id);
      if (error) return showToast('Kaydedilemedi: ' + error.message);
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast(`Sınıf bilginiz "${val}" olarak kaydedildi! 🎓`);
    });
  }

  function renderDemographicBreakdown(userIds, fallbackList = []) {
    const deptCounts = {};
    const gradeCounts = {};
    const uniqueIds = Array.from(new Set(userIds || []));
    uniqueIds.forEach((uid) => {
      const u = state.users.find((x) => x.id === uid);
      const fb = fallbackList.find((x) => x.userId === uid);
      const dept = (u && u.department) || (fb && fb.department) || 'Belirtilmedi';
      const grade = (u && u.grade) || 'Belirtilmedi';
      deptCounts[dept] = (deptCounts[dept] || 0) + 1;
      gradeCounts[grade] = (gradeCounts[grade] || 0) + 1;
    });
    const deptEntries = Object.entries(deptCounts).sort((a, b) => b[1] - a[1]);
    const gradeEntries = Object.entries(gradeCounts).sort((a, b) => b[1] - a[1]);
    if (!deptEntries.length && !gradeEntries.length) return '';

    return `
      <div class="demo-breakdown">
        <div>
          <div class="demo-col-title">Bölümlere Göre Katılım</div>
          <div class="demo-pill-list">
            ${deptEntries.map(([k, v]) => `<span class="demo-pill">${escapeHtml(k)}<strong>${v}</strong></span>`).join('')}
          </div>
        </div>
        <div>
          <div class="demo-col-title">Sınıflara Göre Katılım</div>
          <div class="demo-pill-list">
            ${gradeEntries.map(([k, v]) => `<span class="demo-pill">${escapeHtml(k)}<strong>${v}</strong></span>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderEmailVerifyBanner(user) {
    const banner = document.getElementById('email-verify-banner');
    if (!banner) return;
    if (!user || user.emailVerified) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }
    banner.classList.remove('hidden');
    banner.innerHTML = `
      <div>📧 <strong>E-posta adresiniz henüz doğrulanmamış</strong> (${escapeHtml(user.email)}). Hesabınızı doğrulamak için lütfen e-posta onayı yapın.</div>
      <div class="email-verify-actions">
        <button type="button" id="btn-banner-resend-email" class="btn btn-primary btn-sm">Doğrulama Maili Gönder</button>
        <button type="button" id="btn-banner-check-email" class="btn btn-secondary btn-sm">✓ Doğruladım</button>
      </div>
    `;

    document.getElementById('btn-banner-resend-email')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const { error } = await sb.auth.resend({
          type: 'signup',
          email: user.email,
          options: { emailRedirectTo: REDIRECT_URL }
        });
        if (error) {
          showToast('Doğrulama maili gönderilemedi (SMTP ayarını kontrol edin): ' + error.message);
        } else {
          showToast(`${maskEmail(user.email)} adresine doğrulama bağlantısı gönderildi! 📧`);
        }
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('btn-banner-check-email')?.addEventListener('click', async () => {
      const { data } = await sb.auth.getUser();
      if (data && data.user && data.user.email_confirmed_at) {
        await sb.from('profiles').update({ email_verified: true }).eq('id', user.id);
        await syncFromCloud();
        renderShellChrome();
        renderCurrentView();
        showToast('E-posta adresiniz doğrulandı! 🎉');
      } else {
        showToast('E-postanız henüz onaylanmamış görünüyor. Gelen kutunuzdaki bağlantıya tıklayın.');
      }
    });
  }

  // ========================================================================
  // SAYFA 0: SİTE ADMİNİ ÖZEL DASHBOARD
  // ========================================================================
  function renderAdminDashboard() {
    if (!isSiteAdmin()) return `<div class="empty-state">Bu alana erişim için Admin, Başkan veya Başkan Yardımcısı yetkisi gereklidir.</div>`;
    const s = state.settings;
    const totalUsers = state.users.length;
    const verifiedUsers = state.users.filter((u) => u.emailVerified).length;
    const verifiedPct = totalUsers ? Math.round((verifiedUsers / totalUsers) * 100) : 0;
    const pendingUsers = state.users.filter((u) => u.status === 'pending');
    const pendingRoleReqs = state.roleRequests.filter((rq) => rq.status === 'pending');
    const pendingPhotos = state.messages.filter((m) => m.imageUrl && !m.imageApproved);
    const totalRsvps = state.events.reduce((acc, ev) => acc + (ev.attendees ? ev.attendees.length : 0), 0);
    const todoTasks = state.tasks.filter((t) => t.status === 'todo').length;
    const inProgTasks = state.tasks.filter((t) => t.status === 'in_progress').length;
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const totalTasks = state.tasks.length;
    const donePct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const inProgPct = totalTasks ? Math.round((inProgTasks / totalTasks) * 100) : 0;
    const todoPct = totalTasks ? Math.max(0, 100 - donePct - inProgPct) : 0;
    const colorVarMap = { purple: '#608dff', blue: '#2557e8', green: '#10b981', amber: '#f59e0b', red: '#ef4444', gray: '#64748b' };

    const roleChartHtml = state.roles.map((r) => {
      const count = state.users.filter((u) => getUserRoles(u).some((ur) => ur.id === r.id)).length;
      const pct = totalUsers ? Math.round((count / totalUsers) * 100) : 0;
      return `
        <div class="chart-row">
          <div class="chart-label"><span>${escapeHtml(r.name)}</span><span style="color:var(--text-muted)">${count} üye (%${pct})</span></div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${colorVarMap[r.color] || '#2557e8'}"></div></div>
        </div>`;
    }).join('');

    return `
      <section class="admin-hero">
        <div class="hero-top">
          <div>
            <div style="font-size:0.74rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6e9bff;margin-bottom:4px">★ SİTE YÖNETİCİSİ ÖZEL PANELİ</div>
            <div class="hero-greeting">MCBÜ PİK Kontrol Merkezi</div>
            <div class="hero-sub">Supabase bulut veritabanına bağlı canlı yönetim paneli</div>
          </div>
          <span class="hero-pill" style="background:rgba(16,185,129,0.22);color:#6ee7b7">● Bulut Aktif</span>
        </div>
        <div class="admin-actions-row">
          <button type="button" class="admin-chip-btn" id="adm-invite-qr">🔗 Yeni Üye Davet (QR / WhatsApp)</button>
          <button type="button" class="admin-chip-btn" id="adm-new-role">+ Yeni Rol</button>
          <button type="button" class="admin-chip-btn" id="adm-new-ann">+ Duyuru</button>
          <button type="button" class="admin-chip-btn" id="adm-new-event">+ Etkinlik</button>
          <button type="button" class="admin-chip-btn" id="adm-export-csv">📊 Üyeleri Excel (CSV)</button>
          <button type="button" class="admin-chip-btn" id="adm-export-json">💾 Yedek (JSON)</button>
        </div>
      </section>

      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Toplam Üye</span><div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.users}</div></div>
          <div class="stat-value">${totalUsers}</div>
          <div class="stat-trend">${pendingUsers.length} onay bekliyor</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">E-posta Doğrulama</span><div class="stat-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.mail}</div></div>
          <div class="stat-value">%${verifiedPct}</div>
          <div class="stat-trend">${verifiedUsers}/${totalUsers} doğrulanmış</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Etkinlik & Katılım</span><div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.calendar}</div></div>
          <div class="stat-value">${state.events.length}</div>
          <div class="stat-trend">Toplam ${totalRsvps} kayıtlı katılım</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Rol İstekleri</span><div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.shield}</div></div>
          <div class="stat-value">${pendingRoleReqs.length}</div>
          <div class="stat-trend">${state.roles.length} aktif rol</div>
        </div>
      </section>

      <div class="grid-2" style="margin-bottom:14px">
        <div class="card">
          <div class="section-header" style="margin-bottom:14px">
            <h3 class="section-title">Rol Dağılımı</h3>
            <button type="button" class="section-link" id="adm-goto-roles">Rolleri Yönet →</button>
          </div>
          ${roleChartHtml}
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:8px">
            <h3 class="section-title">Görev İlerleme Durumu</h3>
            <span class="badge badge-green">%${donePct} Tamamlandı</span>
          </div>
          <div class="segmented-bar">
            <div style="width:${donePct}%;background:var(--success)"></div>
            <div style="width:${inProgPct}%;background:var(--brand-primary)"></div>
            <div style="width:${todoPct}%;background:var(--warning)"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-secondary)">
            <span>🟢 Biten: <strong>${doneTasks}</strong></span>
            <span>🔵 Süren: <strong>${inProgTasks}</strong></span>
            <span>🟡 Bekleyen: <strong>${todoTasks}</strong></span>
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.86rem">Onay Bekleyen Sohbet Fotoğrafları</strong>
              <span class="badge ${pendingPhotos.length ? 'badge-amber' : 'badge-green'}">${pendingPhotos.length} fotoğraf</span>
            </div>
            ${pendingPhotos.length ? pendingPhotos.map((pm) => {
              const s = state.users.find((u) => u.id === pm.senderId);
              return `
                <div class="audit-item" style="align-items:center">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0">
                    <img src="${escapeHtml(pm.imageUrl)}" alt="Onay bekleyen" style="width:52px;height:52px;border-radius:10px;object-fit:cover;border:1px solid var(--border)" />
                    <div style="min-width:0">
                      <strong>${escapeHtml(s ? s.name : 'Üye')}</strong>
                      <div style="font-size:0.74rem;color:var(--text-muted)">${pm.recipientId ? 'Özel Mesaj' : 'Genel Sohbet'}${pm.body ? ' • ' + escapeHtml(pm.body) : ''}</div>
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-shrink:0">
                    <button type="button" class="btn btn-primary btn-sm" data-approve-photo="${pm.id}">✓ Onayla</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-msg="${pm.id}">✕ Reddet</button>
                  </div>
                </div>`;
            }).join('') : `<div style="font-size:0.8rem;color:var(--text-muted)">Onay bekleyen sohbet fotoğrafı yok.</div>`}
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.86rem">Bekleyen Rol İstekleri</strong>
              <span class="badge ${pendingRoleReqs.length ? 'badge-amber' : 'badge-green'}">${pendingRoleReqs.length} istek</span>
            </div>
            ${pendingRoleReqs.length ? pendingRoleReqs.map((rq) => {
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
                </div>`;
            }).join('') : `<div style="font-size:0.8rem;color:var(--text-muted)">Bekleyen rol isteği yok.</div>`}
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.86rem">Onay Bekleyen Üyeler</strong>
              <span class="badge ${pendingUsers.length ? 'badge-amber' : 'badge-green'}">${pendingUsers.length} kişi</span>
            </div>
            ${pendingUsers.length ? pendingUsers.map((u) => `
              <div class="audit-item">
                <div><strong>${escapeHtml(u.name)}</strong> <span style="color:var(--text-muted)">(${escapeHtml(u.studentNo)})</span></div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="btn btn-primary btn-sm" data-approve-member="${u.id}">Onayla</button>
                  <button type="button" class="btn btn-danger btn-sm" data-remove-member="${u.id}">Reddet</button>
                </div>
              </div>`).join('') : `<div style="font-size:0.8rem;color:var(--text-muted)">Onay bekleyen başvuru yok.</div>`}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="section-title" style="margin-bottom:10px">Site Ayarları & Kayıt Kontrolü</h3>
          <div class="settings-list" style="margin-bottom:12px">
            <div class="settings-row">
              <div><div style="font-weight:600;font-size:0.86rem">🛠️ Bakım / Güncelleme Ekranı</div><div style="font-size:0.75rem;color:var(--text-muted)">Açıldığında ziyaretçiler “Size daha iyi hizmet verebilmek için sitemizi güncelliyoruz” ekranını görür</div></div>
              <button type="button" id="adm-toggle-maint" class="switch ${isMaintenanceModeOn() ? 'on' : ''}"></button>
            </div>
            <div class="settings-row">
              <div><div style="font-weight:600;font-size:0.86rem">Yeni Üye Kayıtları Açık</div><div style="font-size:0.75rem;color:var(--text-muted)">Kapatılırsa dışarıdan yeni hesap açılamaz</div></div>
              <button type="button" id="adm-toggle-reg" class="switch ${s.allowRegistration ? 'on' : ''}"></button>
            </div>
            <div class="settings-row">
              <div><div style="font-weight:600;font-size:0.86rem">Üyelik Onayı Zorunlu</div><div style="font-size:0.75rem;color:var(--text-muted)">Yeni kayıtlar admin onayına düşsün</div></div>
              <button type="button" id="adm-toggle-approval" class="switch ${s.requireApproval ? 'on' : ''}"></button>
            </div>
          </div>
          <form id="adm-settings-form">
            <div class="form-group">
              <label class="form-label" for="adm-banner-input">${isMaintenanceModeOn() ? 'Bakım / Güncelleme Ekranı Mesajı' : 'Site Üst Duyuru Bandı'}</label>
              <input id="adm-banner-input" class="form-input" type="text" value="${escapeHtml(isMaintenanceModeOn() ? getMaintenanceMessage() : (s.maintenanceBanner || ''))}" placeholder="Örn: Sizin için sitemizi güncelliyoruz, birazdan buradayız!" />
            </div>
            <button type="submit" class="btn btn-primary btn-full btn-sm">Site Ayarlarını Kaydet</button>
          </form>
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:8px">
            <h3 class="section-title">Son İşlem Kayıtları</h3>
            <span class="badge badge-gray">Son ${Math.min(state.auditLogs.length, 8)}</span>
          </div>
          ${state.auditLogs.length ? state.auditLogs.slice(0, 8).map((l) => `
            <div class="audit-item">
              <div><span class="badge badge-blue" style="margin-right:6px">${escapeHtml(l.action)}</span><span>${escapeHtml(l.detail)}</span>
              <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px">${escapeHtml(l.actor)}</div></div>
              <span style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap">${escapeHtml(l.time)}</span>
            </div>`).join('') : `<div class="empty-state" style="padding:20px">Henüz sistem hareketi kaydedilmedi.</div>`}
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">📜 Geçmiş Etkinlikler & Katılım Verileri</h3>
            <p style="font-size:0.76rem;color:var(--text-muted)">Yalnızca Admin, Başkan ve Başkan Yardımcısı görebilir — kimin katıldığı, yoklama ve istatistikler</p>
          </div>
          <button type="button" class="section-link" id="adm-goto-past-events">Tümünü Gör →</button>
        </div>
        ${(() => {
          const pastEvents = state.events.filter((ev) => isPastEvent(ev)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          if (!pastEvents.length) {
            return `<div class="empty-state" style="padding:20px">Henüz tamamlanmış veya tarihi geçmiş etkinlik bulunmuyor.</div>`;
          }
          return pastEvents.slice(0, 8).map((ev) => {
            const waivers = getEventWaivers(ev.id);
            const totalParticipants = new Set([...(ev.attendees || []), ...waivers.map((w) => w.userId)]).size;
            const surveys = (state.eventSurveys || []).filter((sv) => sv.eventId === ev.id);
            const avgScore = surveys.length ? (surveys.reduce((acc, sv) => acc + sv.overall, 0) / surveys.length).toFixed(1) : null;
            return `
              <div class="audit-item" style="align-items:center">
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong>${escapeHtml(ev.title)}</strong>
                    <span class="badge badge-gray">${escapeHtml(ev.category)}</span>
                  </div>
                  <div style="font-size:0.75rem;color:var(--text-muted);margin-top:3px">
                    📅 ${formatDateTR(ev.date)} • 👥 <strong>${totalParticipants}</strong> katılımcı • ✍️ ${waivers.length} QR imza${avgScore ? ` • ⭐ ${avgScore}/5` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0">
                  <button type="button" class="btn btn-primary btn-sm" data-event-report="${ev.id}">📊 Katılımcılar</button>
                </div>
              </div>`;
          }).join('');
        })()}
      </div>
      ${window.PikModulesV3 ? window.PikModulesV3.renderLeadershipSuite(getV3Context()) : ''}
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
    const banner = isMaintenanceModeOn()
      ? (isSiteAdmin() ? '🛠️ Bakım / Güncelleme Modu Aktif — Üyeler şu an güncelleme ekranını görüyor.' : '')
      : getPublicBannerText();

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
          <div class="stat-header"><span class="stat-label">Aktif Üye</span><div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.users}</div></div>
          <div class="stat-value">${activeMembers}</div>
          <div class="stat-trend">Toplam ${state.users.length} kayıt</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Yaklaşan Etkinlik</span><div class="stat-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.calendar}</div></div>
          <div class="stat-value">${upcomingEvents.length}</div>
          <div class="stat-trend">Aktif dönem takvimi</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Açık Görev</span><div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.tasks}</div></div>
          <div class="stat-value">${openTasks.length}</div>
          <div class="stat-trend">Sana atanan: ${myTasks.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-header"><span class="stat-label">Tamamlanma</span><div class="stat-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.check}</div></div>
          <div class="stat-value">%${completionRate}</div>
          <div class="stat-trend">${doneTasks}/${state.tasks.length} görev bitti</div>
        </div>
      </section>

      <section class="quick-actions">
        <button type="button" class="quick-btn" id="qa-task"><div class="quick-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.tasks}</div><span>Yeni Görev</span></button>
        <button type="button" class="quick-btn" id="qa-event"><div class="quick-icon" style="background:var(--brand-soft);color:var(--brand-primary)">${ICONS.calendar}</div><span>${hasPerm('manage_events') ? 'Etkinlik Ekle' : 'Etkinlikler'}</span></button>
        <button type="button" class="quick-btn" id="qa-ann"><div class="quick-icon" style="background:var(--warning-soft);color:var(--warning)">${ICONS.megaphone}</div><span>${hasPerm('manage_announcements') ? 'Duyuru Yap' : 'Bildirimler'}</span></button>
        <button type="button" class="quick-btn" id="qa-card"><div class="quick-icon" style="background:var(--success-soft);color:var(--success)">${ICONS.shield}</div><span>${hasPerm('manage_roles') ? 'Roller' : 'Rol İste'}</span></button>
      </section>

      <div class="grid-2">
        <div>
          <div class="section-header">
            <h2 class="section-title">Son Duyurular</h2>
            ${hasPerm('manage_announcements') ? `<button type="button" class="section-link" id="btn-new-ann">+ Duyuru Ekle</button>` : ''}
          </div>
          <div class="stack">${state.announcements.map((a) => renderAnnouncementCard(a)).join('') || `<div class="empty-state">Henüz duyuru yok.</div>`}</div>
        </div>
        <div class="stack">
          <div>
            <div class="section-header"><h2 class="section-title">Sıradaki Etkinlik</h2><button type="button" class="section-link" data-jump="events">Tümü →</button></div>
            ${nextEvent ? renderEventCard(nextEvent) : `<div class="empty-state">Yaklaşan etkinlik bulunmuyor.</div>`}
          </div>
          <div>
            <div class="section-header"><h2 class="section-title">Açık Görevler</h2><button type="button" class="section-link" data-jump="tasks">Tümü →</button></div>
            <div class="stack">${openTasks.slice(0, 3).map((t) => renderTaskCard(t)).join('') || `<div class="empty-state">Tüm görevler tamamlandı! 🎉</div>`}</div>
          </div>
          <div class="card">
            <div class="section-header" style="margin-bottom:10px">
              <h2 class="section-title" style="font-size:1rem">🏆 Aktif Üye Liderlik Tablosu</h2>
              <button type="button" class="section-link" data-jump="members">Üyeler →</button>
            </div>
            <div class="leaderboard-list">
              ${getLeaderboard().slice(0, 5).map((entry, idx) => `
                <button type="button" class="leaderboard-row" data-view-profile="${entry.user.id}">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0">
                    <span class="leaderboard-rank ${idx < 3 ? 'top-' + (idx + 1) : ''}">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</span>
                    <div class="avatar" style="width:32px;height:32px;font-size:0.72rem">${renderAvatarInner(entry.user)}</div>
                    <div style="min-width:0;text-align:left">
                      <div style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(entry.user.name)}</div>
                      <div style="font-size:0.7rem;color:var(--text-muted)">${entry.badges.slice(0, 2).join(' • ') || 'MCBÜ PİK Üyesi'}</div>
                    </div>
                  </div>
                  <span class="badge badge-blue">${entry.score} puan</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function getMemberScore(u) {
    if (!u) return 0;
    const evPts = state.events.filter((e) => e.attendees.includes(u.id)).length * 20;
    const waiverPts = (state.waivers || []).filter((w) => w.userId === u.id).length * 10;
    const taskPts = state.tasks.filter((t) => t.assigneeId === u.id && t.status === 'done').length * 15;
    const myPosts = (state.posts || []).filter((p) => p.authorId === u.id);
    const postPts = myPosts.length * 10 + myPosts.reduce((acc, p) => acc + (p.likes || []).length * 2, 0);
    return evPts + waiverPts + taskPts + postPts;
  }

  function getMemberBadges(u) {
    if (!u) return [];
    const badges = [];
    const evCount = state.events.filter((e) => e.attendees.includes(u.id)).length;
    const doneTasks = state.tasks.filter((t) => t.assigneeId === u.id && t.status === 'done').length;
    const postCount = (state.posts || []).filter((p) => p.authorId === u.id).length;
    if (evCount >= 1) badges.push('🚌 Gezgin');
    if (postCount >= 1) badges.push('📸 İçerik Üreticisi');
    if (doneTasks >= 2) badges.push('⚡ Görev Canavarı');
    if (getMemberScore(u) >= 80) badges.push('🏆 PİK Yıldızı');
    if (!badges.length) badges.push('🎯 Yeni Üye');
    return badges;
  }

  function getLeaderboard() {
    if (window.PikModulesV4 && typeof window.PikModulesV4.computeMemberGamification === 'function') {
      const ctx = getV3Context();
      return state.users
        .map((u) => {
          const g = window.PikModulesV4.computeMemberGamification(ctx, u);
          return {
            user: u,
            score: Number(g.score) || 0,
            badges: Array.isArray(g.badges) ? g.badges : []
          };
        })
        .sort((a, b) => b.score - a.score);
    }
    return state.users
      .map((u) => ({ user: u, score: getMemberScore(u), badges: getMemberBadges(u) }))
      .sort((a, b) => b.score - a.score);
  }

  function getEventCountdown(ev) {
    if (!ev || ev.status !== 'upcoming' || !ev.date) return '';
    const timePart = (ev.time && /^\d{2}:\d{2}/.test(ev.time)) ? ev.time.slice(0, 5) : '09:00';
    const dt = new Date(`${ev.date}T${timePart}:00`);
    if (Number.isNaN(dt.getTime())) return '';
    const diffMs = dt.getTime() - Date.now();
    if (diffMs <= 0) return '🔴 Etkinlik Zamanı';
    const totalMins = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    const mins = totalMins % 60;
    if (days > 0) return `⏱️ ${days}g ${hours}s kaldı`;
    return `⏱️ ${hours}s ${mins}dk kaldı`;
  }

  function downloadEventIcs(ev) {
    const cleanDate = String(ev.date || '').replace(/-/g, '');
    const timeStr = (ev.time && /^\d{2}:\d{2}/.test(ev.time)) ? ev.time.slice(0, 5).replace(':', '') + '00' : '100000';
    const endHour = String(Math.min(23, Number(timeStr.slice(0, 2)) + 2)).padStart(2, '0') + timeStr.slice(2);
    const esc = (s) => String(s || '').replace(/[\r\n]+/g, ' ').replace(/[,;]/g, ' ');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MCBU PIK//Portal//TR',
      'BEGIN:VEVENT',
      `UID:${ev.id}@mcbupik.org`,
      `DTSTART:${cleanDate}T${timeStr}`,
      `DTEND:${cleanDate}T${endHour}`,
      `SUMMARY:${esc(ev.title)} (MCBÜ PİK)`,
      `DESCRIPTION:${esc(ev.description)}`,
      `LOCATION:${esc(ev.location)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    downloadFile(`mcbu-pik-${cleanDate}.ics`, ics, 'text/calendar;charset=utf-8;');
    showToast('Takvim dosyası (.ics) indirildi! 📅');
  }

  function renderAnnouncementCard(ann) {
    const user = currentUser();
    const author = state.users.find((u) => u.id === ann.authorId);
    const liked = ann.likes.includes(user.id);
    const badgeMap = { important: ['badge-red', 'Önemli'], event: ['badge-purple', 'Etkinlik'], general: ['badge-blue', 'Genel'] };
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
          <button type="button" class="btn btn-sm ${liked ? 'btn-primary' : 'btn-secondary'}" data-like-ann="${ann.id}">👍 ${ann.likes.length}</button>
        </div>
      </article>`;
  }

  // ========================================================================
  // SAYFA 2: ETKİNLİKLER, SAYFA 3: GÖREVLER, SAYFA 4: ÜYELER, SAYFA 5: PROFİL
  // ========================================================================
  function renderEvents() {
    const user = currentUser();
    const canSeePast = isSiteAdmin();
    if (!canSeePast && ui.eventFilter === 'completed') ui.eventFilter = 'all';

    const pastCount = state.events.filter((e) => isPastEvent(e)).length;
    let list = canSeePast ? state.events.slice() : state.events.filter((e) => !isPastEvent(e));
    if (ui.eventFilter === 'upcoming') list = list.filter((e) => !isPastEvent(e));
    if (ui.eventFilter === 'joined') list = list.filter((e) => e.attendees.includes(user.id));
    if (ui.eventFilter === 'completed' && canSeePast) list = state.events.filter((e) => isPastEvent(e));

    const filterChips = canSeePast
      ? [['all', 'Tümü'], ['upcoming', 'Yaklaşan'], ['joined', 'Katıldıklarım'], ['completed', `📜 Geçmiş Etkinlikler (${pastCount})`]]
      : [['all', 'Tümü'], ['upcoming', 'Yaklaşan'], ['joined', 'Katıldıklarım']];

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Kulüp Etkinlikleri</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">${canSeePast ? 'Aktif etkinlikler, geçmiş etkinlik arşivi ve katılım verileri' : 'Katılım durumunu tek dokunuşla yönet'}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-download-club-ics">${window.PikI18n ? window.PikI18n.t('btn_calendar_sub', '📅 Tüm Takvime Abone Ol (.ics)') : '📅 Tüm Takvime Abone Ol (.ics)'}</button>
          <button type="button" class="btn btn-outline btn-sm" data-ev-viewmode="${ui.eventViewMode === 'calendar' ? 'list' : 'calendar'}">${ui.eventViewMode === 'calendar' ? '📋 Liste Görünümü' : '🗓️ Aylık Takvim'}</button>
          ${hasPerm('manage_events') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-event">+ Etkinlik</button>` : ''}
        </div>
      </div>
      <div class="filter-row">
        ${filterChips.map(([id, label]) => `<button type="button" class="chip ${ui.eventFilter === id ? 'active' : ''}" data-efilter="${id}">${label}</button>`).join('')}
      </div>
      ${ui.eventViewMode === 'calendar' && window.PikModulesV3
        ? window.PikModulesV3.renderEventsCalendar(getV3Context(), list)
        : `<div class="grid-2">${list.map((e) => renderEventCard(e)).join('') || `<div class="empty-state">Etkinlik bulunamadı.</div>`}</div>`}`;
  }

  function renderEventCard(ev) {
    const user = currentUser();
    const joined = ev.attendees.includes(user.id);
    const past = isPastEvent(ev);
    const { day, month } = getDayMonth(ev.date);
    const waivers = getEventWaivers(ev.id);
    const waitRows = ((state.v3 && state.v3.waitlist) || []).filter((w) => w.event_id === ev.id);
    const myWaitPos = waitRows.findIndex((w) => w.user_id === user.id);
    const isWaitlisted = myWaitPos >= 0;
    const isFull = ev.attendees.length >= ev.capacity;
    const uniqueParticipantCount = new Set([...(ev.attendees || []), ...waivers.map((w) => w.userId)]).size;
    const pct = Math.min(100, Math.round((uniqueParticipantCount / Math.max(1, ev.capacity)) * 100));
    return `
      <article class="event-card">
        <div class="event-top">
          <div class="event-date-box"><span class="event-date-day">${day}</span><span class="event-date-month">${month}</span></div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="badge ${past ? 'badge-gray' : 'badge-blue'}">${escapeHtml(ev.category)}</span>
                ${past ? `<span class="badge badge-amber">Geçmiş Etkinlik</span>` : ''}
                ${ev.waitlistCapacity > 0 ? `<span class="badge badge-purple">Yedek: ${waitRows.length}/${ev.waitlistCapacity}</span>` : ''}
                ${!past && getEventCountdown(ev) ? `<span class="countdown-pill">${getEventCountdown(ev)}</span>` : ''}
              </div>
              ${hasPerm('manage_events') ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-event="${ev.id}">${ICONS.trash}</button>` : ''}
            </div>
            <h3 style="font-size:0.98rem;font-weight:800;line-height:1.3">${escapeHtml(ev.title)}</h3>
            <div class="event-meta">
              <span>${ICONS.clock} ${escapeHtml(ev.time)}</span>
              <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location + ' Manisa')}" target="_blank" rel="noopener noreferrer" class="map-link" title="Google Haritalar'da Aç">${ICONS.pin} ${escapeHtml(ev.location)}</a>
            </div>
          </div>
        </div>
        <p style="font-size:0.83rem;color:var(--text-secondary)">${escapeHtml(ev.description)}</p>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);margin-bottom:5px"><span>Katılımcı Doluluk</span><strong>${uniqueParticipantCount} / ${ev.capacity}</strong></div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="event-footer">
          <span class="badge ${joined ? 'badge-green' : isWaitlisted ? 'badge-amber' : 'badge-gray'}">${joined ? '✓ Kayıtlısın' : isWaitlisted ? `⏳ Yedek #${myWaitPos + 1}` : past ? 'Tamamlandı' : 'Kayıt Açık'}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${!past ? `<button type="button" class="btn btn-sm btn-secondary" data-add-ics="${ev.id}" title="iPhone / Google Takvime Ekle">📅 Takvim</button>` : ''}
            ${!past && hasPerm('manage_events') ? `<button type="button" class="btn btn-sm btn-secondary" data-trip-qr-share="${ev.id}">📷 Gezi QR</button>` : ''}
            ${isClubStaff() && (ev.waitlistCapacity > 0 || waitRows.length > 0) ? `<button type="button" class="btn btn-sm btn-secondary" data-event-wl="${ev.id}">⏳ Yedek (${waitRows.length})</button>` : ''}
            ${isSiteAdmin() ? `<button type="button" class="btn btn-sm btn-primary" data-event-report="${ev.id}">📊 Katılımcılar (${uniqueParticipantCount})</button>` : ''}
            ${isSiteAdmin() ? `<button type="button" class="btn btn-sm btn-outline" data-trip-report="${ev.id}">📋 Yoklama (${waivers.length})</button>` : ''}
            ${isClubStaff() ? `<button type="button" class="btn btn-sm btn-secondary" data-v4-bulk-certs="${ev.id}">📜 Toplu Belgeler</button>` : ''}
            <button type="button" class="btn btn-sm btn-secondary" data-event-fb="${ev.id}">⭐ Değerlendir</button>
            <button type="button" class="btn btn-sm btn-secondary" data-event-hub="${ev.id}">📸 Albüm</button>
            ${!past ? `<button type="button" class="btn btn-sm ${joined || isWaitlisted ? 'btn-outline' : 'btn-primary'}" data-rsvp="${ev.id}">${joined ? 'Katılımı İptal Et' : isWaitlisted ? 'Yedekten Çık' : (isFull && ev.waitlistCapacity > 0 ? '⏳ Yedek Listeye Gir' : 'Etkinliğe Katıl')}</button>` : ''}
          </div>
        </div>
      </article>`;
  }

  function openNewProjectBoardModal() {
    openModal('Proje & Ekip İlanı Aç', `
      <form id="modal-project-board-form">
        <div class="form-group">
          <label class="form-label" for="pb-title">Proje Adı *</label>
          <input id="pb-title" class="form-input" maxlength="90" placeholder="Örn: Otonom İHA — TEKNOFEST 2027" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pb-cat">Kategori</label>
            <select id="pb-cat" class="form-select">
              <option value="Vorion Robotics">Vorion Robotics</option>
              <option value="A2 Stardust">A2 Stardust</option>
              <option value="UARTEK Rover Team">UARTEK Rover Team</option>
              <option value="TEKNOFEST">TEKNOFEST</option>
              <option value="TÜBİTAK 2209">TÜBİTAK 2209</option>
              <option value="ÜNİDES">ÜNİDES</option>
              <option value="MECHATHON">MECHATHON</option>
              <option value="Girişim / Ar-Ge">Girişim / Ar-Ge</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pb-roles">Aranan Ekip Arkadaşları *</label>
            <input id="pb-roles" class="form-input" placeholder="Örn: 1 Yazılım, 1 Mekatronik" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="pb-desc">Proje Özeti *</label>
          <textarea id="pb-desc" class="form-textarea" rows="3" placeholder="Projenin amacını ve hangi alanlarda destek aradığını yaz..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">🤝 İlanı Yayınla</button>
      </form>
    `);

    document.getElementById('modal-project-board-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('pb-title').value.trim();
      const category = document.getElementById('pb-cat').value;
      const neededRoles = document.getElementById('pb-roles').value.trim();
      const description = document.getElementById('pb-desc').value.trim();
      if (!title || !neededRoles || !description) return showToast('Lütfen tüm alanları doldurun.');
      const { error } = await sb.from('project_boards').insert({
        author_id: currentUser().id,
        title,
        category,
        needed_roles: neededRoles,
        description
      });
      if (error) return showToast('İlan eklenemedi: ' + error.message);
      await syncFromCloud();
      closeModal();
      renderCurrentView();
      showToast('Proje ekip ilanın yayınlandı! 🤝');
    });
  }

  function renderProjectBoardsSection() {
    const me = currentUser();
    const teamFilter = ui.taskTeamFilter || 'all';
    const list = (state.projectBoards || []).filter((b) =>
      teamFilter === 'all' || normalizeTeam(b.category) === teamFilter
    );
    return `
      <div class="grid-2">
        ${list.length ? list.map((b) => {
          const author = state.users.find((u) => u.id === b.authorId);
          const applied = (b.applicants || []).includes(me.id);
          const isOwner = b.authorId === me.id;
          const applicantUsers = (b.applicants || []).map((id) => state.users.find((u) => u.id === id)).filter(Boolean);
          return `
            <article class="project-board-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <span class="badge badge-blue">${escapeHtml(b.category)}</span>
                ${isOwner || isSiteAdmin() ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-board="${b.id}" title="İlanı Sil">${ICONS.trash}</button>` : ''}
              </div>
              <h3 style="font-size:1rem;font-weight:800">${escapeHtml(b.title)}</h3>
              <p style="font-size:0.83rem;color:var(--text-secondary);line-height:1.5">${escapeHtml(b.description)}</p>
              <div style="font-size:0.78rem"><strong>Aranan:</strong> <span style="color:var(--brand-primary);font-weight:700">${escapeHtml(b.neededRoles)}</span></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid var(--border);flex-wrap:wrap">
                <button type="button" class="link-btn" data-view-profile="${b.authorId}">👤 ${escapeHtml(author ? author.name : 'Üye')}</button>
                ${!isOwner ? `<button type="button" class="btn btn-sm ${applied ? 'btn-outline' : 'btn-primary'}" data-apply-board="${b.id}">${applied ? '✓ Başvurdun (Geri Al)' : '✋ Ekibe Başvur'}</button>` : `<span class="badge badge-green">Senin İlanın (${applicantUsers.length} başvuru)</span>`}
              </div>
              ${(isOwner || isSiteAdmin()) && applicantUsers.length ? `
                <div style="padding-top:8px;border-top:1px dashed var(--border)">
                  <div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);margin-bottom:6px">Başvuranlar (${applicantUsers.length})</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    ${applicantUsers.map((au) => `<button type="button" class="btn btn-secondary btn-sm" data-view-profile="${au.id}">👤 ${escapeHtml(au.name)}</button>`).join('')}
                  </div>
                </div>
              ` : ''}
            </article>
          `;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Henüz proje ekip ilanı yok. TEKNOFEST / TÜBİTAK / ÜNİDES projen için ilk ilanı sen aç! 🤝</div>`}
      </div>
    `;
  }

  function renderTasks() {
    const sub = ui.taskSubTab || 'tasks';
    const teamFilter = ui.taskTeamFilter || 'all';
    const teamChips = [
      ['all', 'Tüm Takımlar'],
      ['Vorion Robotics', '🤖 Vorion Robotics'],
      ['A2 Stardust', '🚀 A2 Stardust'],
      ['UARTEK Rover Team', '🛞 UARTEK Rover']
    ];
    let list = state.tasks.slice();
    if (ui.taskFilter !== 'all') list = list.filter((t) => t.status === ui.taskFilter);
    if (teamFilter !== 'all') list = list.filter((t) => normalizeTeam(t.team) === teamFilter);
    return `
      <div class="section-header">
        <div><h2 class="section-title">Görev & Proje Ekip Panosu</h2><p style="font-size:0.8rem;color:var(--text-muted)">Kulüp görevlerini ve teknoloji takımlarının çalışmalarını takip et</p></div>
        ${sub === 'boards'
          ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-board">+ Proje İlanı</button>`
          : `<button type="button" class="btn btn-primary btn-sm" id="btn-create-task">+ Yeni Görev</button>`}
      </div>
      <div class="sub-tabs">
        <button type="button" class="sub-tab ${sub === 'tasks' ? 'active' : ''}" data-tsub="tasks">📋 Görev Takibi (${state.tasks.length})</button>
        <button type="button" class="sub-tab ${sub === 'boards' ? 'active' : ''}" data-tsub="boards">🤝 Proje & Ekip Panosu (${(state.projectBoards || []).length})</button>
      </div>
      <div class="filter-row" style="margin-bottom:8px">
        ${teamChips.map(([id, label]) => `<button type="button" class="chip ${teamFilter === id ? 'active' : ''}" data-task-team="${escapeHtml(id)}">${label}</button>`).join('')}
      </div>
      ${sub === 'boards' ? renderProjectBoardsSection() : `
        <div class="filter-row">
          ${[['all', 'Tümü'], ['todo', 'Yapılacak'], ['in_progress', 'Devam Ediyor'], ['done', 'Tamamlandı']]
            .map(([id, label]) => `<button type="button" class="chip ${ui.taskFilter === id ? 'active' : ''}" data-tfilter="${id}">${label}</button>`).join('')}
        </div>
        <div class="stack">${list.map((t) => renderTaskCard(t)).join('') || `<div class="empty-state">Bu filtrede görev bulunmuyor.</div>`}</div>
      `}`;
  }

  function renderTaskCard(task) {
    const assignee = state.users.find((u) => u.id === task.assigneeId);
    const isDone = task.status === 'done';
    const prioMap = { high: ['badge-red', 'Yüksek Öncelik'], medium: ['badge-amber', 'Orta'], low: ['badge-gray', 'Düşük'] };
    const [pClass, pText] = prioMap[task.priority] || prioMap.medium;
    return `
      <div class="task-card ${isDone ? 'done' : ''}">
        <button type="button" class="task-check ${isDone ? 'checked' : ''}" data-toggle-task="${task.id}">${isDone ? ICONS.check : ''}</button>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${hasPerm('manage_tasks') || task.assigneeId === currentUser().id ? `<button type="button" class="icon-btn" style="width:28px;height:28px" data-del-task="${task.id}">${ICONS.trash}</button>` : ''}
          </div>
          ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-tags">
            <span class="badge ${pClass}">${pText}</span>
            ${task.team ? `<span class="badge badge-blue">${escapeHtml(task.team)}</span>` : ''}
            <span style="font-size:0.74rem;color:var(--text-muted)">👤 ${escapeHtml(assignee ? assignee.name : 'Atanmadı')}</span>
            <span style="font-size:0.74rem;color:var(--text-muted)">📅 ${formatDateTR(task.dueDate)}</span>
          </div>
        </div>
      </div>`;
  }

  // ========================================================================
  // SAYFA 2.5: KULÜP TEKNOLOJİ TAKIMLARI MERKEZİ (VORION, A2 STARDUST, UARTEK)
  // ========================================================================
  function openTeamApplyModal(team) {
    const me = currentUser();
    if (!me || !team) return;
    const existingApp = (state.teamApplications || []).find((a) => a.teamId === team.id && a.userId === me.id);
    const subteams = Array.isArray(team.subteams) ? team.subteams : [];
    const statusMap = {
      pending: ['badge-amber', '⏳ İnceleniyor (Bekliyor)'],
      interview: ['badge-blue', '💬 Mülakat Aşamasında'],
      accepted: ['badge-green', '✓ Takıma Kabul Edildin!'],
      rejected: ['badge-red', '✕ Değerlendirildi (Kabul Edilmedi)']
    };

    if (existingApp) {
      const [stCls, stTxt] = statusMap[existingApp.status] || statusMap.pending;
      openModal(`${team.name} — Başvuru Durumun`, `
        <div class="card" style="margin-bottom:12px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <strong>${team.icon || '🚀'} ${escapeHtml(team.name)}</strong>
            <span class="badge ${stCls}">${stTxt}</span>
          </div>
          <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:6px"><strong>Seçilen Alt Ekip:</strong> ${escapeHtml(existingApp.subteam || 'Genel')}</div>
          ${existingApp.experienceNote ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:6px">"${escapeHtml(existingApp.experienceNote)}"</div>` : ''}
          ${safeExternalUrl(existingApp.portfolioUrl) ? `<a href="${escapeHtml(safeExternalUrl(existingApp.portfolioUrl))}" target="_blank" rel="noopener noreferrer" class="social-pill">🔗 Portföy / GitHub</a>` : ''}
        </div>
        ${existingApp.status === 'pending' ? `<button type="button" id="btn-withdraw-team-app" class="btn btn-danger btn-full btn-sm">Başvuruyu Geri Çek</button>` : ''}
      `);
      document.getElementById('btn-withdraw-team-app')?.addEventListener('click', async () => {
        await sb.from('team_applications').delete().eq('id', existingApp.id);
        await syncFromCloud();
        closeModal();
        renderCurrentView();
        showToast('Takım başvurunuz geri çekildi.');
      });
      return;
    }

    openModal(`${team.icon || '🚀'} ${team.name} — Takım Başvurusu`, `
      <p style="font-size:0.83rem;color:var(--text-secondary);margin-bottom:12px;line-height:1.5">
        Katılmak istediğin alt ekibi seç ve kısa deneyim notunu paylaş. Başvurun <strong>${escapeHtml(team.name)} Kaptanı</strong> ve kulüp yönetimine iletilir.
      </p>
      <form id="modal-team-apply-form">
        <div class="form-group">
          <label class="form-label" for="ta-subteam">Alt Çalışma Grubu *</label>
          <select id="ta-subteam" class="form-select" required>
            ${subteams.map((st) => `<option value="${escapeHtml(st.name)}">${escapeHtml(st.name)}</option>`).join('') || `<option value="Genel">Genel</option>`}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="ta-note">Deneyim & İlgi Alanların *</label>
          <textarea id="ta-note" class="form-textarea" rows="3" maxlength="500" placeholder="Kullandığın yazılımlar (SolidWorks, Altium, STM32, ROS, ANSYS vb.) veya öğrenmek istediğin alanlar..." required></textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="ta-portfolio">GitHub / LinkedIn / Portföy (İsteğe Bağlı, https://)</label>
          <input id="ta-portfolio" class="form-input" type="url" placeholder="https://github.com/kullanici" />
        </div>
        <button type="submit" class="btn btn-primary btn-full">✋ Başvuruyu Gönder</button>
      </form>
    `);

    document.getElementById('modal-team-apply-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const subteam = document.getElementById('ta-subteam').value;
      const experienceNote = document.getElementById('ta-note').value.trim();
      const rawUrl = document.getElementById('ta-portfolio').value.trim();
      const portfolioUrl = rawUrl ? safeExternalUrl(rawUrl) : '';
      if (rawUrl && !portfolioUrl) {
        return showToast('Portföy bağlantısı geçerli bir https:// adresi olmalıdır.');
      }
      if (!experienceNote) return showToast('Lütfen kısa bir deneyim / motivasyon notu yazın.');

      const { error } = await sb.from('team_applications').insert({
        team_id: team.id,
        user_id: me.id,
        subteam,
        experience_note: experienceNote,
        portfolio_url: portfolioUrl,
        status: 'pending'
      });
      if (error) {
        return showToast('Başvuru kaydedilemedi: ' + (error.message || 'Veritabanı göçü henüz uygulanmamış olabilir.'));
      }
      await logAudit('Takım Başvurusu', `${me.name} → ${team.name} (${subteam})`);
      sendLeadershipPush('🚀 Yeni Takım Başvurusu', `${me.name} → ${team.name} (${subteam}) takımına başvurdu.`);
      await syncFromCloud();
      closeModal();
      renderCurrentView();
      showToast(`${team.name} başvurunuz alındı! 🚀`);
    });
  }

  function openTeamApplicationsModal(team) {
    if (!canManageTeam(team)) {
      return showToast('Bu takımın başvurularını yalnızca Takım Kaptanı veya Admin/Başkan/Başkan Yardımcısı yönetebilir.');
    }
    const apps = (state.teamApplications || []).filter((a) => a.teamId === team.id);
    const statusLabel = {
      pending: ['badge-amber', 'Bekliyor'],
      interview: ['badge-blue', 'Mülakat'],
      accepted: ['badge-green', 'Kabul Edildi'],
      rejected: ['badge-red', 'Reddedildi']
    };

    openModal(`📋 ${team.name} — Başvurular (${apps.length})`, `
      <div class="attendance-list">
        ${apps.length ? apps.map((app) => {
          const applicant = state.users.find((u) => u.id === app.userId);
          const [stCls, stTxt] = statusLabel[app.status] || statusLabel.pending;
          const safePort = safeExternalUrl(app.portfolioUrl);
          return `
            <div class="attendance-row" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                <div>
                  <button type="button" class="link-btn" style="font-weight:800;font-size:0.88rem" data-ta-view-prof="${app.userId}">${escapeHtml(applicant ? applicant.name : 'Üye')}</button>
                  <div style="font-size:0.75rem;color:var(--text-muted)">${escapeHtml(applicant ? applicant.department : '')}${applicant && applicant.grade ? ' • ' + escapeHtml(applicant.grade) : ''} • Alt Ekip: <strong>${escapeHtml(app.subteam)}</strong></div>
                </div>
                <span class="badge ${stCls}">${stTxt}</span>
              </div>
              ${app.experienceNote ? `<p style="font-size:0.8rem;color:var(--text-secondary);line-height:1.45">${escapeHtml(app.experienceNote)}</p>` : ''}
              ${safePort ? `<div><a href="${escapeHtml(safePort)}" target="_blank" rel="noopener noreferrer" class="social-pill">🔗 Portföyü Aç</a></div>` : ''}
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${app.status !== 'interview' ? `<button type="button" class="btn btn-secondary btn-sm" data-ta-status="${app.id}" data-ta-next="interview">💬 Mülakat</button>` : ''}
                ${app.status !== 'accepted' ? `<button type="button" class="btn btn-primary btn-sm" data-ta-status="${app.id}" data-ta-next="accepted">✓ Kabul Et & Rozet Ver</button>` : ''}
                ${app.status !== 'rejected' ? `<button type="button" class="btn btn-danger btn-sm" data-ta-status="${app.id}" data-ta-next="rejected">✕ Reddet</button>` : ''}
              </div>
            </div>`;
        }).join('') : `<div class="empty-state" style="padding:20px">Bu takıma henüz başvuru yapılmadı.</div>`}
      </div>
    `);

    document.querySelectorAll('[data-ta-view-prof]').forEach((btn) => {
      btn.addEventListener('click', () => openMemberProfileModal(btn.getAttribute('data-ta-view-prof')));
    });

    document.querySelectorAll('[data-ta-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const appId = btn.getAttribute('data-ta-status');
        const nextStatus = btn.getAttribute('data-ta-next');
        const appObj = apps.find((x) => x.id === appId);
        const { error } = await sb.from('team_applications').update({ status: nextStatus }).eq('id', appId);
        if (error) return showToast('Durum güncellenemedi: ' + error.message);

        if (nextStatus === 'accepted' && appObj) {
          const applicant = state.users.find((u) => u.id === appObj.userId);
          if (applicant) {
            const nextTeams = Array.from(new Set([...(applicant.memberTeams || []), team.id]));
            await sb.from('profiles').update({ member_teams: nextTeams, team: team.name }).eq('id', applicant.id);
          }
          await logAudit('Takım Kabulü', `${applicant ? applicant.name : 'Üye'} → ${team.name}`);
        }
        await syncFromCloud();
        renderCurrentView();
        openTeamApplicationsModal(team);
        showToast(nextStatus === 'accepted' ? 'Üye takıma kabul edildi ve takım rozeti eklendi! 🎉' : 'Başvuru durumu güncellendi.');
      });
    });
  }

  function renderTeamsHub(embedded = false) {
    const me = currentUser();
    const teams = getClubTeamsList();
    const statusTextMap = {
      pending: ['badge-amber', '⏳ Başvurun Bekliyor'],
      interview: ['badge-blue', '💬 Mülakat Aşamasında'],
      accepted: ['badge-green', '✓ Takım Üyesisin'],
      rejected: ['badge-red', '✕ Reddedildi']
    };

    return `
      ${!embedded ? `
        <div class="section-header">
          <div>
            <h2 class="section-title">🚀 Kulüp Teknoloji Takımları</h2>
            <p style="font-size:0.8rem;color:var(--text-muted)">Vorion Robotics, A2 Stardust ve UARTEK Rover Team — teknik kartlar, alt ekipler ve başvurular</p>
          </div>
          ${isSiteAdmin() ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-role">+ Yeni Takım Rolü</button>` : ''}
        </div>
      ` : ''}
      <div class="stack">
        ${teams.map((team) => {
          const members = state.users.filter((u) => userMatchesTeam(u, team.id));
          const captains = members.filter((u) =>
            (team.captainId && u.id === team.captainId) ||
            getUserRoles(u).some((r) => {
              const rn = (r.name || '').toLocaleLowerCase('tr-TR');
              return rn.includes('kaptan') || rn.includes('lider');
            })
          );
          const teamTasks = state.tasks.filter((t) => normalizeTeam(t.team) === team.name);
          const openTasks = teamTasks.filter((t) => t.status !== 'done').length;
          const myApp = me ? (state.teamApplications || []).find((a) => a.teamId === team.id && a.userId === me.id) : null;
          const teamApps = (state.teamApplications || []).filter((a) => a.teamId === team.id);
          const pendingAppsCount = teamApps.filter((a) => a.status === 'pending' || a.status === 'interview').length;
          const isMember = me ? userMatchesTeam(me, team.id) : false;
          const canManage = canManageTeam(team);
          const safeWeb = safeExternalUrl(team.socialLinks && team.socialLinks.website);
          const safeIg = safeExternalUrl(team.socialLinks && team.socialLinks.instagram);
          const safeYt = safeExternalUrl(team.socialLinks && team.socialLinks.youtube);

          return `
            <article class="card team-showcase-card team-accent-${escapeHtml(team.accentColor || team.badgeColor || 'blue')}">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px">
                <div style="display:flex;align-items:center;gap:12px">
                  ${team.logo ? `<img src="${escapeHtml(team.logo)}" alt="${escapeHtml(team.name)} Logo" class="team-logo-img" loading="lazy" />` : `<div class="team-icon-box">${team.icon || '🚀'}</div>`}
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <h3 style="font-size:1.12rem;font-weight:800">${escapeHtml(team.name)}</h3>
                      <span class="badge ${roleBadgeClass(team.badgeColor || team.accentColor)}">${escapeHtml(team.category || 'Teknoloji Takımı')}</span>
                      ${isMember ? `<span class="badge badge-green">✓ Üyesisin</span>` : myApp ? `<span class="badge ${(statusTextMap[myApp.status] || statusTextMap.pending)[0]}">${(statusTextMap[myApp.status] || statusTextMap.pending)[1]}</span>` : ''}
                    </div>
                    <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px">${escapeHtml(team.tagline)}</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${safeWeb ? `<a href="${escapeHtml(safeWeb)}" target="_blank" rel="noopener noreferrer" class="social-pill">🌐 Web</a>` : ''}
                  ${safeIg ? `<a href="${escapeHtml(safeIg)}" target="_blank" rel="noopener noreferrer" class="social-pill">📸 Instagram</a>` : ''}
                  ${safeYt ? `<a href="${escapeHtml(safeYt)}" target="_blank" rel="noopener noreferrer" class="social-pill">▶️ YouTube</a>` : ''}
                </div>
              </div>

              <p style="font-size:0.84rem;color:var(--text-secondary);line-height:1.55;margin-bottom:12px">${escapeHtml(team.description)}</p>

              ${(team.competitions || []).length ? `
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
                  ${team.competitions.map((c) => `<span class="badge badge-gray">🏆 ${escapeHtml(c)}</span>`).join('')}
                </div>
              ` : ''}

              <div class="return-summary-bar" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
                <div class="return-stat-box"><strong>${members.length}</strong><span>Üye</span></div>
                <div class="return-stat-box"><strong>${captains.length}</strong><span>Kaptan / Lider</span></div>
                <div class="return-stat-box"><strong>${openTasks}</strong><span>Aktif Görev</span></div>
              </div>

              ${(team.gallery || []).length ? `
                <div style="margin-bottom:12px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
                    <div class="demo-col-title" style="margin-bottom:0">📸 Takım Projeleri &amp; Saha Kareleri (${team.gallery.length})</div>
                    ${canManage ? `<button type="button" class="btn btn-secondary btn-sm" data-v4-upload-gallery="${escapeHtml(team.id)}">📸 + Fotoğraf Yükle</button>` : ''}
                  </div>
                  <div class="team-gallery-strip ${team.gallery.length === 2 ? 'team-gallery-2' : ''}">
                    ${team.gallery.map((g) => `
                      <figure class="team-gallery-tile" style="position:relative" data-preview-img="${escapeHtml(g.url)}">
                        ${g.isCloud && canManage ? `<button type="button" class="icon-btn" data-v4-del-gallery="${escapeHtml(g.id)}" title="Fotoğrafı Sil" style="position:absolute;top:6px;right:6px;width:24px;height:24px;z-index:2;background:rgba(15,23,42,0.85);color:#fff;font-size:0.75rem">✕</button>` : ''}
                        <img src="${escapeHtml(g.url)}" alt="${escapeHtml(g.caption || team.name)}" loading="lazy" />
                        <figcaption>${escapeHtml(g.caption || '')}</figcaption>
                      </figure>
                    `).join('')}
                  </div>
                </div>
              ` : (canManage ? `
                <div style="margin-bottom:12px">
                  <button type="button" class="btn btn-secondary btn-sm" data-v4-upload-gallery="${escapeHtml(team.id)}">📸 + Takım Galerisine Fotoğraf Yükle</button>
                </div>
              ` : '')}

              ${(team.techSpecs || []).length ? `
                <div class="team-specs-grid">
                  ${team.techSpecs.map((sp) => `
                    <div class="team-spec-item">
                      <span>${escapeHtml(sp.label)}</span>
                      <strong>${escapeHtml(sp.value)}</strong>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${(team.subteams || []).length ? `
                <div style="margin-top:12px">
                  <div class="demo-col-title">Alt Çalışma Grupları (${team.subteams.length})</div>
                  <div class="team-subteam-grid">
                    ${team.subteams.map((st) => `
                      <div class="team-subteam-pill">
                        <strong>${escapeHtml(st.name)}</strong>
                        <span>${escapeHtml(st.focus || '')}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${(team.sponsorshipNeeds || []).length ? `
                <div style="margin-top:12px">
                  <div class="demo-col-title">Sponsorluk & Malzeme İhtiyaç Vitrini</div>
                  <div class="demo-pill-list">
                    ${team.sponsorshipNeeds.map((need) => `<span class="demo-pill">🤝 ${escapeHtml(need)}</span>`).join('')}
                  </div>
                </div>
              ` : ''}

              <div style="margin-top:12px">
                <div class="demo-col-title">Takım Üyeleri & Kaptanlar (${members.length})</div>
                ${members.length
                  ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${members.slice(0, 14).map((m) => `<button type="button" class="chip" data-view-profile="${m.id}">${captains.some((c) => c.id === m.id) ? '⭐ ' : '👤 '}${escapeHtml(m.name)}</button>`).join('')}${members.length > 14 ? `<span class="chip">+${members.length - 14} kişi</span>` : ''}</div>`
                  : `<div style="font-size:0.78rem;color:var(--text-muted)">Henüz kayıtlı takım üyesi yok — ilk başvuruyu sen yap!</div>`}
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:12px;margin-top:12px;border-top:1px solid var(--border)">
                ${!isMember ? `<button type="button" class="btn btn-primary btn-sm" data-apply-team="${escapeHtml(team.id)}">${myApp ? '📄 Başvuru Durumum' : '✋ Takıma Başvur'}</button>` : ''}
                ${canManage ? `<button type="button" class="btn btn-secondary btn-sm" data-manage-team-apps="${escapeHtml(team.id)}">📋 Başvuruları Yönet (${pendingAppsCount})</button>` : ''}
                <button type="button" class="btn btn-outline btn-sm" data-jump-team="${escapeHtml(team.name)}">👥 Üyeleri Filtrele</button>
                <button type="button" class="btn btn-outline btn-sm" data-jump-team-tasks="${escapeHtml(team.name)}">📋 Görevleri Gör</button>
                ${isSiteAdmin() ? `<button type="button" class="btn btn-outline btn-sm" data-open-new-role-for-team="${escapeHtml(team.name)}">+ Takıma Rol Ekle</button>` : ''}
              </div>
            </article>`;
        }).join('')}
      </div>`;
  }

  function renderMembers() {
    const canRoles = isSiteAdmin();
    if (!canRoles && ui.memberSubTab === 'roles') ui.memberSubTab = 'list';
    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">${canRoles ? 'Üyeler, Takımlar & Rol Yönetimi' : 'Üyeler & Proje Takımları'}</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">${canRoles ? 'Üye listesi, teknoloji takımları, özel rol oluşturma ve yetki yönetimi' : 'Üye listesi, teknoloji takımları ve rol istekleri'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-invite-qr">🔗 Davet Et (QR / WP)</button>
          ${!isSiteAdmin() ? `<button type="button" class="btn btn-primary btn-sm" id="btn-request-role">+ Rol İste</button>` : ''}
          ${canRoles ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-role">+ Yeni Rol Oluştur</button>` : ''}
        </div>
      </div>
      <div class="sub-tabs">
        <button type="button" class="sub-tab ${ui.memberSubTab === 'list' ? 'active' : ''}" data-msub="list">👥 Üye Listesi (${state.users.length})</button>
        <button type="button" class="sub-tab ${ui.memberSubTab === 'teams' ? 'active' : ''}" data-msub="teams">🚀 Takımlar (${getClubTeamsList().length})</button>
        ${canRoles ? `<button type="button" class="sub-tab ${ui.memberSubTab === 'roles' ? 'active' : ''}" data-msub="roles">🛡️ Roller & Yetkiler (${state.roles.length})</button>` : ''}
      </div>
      ${ui.memberSubTab === 'roles' && canRoles
        ? renderRolesSection()
        : ui.memberSubTab === 'teams'
          ? renderTeamsHub(true)
          : renderMembersListSection()}`;
  }

  function getMemberAttendanceSummary(memberId) {
    const attended = state.events.filter((e) => (e.attendees || []).includes(memberId));
    const qrCount = attended.filter((e) => Boolean(getUserEventWaiver(e.id, memberId))).length;
    return { total: attended.length, qr: qrCount, events: attended };
  }

  function renderMembersListSection() {
    const q = ui.memberQuery.trim().toLowerCase();
    const teams = ['all', ...CLUB_TEAMS];
    const teamLabelMap = {
      all: 'Tüm Birim & Takımlar',
      'Vorion Robotics': '🤖 Vorion Robotics',
      'A2 Stardust': '🚀 A2 Stardust',
      'UARTEK Rover Team': '🛞 UARTEK Rover'
    };
    const staffCanSeeAtt = isClubStaff();
    let filtered = state.users.filter((u) => {
      const teamOk = userMatchesTeam(u, ui.memberTeamFilter);
      const queryOk = !q ||
        u.name.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        (isSiteAdmin() && u.studentNo.toLowerCase().includes(q)) ||
        normalizeTeam(u.team).toLowerCase().includes(q) ||
        formatUserRoleNames(u).toLowerCase().includes(q);
      if (!teamOk || !queryOk) return false;
      if (staffCanSeeAtt && ui.memberAttendanceFilter === 'none') {
        return getMemberAttendanceSummary(u.id).total === 0;
      }
      return true;
    });
    if (staffCanSeeAtt && ui.memberAttendanceFilter === 'top') {
      filtered = [...filtered].sort((a, b) => getMemberAttendanceSummary(b.id).total - getMemberAttendanceSummary(a.id).total);
    }
    return `
      <div class="search-box">${ICONS.search}<input type="search" id="member-search" placeholder="İsim, bölüm, takım veya rol ara..." value="${escapeHtml(ui.memberQuery)}" /></div>
      <div class="filter-row">${teams.map((t) => `<button type="button" class="chip ${ui.memberTeamFilter === t ? 'active' : ''}" data-mteam="${escapeHtml(t)}">${escapeHtml(teamLabelMap[t] || t)}</button>`).join('')}</div>
      ${staffCanSeeAtt ? `
        <div class="filter-row" style="align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="chip ${ui.memberAttendanceFilter === 'all' ? 'active' : ''}" data-matt-filter="all">📅 Tümü</button>
            <button type="button" class="chip ${ui.memberAttendanceFilter === 'top' ? 'active' : ''}" data-matt-filter="top">🏆 En Çok Katılanlar</button>
            <button type="button" class="chip ${ui.memberAttendanceFilter === 'none' ? 'active' : ''}" data-matt-filter="none">⚠️ Hiç Katılmayanlar</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-export-att-csv">📥 Katılım CSV</button>
        </div>
      ` : ''}
      <div class="grid-2">${filtered.map((m) => renderMemberCard(m)).join('') || `<div class="empty-state">Üye bulunamadı.</div>`}</div>`;
  }

  // ========================================================================
  // SAYFA 3.5: MESAJLAR (KULÜP GENEL SOHBETİ & BİREBİR DM)
  // ========================================================================
  function openNewGroupModal() {
    const me = currentUser();
    const others = state.users.filter((u) => u.id !== me.id);
    openModal('Yeni Grup Sohbeti Oluştur', `
      <form id="modal-new-group-form">
        <div class="form-group">
          <label class="form-label" for="new-group-name">Grup Adı *</label>
          <input id="new-group-name" class="form-input" maxlength="60" placeholder="Örn: Gezi Ekibi, MECHATHON Takımı..." required />
        </div>
        <label class="form-label">Gruba Eklenecek Üyeler</label>
        <div class="group-member-picker">
          ${others.length ? others.map((u) => `
            <label class="group-member-opt">
              <input type="checkbox" name="groupMembers" value="${u.id}" />
              <div class="avatar" style="width:28px;height:28px;font-size:0.68rem">${renderAvatarInner(u)}</div>
              <div style="min-width:0;flex:1">
                <div style="font-weight:700">${escapeHtml(u.name)}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${escapeHtml(u.department)}</div>
              </div>
            </label>
          `).join('') : `<div style="font-size:0.8rem;color:var(--text-muted);padding:8px">Eklenebilecek başka üye yok.</div>`}
        </div>
        <button type="submit" class="btn btn-primary btn-full">Grubu Oluştur 👥</button>
      </form>
    `);

    document.getElementById('modal-new-group-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('new-group-name').value.trim();
      if (!name) return showToast('Lütfen grup adı girin.');
      const selected = Array.from(e.target.querySelectorAll('input[name="groupMembers"]:checked')).map((el) => el.value);
      const memberIds = Array.from(new Set([me.id, ...selected]));
      const { data, error } = await sb.from('chat_groups').insert({
        name,
        created_by: me.id,
        member_ids: memberIds
      }).select().single();

      if (error) return showToast('Grup oluşturulamadı: ' + error.message);
      ui.chatPeerId = null;
      ui.chatGroupId = data.id;
      await syncFromCloud();
      closeModal();
      renderCurrentView();
      showToast(`"${name}" grup sohbeti oluşturuldu! 👥`);
    });
  }

  function renderMessages() {
    const me = currentUser();
    const others = state.users.filter((u) => u.id !== me.id);
    const groups = state.chatGroups || [];
    const activeGroup = ui.chatGroupId ? groups.find((g) => g.id === ui.chatGroupId) : null;
    const activePeer = !activeGroup && ui.chatPeerId ? state.users.find((u) => u.id === ui.chatPeerId) : null;

    const visibleMessages = state.messages.filter((m) => {
      let inRoom = false;
      if (activeGroup) {
        inRoom = m.groupId === activeGroup.id;
      } else if (activePeer) {
        inRoom = !m.groupId && (
          (m.senderId === me.id && m.recipientId === activePeer.id) ||
          (m.senderId === activePeer.id && m.recipientId === me.id)
        );
      } else {
        inRoom = !m.groupId && !m.recipientId;
      }
      if (!inRoom) return false;
      if (m.imageUrl && !m.imageApproved && m.senderId !== me.id && !isSiteAdmin()) {
        return false;
      }
      return true;
    });

    const headerTitle = activeGroup
      ? activeGroup.name
      : activePeer
        ? activePeer.name
        : 'MCBÜ PİK — Genel Sohbet';
    const headerSub = activeGroup
      ? `Grup Sohbeti • ${(activeGroup.memberIds || []).length} üye`
      : activePeer
        ? formatUserRoleNames(activePeer)
        : 'Canlı topluluk kanalı';
    const placeholderText = activeGroup
      ? `${activeGroup.name} grubuna mesaj yaz...`
      : activePeer
        ? `${activePeer.name} kişisine mesaj yaz...`
        : 'Kulüp genel sohbetine mesaj yaz...';

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Kulüp İçi Mesajlaşma</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">Genel topluluk sohbeti, özel grup sohbetleri ve birebir mesajlaşma</p>
        </div>
        <button type="button" id="btn-create-group" class="btn btn-primary btn-sm">+ Yeni Grup</button>
      </div>

      <div class="chat-layout">
        <div class="chat-list">
          <button type="button" class="chat-peer ${!activePeer && !activeGroup ? 'active' : ''}" data-chat-peer="">
            <div class="avatar" style="background:linear-gradient(135deg,#000,#2557e8)">PİK</div>
            <div style="min-width:0;flex:1">
              <div style="font-size:0.86rem;font-weight:700">Kulüp Genel Sohbeti</div>
              <div style="font-size:0.72rem;color:var(--text-muted)">Tüm üyeler (${state.users.length})</div>
            </div>
          </button>

          <div style="font-size:0.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;padding:8px 8px 4px;display:flex;justify-content:space-between;align-items:center">
            <span>Grup Sohbetleri (${groups.length})</span>
          </div>
          ${groups.map((g) => `
            <button type="button" class="chat-peer ${activeGroup && activeGroup.id === g.id ? 'active' : ''}" data-chat-group="${g.id}">
              <div class="avatar" style="background:linear-gradient(135deg,#1d4ed8,#0ea5e9)">👥</div>
              <div style="min-width:0;flex:1">
                <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(g.name)}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${(g.memberIds || []).length} üye</div>
              </div>
            </button>
          `).join('') || `<div style="font-size:0.76rem;color:var(--text-muted);padding:4px 8px 8px">Henüz grup yok — “+ Yeni Grup” ile oluşturabilirsin.</div>`}

          <div style="font-size:0.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;padding:8px 8px 4px">Üyelerle Özel Mesaj (DM)</div>
          ${others
            .map(
              (u) => `
            <button type="button" class="chat-peer ${activePeer && activePeer.id === u.id ? 'active' : ''}" data-chat-peer="${u.id}">
              <div class="avatar">${renderAvatarInner(u)}</div>
              <div style="min-width:0;flex:1">
                <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(u.name)}</div>
                <div style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(getUserPrimaryRole(u).name)}</div>
              </div>
            </button>`
            )
            .join('') || `<div style="font-size:0.78rem;color:var(--text-muted);padding:10px">Henüz başka kayıtlı üye yok.</div>`}
        </div>

        <div class="chat-window">
          <div class="chat-header">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="avatar">${activeGroup ? '👥' : activePeer ? renderAvatarInner(activePeer) : 'PİK'}</div>
              <div>
                <div style="font-weight:800;font-size:0.94rem">${escapeHtml(headerTitle)}</div>
                <div style="font-size:0.74rem;color:var(--text-muted)">${escapeHtml(headerSub)}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${activeGroup && (activeGroup.createdBy === me.id || isSiteAdmin()) ? `<button type="button" class="btn btn-danger btn-sm" data-del-group="${activeGroup.id}">Grubu Sil</button>` : ''}
              <span class="badge badge-green">● Canlı</span>
            </div>
          </div>

          <div class="chat-search-bar">
            <input type="search" id="chat-search-input" placeholder="Sohbette ara..." autocomplete="off" />
          </div>

          <div class="chat-messages" id="chat-messages-box">
            ${
              visibleMessages.length
                ? visibleMessages
                    .map((m) => {
                      const isMe = m.senderId === me.id;
                      const sender = state.users.find((u) => u.id === m.senderId);
                      const timeStr = new Date(m.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                      let photoBlock = '';
                      if (m.imageUrl) {
                        if (m.imageApproved) {
                          photoBlock = `<img src="${escapeHtml(m.imageUrl)}" alt="Sohbet fotoğrafı" class="chat-photo-img" data-preview-img="${escapeHtml(m.imageUrl)}" />`;
                        } else if (isSiteAdmin()) {
                          photoBlock = `
                            <div class="chat-photo-pending">
                              <div style="margin-bottom:6px">⏳ Onay Bekleyen Fotoğraf</div>
                              <img src="${escapeHtml(m.imageUrl)}" alt="Onay bekleyen" class="chat-photo-img" />
                              <div style="display:flex;gap:6px;margin-top:6px">
                                <button type="button" class="btn btn-primary btn-sm" data-approve-photo="${m.id}">✓ Onayla</button>
                                <button type="button" class="btn btn-danger btn-sm" data-del-msg="${m.id}">✕ Reddet</button>
                              </div>
                            </div>`;
                        } else {
                          photoBlock = `<div class="chat-photo-pending">⏳ Fotoğrafınız Admin / Başkan onayı bekliyor. Onaylandığında herkese görünecektir.</div>`;
                        }
                      }
                      return `
                        <div class="chat-bubble-row ${isMe ? 'me' : ''}">
                          <div class="avatar" style="width:30px;height:30px;font-size:0.7rem">${renderAvatarInner(sender)}</div>
                          <div class="chat-bubble">
                            ${!isMe && !activePeer ? `<div class="chat-sender">${escapeHtml(sender ? sender.name : 'Üye')}</div>` : ''}
                            ${photoBlock}
                            ${m.body ? `<div>${escapeHtml(m.body)}</div>` : ''}
                            <div class="chat-time">
                              <span>${timeStr}</span>
                              ${isMe || isSiteAdmin() ? `<button type="button" data-del-msg="${m.id}" title="Sil" style="opacity:0.7;font-size:0.7rem">✕</button>` : ''}
                            </div>
                          </div>
                        </div>`;
                    })
                    .join('')
                : `<div class="empty-state" style="margin:auto">Henüz mesaj yok. İlk mesajı siz gönderin! 👋</div>`
            }
          </div>

          <div id="chat-emoji-tray" class="emoji-picker-tray hidden" style="margin:0 12px 8px">
            ${['😀','😂','😍','🔥','🚀','👏','🎉','❤️','👍','😎','🙌','💯','⚡','🤖','📸','☕','💪','🥳']
              .map((em) => `<button type="button" class="emoji-pick-item" data-insert-chat-emoji="${em}">${em}</button>`).join('')}
          </div>

          <form class="chat-composer" id="chat-form">
            <input type="file" id="chat-photo-input" accept="image/jpeg,image/png,image/webp" class="hidden" />
            <button type="button" id="btn-chat-photo" class="icon-btn" title="Fotoğraf Gönder (Admin/Başkan Onaylı)" aria-label="Fotoğraf Gönder" style="width:42px;height:42px;flex-shrink:0">📷</button>
            <button type="button" id="btn-chat-emoji" class="icon-btn" title="Emoji Ekle" aria-label="Emoji Ekle" style="width:42px;height:42px;flex-shrink:0">😊</button>
            <input type="text" id="chat-input" maxlength="1000" placeholder="${escapeHtml(placeholderText)}" autocomplete="off" />
            <button type="submit" class="btn btn-primary btn-sm">Gönder</button>
          </form>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // SAYFA 1.5: KULÜP AKIŞI (INSTAGRAM TARZI PAYLAŞIMLAR) & ÜYE PROFİL GÖRÜNTÜLEME
  // ========================================================================
  const COVER_THEMES = [
    { id: 'cobalt', label: 'Kobalt' },
    { id: 'sunset', label: 'Gün Batımı' },
    { id: 'emerald', label: 'Zümrüt' },
    { id: 'purple', label: 'Mor' },
    { id: 'midnight', label: 'Gece' },
    { id: 'rose', label: 'Gül' }
  ];

  function openNewPostModal() {
    const u = currentUser();
    if (!u) return;
    let selectedFiles = [];

    openModal('Yeni Gönderi Paylaş', `
      <form id="modal-new-post-form">
        <div class="form-group">
          <label class="form-label" for="post-photo-input">Fotoğraf Seç (Birden fazla seçebilirsin — En fazla 6)</label>
          <input id="post-photo-input" type="file" multiple accept="image/jpeg,image/png,image/webp" class="form-input" />
          <div id="post-preview-grid" class="post-preview-grid hidden"></div>
        </div>
        <div class="form-group">
          <label class="form-label" for="post-caption">Açıklama</label>
          <textarea id="post-caption" class="form-textarea" rows="3" maxlength="800" placeholder="Kulüp arkadaşlarınla bir anı, proje veya fotoğraf paylaş..."></textarea>
          <div class="emoji-picker-tray">
            ${['🔥','🚀','😂','❤️','👏','🎉','😎','⚡','🤖','📸','💪','🥳']
              .map((em) => `<button type="button" class="emoji-pick-item" data-post-emoji="${em}">${em}</button>`).join('')}
          </div>
        </div>
        <button type="submit" id="btn-submit-post" class="btn btn-primary btn-full">📸 Paylaş</button>
      </form>
    `);

    const fileInp = document.getElementById('post-photo-input');
    const previewGrid = document.getElementById('post-preview-grid');
    document.querySelectorAll('[data-post-emoji]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ta = document.getElementById('post-caption');
        if (!ta) return;
        ta.value += btn.getAttribute('data-post-emoji');
        ta.focus();
      });
    });

    function renderPreviews() {
      if (!selectedFiles.length) {
        previewGrid.classList.add('hidden');
        previewGrid.innerHTML = '';
        return;
      }
      previewGrid.classList.remove('hidden');
      previewGrid.innerHTML = selectedFiles.map((item, idx) => `
        <div class="post-preview-item">
          <img src="${item.previewUrl}" alt="Önizleme ${idx + 1}" />
          <button type="button" class="post-preview-remove" data-rm-preview="${idx}" aria-label="Kaldır">✕</button>
        </div>
      `).join('');
      previewGrid.querySelectorAll('[data-rm-preview]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-rm-preview'));
          if (selectedFiles[i]) URL.revokeObjectURL(selectedFiles[i].previewUrl);
          selectedFiles.splice(i, 1);
          renderPreviews();
        });
      });
    }

    fileInp?.addEventListener('change', () => {
      const incoming = Array.from(fileInp.files || []);
      for (const f of incoming) {
        if (selectedFiles.length >= 6) {
          showToast('Bir gönderide en fazla 6 fotoğraf paylaşılabilir.');
          break;
        }
        selectedFiles.push({ file: f, previewUrl: URL.createObjectURL(f) });
      }
      fileInp.value = '';
      renderPreviews();
    });

    document.getElementById('modal-new-post-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const caption = (document.getElementById('post-caption')?.value || '').trim();
      if (!selectedFiles.length && !caption) return showToast('Lütfen en az bir fotoğraf seçin veya açıklama yazın.');

      const btn = document.getElementById('btn-submit-post');
      btn.disabled = true;
      btn.textContent = selectedFiles.length > 1 ? `${selectedFiles.length} fotoğraf yükleniyor...` : 'Paylaşılıyor...';

      try {
        const uploadedUrls = [];
        for (let i = 0; i < selectedFiles.length; i++) {
          const blob = await compressChatPhoto(selectedFiles[i].file);
          const path = `${u.id}/post_${Date.now()}_${i}.jpg`;
          const { error: upErr } = await sb.storage.from('avatars').upload(path, blob, {
            contentType: 'image/jpeg',
            upsert: false
          });
          if (upErr) throw upErr;
          const { data } = sb.storage.from('avatars').getPublicUrl(path);
          uploadedUrls.push(data.publicUrl);
        }

        const { error: insErr } = await sb.from('posts').insert({
          author_id: u.id,
          caption,
          image_url: uploadedUrls[0] || '',
          image_urls: uploadedUrls
        });
        if (insErr) throw insErr;

        selectedFiles.forEach((it) => URL.revokeObjectURL(it.previewUrl));
        await syncFromCloud();
        closeModal();
        renderCurrentView();
        showToast(uploadedUrls.length > 1 ? `${uploadedUrls.length} fotoğraflı gönderin paylaşıldı! 📸` : 'Gönderin kulüp akışında paylaşıldı! 📸');
      } catch (err) {
        showToast('Paylaşım hatası: ' + (err.message || 'Bilinmeyen hata'));
        btn.disabled = false;
        btn.textContent = '📸 Paylaş';
      }
    });
  }

  function openEditPostModal(post) {
    if (!post) return;
    openModal('Gönderiyi Düzenle', `
      <form id="modal-edit-post-form">
        <div class="form-group">
          <label class="form-label" for="edit-post-caption">Açıklama (Etiket için #MECHATHON, #Gezi vb. kullanabilirsin)</label>
          <textarea id="edit-post-caption" class="form-textarea" rows="4" maxlength="800">${escapeHtml(post.caption || '')}</textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Değişiklikleri Kaydet ✓</button>
      </form>
    `);
    document.getElementById('modal-edit-post-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nextCaption = (document.getElementById('edit-post-caption')?.value || '').trim();
      const { error } = await sb.from('posts').update({ caption: nextCaption }).eq('id', post.id);
      if (error) return showToast('Gönderi güncellenemedi: ' + error.message);
      await syncFromCloud();
      closeModal();
      renderCurrentView();
      showToast('Gönderi güncellendi! ✏️');
    });
  }

  function formatCaptionWithHashtags(raw) {
    return escapeHtml(raw || '').replace(/(#[a-zA-Z0-9çğıöşüÇĞİÖŞÜ_]+)/g, '<span class="hashtag-link" data-feed-tag="$1">$1</span>');
  }

  function renderFeed() {
    const me = currentUser();
    const allPosts = state.posts || [];
    const activeTag = ui.feedTagFilter || '';
    const tagSet = new Set();
    allPosts.forEach((p) => {
      const matches = String(p.caption || '').match(/#[a-zA-Z0-9çğıöşüÇĞİÖŞÜ_]+/g);
      if (matches) matches.forEach((t) => tagSet.add(t));
    });
    const tags = Array.from(tagSet).slice(0, 12);
    const posts = activeTag
      ? allPosts.filter((p) => String(p.caption || '').toLowerCase().includes(activeTag.toLowerCase()))
      : allPosts;

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">Kulüp Akışı</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">MCBÜ PİK üyelerinin fotoğraf ve proje paylaşımları (#etiket destekli)</p>
        </div>
        <button type="button" id="btn-new-post" class="btn btn-primary btn-sm">📸 Paylaş</button>
      </div>

      ${tags.length ? `
        <div class="filter-row" style="max-width:620px;margin:0 auto 14px">
          <button type="button" class="chip ${!activeTag ? 'active' : ''}" data-feed-tag="">Tümü</button>
          ${tags.map((t) => `<button type="button" class="chip ${activeTag.toLowerCase() === t.toLowerCase() ? 'active' : ''}" data-feed-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
        </div>
      ` : ''}

      <div class="feed-list">
        ${posts.length ? posts.map((post) => {
          const author = state.users.find((u) => u.id === post.authorId);
          const liked = post.likes.includes(me.id);
          const canDelete = post.authorId === me.id || isSiteAdmin();
          const timeStr = new Date(post.createdAt).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
          return `
            <article class="feed-card">
              <div class="feed-card-header">
                <button type="button" class="feed-author-btn" data-view-profile="${post.authorId}">
                  <div class="avatar">${renderAvatarInner(author)}</div>
                  <div>
                    <strong>${escapeHtml(author ? author.name : 'MCBÜ PİK Üyesi')}</strong>
                    <span>${escapeHtml(author ? author.department : '')} • ${timeStr}</span>
                  </div>
                </button>
                ${canDelete ? `
                  <div style="display:flex;gap:6px">
                    <button type="button" class="icon-btn" style="width:30px;height:30px" data-edit-post="${post.id}" title="Düzenle">✏️</button>
                    <button type="button" class="icon-btn" style="width:30px;height:30px" data-del-post="${post.id}" title="Gönderiyi Sil">${ICONS.trash}</button>
                  </div>
                ` : ''}
              </div>
              ${(() => {
                const imgs = post.imageUrls && post.imageUrls.length ? post.imageUrls : (post.imageUrl ? [post.imageUrl] : []);
                if (!imgs.length) return '';
                if (imgs.length === 1) {
                  return `<img src="${escapeHtml(imgs[0])}" alt="Paylaşım" class="feed-photo" data-preview-img="${escapeHtml(imgs[0])}" loading="lazy" />`;
                }
                return `
                  <div class="feed-carousel" data-carousel="${post.id}">
                    <div class="feed-carousel-track">
                      ${imgs.map((src, i) => `
                        <div class="feed-carousel-slide">
                          <img src="${escapeHtml(src)}" alt="Paylaşım ${i + 1}" class="feed-photo" data-preview-img="${escapeHtml(src)}" loading="lazy" />
                        </div>
                      `).join('')}
                    </div>
                    <span class="feed-carousel-counter">1 / ${imgs.length}</span>
                    <button type="button" class="feed-carousel-nav prev" data-cdir="-1" aria-label="Önceki">‹</button>
                    <button type="button" class="feed-carousel-nav next" data-cdir="1" aria-label="Sonraki">›</button>
                  </div>`;
              })()}
              <div class="feed-card-body">
                <div class="feed-actions">
                  <button type="button" class="feed-action-btn ${liked ? 'liked' : ''}" data-like-post="${post.id}">${liked ? '❤️' : '🤍'} ${post.likes.length}</button>
                  <span class="feed-action-btn">💬 ${post.comments.length}</span>
                </div>
                <div class="emoji-reaction-bar">
                  ${['🔥', '😂', '👏', '🚀', '😮', '🥳'].map((em) => {
                    const arr = Array.isArray((post.reactions || {})[em]) ? post.reactions[em] : [];
                    const reacted = arr.includes(me.id);
                    return `<button type="button" class="emoji-react-btn ${reacted ? 'active' : ''}" data-react-post="${post.id}" data-react-emoji="${em}">${em}${arr.length ? ` <span>${arr.length}</span>` : ''}</button>`;
                  }).join('')}
                </div>
                ${post.caption ? `<div class="feed-caption"><strong>${escapeHtml(author ? author.name : 'Üye')}</strong> ${formatCaptionWithHashtags(post.caption)}</div>` : ''}
                ${post.comments.length ? `
                  <div class="feed-comments">
                    ${post.comments.slice(-4).map((c) => `
                      <div class="feed-comment-item"><strong>${escapeHtml(c.name)}</strong>${escapeHtml(c.text)}</div>
                    `).join('')}
                  </div>
                ` : ''}
                <form class="feed-comment-form" data-comment-post="${post.id}">
                  <button type="button" class="icon-btn" data-toggle-comment-emoji="${post.id}" title="Emoji Ekle" style="width:34px;height:34px;flex-shrink:0">😊</button>
                  <input type="text" name="comment" maxlength="300" placeholder="Yorum yaz..." autocomplete="off" />
                  <button type="submit" class="btn btn-secondary btn-sm">Gönder</button>
                </form>
                <div class="emoji-picker-tray hidden" id="comment-emoji-${post.id}">
                  ${['😀','😂','😍','🔥','🚀','👏','🎉','❤️','👍','😎','🙌','💯']
                    .map((em) => `<button type="button" class="emoji-pick-item" data-insert-comment-emoji="${post.id}" data-emoji-char="${em}">${em}</button>`).join('')}
                </div>
              </div>
            </article>
          `;
        }).join('') : `<div class="empty-state">Akışta henüz paylaşım yok. İlk fotoğrafı sen paylaş! 📸</div>`}
      </div>
    `;
  }

  function openMemberProfileModal(userId) {
    const me = currentUser();
    const member = state.users.find((u) => u.id === userId);
    if (!member) return;
    const roles = getUserRoles(member);
    const memberPosts = (state.posts || []).filter((p) => p.authorId === member.id);
    const canSeeAtt = member.id === me.id || isClubStaff();
    const attSum = getMemberAttendanceSummary(member.id);
    const evCount = attSum.total;
    const skills = (member.skills || '').split(',').map((s) => s.trim()).filter(Boolean);
    const igClean = (member.instagramHandle || '').replace(/^@/, '').trim();
    const safeLinkedin = safeExternalUrl(member.linkedinUrl);
    const safeGithub = safeExternalUrl(member.githubUrl);
    const teamBadges = getUserTeamBadges(member);
    const coverClass = `cover-${member.coverTheme || 'cobalt'}`;

    openModal(`${member.name} — Profil`, `
      <div style="margin:-8px -4px 0">
        <div class="profile-cover ${coverClass}"></div>
        <div class="public-profile-head">
          <div class="public-profile-avatar avatar">${renderAvatarInner(member)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="font-size:1.12rem;font-weight:800">${escapeHtml(member.name)}</h3>
              <div style="font-size:0.78rem;color:var(--text-muted)">${escapeHtml(member.department)}${member.grade ? ' • ' + escapeHtml(member.grade) : ''}</div>
            </div>
            ${member.id !== me.id ? `<button type="button" class="btn btn-primary btn-sm" id="btn-pub-prof-dm">💬 Mesaj Gönder</button>` : ''}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">
            ${member.isAlumni ? `<span class="badge badge-purple">🎓 Mezun</span>` : ''}
            ${teamBadges.map((tb) => `<span class="badge ${roleBadgeClass(tb.color)}">${escapeHtml(tb.label)}</span>`).join('')}
            ${roles.map((r) => `<span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>`).join('')}
          </div>
          ${member.bio ? `<p style="font-size:0.84rem;color:var(--text-secondary);margin-top:10px;line-height:1.5">${escapeHtml(member.bio)}</p>` : ''}
          ${skills.length ? `<div class="skill-chips">${skills.map((sk) => `<span class="skill-chip">#${escapeHtml(sk)}</span>`).join('')}</div>` : ''}
          ${(igClean || safeLinkedin || safeGithub) ? `
            <div class="social-pills">
              ${igClean ? `<a href="https://instagram.com/${encodeURIComponent(igClean)}" target="_blank" rel="noopener noreferrer" class="social-pill">📸 @${escapeHtml(igClean)}</a>` : ''}
              ${safeLinkedin ? `<a href="${escapeHtml(safeLinkedin)}" target="_blank" rel="noopener noreferrer" class="social-pill">💼 LinkedIn</a>` : ''}
              ${safeGithub ? `<a href="${escapeHtml(safeGithub)}" target="_blank" rel="noopener noreferrer" class="social-pill">💻 GitHub</a>` : ''}
            </div>
          ` : ''}
          <div class="return-summary-bar" style="grid-template-columns:${canSeeAtt ? '1fr 1fr 1fr' : '1fr 1fr'};margin-top:12px">
            <div class="return-stat-box"><strong>${memberPosts.length}</strong><span>Paylaşım</span></div>
            ${canSeeAtt ? `<div class="return-stat-box"><strong>${evCount} (${attSum.qr} QR)</strong><span>Etkinlik</span></div>` : ''}
            <div class="return-stat-box"><strong>🏆 ${getMemberScore(member)}</strong><span>Puan</span></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
            ${getMemberBadges(member).map((b) => `<span class="badge badge-amber">${b}</span>`).join('')}
          </div>
          ${canSeeAtt ? `
            <div style="margin-top:12px;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--bg-elevated)">
              <div style="font-size:0.8rem;font-weight:800;margin-bottom:6px">📅 Etkinlik Katılım Geçmişi (${attSum.total} Toplam • ${attSum.qr} QR Onaylı)</div>
              ${attSum.events.length ? attSum.events.slice(0, 8).map((ev) => `
                <div style="display:flex;justify-content:space-between;gap:6px;font-size:0.76rem;padding:4px 0;border-bottom:1px solid var(--border)">
                  <span>${escapeHtml(ev.title)}</span>
                  <span style="color:var(--text-muted);white-space:nowrap">${formatDateTR(ev.date)} ${getUserEventWaiver(ev.id, member.id) ? '✓ QR' : ''}</span>
                </div>
              `).join('') : `<div style="font-size:0.76rem;color:var(--text-muted)">Henüz kayıtlı etkinlik katılımı yok.</div>`}
            </div>
          ` : ''}
          <div style="font-size:0.8rem;font-weight:700;margin-top:12px">Paylaşımlar (${memberPosts.length})</div>
          ${memberPosts.length ? `
            <div class="profile-photo-grid">
              ${memberPosts.map((p) => `
                <div class="profile-photo-tile" data-pub-post-img="${escapeHtml(p.imageUrl || '')}" data-pub-post-cap="${escapeHtml(p.caption || '')}">
                  ${p.imageUrl
                    ? `<img src="${escapeHtml(p.imageUrl)}" alt="Paylaşım" loading="lazy" />`
                    : `<div style="padding:8px;font-size:0.72rem;color:var(--text-secondary);height:100%;display:flex;align-items:center;justify-content:center;text-align:center">${escapeHtml(p.caption.slice(0, 55))}</div>`}
                </div>
              `).join('')}
            </div>
          ` : `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px">Henüz paylaşım yok.</div>`}
        </div>
      </div>
    `);

    document.getElementById('btn-pub-prof-dm')?.addEventListener('click', () => {
      closeModal();
      ui.chatGroupId = null;
      ui.chatPeerId = member.id;
      ui.activeTab = 'messages';
      renderShellChrome();
      renderCurrentView();
    });

    document.querySelectorAll('[data-pub-post-img]').forEach((tile) => {
      tile.addEventListener('click', () => {
        const src = tile.getAttribute('data-pub-post-img');
        const cap = tile.getAttribute('data-pub-post-cap');
        openModal(`${member.name}`, `
          ${src ? `<img src="${escapeHtml(src)}" alt="Paylaşım" style="width:100%;border-radius:14px;display:block;margin-bottom:10px" />` : ''}
          ${cap ? `<p style="font-size:0.88rem;line-height:1.5">${escapeHtml(cap)}</p>` : ''}
        `);
      });
    });
  }

  function renderMemberCard(m) {
    const me = currentUser();
    const isSelf = m.id === me.id;
    const roles = getUserRoles(m);
    const teamBadges = getUserTeamBadges(m);
    const canAssignRole = hasPerm('manage_roles');
    const canManageMembers = hasPerm('manage_members');
    const showFullPii = isSelf || isSiteAdmin();
    const displayStudentNo = showFullPii ? m.studentNo : maskStudentNo(m.studentNo);
    const displayEmail = showFullPii ? m.email : maskEmail(m.email);
    const att = (isSelf || isClubStaff()) ? getMemberAttendanceSummary(m.id) : null;
    return `
      <div class="member-card">
        <button type="button" class="avatar" data-view-profile="${m.id}" title="Profili Görüntüle">${renderAvatarInner(m)}</button>
        <div class="member-info">
          <div class="member-name">
            <button type="button" data-view-profile="${m.id}" style="font-weight:800;text-align:left">${escapeHtml(m.name)}</button>
            ${m.isAlumni ? `<span class="badge badge-purple">🎓 Mezun</span>` : ''}
            ${teamBadges.map((tb) => `<span class="badge ${roleBadgeClass(tb.color)}">${escapeHtml(tb.label)}</span>`).join('')}
            ${roles.map((r) => `<span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>`).join('')}
            ${att ? `<span class="badge badge-blue">📅 ${att.total} Etkinlik (${att.qr} QR)</span>` : ''}
            ${m.status === 'pending' ? `<span class="badge badge-amber">Onay Bekliyor</span>` : ''}
          </div>
          <div class="member-sub">${escapeHtml(m.department)}${m.grade ? ' • ' + escapeHtml(m.grade) : ''}</div>
          <div class="member-sub">Öğrenci No: <strong>${escapeHtml(displayStudentNo)}</strong> • ${escapeHtml(displayEmail)}</div>
          <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-secondary btn-sm" data-view-profile="${m.id}">👤 Profili Gör</button>
            ${!isSelf ? `<button type="button" class="btn btn-primary btn-sm" data-dm-member="${m.id}">💬 Mesaj</button>` : ''}
            ${!isSelf && canManageMembers && m.status === 'pending' ? `<button type="button" class="btn btn-secondary btn-sm" data-approve-member="${m.id}">Onayla</button>` : ''}
            ${!isSelf && canAssignRole ? `<button type="button" class="btn btn-secondary btn-sm" data-assign-role="${m.id}">Rol & Takım</button>` : ''}
            ${!isSelf && canManageMembers ? `<button type="button" class="btn btn-danger btn-sm" data-remove-member="${m.id}">Çıkar</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  function groupRolesByCategory(roles) {
    const groups = [
      { id: 'leadership', title: '👑 Üst Yönetim (Tam Yetki)', items: [] },
      { id: 'departments', title: '🏛️ Yönetim & Departmanlar', items: [] },
      { id: 'teams', title: '🚀 Teknoloji Takımları', items: [] },
      { id: 'membership', title: '🎓 Üyelik & Atölye', items: [] }
    ];
    const orderWeight = {
      'role-admin': 1,
      'role-baskan': 2,
      'role-baskan-yardimcisi': 3,
      'role-genel-sekreter': 10,
      'role-coord': 11,
      'role-proje-strateji': 12,
      'role-organizasyon': 13,
      'role-sponsorluk': 14,
      'role-sosyal-medya': 15,
      'role-vorion-kaptan': 20,
      'role-a2-stardust-kaptan': 21,
      'role-uartek-kaptan': 22,
      'role-takim-kaptani': 23,
      'role-takim-yardimcisi': 24,
      'role-takim-uyesi': 25,
      'role-atolye': 30,
      'role-member': 31
    };
    const sorted = [...(roles || [])].sort((a, b) => {
      const wa = orderWeight[a.id] ?? 50;
      const wb = orderWeight[b.id] ?? 50;
      if (wa !== wb) return wa - wb;
      return (a.name || '').localeCompare(b.name || '', 'tr');
    });

    sorted.forEach((r) => {
      const nameLower = (r.name || '').toLocaleLowerCase('tr-TR');
      if (r.fullAccess || r.id === 'role-admin' || r.id === 'role-baskan' || r.id === 'role-baskan-yardimcisi') {
        groups[0].items.push(r);
      } else if (r.id === 'role-member' || r.id === 'role-atolye' || nameLower === 'üye' || nameLower.includes('atölye')) {
        groups[3].items.push(r);
      } else if (
        /kaptan|takım|takim|lider|vorion|stardust|uartek|mekanik|aviyonik|otonom|bilim/i.test(nameLower) ||
        r.id.includes('kaptan') || r.id.includes('takim')
      ) {
        groups[2].items.push(r);
      } else {
        groups[1].items.push(r);
      }
    });
    return groups.filter((g) => g.items.length > 0);
  }

  function renderRolesSection() {
    if (!isSiteAdmin()) {
      return `<div class="empty-state">Bu alana yalnızca Admin, Başkan ve Başkan Yardımcısı erişebilir.</div>`;
    }
    const permMap = Object.fromEntries(window.PikData.PERMISSION_DEFS.map((p) => [p.id, p.label]));
    const quickPresets = ['Takım Kaptanı', 'Mekanik Lideri', 'Aviyonik Lideri', 'Otonom Yazılım Lideri', 'Bilim Lideri', 'Sponsorluk Sorumlusu'];
    const grouped = groupRolesByCategory(state.roles);
    return `
      <div class="card" style="margin-bottom:16px">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">🛡️ Rol & Yetki Yönetimi</h3>
            <p style="font-size:0.78rem;color:var(--text-muted)">Toplam <strong>${state.roles.length}</strong> rol, <strong>${grouped.length}</strong> kategori altında düzenlendi. Yalnızca Admin, Başkan ve Başkan Yardımcısı düzenleyebilir.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-create-role-inline">+ Yeni Rol Oluştur</button>
        </div>
        <div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);margin-bottom:6px">Hızlı Takım Rolü Şablonları (Tek Tıkla Oluştur):</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${quickPresets.map((preset) => `<button type="button" class="chip" data-quick-role-preset="${escapeHtml(preset)}">+ ${escapeHtml(preset)}</button>`).join('')}
        </div>
      </div>
      ${grouped.map((g) => `
        <div style="margin-bottom:18px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin:0 2px 8px">
            <h4 style="font-size:0.86rem;font-weight:800;color:var(--text)">${g.title}</h4>
            <span class="badge badge-gray">${g.items.length} rol</span>
          </div>
          <div class="grid-2">
            ${g.items.map((r) => {
              const count = state.users.filter((u) => getUserRoles(u).some((ur) => ur.id === r.id)).length;
              return `
                <div class="card" style="padding:13px 14px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
                    <span class="badge ${roleBadgeClass(r.color)}" style="font-size:0.79rem;padding:4px 10px">${escapeHtml(r.name)}</span>
                    <span style="font-size:0.76rem;color:var(--text-muted)"><strong>${count}</strong> üye</span>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;min-height:22px">
                    ${r.fullAccess
                      ? `<span class="badge badge-blue" style="font-size:0.68rem">Tüm Sistem Yetkileri</span>`
                      : r.permissions.length
                        ? r.permissions.map((pid) => `<span class="badge badge-gray" style="font-size:0.68rem">${escapeHtml(permMap[pid] || pid)}</span>`).join('')
                        : `<span style="font-size:0.75rem;color:var(--text-muted)">Standart üye / atölye erişimi</span>`}
                  </div>
                  <div style="display:flex;gap:8px;padding-top:9px;border-top:1px solid var(--border)">
                    <button type="button" class="btn btn-secondary btn-sm" data-edit-role="${r.id}">Düzenle</button>
                    ${!r.system ? `<button type="button" class="btn btn-danger btn-sm" data-del-role="${r.id}">Sil</button>` : `<span style="font-size:0.72rem;color:var(--text-muted);align-self:center">Sistem Rolü</span>`}
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      `).join('')}`;
  }

  function renderProfile() {
    const u = currentUser();
    const userRoles = getUserRoles(u);
    const userTeamBadges = getUserTeamBadges(u);
    const myEvents = state.events.filter((e) => e.attendees.includes(u.id)).length;
    const myDoneTasks = state.tasks.filter((t) => t.assigneeId === u.id && t.status === 'done').length;
    const myRoleReqs = state.roleRequests.filter((rq) => rq.userId === u.id);

    return `
      <div class="grid-2">
        <div class="stack">
          <div class="id-card">
            <div class="id-card-top">
              <div style="display:flex;align-items:center;gap:10px">
                <img src="./assets/logo.jpg?v=15" alt="PİK" style="width:38px;height:38px;border-radius:10px;object-fit:cover;border:1px solid rgba(255,255,255,0.2)" />
                <div><div style="font-weight:800;font-size:0.95rem">MCBÜ PİK</div><div style="font-size:0.7rem;opacity:0.85">DİJİTAL ÜYE KARTI</div></div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end">
                ${userTeamBadges.map((tb) => `<span class="hero-pill" style="background:rgba(255,255,255,0.2)">${escapeHtml(tb.label)}</span>`).join('')}
                ${userRoles.map((r) => `<span class="hero-pill">${escapeHtml(r.name)}</span>`).join('')}
              </div>
            </div>
            <div class="id-card-body">
              <div style="display:flex;align-items:center;gap:12px">
                <div class="avatar" style="width:50px;height:50px;border-radius:14px;border:2px solid rgba(255,255,255,0.3)">${renderAvatarInner(u)}</div>
                <div>
                  <div style="font-size:1.12rem;font-weight:800;margin-bottom:2px">${escapeHtml(u.name)}</div>
                  <div style="font-size:0.78rem;opacity:0.9">${escapeHtml(u.department)}</div>
                  <div style="font-size:0.74rem;opacity:0.84;margin-top:5px">No: <strong>${escapeHtml(u.studentNo)}</strong>${u.team ? ` • <strong>${escapeHtml(u.team)}</strong>` : ''}</div>
                </div>
              </div>
              <button type="button" class="id-qr" id="btn-enlarge-qr" title="QR Kodu Büyüt">${generateQrSvg(getMemberQrPayload(u), 68)}</button>
            </div>
          </div>

          <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <div class="avatar avatar-xl">${renderAvatarInner(u)}</div>
              <div>
                <div style="font-weight:800;font-size:0.94rem">Profil Fotoğrafı</div>
                <div style="font-size:0.76rem;color:var(--text-muted)">Tüm üyeler ve sohbetlerde görünür</div>
              </div>
            </div>
            <div>
              <input type="file" id="avatar-file-input" accept="image/jpeg,image/png,image/webp" class="hidden" />
              <button type="button" id="btn-upload-avatar" class="btn btn-primary btn-sm">📷 Yükle</button>
            </div>
          </div>

          <div class="card" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:center">
            <div><div style="font-size:1.4rem;font-weight:800;color:var(--brand-primary)">${myEvents}</div><div style="font-size:0.78rem;color:var(--text-muted)">Katıldığın Etkinlik</div></div>
            <div style="border-left:1px solid var(--border)"><div style="font-size:1.4rem;font-weight:800;color:var(--success)">${myDoneTasks}</div><div style="font-size:0.78rem;color:var(--text-muted)">Tamamlanan Görev</div></div>
          </div>

          <div class="card">
            <div class="section-header" style="margin-bottom:8px">
              <h3 style="font-size:0.95rem;font-weight:800">Rollerim & Rol İsteği</h3>
              <button type="button" id="btn-profile-req-role" class="btn btn-primary btn-sm">+ Rol İste</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">${userRoles.map((r) => `<span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span>`).join('')}</div>
            ${myRoleReqs.length ? `<div style="border-top:1px solid var(--border);padding-top:8px">${myRoleReqs.slice(0, 4).map((rq) => {
              const rr = getRoleById(rq.roleId);
              const stMap = { pending: ['badge-amber', 'Bekliyor'], approved: ['badge-green', 'Onaylandı'], rejected: ['badge-red', 'Reddedildi'] };
              const [sc, st] = stMap[rq.status] || stMap.pending;
              return `<div class="audit-item"><span>${escapeHtml(rr.name)}</span><span class="badge ${sc}">${st}</span></div>`;
            }).join('')}</div>` : `<div style="font-size:0.78rem;color:var(--text-muted)">İstediğiniz rol Admin, Başkan veya Başkan Yardımcısı onayına düşer.</div>`}
          </div>

          <div class="card">
            <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:8px">🏆 Katılım Belgelerim (QR Doğrulamalı)</h3>
            ${(() => {
              const certEvents = state.events.filter((ev) => ev.attendees.includes(u.id) || getUserEventWaiver(ev.id, u.id));
              if (!certEvents.length) {
                return `<div style="font-size:0.78rem;color:var(--text-muted)">QR yoklama ile katıldığın etkinlik ve gezilerin katılım belgeleri burada otomatik oluşur.</div>`;
              }
              return certEvents.map((ev) => {
                const liUrl = window.PikModulesV4 ? window.PikModulesV4.getLinkedInCertUrl(ev, u) : '';
                return `
                <div class="cert-item">
                  <div style="min-width:0">
                    <div style="font-weight:700;font-size:0.84rem">${escapeHtml(ev.title)}</div>
                    <div style="font-size:0.72rem;color:var(--text-muted)">${formatDateTR(ev.date)} • ${escapeHtml(ev.category)}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                    <button type="button" class="btn btn-primary btn-sm" data-open-cert="${ev.id}">📜 Katılım Belgesi</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-v4-copy-cert-url="${ev.id}" title="Doğrulama Bağlantısını Kopyala">🔗 Link</button>
                    ${liUrl ? `<a href="${escapeHtml(liUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="LinkedIn Profiline Ekle">💼 LinkedIn</a>` : ''}
                  </div>
                </div>`;
              }).join('');
            })()}
          </div>

          <div class="card">
            <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:6px">Güvenlik & Uygulama Ayarları</h3>
            <div class="settings-list">
              <div class="settings-row">
                <div><div style="font-weight:600;font-size:0.88rem">Anlık Bildirimler (Push)</div><div style="font-size:0.76rem;color:var(--text-muted)">Yeni duyuru, gezi ve mesajlarda bildirim al</div></div>
                <button type="button" id="profile-notif-switch" class="switch ${isNotifsEnabled() ? 'on' : ''}"></button>
              </div>
              <div class="settings-row">
                <div><div style="font-weight:600;font-size:0.88rem">Karanlık Tema (Dark Mode)</div><div style="font-size:0.76rem;color:var(--text-muted)">Logo uyumlu siyah & kobalt mavi</div></div>
                <button type="button" id="profile-theme-switch" class="switch ${state.theme === 'dark' ? 'on' : ''}"></button>
              </div>
              <div class="settings-row">
                <div><div style="font-weight:600;font-size:0.88rem">Şifre Değiştir</div><div style="font-size:0.76rem;color:var(--text-muted)">Hesap şifreni anında güvenli şekilde güncelle</div></div>
                <button type="button" id="btn-change-pass-email" class="btn btn-secondary btn-sm">Şifre Değiştir</button>
              </div>
              <div class="settings-row">
                <div><div style="font-weight:600;font-size:0.88rem;color:var(--danger)">Oturumu Kapat</div><div style="font-size:0.76rem;color:var(--text-muted)">Hesabınızdan güvenle çıkış yapın</div></div>
                <button type="button" id="btn-profile-logout" class="btn btn-danger btn-sm">Çıkış Yap</button>
              </div>
            </div>
          </div>
          ${window.PikModulesV3 ? window.PikModulesV3.renderProfileV3Cards(getV3Context()) : ''}
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
            <h3 style="font-size:1rem;font-weight:800">Hesap Bilgilerim</h3>
            <span class="badge badge-green">✓ E-posta Doğrulandı</span>
          </div>
          <form id="profile-form">
            <div class="form-row">
              <div class="form-group"><label class="form-label">Öğrenci Numarası</label><input class="form-input" value="${escapeHtml(u.studentNo)}" disabled style="opacity:0.7" /></div>
              <div class="form-group"><label class="form-label">E-posta</label><input class="form-input" value="${escapeHtml(u.email)}" disabled style="opacity:0.7" /></div>
            </div>
            <div class="form-group"><label class="form-label" for="prof-name">Ad Soyad</label><input id="prof-name" class="form-input" value="${escapeHtml(u.name)}" required /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="prof-dept">Bölüm</label><input id="prof-dept" class="form-input" value="${escapeHtml(u.department)}" required /></div>
              <div class="form-group">
                <label class="form-label" for="prof-grade">Sınıf</label>
                <select id="prof-grade" class="form-select">
                  <option value="">Seçilmedi</option>
                  ${['Hazırlık', '1. Sınıf', '2. Sınıf', '3. Sınıf', '4. Sınıf', 'Yüksek Lisans / Mezun']
                    .map((g) => `<option value="${g}" ${u.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="prof-phone">Telefon</label><input id="prof-phone" class="form-input" value="${escapeHtml(u.phone || '')}" placeholder="05XX XXX XX XX" /></div>
              <div class="form-group">
                <label class="form-label" for="prof-team">Takım / Birim</label>
                <select id="prof-team" class="form-select">
                  ${CLUB_TEAMS.filter((t) => t !== 'Yetkili' || normalizeTeam(u.team) === 'Yetkili' || isSiteAdmin())
                    .map((t) => `<option value="${escapeHtml(t)}" ${normalizeTeam(u.team) === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-group"><label class="form-label" for="prof-bio">Hakkımda</label><textarea id="prof-bio" class="form-textarea" placeholder="Kendinden, projelerinden ve ilgi alanlarından bahset...">${escapeHtml(u.bio || '')}</textarea></div>
            <div class="form-group">
              <label class="form-label">Profil Kapak Teması</label>
              <input type="hidden" id="prof-cover-theme" value="${escapeHtml(u.coverTheme || 'cobalt')}" />
              <div class="cover-swatches">
                ${COVER_THEMES.map((ct) => `<button type="button" class="cover-swatch cover-${ct.id} ${(u.coverTheme || 'cobalt') === ct.id ? 'active' : ''}" data-cover-pick="${ct.id}" title="${ct.label}"></button>`).join('')}
              </div>
            </div>
            <div class="form-group"><label class="form-label" for="prof-skills">Yetenekler / İlgi Alanları (Virgülle ayır)</label><input id="prof-skills" class="form-input" value="${escapeHtml(u.skills || '')}" placeholder="Örn: Mekatronik, Python, SolidWorks, Tasarım" /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="prof-instagram">Instagram (@kullanici)</label><input id="prof-instagram" class="form-input" value="${escapeHtml(u.instagramHandle || '')}" placeholder="kullaniciadi" /></div>
              <div class="form-group"><label class="form-label" for="prof-github">GitHub / Portfolyo</label><input id="prof-github" class="form-input" value="${escapeHtml(u.githubUrl || '')}" placeholder="github.com/kullanici" /></div>
            </div>
            <div class="form-group"><label class="form-label" for="prof-linkedin">LinkedIn Profili</label><input id="prof-linkedin" class="form-input" value="${escapeHtml(u.linkedinUrl || '')}" placeholder="linkedin.com/in/kullanici" /></div>
            <button type="submit" class="btn btn-primary btn-full">Profili Kaydet</button>
          </form>
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:8px">
            <h3 style="font-size:0.95rem;font-weight:800">📸 Paylaşımlarım</h3>
            <button type="button" id="btn-profile-new-post" class="btn btn-primary btn-sm">+ Fotoğraf Paylaş</button>
          </div>
          ${(() => {
            const myPosts = (state.posts || []).filter((p) => p.authorId === u.id);
            if (!myPosts.length) {
              return `<div style="font-size:0.78rem;color:var(--text-muted)">Henüz paylaşım yapmadın. Kulüp akışında ilk fotoğrafını paylaş!</div>`;
            }
            return `<div class="profile-photo-grid">${myPosts.map((p) => `
              <div class="profile-photo-tile" data-preview-img="${escapeHtml(p.imageUrl || '')}">
                ${p.imageUrl ? `<img src="${escapeHtml(p.imageUrl)}" alt="Paylaşım" loading="lazy" />` : `<div style="padding:8px;font-size:0.72rem;color:var(--text-secondary)">${escapeHtml(p.caption.slice(0, 50))}</div>`}
              </div>
            `).join('')}</div>`;
          })()}
        </div>
      </div>`;
  }

  // ========================================================================
  // MODALLAR (SUPABASE YAZMA İŞLEMLERİ)
  // ========================================================================
  function openEnlargeQrModal() {
    const u = currentUser();
    const payload = getMemberQrPayload(u);
    openModal('MCBÜ PİK — Dijital Üye QR Kodu', `
      <div style="text-align:center">
        <div class="qr-big-box">${generateQrSvg(payload, 210)}</div>
        <div style="font-weight:800;font-size:1.02rem">${escapeHtml(u.name)}</div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px">Öğrenci No: ${escapeHtml(u.studentNo)} • ${escapeHtml(formatUserRoleNames(u))}</div>
        <div class="alert-box alert-info" style="font-size:0.78rem">Etkinlik girişlerinde organizasyon sorumlusuna bu QR kodu okutarak saniyeler içinde yoklamanızı aldırabilirsiniz.</div>
      </div>`);
  }

  // ========================================================================
  // GEZİ QR YOKLAMA + SORUMLULUK TAAHHÜTNAMESİ + DİJİTAL İMZA + RAPOR
  // ========================================================================
  function getEventWaivers(eventId) {
    const list = (state.waivers || []).filter((w) => w.eventId === eventId);
    const unique = new Map();
    list.forEach((w) => {
      if (!unique.has(w.userId)) unique.set(w.userId, w);
    });
    return Array.from(unique.values());
  }

  function getUserEventWaiver(eventId, userId) {
    return getEventWaivers(eventId).find((w) => w.userId === userId) || null;
  }

  function openTripQrShareModal(eventObj) {
    const baseUrl = window.location.origin + window.location.pathname;
    const checkinUrl = `${baseUrl}?yoklama=${encodeURIComponent(eventObj.id)}`;
    const waText = encodeURIComponent(`MCBÜ PİK — ${eventObj.title} Gezi QR Yoklama & Sorumluluk İmza Bağlantısı:\n${checkinUrl}`);
    const signedCount = getEventWaivers(eventObj.id).length;

    openModal(`Gezi QR Yoklama — ${eventObj.title}`, `
      <div style="text-align:center">
        <div class="qr-big-box">${generateQrSvg(checkinUrl, 210)}</div>
        <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:12px">
          Katılımcılar bu QR kodu telefon kamerasıyla okutarak <strong>Bireysel Sorumluluk Taahhütnamesi</strong>ni imzalayıp yoklamalarını tamamlayabilir.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" id="btn-copy-trip-qr" class="btn btn-secondary btn-sm" style="flex:1">📋 Bağlantıyı Kopyala</button>
          <a href="https://wa.me/?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="flex:1">WhatsApp’ta Paylaş</a>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="btn-open-cam-scanner" class="btn btn-outline btn-sm" style="flex:1">📷 Üye QR Kartı Tara</button>
          ${isSiteAdmin() ? `<button type="button" id="btn-open-trip-report-from-qr" class="btn btn-outline btn-sm" style="flex:1">📋 Yoklama Listesi (${signedCount})</button>` : ''}
        </div>
      </div>
    `);

    document.getElementById('btn-copy-trip-qr')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(checkinUrl);
        showToast('Gezi yoklama bağlantısı kopyalandı!');
      } catch (_) {
        showToast(checkinUrl);
      }
    });
    document.getElementById('btn-open-cam-scanner')?.addEventListener('click', () => openQrCheckinModal(eventObj));
    document.getElementById('btn-open-trip-report-from-qr')?.addEventListener('click', () => openTripAttendanceReportModal(eventObj));
  }

  function openTripWaiverSignModal(eventObj) {
    const u = currentUser();
    if (!u || !eventObj) return;
    const existing = getUserEventWaiver(eventObj.id, u.id);
    if (existing) {
      openModal('Yoklama & İmza Tamamlandı', `
        <div class="alert-box alert-success">✓ Bu gezi/etkinlik için sorumluluk taahhütnamesini imzaladınız ve yoklamanız kaydedildi.</div>
        <div style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:12px">
          <strong>Etkinlik:</strong> ${escapeHtml(eventObj.title)}<br/>
          <strong>Katılımcı:</strong> ${escapeHtml(u.name)} (${escapeHtml(u.studentNo)})<br/>
          <strong>İmza Zamanı:</strong> ${new Date(existing.signedAt).toLocaleString('tr-TR')}
        </div>
        ${existing.sigData ? `<div style="text-align:center;margin-bottom:14px"><img src="${existing.sigData}" alt="İmzanız" style="max-width:240px;background:#fff;border-radius:10px;padding:6px;border:1px solid var(--border)" /></div>` : ''}
        <button type="button" class="btn btn-primary btn-full" id="btn-waiver-done-ok">Kapat</button>
      `);
      document.getElementById('btn-waiver-done-ok')?.addEventListener('click', closeModal);
      return;
    }

    openModal(`Gezi Yoklama & Sorumluluk Beyanı`, `
      <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:10px">
        <strong>${escapeHtml(eventObj.title)}</strong> • ${formatDateTR(eventObj.date)} ${escapeHtml(eventObj.time || '')}<br/>
        Katılımcı: <strong>${escapeHtml(u.name)}</strong> (${escapeHtml(u.studentNo)} — ${escapeHtml(u.department)})
      </div>
      <div class="waiver-box">
        <strong>GEZİ KATILIM VE BİREYSEL SORUMLULUK TAAHHÜTNAMESİ</strong><br/><br/>
        Manisa Celal Bayar Üniversitesi Proje ve İnovasyon Kulübü (<strong>MCBÜ PİK</strong>) tarafından düzenlenen
        <strong>"${escapeHtml(eventObj.title)}"</strong> etkinliğine/gezisine kendi özgür irademle katıldığımı beyan ederim.<br/><br/>
        Gezi ve etkinlik süresi boyunca <strong>tüm bireysel sorumluluğun tarafıma ait olduğunu</strong>; kulüp kurallarına,
        toplanma/hareket saatlerine, iş güvenliği ve ulaşım kurallarına, rehber ile kulüp yetkililerinin yönlendirmelerine
        eksiksiz uyacağımı; izinsiz gruptan ayrılmayacağımı ve kendi kusurumdan doğabilecek durumlarda kulüp yönetimini
        sorumlu tutmayacağımı kabul, beyan ve taahhüt ederim.
      </div>
      <label class="waiver-check-label">
        <input type="checkbox" id="waiver-agree-check" />
        <span>Yukarıdaki bireysel sorumluluk taahhütnamesini okudum, anladım ve kabul ediyorum.</span>
      </label>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="waiver-em-name">Acil Durum Yakın Adı *</label>
          <input id="waiver-em-name" class="form-input" type="text" placeholder="Örn: Ayşe Yılmaz (Anne)" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="waiver-em-phone">Acil Durum Telefonu *</label>
          <input id="waiver-em-phone" class="form-input" type="tel" inputmode="tel" placeholder="05XX XXX XX XX" required />
        </div>
      </div>
      <div class="sig-pad-wrap" id="sig-pad-wrap">
        <canvas id="waiver-sig-canvas" class="sig-canvas" width="520" height="192"></canvas>
        <div class="sig-placeholder" id="sig-placeholder">Parmağınızla veya fareyle buraya imzanızı atın</div>
      </div>
      <div class="sig-toolbar">
        <span>Dijital İmza Alanı</span>
        <button type="button" id="btn-clear-sig" class="link-btn">İmzayı Temizle</button>
      </div>
      <div id="waiver-form-error" class="alert-box alert-error hidden" role="alert"></div>
      <button type="button" id="btn-submit-waiver" class="btn btn-primary btn-full">✍️ İmzala ve Yoklamayı Tamamla</button>
    `);

    const canvas = document.getElementById('waiver-sig-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = document.getElementById('sig-placeholder');
    const errBox = document.getElementById('waiver-form-error');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let drawing = false;
    let hasInk = false;

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const src = e.touches && e.touches[0] ? e.touches[0] : e;
      return {
        x: (src.clientX - rect.left) * (canvas.width / rect.width),
        y: (src.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    function startDraw(e) {
      drawing = true;
      hasInk = true;
      placeholder.classList.add('hidden');
      const pt = getPoint(e);
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }

    function moveDraw(e) {
      if (!drawing) return;
      if (e.cancelable) e.preventDefault();
      const pt = getPoint(e);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    function endDraw() { drawing = false; }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: true });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw);

    document.getElementById('btn-clear-sig').addEventListener('click', () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      hasInk = false;
      placeholder.classList.remove('hidden');
    });

    document.getElementById('btn-submit-waiver').addEventListener('click', async () => {
      const agreed = document.getElementById('waiver-agree-check').checked;
      const emergencyName = (document.getElementById('waiver-em-name')?.value || '').trim();
      const emergencyPhone = (document.getElementById('waiver-em-phone')?.value || '').trim();
      errBox.classList.add('hidden');
      if (!agreed) {
        errBox.textContent = 'Lütfen önce sorumluluk taahhütnamesi onay kutusunu işaretleyin.';
        errBox.classList.remove('hidden');
        return;
      }
      if (!emergencyName || !emergencyPhone) {
        errBox.textContent = 'Lütfen acil durumda aranacak kişi adı ve telefon numarasını girin.';
        errBox.classList.remove('hidden');
        return;
      }
      if (!hasInk) {
        errBox.textContent = 'Lütfen beyaz alana parmağınızla veya fareyle imzanızı atın.';
        errBox.classList.remove('hidden');
        return;
      }

      const submitBtn = document.getElementById('btn-submit-waiver');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Kaydediliyor...';

      try {
        // Küçük, net imza görseli (260x96 PNG)
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = 260;
        smallCanvas.height = 96;
        const sCtx = smallCanvas.getContext('2d');
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(0, 0, 260, 96);
        sCtx.drawImage(canvas, 0, 0, 260, 96);
        const sigData = smallCanvas.toDataURL('image/png');

        const record = {
          eventId: eventObj.id,
          eventTitle: eventObj.title,
          userId: u.id,
          name: u.name,
          studentNo: u.studentNo,
          department: u.department,
          emergencyName,
          emergencyPhone,
          signedAt: new Date().toISOString(),
          sigData
        };

        // 1. Etkinlik katılımcı listesine ekle (Atomik RPC + geriye dönük fallback)
        if (!eventObj.attendees.includes(u.id)) {
          const { error: rpcErr } = await sb.rpc('toggle_event_rsvp', { p_event_id: eventObj.id });
          if (rpcErr) {
            const nextAttendees = [...eventObj.attendees, u.id];
            await sb.from('events').update({ attendees: nextAttendees }).eq('id', eventObj.id);
            eventObj.attendees = nextAttendees;
          }
        }

        // 2. İmzalı yoklama kaydını PII-korumalı event_waivers tablosuna yaz (tablo yoksa audit_logs fallback)
        const { error: waiverErr } = await sb.from('event_waivers').upsert({
          event_id: eventObj.id,
          user_id: u.id,
          emergency_name: emergencyName,
          emergency_phone: emergencyPhone,
          sig_data: sigData,
          signed_at: record.signedAt
        }, { onConflict: 'event_id,user_id' });
        if (waiverErr) {
          await logAudit('Gezi QR İmza', JSON.stringify(record));
        }

        await syncFromCloud();
        closeModal();
        renderCurrentView();
        showToast('Sorumluluk beyanınız imzalandı ve yoklamanız alındı! ✍️');
      } catch (err) {
        console.error('Yoklama imza hatası:', err);
        errBox.textContent = 'Yoklama kaydedilemedi: ' + (err.message || 'Bağlantı hatası');
        errBox.classList.remove('hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = '✍️ İmzala ve Yoklamayı Tamamla';
      }
    });
  }

  function getEventReturnSet(eventId) {
    return new Set((state.returnCheckins || []).filter((r) => r.eventId === eventId).map((r) => r.userId));
  }

  async function markMemberReturned(eventObj, userId, memberName) {
    const returnedSet = getEventReturnSet(eventObj.id);
    if (returnedSet.has(userId)) return;
    const nowIso = new Date().toISOString();
    const { data: updatedRows, error: updErr } = await sb
      .from('event_waivers')
      .update({ returned_at: nowIso })
      .eq('event_id', eventObj.id)
      .eq('user_id', userId)
      .select('id');
    if (updErr || !updatedRows || !updatedRows.length) {
      await logAudit('Gezi Dönüş Yoklama', JSON.stringify({
        eventId: eventObj.id,
        userId,
        name: memberName,
        returnedAt: nowIso
      }));
    }
    await syncFromCloud();
  }

  function openTripAttendanceReportModal(eventObj, filterMode = 'all') {
    if (!isSiteAdmin()) {
      return showToast('Yoklama ve imza listesini yalnızca Admin, Başkan ve Başkan Yardımcısı görüntüleyebilir.');
    }
    const waivers = getEventWaivers(eventObj.id);
    const returnedSet = getEventReturnSet(eventObj.id);
    const returnedCount = waivers.filter((w) => returnedSet.has(w.userId)).length;
    const missingCount = Math.max(0, waivers.length - returnedCount);

    const visibleList = waivers.filter((w) => {
      if (filterMode === 'missing') return !returnedSet.has(w.userId);
      if (filterMode === 'returned') return returnedSet.has(w.userId);
      return true;
    });

    const rowsHtml = visibleList.length
      ? visibleList.map((w) => {
          const isReturned = returnedSet.has(w.userId);
          const cleanTel = (w.emergencyPhone || '').replace(/[^\d+]/g, '');
          return `
          <div class="attendance-row">
            <div class="attendance-info">
              <strong>${escapeHtml(w.name)}</strong>
              <span>No: ${escapeHtml(w.studentNo)} • ${escapeHtml(w.department)}</span>
              <span>✓ İmzalandı: ${new Date(w.signedAt).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              ${w.emergencyPhone ? `<a href="tel:${escapeHtml(cleanTel)}" class="emergency-call-link">📞 Acil: ${escapeHtml(w.emergencyName || 'Yakın')} (${escapeHtml(w.emergencyPhone)})</a>` : ''}
            </div>
            <div class="attendance-actions">
              ${w.sigData ? `<img src="${w.sigData}" alt="İmza - ${escapeHtml(w.name)}" class="attendance-sig-img" />` : ''}
              ${isReturned
                ? `<span class="badge badge-green">✓ Dönüş Tamam</span>`
                : `<button type="button" class="btn btn-secondary btn-sm" data-mark-return="${w.userId}" data-mark-name="${escapeHtml(w.name)}">🚌 Döndü İşaretle</button>`}
            </div>
          </div>`;
        }).join('')
      : `<div class="empty-state" style="padding:20px">${filterMode === 'missing' ? 'Harika! Dönüşte eksik kimse yok. 🎉' : 'Henüz QR okutup sorumluluk beyanını imzalayan katılımcı yok.'}</div>`;

    openModal(`Yoklama & Dönüş Takibi — ${eventObj.title}`, `
      <div class="return-summary-bar">
        <div class="return-stat-box"><strong>${waivers.length}</strong><span>Gidiş (İmzalı)</span></div>
        <div class="return-stat-box returned"><strong>${returnedCount}</strong><span>Dönüş Onaylı</span></div>
        <div class="return-stat-box missing"><strong>${missingCount}</strong><span>Dönüşte Eksik</span></div>
      </div>
      ${renderDemographicBreakdown(waivers.map((w) => w.userId), waivers)}
      <div class="filter-row" style="margin-bottom:8px">
        <button type="button" class="chip ${filterMode === 'all' ? 'active' : ''}" data-rep-filter="all">Tümü (${waivers.length})</button>
        <button type="button" class="chip ${filterMode === 'missing' ? 'active' : ''}" data-rep-filter="missing">⚠️ Eksik Olanlar (${missingCount})</button>
        <button type="button" class="chip ${filterMode === 'returned' ? 'active' : ''}" data-rep-filter="returned">✓ Dönenler (${returnedCount})</button>
      </div>
      <div class="attendance-list">${rowsHtml}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="btn-export-waiver-csv" class="btn btn-primary btn-sm" style="flex:1" ${waivers.length ? '' : 'disabled'}>📥 Excel (CSV)</button>
        <button type="button" id="btn-print-waivers" class="btn btn-secondary btn-sm" style="flex:1" ${waivers.length ? '' : 'disabled'}>🖨️ Tutanak</button>
        <button type="button" id="btn-show-return-qr" class="btn btn-outline btn-sm" style="flex:1">🚌 Dönüş QR</button>
      </div>
    `);

    document.querySelectorAll('[data-rep-filter]').forEach((btn) => {
      btn.addEventListener('click', () => openTripAttendanceReportModal(eventObj, btn.getAttribute('data-rep-filter')));
    });

    document.querySelectorAll('[data-mark-return]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        await markMemberReturned(eventObj, btn.getAttribute('data-mark-return'), btn.getAttribute('data-mark-name'));
        showToast(`${btn.getAttribute('data-mark-name')} dönüş yoklamasına eklendi ✓`);
        openTripAttendanceReportModal(eventObj, filterMode);
      });
    });

    document.getElementById('btn-show-return-qr')?.addEventListener('click', () => {
      const returnUrl = `${window.location.origin}${window.location.pathname}?donus=${encodeURIComponent(eventObj.id)}`;
      openModal(`Dönüş Otobüs QR — ${eventObj.title}`, `
        <div style="text-align:center">
          <div class="qr-big-box">${generateQrSvg(returnUrl, 210)}</div>
          <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:14px">
            Dönüşte otobüse binen üyeler bu QR kodu okuttuğunda <strong>"Dönüş Onaylı"</strong> olarak işaretlenir ve eksik kalanları anında görebilirsiniz.
          </p>
          <button type="button" id="btn-back-report" class="btn btn-primary btn-full">← Yoklama Listesine Dön</button>
        </div>
      `);
      document.getElementById('btn-back-report')?.addEventListener('click', () => openTripAttendanceReportModal(eventObj, 'missing'));
    });

    document.getElementById('btn-export-waiver-csv')?.addEventListener('click', () => {
      const headers = ['Etkinlik', 'Ad Soyad', 'Ogrenci No', 'Bolum', 'Acil Durum Kisi', 'Acil Durum Tel', 'Imza Zamani', 'Donus Durumu'];
      const rows = waivers.map((w) => [
        eventObj.title,
        w.name,
        w.studentNo,
        w.department,
        w.emergencyName || '-',
        w.emergencyPhone || '-',
        new Date(w.signedAt).toLocaleString('tr-TR'),
        returnedSet.has(w.userId) ? 'Dondu' : 'Eksik / Bekleniyor'
      ]);
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      downloadFile(`yoklama-${eventObj.id}.csv`, csv, 'text/csv;charset=utf-8;');
      showToast('Yoklama listesi CSV olarak indirildi!');
    });

    document.getElementById('btn-print-waivers')?.addEventListener('click', () => {
      const win = window.open('', '_blank');
      if (!win) return showToast('Yazdırma penceresi tarayıcı tarafından engellendi.');
      win.document.write(`
        <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Yoklama Tutanağı - ${escapeHtml(eventObj.title)}</title>
        <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h2{margin:0 0 4px}p{margin:0 0 16px;color:#444;font-size:13px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:7px;text-align:left}th{background:#f1f5f9}img{height:34px}</style></head>
        <body>
          <h2>MCBÜ PİK — Gezi Yoklama ve Sorumluluk İmza Tutanağı</h2>
          <p><strong>Etkinlik:</strong> ${escapeHtml(eventObj.title)} | <strong>Tarih:</strong> ${formatDateTR(eventObj.date)} | <strong>Gidiş:</strong> ${waivers.length} | <strong>Dönüş:</strong> ${returnedCount} | <strong>Eksik:</strong> ${missingCount}</p>
          <table><thead><tr><th>#</th><th>Ad Soyad</th><th>Öğrenci No</th><th>Acil İletişim</th><th>Dönüş</th><th>İmza</th></tr></thead>
          <tbody>${waivers.map((w, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(w.name)}</td><td>${escapeHtml(w.studentNo)}</td><td>${escapeHtml(w.emergencyName || '-')} ${escapeHtml(w.emergencyPhone || '')}</td><td>${returnedSet.has(w.userId) ? '✓ Döndü' : 'Eksik'}</td><td>${w.sigData ? `<img src="${w.sigData}" />` : 'İmzalı'}</td></tr>`).join('')}</tbody></table>
          <script>window.onload=function(){window.print();}</script>
        </body></html>
      `);
      win.document.close();
    });
  }

  function openEventReportModal(eventObj, searchQuery = '') {
    if (!isSiteAdmin()) {
      return showToast('Geçmiş etkinlik ve katılım verilerini yalnızca Admin, Başkan ve Başkan Yardımcısı görüntüleyebilir.');
    }
    if (!eventObj) return;

    const waivers = getEventWaivers(eventObj.id);
    const waiverMap = new Map(waivers.map((w) => [w.userId, w]));
    const returnedSet = getEventReturnSet(eventObj.id);
    const rsvpSet = new Set(eventObj.attendees || []);
    const allIds = Array.from(new Set([...(eventObj.attendees || []), ...waivers.map((w) => w.userId)]));
    const surveys = (state.eventSurveys || []).filter((s) => s.eventId === eventObj.id);
    const photos = (state.eventPhotos || []).filter((p) => p.eventId === eventObj.id);
    const avgOverall = surveys.length ? (surveys.reduce((acc, s) => acc + s.overall, 0) / surveys.length).toFixed(1) : '-';
    const past = isPastEvent(eventObj);

    const participants = allIds.map((uid) => {
      const u = state.users.find((x) => x.id === uid);
      const w = waiverMap.get(uid);
      return {
        userId: uid,
        user: u || null,
        name: (u && u.name) || (w && w.name) || 'Kayıtlı Üye',
        studentNo: (u && u.studentNo) || (w && w.studentNo) || '-',
        department: (u && u.department) || (w && w.department) || 'Belirtilmedi',
        grade: (u && u.grade) || '',
        team: u ? normalizeTeam(u.team) : 'Üye',
        roles: u ? formatUserRoleNames(u) : 'Üye',
        hasRsvp: rsvpSet.has(uid),
        hasWaiver: !!w,
        signedAt: w ? w.signedAt : '',
        returned: returnedSet.has(uid)
      };
    });

    const teamCounts = {};
    participants.forEach((p) => {
      teamCounts[p.team] = (teamCounts[p.team] || 0) + 1;
    });
    const teamEntries = Object.entries(teamCounts).sort((a, b) => b[1] - a[1]);

    const q = (searchQuery || '').trim().toLocaleLowerCase('tr-TR');
    const filtered = participants.filter((p) =>
      !q ||
      p.name.toLocaleLowerCase('tr-TR').includes(q) ||
      p.studentNo.toLocaleLowerCase('tr-TR').includes(q) ||
      p.department.toLocaleLowerCase('tr-TR').includes(q) ||
      p.team.toLocaleLowerCase('tr-TR').includes(q) ||
      p.roles.toLocaleLowerCase('tr-TR').includes(q)
    );

    openModal(`Etkinlik Verileri & Katılımcılar — ${eventObj.title}`, `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div style="font-size:0.78rem;color:var(--text-secondary)">
          📅 <strong>${formatDateTR(eventObj.date)}</strong> • 🕒 ${escapeHtml(eventObj.time)} • 📍 ${escapeHtml(eventObj.location)}
        </div>
        <span class="badge ${past ? 'badge-amber' : 'badge-green'}">${past ? 'Geçmiş / Tamamlandı' : 'Aktif Etkinlik'}</span>
      </div>

      <div class="return-summary-bar" style="grid-template-columns:repeat(4,1fr)">
        <div class="return-stat-box"><strong>${participants.length}</strong><span>Toplam Katılımcı</span></div>
        <div class="return-stat-box returned"><strong>${waivers.length}</strong><span>QR İmzalı</span></div>
        <div class="return-stat-box"><strong>${photos.length}</strong><span>Fotoğraf</span></div>
        <div class="return-stat-box"><strong>⭐ ${avgOverall}</strong><span>Anket (${surveys.length})</span></div>
      </div>

      ${participants.length ? renderDemographicBreakdown(allIds, waivers) : ''}

      ${teamEntries.length ? `
        <div class="demo-breakdown" style="grid-template-columns:1fr;margin-top:6px">
          <div>
            <div class="demo-col-title">Takım / Birim Dağılımı</div>
            <div class="demo-pill-list">
              ${teamEntries.map(([k, v]) => `<span class="demo-pill">${escapeHtml(k)}<strong>${v}</strong></span>`).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <div style="margin:10px 0 8px">
        <div style="font-size:0.8rem;font-weight:800;margin-bottom:6px">Katılan Üyeler (${filtered.length} / ${participants.length})</div>
        <div class="search-box" style="margin-bottom:8px">${ICONS.search}<input type="search" id="ev-report-search" placeholder="Katılımcı adı, öğrenci no, bölüm veya takım ara..." value="${escapeHtml(searchQuery)}" /></div>
      </div>

      <div class="attendance-list">
        ${filtered.length ? filtered.map((p) => `
          <div class="attendance-row">
            <div class="attendance-info">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${p.user ? `<button type="button" class="link-btn" style="font-weight:800;font-size:0.86rem" data-report-view-profile="${p.userId}">${escapeHtml(p.name)}</button>` : `<strong>${escapeHtml(p.name)}</strong>`}
                ${p.team === 'A2 Stardust' ? `<span class="badge badge-purple">🚀 A2 Stardust</span>` : p.team === 'Vorion' ? `<span class="badge badge-blue">⚡ Vorion</span>` : ''}
              </div>
              <span>No: ${escapeHtml(p.studentNo)} • ${escapeHtml(p.department)}${p.grade ? ' • ' + escapeHtml(p.grade) : ''}</span>
              <span style="font-size:0.72rem;color:var(--text-muted)">Roller: ${escapeHtml(p.roles)}</span>
            </div>
            <div class="attendance-actions" style="flex-direction:column;align-items:flex-end;gap:4px">
              ${p.hasRsvp ? `<span class="badge badge-blue">✓ Kayıtlı</span>` : ''}
              ${p.hasWaiver ? `<span class="badge badge-green">✍️ QR İmzalı</span>` : ''}
              ${p.returned ? `<span class="badge badge-amber">🚌 Döndü</span>` : ''}
            </div>
          </div>
        `).join('') : `<div class="empty-state" style="padding:18px">Eşleşen katılımcı bulunamadı.</div>`}
      </div>

      ${surveys.length ? `
        <div style="margin-top:12px">
          <strong style="font-size:0.82rem;display:block;margin-bottom:6px">Katılımcı Anket Yorumları (${surveys.length})</strong>
          ${surveys.slice(0, 6).map((s) => `
            <div class="survey-comment-item">
              <strong>${escapeHtml(s.name)}</strong> • Genel: ${s.overall}/5 • Org: ${s.org}/5
              ${s.comment ? `<div style="color:var(--text-secondary);margin-top:3px">"${escapeHtml(s.comment)}"</div>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" id="btn-export-ev-participants" class="btn btn-primary btn-sm" style="flex:1" ${participants.length ? '' : 'disabled'}>📥 Excel (CSV)</button>
        <button type="button" id="btn-ev-report-to-waivers" class="btn btn-secondary btn-sm" style="flex:1">📋 İmza Tutanağı</button>
        <button type="button" id="btn-toggle-ev-status" class="btn btn-outline btn-sm" style="flex:1">${eventObj.status === 'completed' ? '🔄 Aktif Et' : '✓ Geçmişe Al'}</button>
      </div>
    `);

    const searchEl = document.getElementById('ev-report-search');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        const val = e.target.value;
        const pos = e.target.selectionStart;
        openEventReportModal(eventObj, val);
        const ni = document.getElementById('ev-report-search');
        if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      });
    }

    document.querySelectorAll('[data-report-view-profile]').forEach((btn) => {
      btn.addEventListener('click', () => openMemberProfileModal(btn.getAttribute('data-report-view-profile')));
    });

    document.getElementById('btn-ev-report-to-waivers')?.addEventListener('click', () => {
      openTripAttendanceReportModal(eventObj);
    });

    document.getElementById('btn-toggle-ev-status')?.addEventListener('click', async () => {
      const nextStatus = eventObj.status === 'completed' ? 'upcoming' : 'completed';
      await sb.from('events').update({ status: nextStatus }).eq('id', eventObj.id);
      await logAudit('Etkinlik Durumu', `${eventObj.title} → ${nextStatus === 'completed' ? 'Tamamlandı (Geçmiş)' : 'Aktif'}`);
      await syncFromCloud();
      const updated = state.events.find((e) => e.id === eventObj.id);
      renderCurrentView();
      if (updated) openEventReportModal(updated, searchQuery);
      showToast(nextStatus === 'completed' ? 'Etkinlik geçmiş etkinliklere taşındı.' : 'Etkinlik tekrar aktif edildi.');
    });

    document.getElementById('btn-export-ev-participants')?.addEventListener('click', () => {
      const headers = ['Etkinlik', 'Tarih', 'Ad Soyad', 'Ogrenci No', 'Bolum', 'Sinif', 'Takim / Birim', 'Roller', 'Kayit (RSVP)', 'QR Imza', 'Donus'];
      const rows = participants.map((p) => [
        eventObj.title,
        eventObj.date || '',
        p.name,
        p.studentNo,
        p.department,
        p.grade || '-',
        p.team,
        p.roles,
        p.hasRsvp ? 'Evet' : 'Hayir',
        p.hasWaiver ? 'Imzali' : '-',
        p.returned ? 'Dondu' : '-'
      ]);
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      downloadFile(`etkinlik-katilimcilar-${eventObj.id}.csv`, csv, 'text/csv;charset=utf-8;');
      showToast('Etkinlik katılımcı listesi CSV olarak indirildi!');
    });
  }

  async function openVerifyCertificateModal(certCode) {
    const cleanCode = String(certCode || '').trim().toUpperCase();
    openModal('Katılım Belgesi Doğrulama — PİK', `
      <div class="alert-box alert-info" style="margin-bottom:12px">
        🔍 Katılım belgesi seri numarası doğrulanıyor: <strong>${escapeHtml(cleanCode)}</strong>
      </div>
    `);

    let result = null;
    try {
      if (sb) {
        const { data, error } = await sb.rpc('verify_certificate', { p_cert_code: cleanCode });
        if (!error && data && typeof data === 'object') {
          result = data;
        }
      }
    } catch (_) {}

    // RPC henüz kurulmamışsa mevcut oturum verisinden doğrula (ETK-YYYY-EV-USR veya eski PIK-EV-USR)
    if (!result && state.events.length && state.users.length) {
      const parts = cleanCode.split('-');
      let evPref = '';
      let uPref = '';
      if (parts.length >= 4 && parts[0] === 'ETK') {
        evPref = parts[2].toLowerCase();
        uPref = parts[3].toLowerCase();
      } else if (parts.length >= 3 && parts[0] === 'PIK') {
        evPref = parts[1].toLowerCase();
        uPref = parts[2].toLowerCase();
      }
      if (evPref && uPref) {
        const ev = state.events.find((e) => String(e.id || '').replace(/-/g, '').toLowerCase().startsWith(evPref));
        const u = state.users.find((x) => String(x.id || '').replace(/-/g, '').toLowerCase().startsWith(uPref));
        if (ev && u && (ev.attendees.includes(u.id) || getUserEventWaiver(ev.id, u.id))) {
          result = {
            valid: true,
            cert_code: cleanCode,
            member_name: u.name,
            department: u.department,
            event_title: ev.title,
            event_category: ev.category,
            event_date: ev.date,
            event_location: ev.location,
            qr_verified: !!getUserEventWaiver(ev.id, u.id)
          };
        }
      }
    }

    if (result && result.valid) {
      openModal('✓ Katılım Belgesi Doğrulandı — PİK', `
        <div class="cert-verify-box valid">
          <div style="font-size:2rem;margin-bottom:6px">📜</div>
          <div class="badge badge-green" style="margin-bottom:8px">✓ GEÇERLİ KATILIM BELGESİ</div>
          <h3 style="font-size:1.1rem;font-weight:800;margin-bottom:4px">${escapeHtml(result.member_name)}</h3>
          <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px">${escapeHtml(result.department || 'Proje ve İnovasyon Kulübü Üyesi')}</div>
          <div class="cert-verify-meta">
            <div><span>Etkinlik</span><strong>${escapeHtml(result.event_title)}</strong></div>
            <div><span>Kategori</span><strong>${escapeHtml(result.event_category || 'Kulüp Etkinliği')}</strong></div>
            <div><span>Tarih</span><strong>${formatDateTR(result.event_date)}</strong></div>
            <div><span>Konum</span><strong>${escapeHtml(result.event_location || 'Manisa')}</strong></div>
            <div><span>Seri Numarası</span><strong>${escapeHtml(result.cert_code || cleanCode)}</strong></div>
            <div><span>Yoklama Durumu</span><strong>${result.qr_verified ? '✍️ QR İmzalı Doğrulandı' : '✓ Kayıtlı Katılım'}</strong></div>
          </div>
          <p style="font-size:0.72rem;color:var(--text-muted);margin-top:10px">Proje ve İnovasyon Kulübü (PİK) dijital katılım belgesi doğrulama kaydıdır.</p>
        </div>
      `);
    } else {
      openModal('Katılım Belgesi Doğrulanamadı — PİK', `
        <div class="cert-verify-box invalid">
          <div style="font-size:2rem;margin-bottom:6px">⚠️</div>
          <div class="badge badge-red" style="margin-bottom:8px">BELGE DOĞRULANAMADI</div>
          <p style="font-size:0.84rem;color:var(--text-secondary);line-height:1.5">
            <strong>${escapeHtml(cleanCode)}</strong> seri numaralı katılım belgesi doğrulanamadı.
            ${result && result.reason ? `<br/>${escapeHtml(result.reason)}` : ''}
          </p>
        </div>
      `);
    }
  }

  // ========================================================================
  // OTOMATİK DİJİTAL KATILIM BELGESİ (YALNIZCA KULÜP LOGOSU + SERİ NO + QR DOĞRULAMA)
  // ========================================================================
  function openCertificatePrint(eventObj) {
    const u = currentUser();
    if (!u || !eventObj) return;
    const evYear = String(eventObj.date || new Date().getFullYear()).slice(0, 4) || String(new Date().getFullYear());
    const evCode = String(eventObj.id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
    const usrCode = String(u.id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
    const serialNo = `ETK-${evYear}-${evCode}-${usrCode}`;
    const baseUrl = (window.PikSupabase && window.PikSupabase.redirectUrl)
      ? window.PikSupabase.redirectUrl.replace(/\/?$/, '/')
      : `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}`;
    const verifyUrl = `${baseUrl}?dogrula=${encodeURIComponent(serialNo)}`;
    const qrSvg = generateQrSvg(verifyUrl, 96);
    const clubLogoUrl = `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}assets/logo.jpg?v=15`;

    const win = window.open('', '_blank');
    if (!win) return showToast('Tarayıcı yeni pencereyi engelledi; lütfen izin verin.');
    win.document.write(`
      <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Katılım Belgesi — ${escapeHtml(u.name)} (${serialNo})</title>
      <style>
        @page { size: landscape; margin: 0; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body {
          font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
          margin: 0;
          min-height: 100vh;
          padding: 24px;
          background: #02040a;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #f8fafc;
        }
        .cert-frame {
          width: 1020px;
          padding: 3px;
          border-radius: 26px;
          background: linear-gradient(135deg, #2557e8 0%, #38bdf8 45%, #1e3a8a 100%);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.75);
        }
        .cert {
          background:
            radial-gradient(circle at 12% 14%, rgba(37, 87, 232, 0.34), transparent 46%),
            radial-gradient(circle at 88% 86%, rgba(56, 189, 248, 0.22), transparent 44%),
            linear-gradient(145deg, #050814 0%, #0b132b 52%, #070d1f 100%);
          border-radius: 23px;
          padding: 40px 56px 32px;
          position: relative;
          overflow: hidden;
          text-align: center;
        }
        .cert::before {
          content: "";
          position: absolute;
          inset: 16px;
          border-radius: 16px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          pointer-events: none;
        }
        .cert-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
          position: relative;
          z-index: 1;
        }
        .cert-brand { display: flex; align-items: center; gap: 14px; text-align: left; }
        .cert-brand img {
          width: 58px;
          height: 58px;
          border-radius: 15px;
          object-fit: cover;
          border: 1.5px solid rgba(96, 165, 250, 0.45);
          box-shadow: 0 10px 28px rgba(37, 87, 232, 0.45);
        }
        .cert-brand strong { display: block; font-size: 16px; letter-spacing: 0.04em; color: #ffffff; }
        .cert-brand span { font-size: 12px; color: #94a3b8; }
        .cert-pill {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          color: #7dd3fc;
          background: rgba(56, 189, 248, 0.12);
          border: 1px solid rgba(56, 189, 248, 0.35);
          padding: 7px 14px;
          border-radius: 999px;
        }
        h1 {
          font-size: 38px;
          font-weight: 800;
          letter-spacing: 0.14em;
          margin: 6px 0 8px;
          background: linear-gradient(90deg, #ffffff 0%, #93c5fd 50%, #38bdf8 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          position: relative;
          z-index: 1;
        }
        .sub {
          font-size: 13px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #94a3b8;
          margin-bottom: 14px;
        }
        .name {
          font-size: 34px;
          font-weight: 800;
          color: #ffffff;
          display: inline-block;
          padding: 0 32px 10px;
          margin-bottom: 18px;
          border-bottom: 2px solid rgba(56, 189, 248, 0.55);
          letter-spacing: -0.01em;
        }
        .body-text {
          font-size: 15px;
          color: #cbd5e1;
          line-height: 1.7;
          max-width: 740px;
          margin: 0 auto 26px;
        }
        .body-text strong { color: #ffffff; }
        .footer {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          padding-top: 18px;
          border-top: 1px solid rgba(148, 163, 184, 0.16);
          position: relative;
          z-index: 1;
        }
        .sig-card {
          min-width: 225px;
          padding: 12px 16px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(148, 163, 184, 0.16);
          text-align: center;
          font-size: 12px;
          color: #94a3b8;
        }
        .sig-card strong { display: block; color: #f8fafc; font-size: 13px; margin-bottom: 3px; }
        .qr-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 14px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(56, 189, 248, 0.25);
          text-align: left;
        }
        .qr-white {
          background: #ffffff;
          padding: 5px;
          border-radius: 8px;
          line-height: 0;
        }
        .qr-meta { font-size: 11px; color: #94a3b8; line-height: 1.45; }
        .qr-meta strong { display: block; color: #7dd3fc; font-size: 12px; letter-spacing: 0.05em; }
        .cert-disclaimer {
          margin-top: 16px;
          font-size: 10.5px;
          color: #64748b;
          position: relative;
          z-index: 1;
        }
      </style></head>
      <body>
        <div class="cert-frame">
          <div class="cert">
            <div class="cert-top">
              <div class="cert-brand">
                <img src="${clubLogoUrl}" alt="Proje ve İnovasyon Kulübü Logosu" />
                <div>
                  <strong>PROJE VE İNOVASYON KULÜBÜ (PİK)</strong>
                  <span>Öğrenci Topluluğu • Kuruluş 2021</span>
                </div>
              </div>
              <span class="cert-pill">SERİ NO: ${serialNo}</span>
            </div>

            <h1>KATILIM BELGESİ</h1>
            <div class="sub">Sayın</div>
            <div class="name">${escapeHtml(u.name)}</div>

            <p class="body-text">
              <strong>${formatDateTR(eventObj.date)}</strong> tarihinde <strong>Proje ve İnovasyon Kulübü (PİK)</strong>
              tarafından düzenlenen <strong>"${escapeHtml(eventObj.title)}"</strong>
              etkinliğine göstermiş olduğu değerli katılım ve katkılarından dolayı bu katılım belgesini almaya hak kazanmıştır.
            </p>

            <div class="footer">
              <div class="sig-card">
                <strong>PİK Yönetim Kurulu</strong>
                Proje ve İnovasyon Kulübü
              </div>
              <div class="qr-wrap">
                <div class="qr-white">${qrSvg}</div>
                <div class="qr-meta">
                  QR Kod ile Doğrula
                  <strong>${serialNo}</strong>
                  Tarih: ${formatDateTR(eventObj.date)}
                </div>
              </div>
              <div class="sig-card">
                <strong>${escapeHtml(u.name)}</strong>
                ${escapeHtml(u.department)}
              </div>
            </div>
            <div class="cert-disclaimer">
              Bu belge Proje ve İnovasyon Kulübü (PİK) tarafından düzenlenmiş kulüp içi dijital katılım belgesidir; resmi sertifika niteliği taşımaz. QR kod okutularak kulüp doğrulama sayfasından teyit edilebilir.
            </div>
          </div>
        </div>
        <script>window.onload=function(){window.print();}</script>
      </body></html>
    `);
    win.document.close();
  }

  // ========================================================================
  // ETKİNLİK FOTOĞRAF ALBÜMÜ & 3 SORULUK MEMNUNİYET ANKETİ
  // ========================================================================
  function openEventHubModal(eventObj, activeTab = 'album') {
    const u = currentUser();
    if (!u || !eventObj) return;
    const photos = (state.eventPhotos || []).filter((p) => p.eventId === eventObj.id);
    const surveys = (state.eventSurveys || []).filter((s) => s.eventId === eventObj.id);
    const mySurvey = surveys.find((s) => s.userId === u.id);
    const avgOverall = surveys.length ? (surveys.reduce((acc, s) => acc + s.overall, 0) / surveys.length).toFixed(1) : '-';
    const avgOrg = surveys.length ? (surveys.reduce((acc, s) => acc + s.org, 0) / surveys.length).toFixed(1) : '-';

    const albumHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <span style="font-size:0.82rem;color:var(--text-secondary)">Toplam <strong>${photos.length}</strong> fotoğraf paylaşıldı</span>
        <div>
          <input type="file" id="event-album-input" accept="image/jpeg,image/png,image/webp" class="hidden" />
          <button type="button" id="btn-upload-album-photo" class="btn btn-primary btn-sm">📷 Fotoğraf Ekle</button>
        </div>
      </div>
      ${photos.length ? `
        <div class="album-grid">
          ${photos.map((ph) => `
            <div class="album-card">
              <img src="${escapeHtml(ph.url)}" alt="${escapeHtml(eventObj.title)}" data-album-preview="${escapeHtml(ph.url)}" loading="lazy" />
              <div class="album-card-meta">📸 ${escapeHtml(ph.uploaderName)}</div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="empty-state" style="padding:24px">Bu etkinlikte henüz fotoğraf paylaşılmadı. İlk fotoğrafı sen ekle! 📸</div>`}
    `;

    const surveyHtml = `
      <div class="return-summary-bar" style="grid-template-columns:1fr 1fr 1fr">
        <div class="return-stat-box"><strong>${surveys.length}</strong><span>Yanıt</span></div>
        <div class="return-stat-box"><strong>⭐ ${avgOverall}</strong><span>Genel Puan</span></div>
        <div class="return-stat-box"><strong>⭐ ${avgOrg}</strong><span>Organizasyon</span></div>
      </div>
      ${surveys.length ? renderDemographicBreakdown(surveys.map((s) => s.userId)) : ''}
      ${mySurvey ? `
        <div class="alert-box alert-success">✓ Bu etkinlik için değerlendirmeni gönderdin (Genel: ${mySurvey.overall}/5, Organizasyon: ${mySurvey.org}/5). Teşekkürler!</div>
      ` : `
        <form id="event-survey-form" style="margin-top:10px">
          <label class="form-label">1. Etkinlikten genel memnuniyetin?</label>
          <div class="star-row" data-star-group="overall">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn active" data-star-val="${n}">★</button>`).join('')}
          </div>
          <label class="form-label">2. Organizasyon ve iletişim nasıldı?</label>
          <div class="star-row" data-star-group="org">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn active" data-star-val="${n}">★</button>`).join('')}
          </div>
          <div class="form-group">
            <label class="form-label" for="survey-comment">3. Kısa öneri veya yorumun (İsteğe bağlı)</label>
            <textarea id="survey-comment" class="form-textarea" rows="2" placeholder="Bir sonraki gezi/etkinlik için önerilerin..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Anketi Gönder ⭐</button>
        </form>
      `}
      ${isSiteAdmin() && surveys.length ? `
        <div style="margin-top:14px">
          <strong style="font-size:0.82rem;display:block;margin-bottom:6px">Katılımcı Yorumları (Admin / Başkan / Başkan Yrd.)</strong>
          ${surveys.map((s) => `
            <div class="survey-comment-item">
              <strong>${escapeHtml(s.name)}</strong> • Genel: ${s.overall}/5 • Org: ${s.org}/5
              ${s.comment ? `<div style="color:var(--text-secondary);margin-top:3px">"${escapeHtml(s.comment)}"</div>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    openModal(`${eventObj.title} — Albüm & Anket`, `
      <div class="pwa-os-tabs" style="margin-top:0;margin-bottom:12px">
        <button type="button" class="pwa-os-tab ${activeTab === 'album' ? 'active' : ''}" data-hub-tab="album">📸 Fotoğraf Albümü (${photos.length})</button>
        <button type="button" class="pwa-os-tab ${activeTab === 'survey' ? 'active' : ''}" data-hub-tab="survey">⭐ Anket (${surveys.length})</button>
      </div>
      ${activeTab === 'album' ? albumHtml : surveyHtml}
    `);

    document.querySelectorAll('[data-hub-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openEventHubModal(eventObj, btn.getAttribute('data-hub-tab')));
    });

    document.getElementById('btn-upload-album-photo')?.addEventListener('click', () => {
      document.getElementById('event-album-input')?.click();
    });

    document.getElementById('event-album-input')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        showToast('Fotoğraf albüme yükleniyor...');
        const blob = await compressChatPhoto(file);
        const path = `${u.id}/album_${eventObj.id}_${Date.now()}.jpg`;
        const { error: upErr } = await sb.storage.from('avatars').upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: true
        });
        if (upErr) throw upErr;
        const { data } = sb.storage.from('avatars').getPublicUrl(path);
        await logAudit('Etkinlik Fotoğrafı', JSON.stringify({
          eventId: eventObj.id,
          userId: u.id,
          uploaderName: u.name,
          url: data.publicUrl,
          createdAt: new Date().toISOString()
        }));
        await syncFromCloud();
        showToast('Fotoğraf etkinlik albümüne eklendi! 📸');
        openEventHubModal(eventObj, 'album');
      } catch (err) {
        showToast('Fotoğraf yüklenemedi: ' + (err.message || 'Bilinmeyen hata'));
      }
    });

    document.querySelectorAll('[data-album-preview]').forEach((img) => {
      img.addEventListener('click', () => window.open(img.getAttribute('data-album-preview'), '_blank'));
    });

    const ratings = { overall: 5, org: 5 };
    document.querySelectorAll('[data-star-group]').forEach((grp) => {
      const key = grp.getAttribute('data-star-group');
      grp.querySelectorAll('[data-star-val]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Number(btn.getAttribute('data-star-val'));
          ratings[key] = val;
          grp.querySelectorAll('[data-star-val]').forEach((b) => {
            b.classList.toggle('active', Number(b.getAttribute('data-star-val')) <= val);
          });
        });
      });
    });

    document.getElementById('event-survey-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const comment = (document.getElementById('survey-comment')?.value || '').trim();
      await logAudit('Etkinlik Anketi', JSON.stringify({
        eventId: eventObj.id,
        userId: u.id,
        name: u.name,
        overall: ratings.overall,
        org: ratings.org,
        comment,
        createdAt: new Date().toISOString()
      }));
      await syncFromCloud();
      showToast('Değerlendirmen için teşekkürler! ⭐');
      openEventHubModal(eventObj, 'survey');
    });
  }

  function openQrCheckinModal(eventObj) {
    openModal(`QR Yoklama — ${eventObj.title}`, `
      <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:12px">
        Üyenin Dijital Kartındaki QR kodu kamerayla tarayın veya öğrenci numarasını yazarak yoklamaya ekleyin.
      </p>
      <div id="qr-cam-area" class="hidden" style="margin-bottom:12px;text-align:center">
        <video id="qr-video" playsinline style="width:100%;max-height:240px;border-radius:14px;background:#000;object-fit:cover"></video>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" id="btn-start-cam-qr" class="btn btn-secondary btn-sm btn-full">📷 Kamerayla QR Tara</button>
      </div>
      <form id="qr-checkin-form">
        <div class="form-group">
          <label class="form-label">QR Kodu veya Öğrenci Numarası</label>
          <input id="qr-code-input" class="form-input" placeholder="Örn: 2528011004 veya MCBU-PIK|2528011004|..." required />
        </div>
        <button type="submit" class="btn btn-primary btn-full">Yoklamaya Ekle ✓</button>
      </form>
      <div id="qr-checkin-status" style="margin-top:10px;font-size:0.82rem"></div>
    `);

    let stream = null;
    const stopCam = () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    };
    const origClose = document.getElementById('modal-close');
    if (origClose) origClose.addEventListener('click', stopCam);

    async function processCheckin(rawVal) {
      const val = rawVal.trim();
      let studentNo = val;
      if (val.startsWith('MCBU-PIK|')) {
        studentNo = val.split('|')[1] || val;
      }
      const member = state.users.find((u) => u.studentNo === studentNo || u.id === val);
      const st = document.getElementById('qr-checkin-status');
      if (!member) {
        st.innerHTML = `<div class="alert-box alert-error">Bu QR / öğrenci numarasıyla kayıtlı üye bulunamadı.</div>`;
        return;
      }
      if (eventObj.attendees.includes(member.id)) {
        st.innerHTML = `<div class="alert-box alert-info">${escapeHtml(member.name)} bu etkinlikte zaten yoklamada kayıtlı.</div>`;
        return;
      }
      const nextAttendees = [...eventObj.attendees, member.id];
      await sb.from('events').update({ attendees: nextAttendees }).eq('id', eventObj.id);
      eventObj.attendees = nextAttendees;
      await logAudit('QR Yoklama', `${member.name} (${member.studentNo}) → ${eventObj.title}`);
      await syncFromCloud();
      renderCurrentView();
      st.innerHTML = `<div class="alert-box alert-success">✓ ${escapeHtml(member.name)} (${escapeHtml(member.studentNo)}) yoklamaya eklendi!</div>`;
      showToast(`${member.name} yoklamaya eklendi!`);
    }

    document.getElementById('qr-checkin-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('qr-code-input');
      await processCheckin(inp.value);
      inp.value = '';
    });

    document.getElementById('btn-start-cam-qr').addEventListener('click', async () => {
      if (!('BarcodeDetector' in window)) {
        return showToast('Bu tarayıcıda canlı QR kamera tarama desteklenmiyor; öğrenci numarasını yazabilirsiniz.');
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const area = document.getElementById('qr-cam-area');
        const video = document.getElementById('qr-video');
        area.classList.remove('hidden');
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const scanLoop = async () => {
          if (!stream) return;
          try {
            const codes = await detector.detect(video);
            if (codes.length) {
              stopCam();
              area.classList.add('hidden');
              await processCheckin(codes[0].rawValue);
              return;
            }
          } catch (_) {}
          requestAnimationFrame(scanLoop);
        };
        scanLoop();
      } catch (err) {
        showToast('Kamera izni alınamadı.');
      }
    });
  }

  function openRoleModal(existingRole, presetName = '') {
    if (!isSiteAdmin()) {
      return showToast('Rol oluşturma ve düzenleme yetkisi yalnızca Admin, Başkan ve Başkan Yardımcısına aittir.');
    }
    const isEdit = !!existingRole;
    const role = existingRole || { name: presetName || '', color: 'blue', permissions: ['manage_tasks'] };
    const isSuper = isFullAccessRole(role);
    const colors = [['blue', 'Kobalt Mavi'], ['purple', 'Mor (Yönetici / Roket)'], ['green', 'Yeşil (Rover / Üye)'], ['amber', 'Altın (Kaptan / Lider)'], ['red', 'Kırmızı'], ['gray', 'Gri']];
    const editablePerms = window.PikData.PERMISSION_DEFS.filter((p) => !p.superOnly);

    openModal(isEdit ? 'Rolü Düzenle' : 'Yeni Özel Rol Oluştur', `
      <form id="modal-role-form">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border);margin-bottom:12px">
          <span style="font-size:0.78rem;color:var(--text-muted)">Rozet Önizleme:</span>
          <span id="role-badge-preview" class="badge ${roleBadgeClass(role.color)}" style="font-size:0.82rem;padding:5px 12px">${escapeHtml(role.name || 'Yeni Rol')}</span>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Rol Adı *</label><input id="role-name-input" name="name" class="form-input" value="${escapeHtml(role.name)}" placeholder="Örn: A2 Stardust Aviyonik Lideri" required /></div>
          <div class="form-group"><label class="form-label">Rozet Rengi</label><select id="role-color-select" name="color" class="form-select">${colors.map(([v, l]) => `<option value="${v}" ${role.color === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        </div>
        ${isSuper ? `<div class="alert-box alert-info"><strong>Tam Yetkili Sistem Rolü:</strong> Admin, Başkan ve Başkan Yardımcısı rolleri her zaman tüm yetkilere sahiptir.</div>` : `
          <div class="form-group">
            <label class="form-label">Bu Rolün Yetkileri</label>
            <div class="perm-grid">${editablePerms.map((p) => `<label class="perm-item"><input type="checkbox" name="perms" value="${p.id}" ${role.permissions.includes(p.id) ? 'checked' : ''} /><span>${escapeHtml(p.label)}</span></label>`).join('')}</div>
            <div class="form-hint">Üye, Geçmiş Etkinlik ve Rol Yönetimi (Tam Yetki) yalnızca Admin, Başkan ve Başkan Yardımcısı rollerine özeldir.</div>
          </div>`}
        <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Rolü Güncelle' : 'Yeni Rolü Oluştur'}</button>
      </form>`);

    const nameInp = document.getElementById('role-name-input');
    const colorSel = document.getElementById('role-color-select');
    const previewEl = document.getElementById('role-badge-preview');
    const syncPreview = () => {
      if (!previewEl) return;
      previewEl.textContent = (nameInp?.value || '').trim() || 'Yeni Rol';
      previewEl.className = `badge ${roleBadgeClass(colorSel?.value || 'blue')}`;
    };
    nameInp?.addEventListener('input', syncPreview);
    colorSel?.addEventListener('change', syncPreview);

    document.getElementById('modal-role-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = fd.get('name').toString().trim();
      const color = fd.get('color').toString();
      const permissions = isSuper
        ? ['manage_events', 'manage_announcements', 'manage_tasks', 'manage_members', 'manage_roles']
        : fd.getAll('perms').map((x) => x.toString()).filter((p) => p !== 'manage_members' && p !== 'manage_roles');
      if (!name) return;

      if (isEdit) {
        await sb.from('roles').update({ name, color, permissions }).eq('id', role.id);
        await logAudit('Rol Düzenlendi', `"${name}" rolü güncellendi.`);
      } else {
        await sb.from('roles').insert({ id: 'role-' + Date.now(), name, color, is_system: false, full_access: false, permissions });
        await logAudit('Rol Oluşturuldu', `"${name}" özel rolü eklendi.`);
      }
      await syncFromCloud();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast(isEdit ? `"${name}" güncellendi.` : `"${name}" rolü oluşturuldu!`);
    });
  }

  function openAssignRoleModal(member) {
    if (!isSiteAdmin()) {
      return showToast('Rol ve takım atama yetkisi yalnızca Admin, Başkan ve Başkan Yardımcısına aittir.');
    }
    const currentIds = getUserRoles(member).map((r) => r.id);
    const currentTeamSlugs = new Set(Array.isArray(member.memberTeams) ? member.memberTeams : []);
    const fromTeam = getTeamSlug(member.team);
    if (fromTeam) currentTeamSlugs.add(fromTeam);
    const teams = getClubTeamsList();

    openModal('Üyeye Rol & Takım Ata', `
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px"><strong>${escapeHtml(member.name)}</strong> için birden fazla rol ve teknoloji takımı seçebilirsiniz:</p>
      <form id="modal-assign-role-form">
        <div class="form-group">
          <label class="form-label">Roller (Kategoriye Göre Çoklu Seçim)</label>
          ${groupRolesByCategory(state.roles).map((g) => `
            <div style="margin-top:8px;margin-bottom:4px;font-size:0.74rem;font-weight:700;color:var(--text-muted)">${g.title}</div>
            <div class="perm-grid">${g.items.map((r) => `
              <label class="perm-item"><input type="checkbox" name="roleIds" value="${r.id}" ${currentIds.includes(r.id) ? 'checked' : ''} /><span class="badge ${roleBadgeClass(r.color)}">${escapeHtml(r.name)}</span></label>`).join('')}</div>
          `).join('')}
        </div>
        <div class="form-group">
          <label class="form-label">Teknoloji Takımları (Rozet & Üyelik)</label>
          <div class="perm-grid">${teams.map((t) => `
            <label class="perm-item"><input type="checkbox" name="memberTeams" value="${escapeHtml(t.id)}" ${currentTeamSlugs.has(t.id) ? 'checked' : ''} /><span class="badge ${roleBadgeClass(t.badgeColor || t.accentColor)}">${escapeHtml(t.shortBadge || t.name)}</span></label>`).join('')}</div>
        </div>
        <div class="form-group">
          <label class="form-label">Ana Birim / Takım</label>
          <select name="team" class="form-select">
            ${CLUB_TEAMS.map((t) => `<option value="${escapeHtml(t)}" ${normalizeTeam(member.team) === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="perm-item" style="justify-content:flex-start"><input type="checkbox" name="isAlumni" value="1" ${member.isAlumni ? 'checked' : ''} /><span>🎓 Mezun (Alumni) Statüsü</span></label>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Rol ve Takımları Kaydet</button>
      </form>`);

    document.getElementById('modal-assign-role-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const selected = fd.getAll('roleIds').map((x) => x.toString());
      const roleIds = selected.length ? selected : ['role-member'];
      const memberTeams = fd.getAll('memberTeams').map((x) => x.toString());
      const team = fd.get('team').toString();
      const isAlumni = fd.get('isAlumni') === '1';

      const { error } = await sb.from('profiles').update({ role_ids: roleIds, member_teams: memberTeams, team, is_alumni: isAlumni }).eq('id', member.id);
      if (error) {
        const { error: err2 } = await sb.from('profiles').update({ role_ids: roleIds, member_teams: memberTeams, team }).eq('id', member.id);
        if (err2) await sb.from('profiles').update({ role_ids: roleIds, team }).eq('id', member.id);
      }
      await logAudit('Rol & Takım Atandı', `${member.name} rolleri, takımları ve mezun durumu güncellendi.`);
      await syncFromCloud();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast(`${member.name} rolleri ve takımları güncellendi!`);
    });
  }

  function openRoleRequestModal() {
    const u = currentUser();
    const myRoleIds = getUserRoles(u).map((r) => r.id);
    const available = state.roles.filter((r) => !isFullAccessRole(r) && !myRoleIds.includes(r.id));
    if (!available.length) return showToast('İsteyebileceğiniz yeni bir rol bulunmuyor.');

    openModal('Rol İsteği Gönder', `
      <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:12px">Talep ettiğiniz rol Admin, Başkan veya Başkan Yardımcısı onayladığında hesabınıza eklenir.</p>
      <form id="modal-rolereq-form">
        <div class="form-group"><label class="form-label">İstenen Rol</label><select name="roleId" class="form-select">${available.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Kısa Açıklama (İsteğe Bağlı)</label><textarea name="note" class="form-textarea" placeholder="Neden bu rolü talep ediyorsunuz?"></textarea></div>
        <button type="submit" class="btn btn-primary btn-full">İsteği Yönetim Onayına Gönder</button>
      </form>`);

    document.getElementById('modal-rolereq-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const roleId = fd.get('roleId').toString();
      const note = fd.get('note').toString().trim();
      await sb.from('role_requests').insert({ user_id: u.id, role_id: roleId, note, status: 'pending' });
      const reqRoleName = getRoleById(roleId).name;
      await logAudit('Rol İsteği', `${u.name} → "${reqRoleName}" rolünü talep etti.`);
      sendLeadershipPush('🛡️ Yeni Rol Talebi', `${u.name} "${reqRoleName}" rolü için onay bekliyor.`);
      await syncFromCloud();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Rol isteğiniz gönderildi!');
    });
  }

  function openNewTaskModal() {
    const userOptions = state.users.map((u) => `<option value="${u.id}" ${u.id === currentUser().id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('');
    openModal('Yeni Görev Oluştur', `
      <form id="modal-task-form">
        <div class="form-group"><label class="form-label">Görev Başlığı</label><input name="title" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Açıklama</label><textarea name="description" class="form-textarea"></textarea></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Birim / Takım</label><select name="team" class="form-select">${CLUB_TEAMS.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Öncelik</label><select name="priority" class="form-select"><option value="high">Yüksek</option><option value="medium" selected>Orta</option><option value="low">Düşük</option></select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Sorumlu Kişi</label><select name="assigneeId" class="form-select">${userOptions}</select></div>
          <div class="form-group"><label class="form-label">Son Tarih</label><input name="dueDate" type="date" class="form-input" value="2026-12-30" required /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Görevi Kaydet</button>
      </form>`);

    document.getElementById('modal-task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await sb.from('tasks').insert({
        title: fd.get('title').toString().trim(),
        description: fd.get('description').toString().trim(),
        team: fd.get('team').toString(),
        assignee_id: fd.get('assigneeId').toString(),
        priority: fd.get('priority').toString(),
        status: 'todo',
        due_date: fd.get('dueDate').toString()
      });
      await syncFromCloud();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Yeni görev eklendi.');
    });
  }

  function openNewEventModal() {
    openModal('Yeni Etkinlik Planla', `
      <form id="modal-event-form">
        <div class="form-group"><label class="form-label">Etkinlik Adı</label><input name="title" class="form-input" required /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Kategori</label><select name="category" class="form-select"><option>Seminer</option><option>Atölye</option><option>Teknik Gezi</option><option>Toplantı</option><option>Sosyal</option></select></div>
          <div class="form-group"><label class="form-label">Asıl Kontenjan</label><input name="capacity" type="number" min="5" value="60" class="form-input" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Yedek Kontenjan (Waitlist)</label><input name="waitlistCapacity" type="number" min="0" value="10" class="form-input" /></div>
          <div class="form-group"><label class="form-label">Tarih</label><input name="date" type="date" value="2027-01-10" class="form-input" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Saat</label><input name="time" type="time" value="14:00" class="form-input" required /></div>
          <div class="form-group"><label class="form-label">Konum</label><input name="location" class="form-input" required /></div>
        </div>
        <div class="form-group"><label class="form-label">Açıklama</label><textarea name="description" class="form-textarea"></textarea></div>
        <button type="submit" class="btn btn-primary btn-full">Etkinliği Yayınla</button>
      </form>`);

    document.getElementById('modal-event-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const basePayload = {
        title: fd.get('title').toString().trim(),
        category: fd.get('category').toString(),
        event_date: fd.get('date').toString(),
        event_time: fd.get('time').toString(),
        location: fd.get('location').toString().trim(),
        capacity: Number(fd.get('capacity')) || 50,
        description: fd.get('description').toString().trim(),
        attendees: [currentUser().id],
        status: 'upcoming'
      };
      const wlCap = Math.max(0, Number(fd.get('waitlistCapacity')) || 0);
      const { error } = await sb.from('events').insert({ ...basePayload, waitlist_capacity: wlCap });
      if (error) {
        await sb.from('events').insert(basePayload);
      }
      await logAudit('Etkinlik', `Yeni etkinlik: ${fd.get('title')}`);
      await syncFromCloud();
      closeModal();
      renderShellChrome();
      renderCurrentView();
      showToast('Etkinlik yayınlandı!');
    });
  }

  function openNewAnnouncementModal() {
    openModal('Duyuru Yayınla', `
      <form id="modal-ann-form">
        <div class="form-group"><label class="form-label">Başlık</label><input name="title" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Önem</label><select name="priority" class="form-select"><option value="important">Önemli</option><option value="event">Etkinlik</option><option value="general" selected>Genel</option></select></div>
        <div class="form-group"><label class="form-label">İçerik</label><textarea name="body" class="form-textarea" required></textarea></div>
        <button type="submit" class="btn btn-primary btn-full">Duyuruyu Paylaş</button>
      </form>`);

    document.getElementById('modal-ann-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const title = fd.get('title').toString().trim();
      const body = fd.get('body').toString().trim();
      await sb.from('announcements').insert({
        title,
        body,
        priority: fd.get('priority').toString(),
        author_id: currentUser().id,
        likes: [currentUser().id]
      });
      sendWebPush([], `📢 ${title}`, body, './index.html?portal=1');
      await logAudit('Duyuru', `Yeni duyuru: ${title}`);
      await syncSlice('announcements');
      closeModal();
      renderCurrentView();
      showToast('Duyuru paylaşıldı.');
    });
  }

  // ========================================================================
  // OLAY DİNLEYİCİLERİ
  // ========================================================================
  function bindViewEvents() {
    const content = document.getElementById('app-content');

    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    on('adm-invite-qr', openInviteModal);
    on('btn-invite-qr', openInviteModal);
    on('adm-new-role', () => openRoleModal(null));
    on('adm-new-ann', openNewAnnouncementModal);
    on('adm-new-event', openNewEventModal);
    on('adm-export-csv', exportMembersCsv);
    on('adm-export-json', exportBackupJson);
    on('adm-goto-roles', () => { ui.activeTab = 'members'; ui.memberSubTab = 'roles'; renderShellChrome(); renderCurrentView(); });
    on('adm-toggle-maint', async () => {
      const turningOn = !isMaintenanceModeOn();
      const defaultMsg = 'Size daha iyi hizmet verebilmek için sitemizi güncelliyoruz. Yeni özellikler ve iyileştirmelerle birazdan tekrar yayındayız!';
      const nextVal = turningOn ? `MAINT_ON::${defaultMsg}` : '';
      await sb.from('site_settings').update({ maintenance_banner: nextVal }).eq('id', 1);
      await logAudit('Site Ayarı', `Bakım / güncelleme ekranı ${turningOn ? 'açıldı' : 'kapatıldı'}.`);
      await syncFromCloud();
      renderCurrentView();
      showToast(turningOn ? '🛠️ Bakım / Güncelleme ekranı aktif edildi!' : '✓ Site tekrar herkese açıldı!');
    });
    on('adm-toggle-reg', async () => {
      const next = !state.settings.allowRegistration;
      await sb.from('site_settings').update({ allow_registration: next }).eq('id', 1);
      await logAudit('Site Ayarı', `Yeni kayıtlar ${next ? 'açıldı' : 'kapatıldı'}.`);
      await syncFromCloud();
      renderCurrentView();
      showToast(`Yeni kayıtlar ${next ? 'açıldı' : 'kapatıldı'}.`);
    });
    on('adm-toggle-approval', async () => {
      const next = !state.settings.requireApproval;
      await sb.from('site_settings').update({ require_approval: next }).eq('id', 1);
      await logAudit('Site Ayarı', `Üyelik onayı ${next ? 'zorunlu' : 'isteğe bağlı'} yapıldı.`);
      await syncFromCloud();
      renderCurrentView();
      showToast(`Üyelik onayı ${next ? 'zorunlu yapıldı' : 'kaldırıldı'}.`);
    });

    const admSettingsForm = document.getElementById('adm-settings-form');
    if (admSettingsForm) {
      admSettingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawText = document.getElementById('adm-banner-input').value.trim();
        const banner = isMaintenanceModeOn() ? `MAINT_ON::${rawText}` : rawText;
        await sb.from('site_settings').update({ maintenance_banner: banner }).eq('id', 1);
        await logAudit('Site Ayarı', isMaintenanceModeOn() ? 'Bakım ekranı mesajı güncellendi.' : 'Üst duyuru bandı güncellendi.');
        await syncFromCloud();
        renderCurrentView();
        showToast('Site ayarları kaydedildi.');
      });
    }

    on('qa-task', openNewTaskModal);
    on('qa-event', () => hasPerm('manage_events') ? openNewEventModal() : (ui.activeTab = 'events', renderShellChrome(), renderCurrentView()));
    on('qa-ann', () => hasPerm('manage_announcements') ? openNewAnnouncementModal() : openNotificationsModal());
    on('qa-card', () => hasPerm('manage_roles') ? (ui.activeTab = 'members', ui.memberSubTab = 'roles', renderShellChrome(), renderCurrentView()) : openRoleRequestModal());
    on('btn-new-ann', openNewAnnouncementModal);
    on('btn-create-event', openNewEventModal);
    on('btn-create-task', openNewTaskModal);
    on('btn-create-role', () => openRoleModal(null));
    on('btn-request-role', openRoleRequestModal);
    on('btn-profile-req-role', openRoleRequestModal);
    on('profile-notif-switch', toggleBrowserNotifications);
    on('profile-theme-switch', toggleTheme);
    on('btn-profile-logout', logout);
    on('btn-change-pass-email', () => {
      openModal('Şifre Değiştir', `
        <form id="modal-change-pass-form">
          <div class="form-group">
            <label class="form-label" for="cp-new">Yeni Şifre (En az 8 karakter)</label>
            <div class="input-wrap">
              <input id="cp-new" class="form-input" type="password" minlength="8" placeholder="Yeni şifreniz" required />
              <button type="button" class="pass-toggle" data-toggle-pass="cp-new" aria-label="Şifreyi göster"></button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-confirm">Yeni Şifre Tekrar</label>
            <div class="input-wrap">
              <input id="cp-confirm" class="form-input" type="password" minlength="8" placeholder="Tekrar yazın" required />
              <button type="button" class="pass-toggle" data-toggle-pass="cp-confirm" aria-label="Şifreyi göster"></button>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Şifreyi Güncelle 🔒</button>
        </form>
      `);
      document.getElementById('modal-change-pass-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const p1 = document.getElementById('cp-new').value;
        const p2 = document.getElementById('cp-confirm').value;
        if (p1.length < 8) return showToast('Şifreniz en az 8 karakter olmalıdır.');
        if (p1 !== p2) return showToast('Şifreler birbiriyle eşleşmiyor.');
        const { error } = await sb.auth.updateUser({ password: p1 });
        if (error) return showToast('Şifre güncellenemedi: ' + error.message);
        closeModal();
        showToast('Şifreniz başarıyla güncellendi! 🔒');
      });
    });

    on('btn-enlarge-qr', openEnlargeQrModal);
    on('btn-upload-avatar', () => {
      const inp = document.getElementById('avatar-file-input');
      if (inp) inp.click();
    });
    const avatarInput = document.getElementById('avatar-file-input');
    if (avatarInput) {
      avatarInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          openAvatarCropModal(e.target.files[0]);
          e.target.value = '';
        }
      });
    }

    content.querySelectorAll('[data-trip-qr-share]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-trip-qr-share'));
      if (ev) openTripQrShareModal(ev);
    }));

    content.querySelectorAll('[data-trip-report]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-trip-report'));
      if (ev) openTripAttendanceReportModal(ev);
    }));

    content.querySelectorAll('[data-event-hub]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-event-hub'));
      if (ev) openEventHubModal(ev, 'album');
    }));

    content.querySelectorAll('[data-open-cert]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-open-cert'));
      if (ev) openCertificatePrint(ev);
    }));

    content.querySelectorAll('[data-dm-member]').forEach((el) => el.addEventListener('click', () => {
      ui.chatPeerId = el.getAttribute('data-dm-member');
      ui.activeTab = 'messages';
      renderShellChrome();
      renderCurrentView();
    }));

    on('btn-create-group', openNewGroupModal);

    content.querySelectorAll('[data-chat-peer]').forEach((el) => el.addEventListener('click', () => {
      ui.chatGroupId = null;
      ui.chatPeerId = el.getAttribute('data-chat-peer') || null;
      renderCurrentView();
    }));

    content.querySelectorAll('[data-chat-group]').forEach((el) => el.addEventListener('click', () => {
      ui.chatPeerId = null;
      ui.chatGroupId = el.getAttribute('data-chat-group') || null;
      renderCurrentView();
    }));

    content.querySelectorAll('[data-del-group]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu grup sohbetini ve mesajlarını silmek istediğinize emin misiniz?')) return;
      await sb.from('chat_groups').delete().eq('id', el.getAttribute('data-del-group'));
      ui.chatGroupId = null;
      await syncSlice('chat');
      renderCurrentView();
      showToast('Grup sohbeti silindi.');
    }));

    const chatForm = document.getElementById('chat-form');
    if (chatForm) {
      const box = document.getElementById('chat-messages-box');
      if (box) box.scrollTop = box.scrollHeight;
      chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = document.getElementById('chat-input');
        const body = inp.value.trim();
        if (!body) return;
        inp.value = '';
        const me = currentUser();
        await sb.from('messages').insert({
          sender_id: me.id,
          recipient_id: ui.chatGroupId ? null : (ui.chatPeerId || null),
          group_id: ui.chatGroupId || null,
          body
        });
        if (ui.chatPeerId) {
          sendWebPush([ui.chatPeerId], `💬 ${me.name}`, body, './index.html?portal=1');
        } else if (ui.chatGroupId) {
          const grp = (state.chatGroups || []).find((g) => g.id === ui.chatGroupId);
          if (grp && Array.isArray(grp.memberIds) && grp.memberIds.length) {
            sendWebPush(grp.memberIds.filter((id) => id !== me.id), `💬 ${grp.name} — ${me.name}`, body, './index.html?portal=1');
          }
        }
        await syncSlice('chat');
        renderCurrentView();
      });
    }

    const chatSearchInp = document.getElementById('chat-search-input');
    if (chatSearchInp) {
      chatSearchInp.addEventListener('input', () => {
        const q = chatSearchInp.value.trim().toLocaleLowerCase('tr-TR');
        const rows = document.querySelectorAll('#chat-messages-box .chat-bubble-row');
        rows.forEach((row) => {
          const txt = (row.textContent || '').toLocaleLowerCase('tr-TR');
          row.style.display = !q || txt.includes(q) ? '' : 'none';
        });
      });
    }

    on('btn-chat-photo', () => {
      const inp = document.getElementById('chat-photo-input');
      if (inp) inp.click();
    });
    on('btn-chat-emoji', () => {
      document.getElementById('chat-emoji-tray')?.classList.toggle('hidden');
    });
    content.querySelectorAll('[data-insert-chat-emoji]').forEach((btn) => btn.addEventListener('click', () => {
      const inp = document.getElementById('chat-input');
      if (!inp) return;
      inp.value += btn.getAttribute('data-insert-chat-emoji');
      inp.focus();
    }));
    const chatPhotoInput = document.getElementById('chat-photo-input');
    if (chatPhotoInput) {
      chatPhotoInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          sendChatPhoto(e.target.files[0]);
          e.target.value = '';
        }
      });
    }

    content.querySelectorAll('[data-approve-photo]').forEach((el) => el.addEventListener('click', async () => {
      const mid = el.getAttribute('data-approve-photo');
      await sb.from('messages').update({ image_approved: true }).eq('id', mid);
      await logAudit('Fotoğraf Onaylandı', 'Bir sohbet fotoğrafı onaylanıp yayınlandı.');
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Fotoğraf onaylandı ve sohbette yayınlandı! ✓');
    }));

    content.querySelectorAll('[data-preview-img]').forEach((el) => el.addEventListener('click', () => {
      const src = el.getAttribute('data-preview-img');
      openModal('Fotoğraf Önizleme', `<img src="${escapeHtml(src)}" alt="Fotoğraf" style="width:100%;border-radius:14px;display:block" />`);
    }));

    content.querySelectorAll('[data-del-msg]').forEach((el) => el.addEventListener('click', async () => {
      await sb.from('messages').delete().eq('id', el.getAttribute('data-del-msg'));
      await syncFromCloud();
      renderCurrentView();
    }));

    on('adm-goto-past-events', () => {
      ui.activeTab = 'events';
      ui.eventFilter = 'completed';
      renderShellChrome();
      renderCurrentView();
    });
    on('btn-create-role-inline', () => openRoleModal(null));

    content.querySelectorAll('[data-quick-role-preset]').forEach((el) => el.addEventListener('click', () => {
      openRoleModal(null, el.getAttribute('data-quick-role-preset') || '');
    }));

    content.querySelectorAll('[data-open-new-role-for-team]').forEach((el) => el.addEventListener('click', () => {
      const teamName = el.getAttribute('data-open-new-role-for-team') || '';
      openRoleModal(null, `${teamName} `);
    }));

    content.querySelectorAll('[data-event-report]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-event-report'));
      if (ev) openEventReportModal(ev);
    }));

    content.querySelectorAll('[data-apply-team]').forEach((el) => el.addEventListener('click', () => {
      const team = getClubTeamsList().find((t) => t.id === el.getAttribute('data-apply-team'));
      if (team) openTeamApplyModal(team);
    }));

    content.querySelectorAll('[data-manage-team-apps]').forEach((el) => el.addEventListener('click', () => {
      const team = getClubTeamsList().find((t) => t.id === el.getAttribute('data-manage-team-apps'));
      if (team) openTeamApplicationsModal(team);
    }));

    content.querySelectorAll('[data-v4-upload-gallery]').forEach((el) => el.addEventListener('click', () => {
      const team = getClubTeamsList().find((t) => t.id === el.getAttribute('data-v4-upload-gallery'));
      if (team && window.PikModulesV4) window.PikModulesV4.openTeamGalleryUploadModal(getV3Context(), team);
    }));

    content.querySelectorAll('[data-v4-del-gallery]').forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      const pid = el.getAttribute('data-v4-del-gallery');
      if (pid && window.PikModulesV4) window.PikModulesV4.deleteTeamGalleryPhoto(getV3Context(), pid);
    }));

    content.querySelectorAll('[data-v4-bulk-certs]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-v4-bulk-certs'));
      if (ev && window.PikModulesV4) window.PikModulesV4.openBulkCertificatesModal(getV3Context(), ev);
    }));

    content.querySelectorAll('[data-v4-copy-cert-url]').forEach((el) => el.addEventListener('click', async () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-v4-copy-cert-url'));
      const u = currentUser();
      if (!ev || !u || !window.PikModulesV4) return;
      const url = window.PikModulesV4.getCertVerifyUrl(ev, u);
      try {
        await navigator.clipboard.writeText(url);
        showToast('Katılım Belgesi doğrulama linki kopyalandı! 🔗');
      } catch (_) {
        await window.PikDialog.prompt('Doğrulama Bağlantısı:', url);
      }
    }));

    content.querySelectorAll('[data-jump-team]').forEach((el) => el.addEventListener('click', () => {
      ui.activeTab = 'members';
      ui.memberSubTab = 'list';
      ui.memberTeamFilter = el.getAttribute('data-jump-team') || 'all';
      renderShellChrome();
      renderCurrentView();
    }));

    content.querySelectorAll('[data-jump-team-tasks]').forEach((el) => el.addEventListener('click', () => {
      ui.activeTab = 'tasks';
      ui.taskTeamFilter = el.getAttribute('data-jump-team-tasks') || 'all';
      renderShellChrome();
      renderCurrentView();
    }));

    content.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => { ui.activeTab = el.getAttribute('data-jump'); renderShellChrome(); renderCurrentView(); }));
    content.querySelectorAll('[data-efilter]').forEach((el) => el.addEventListener('click', () => { ui.eventFilter = el.getAttribute('data-efilter'); renderCurrentView(); }));
    content.querySelectorAll('[data-tfilter]').forEach((el) => el.addEventListener('click', () => { ui.taskFilter = el.getAttribute('data-tfilter'); renderCurrentView(); }));
    content.querySelectorAll('[data-task-team]').forEach((el) => el.addEventListener('click', () => { ui.taskTeamFilter = el.getAttribute('data-task-team'); renderCurrentView(); }));
    content.querySelectorAll('[data-msub]').forEach((el) => el.addEventListener('click', () => {
      const target = el.getAttribute('data-msub');
      if (target === 'roles' && !isSiteAdmin()) return showToast('Roller ve yetkileri yalnızca Admin, Başkan ve Başkan Yardımcısı görüntüleyebilir.');
      ui.memberSubTab = target;
      renderCurrentView();
    }));
    content.querySelectorAll('[data-mteam]').forEach((el) => el.addEventListener('click', () => { ui.memberTeamFilter = el.getAttribute('data-mteam'); renderCurrentView(); }));

    const searchInput = document.getElementById('member-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        ui.memberQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderCurrentView();
        const ni = document.getElementById('member-search');
        if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      });
    }

    content.querySelectorAll('[data-like-ann]').forEach((el) => el.addEventListener('click', async () => {
      const ann = state.announcements.find((a) => a.id === el.getAttribute('data-like-ann'));
      if (!ann) return;
      const { error: rpcErr } = await sb.rpc('toggle_announcement_like', { p_ann_id: ann.id });
      if (rpcErr) {
        const uid = currentUser().id;
        const likes = ann.likes.includes(uid) ? ann.likes.filter((x) => x !== uid) : [...ann.likes, uid];
        await sb.from('announcements').update({ likes }).eq('id', ann.id);
      }
      await syncFromCloud();
      renderCurrentView();
    }));

    content.querySelectorAll('[data-del-ann]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu duyuruyu silmek istediğinize emin misiniz?')) return;
      await sb.from('announcements').delete().eq('id', el.getAttribute('data-del-ann'));
      await syncFromCloud();
      renderCurrentView();
      showToast('Duyuru silindi.');
    }));

    content.querySelectorAll('[data-rsvp]').forEach((el) => el.addEventListener('click', async () => {
      const ev = state.events.find((e) => e.id === el.getAttribute('data-rsvp'));
      if (!ev) return;
      const uid = currentUser().id;
      const joined = ev.attendees.includes(uid);
      const wl = (state.v3?.eventWaitlist || []).filter((w) => w.event_id === ev.id);
      const isWaitlisted = wl.some((w) => w.user_id === uid);
      if (!joined && !isWaitlisted) {
        if (ev.attendees.length >= ev.capacity && !(ev.waitlistCapacity > 0)) {
          return showToast('Kontenjan dolu.');
        }
        // Etkinliğe katılmadan önce kayıt, sorumluluk taahhütnamesi ve dijital imza zorunlu
        if (ev.attendees.length < ev.capacity && !getUserEventWaiver(ev.id, uid)) {
          openTripWaiverSignModal(ev);
          return;
        }
      }
      const { data: rpcData, error: rpcErr } = await sb.rpc('toggle_event_rsvp', { p_event_id: ev.id });
      if (rpcErr) {
        if (ev.attendees.length >= ev.capacity && !joined) {
          return showToast('Kontenjan dolu: ' + rpcErr.message);
        }
        const attendees = joined ? ev.attendees.filter((x) => x !== uid) : [...ev.attendees, uid];
        await sb.from('events').update({ attendees }).eq('id', ev.id);
      }
      await syncFromCloud();
      renderCurrentView();
      const st = rpcData?.status;
      if (st === 'waitlisted') showToast(`Yedek listeye eklendiniz! Sıranız: #${rpcData.position || ''}`);
      else if (st === 'waitlist_left') showToast('Yedek listeden çıkıldı.');
      else if (st === 'left' || joined) showToast('Etkinlik kaydınız iptal edildi.');
      else showToast('Etkinliğe kaydınız alındı! 🎉');
    }));

    content.querySelectorAll('[data-del-event]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu etkinliği silmek istediğinize emin misiniz?')) return;
      await sb.from('events').delete().eq('id', el.getAttribute('data-del-event'));
      await syncFromCloud();
      renderCurrentView();
      showToast('Etkinlik silindi.');
    }));

    content.querySelectorAll('[data-toggle-task]').forEach((el) => el.addEventListener('click', async () => {
      const t = state.tasks.find((x) => x.id === el.getAttribute('data-toggle-task'));
      if (!t) return;
      const nextStatus = t.status === 'done' ? 'todo' : 'done';
      await sb.from('tasks').update({ status: nextStatus }).eq('id', t.id);
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast(nextStatus === 'done' ? 'Görev tamamlandı!' : 'Görev tekrar açıldı.');
    }));

    content.querySelectorAll('[data-del-task]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu görevi silmek istediğinize emin misiniz?')) return;
      await sb.from('tasks').delete().eq('id', el.getAttribute('data-del-task'));
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Görev silindi.');
    }));

    content.querySelectorAll('[data-approve-member]').forEach((el) => el.addEventListener('click', async () => {
      const uid = el.getAttribute('data-approve-member');
      await sb.from('profiles').update({ status: 'active' }).eq('id', uid);
      sendWebPush([uid], '🎉 Üyeliğiniz Onaylandı!', 'MCBÜ PİK üye portalına hoş geldiniz!', './index.html?portal=1');
      await logAudit('Üye Onayı', 'Üyelik başvurusu onaylandı.');
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Üyelik onaylandı ve bildirim gönderildi.');
    }));

    content.querySelectorAll('[data-assign-role]').forEach((el) => el.addEventListener('click', () => {
      const m = state.users.find((u) => u.id === el.getAttribute('data-assign-role'));
      if (m) openAssignRoleModal(m);
    }));

    content.querySelectorAll('[data-remove-member]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu üyeyi listeden çıkarmak istediğinize emin misiniz?')) return;
      await sb.from('profiles').delete().eq('id', el.getAttribute('data-remove-member'));
      await logAudit('Üye Çıkarıldı', 'Bir üye listeden çıkarıldı.');
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Üye çıkarıldı.');
    }));

    content.querySelectorAll('[data-approve-rolereq]').forEach((el) => el.addEventListener('click', async () => {
      const rq = state.roleRequests.find((x) => x.id === el.getAttribute('data-approve-rolereq'));
      if (!rq) return;
      const m = state.users.find((u) => u.id === rq.userId);
      if (m) {
        const nextIds = m.roleIds.includes(rq.roleId) ? m.roleIds : [...m.roleIds, rq.roleId];
        await sb.from('profiles').update({ role_ids: nextIds }).eq('id', m.id);
      }
      await sb.from('role_requests').update({ status: 'approved' }).eq('id', rq.id);
      await logAudit('Rol Onaylandı', `${m ? m.name : 'Üye'} → ${getRoleById(rq.roleId).name}`);
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Rol isteği onaylandı!');
    }));

    content.querySelectorAll('[data-reject-rolereq]').forEach((el) => el.addEventListener('click', async () => {
      await sb.from('role_requests').update({ status: 'rejected' }).eq('id', el.getAttribute('data-reject-rolereq'));
      await syncFromCloud();
      renderShellChrome();
      renderCurrentView();
      showToast('Rol isteği reddedildi.');
    }));

    content.querySelectorAll('[data-edit-role]').forEach((el) => el.addEventListener('click', () => {
      const r = state.roles.find((x) => x.id === el.getAttribute('data-edit-role'));
      if (r) openRoleModal(r);
    }));

    content.querySelectorAll('[data-del-role]').forEach((el) => el.addEventListener('click', async () => {
      if (!isSiteAdmin()) return showToast('Bu işlem için Admin, Başkan veya Başkan Yardımcısı yetkisi gereklidir.');
      const rid = el.getAttribute('data-del-role');
      if (!await window.PikDialog.confirm('Bu rolü silmek istediğinize emin misiniz?')) return;
      await sb.from('roles').delete().eq('id', rid);
      await syncFromCloud();
      renderCurrentView();
      showToast('Rol silindi.');
    }));

    on('btn-new-post', openNewPostModal);
    on('btn-profile-new-post', openNewPostModal);

    content.querySelectorAll('[data-view-profile]').forEach((el) => el.addEventListener('click', () => {
      openMemberProfileModal(el.getAttribute('data-view-profile'));
    }));

    content.querySelectorAll('[data-cover-pick]').forEach((btn) => btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-cover-pick');
      const hidden = document.getElementById('prof-cover-theme');
      if (hidden) hidden.value = val;
      content.querySelectorAll('[data-cover-pick]').forEach((b) => b.classList.toggle('active', b === btn));
    }));

    content.querySelectorAll('[data-carousel]').forEach((wrap) => {
      const track = wrap.querySelector('.feed-carousel-track');
      const counter = wrap.querySelector('.feed-carousel-counter');
      const total = track ? track.children.length : 1;
      const updateCounter = () => {
        if (!track || !counter) return;
        const idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1;
        counter.textContent = `${Math.min(total, Math.max(1, idx))} / ${total}`;
      };
      track?.addEventListener('scroll', updateCounter, { passive: true });
      wrap.querySelectorAll('[data-cdir]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.getAttribute('data-cdir'));
          track?.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
        });
      });
    });

    content.querySelectorAll('[data-add-ics]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === el.getAttribute('data-add-ics'));
      if (ev) downloadEventIcs(ev);
    }));

    content.querySelectorAll('[data-tsub]').forEach((el) => el.addEventListener('click', () => {
      ui.taskSubTab = el.getAttribute('data-tsub') || 'tasks';
      renderCurrentView();
    }));

    on('btn-create-board', openNewProjectBoardModal);

    content.querySelectorAll('[data-apply-board]').forEach((el) => el.addEventListener('click', async () => {
      const bid = el.getAttribute('data-apply-board');
      const { error } = await sb.rpc('toggle_project_apply', { p_board_id: bid });
      if (error) return showToast('Başvuru güncellenemedi: ' + error.message);
      await syncFromCloud();
      renderCurrentView();
      showToast('Proje ekip başvuru durumun güncellendi! 🤝');
    }));

    content.querySelectorAll('[data-del-board]').forEach((el) => el.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu proje ilanını silmek istediğinize emin misiniz?')) return;
      await sb.from('project_boards').delete().eq('id', el.getAttribute('data-del-board'));
      await syncFromCloud();
      renderCurrentView();
      showToast('Proje ilanı silindi.');
    }));

    content.querySelectorAll('[data-feed-tag]').forEach((el) => el.addEventListener('click', () => {
      ui.feedTagFilter = el.getAttribute('data-feed-tag') || '';
      renderCurrentView();
    }));

    content.querySelectorAll('[data-edit-post]').forEach((btn) => btn.addEventListener('click', () => {
      const post = (state.posts || []).find((p) => p.id === btn.getAttribute('data-edit-post'));
      if (post) openEditPostModal(post);
    }));

    content.querySelectorAll('[data-like-post]').forEach((btn) => btn.addEventListener('click', async () => {
      const pid = btn.getAttribute('data-like-post');
      const { error } = await sb.rpc('toggle_post_like', { p_post_id: pid });
      if (error) return showToast('Beğeni kaydedilemedi.');
      await syncFromCloud();
      renderCurrentView();
    }));

    content.querySelectorAll('[data-react-post]').forEach((btn) => btn.addEventListener('click', async () => {
      const pid = btn.getAttribute('data-react-post');
      const em = btn.getAttribute('data-react-emoji');
      if (!pid || !em) return;
      const { error } = await sb.rpc('toggle_post_reaction', { p_post_id: pid, p_emoji: em });
      if (error) return showToast('Tepki kaydedilemedi.');
      await syncFromCloud();
      renderCurrentView();
    }));

    content.querySelectorAll('[data-toggle-comment-emoji]').forEach((btn) => btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-toggle-comment-emoji');
      document.getElementById(`comment-emoji-${pid}`)?.classList.toggle('hidden');
    }));

    content.querySelectorAll('[data-insert-comment-emoji]').forEach((btn) => btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-insert-comment-emoji');
      const em = btn.getAttribute('data-emoji-char');
      const form = content.querySelector(`[data-comment-post="${pid}"]`);
      const inp = form?.querySelector('input[name="comment"]');
      if (!inp) return;
      inp.value += em;
      inp.focus();
    }));

    content.querySelectorAll('[data-del-post]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu gönderiyi silmek istediğinize emin misiniz?')) return;
      await sb.from('posts').delete().eq('id', btn.getAttribute('data-del-post'));
      await syncFromCloud();
      renderCurrentView();
      showToast('Gönderi silindi.');
    }));

    content.querySelectorAll('[data-comment-post]').forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pid = form.getAttribute('data-comment-post');
      const inp = form.querySelector('input[name="comment"]');
      const text = (inp?.value || '').trim();
      if (!pid || !text) return;
      inp.value = '';
      const { error } = await sb.rpc('add_post_comment', { p_post_id: pid, p_text: text });
      if (error) return showToast('Yorum gönderilemedi.');
      await syncFromCloud();
      renderCurrentView();
    }));

    const profForm = document.getElementById('profile-form');
    if (profForm) {
      profForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = currentUser();
        await sb.from('profiles').update({
          name: document.getElementById('prof-name').value.trim() || u.name,
          department: document.getElementById('prof-dept').value.trim() || u.department,
          grade: document.getElementById('prof-grade')?.value || '',
          team: document.getElementById('prof-team')?.value || u.team || 'Üye',
          phone: document.getElementById('prof-phone').value.trim(),
          bio: document.getElementById('prof-bio').value.trim(),
          cover_theme: document.getElementById('prof-cover-theme')?.value || 'cobalt',
          skills: (document.getElementById('prof-skills')?.value || '').trim(),
          instagram_handle: (document.getElementById('prof-instagram')?.value || '').trim(),
          github_url: (document.getElementById('prof-github')?.value || '').trim(),
          linkedin_url: (document.getElementById('prof-linkedin')?.value || '').trim()
        }).eq('id', u.id);
        await syncFromCloud();
        renderShellChrome();
        renderCurrentView();
        showToast('Profilin ve özelleştirmelerin kaydedildi! ✨');
      });
    }

    // --- V3.0 & ATÖLYE BAĞLANTILARI ---
    on('btn-download-club-ics', () => window.PikModulesV3?.downloadFullClubIcs(getV3Context()));

    content.querySelectorAll('[data-ev-viewmode]').forEach((el) => el.addEventListener('click', () => {
      ui.eventViewMode = el.getAttribute('data-ev-viewmode') || 'list';
      renderCurrentView();
    }));

    content.querySelectorAll('[data-event-fb]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((e) => e.id === el.getAttribute('data-event-fb'));
      if (ev) window.PikModulesV3?.openEventFeedbackModal(getV3Context(), ev);
    }));

    content.querySelectorAll('[data-event-wl]').forEach((el) => el.addEventListener('click', () => {
      const ev = state.events.find((e) => e.id === el.getAttribute('data-event-wl'));
      if (ev) window.PikModulesV3?.openWaitlistModal(getV3Context(), ev);
    }));

    content.querySelectorAll('[data-matt-filter]').forEach((el) => el.addEventListener('click', () => {
      ui.memberAttendanceFilter = el.getAttribute('data-matt-filter') || 'all';
      renderCurrentView();
    }));

    on('btn-export-att-csv', () => {
      if (!isClubStaff()) return;
      const rows = [['Ad Soyad', 'Bölüm', 'Takım', 'Toplam Etkinlik', 'QR Onaylı Katılım']];
      state.users.forEach((u) => {
        const s = getMemberAttendanceSummary(u.id);
        rows.push([u.name, u.department, normalizeTeam(u.team), String(s.total), String(s.qr)]);
      });
      const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = 'mcbu-pik-uye-katilim.csv';
      a.click();
      showToast('Üye katılım raporu (CSV) indirildi.');
    });

    if (ui.activeTab === 'events' && ui.eventViewMode === 'calendar') {
      window.PikModulesV3?.bindCalendarControls(getV3Context());
    } else if (ui.activeTab === 'workshop') {
      window.PikWorkshop?.bindWorkshopEvents(getV3Context(), content);
    } else if (ui.activeTab === 'hub') {
      window.PikModulesV3?.bindHubEvents(getV3Context(), content);
    } else if (ui.activeTab === 'admin') {
      window.PikModulesV3?.bindLeadershipSuite(getV3Context(), content);
    } else if (ui.activeTab === 'profile') {
      window.PikModulesV3?.bindProfileV3Events(getV3Context());
    }
  }

  function renderCurrentView() {
    const content = document.getElementById('app-content');
    document.getElementById('app-shell')?.classList.toggle('tab-messages', ui.activeTab === 'messages');
    if (ui.activeTab === 'admin') content.innerHTML = renderAdminDashboard();
    else if (ui.activeTab === 'dashboard') content.innerHTML = renderDashboard();
    else if (ui.activeTab === 'feed') content.innerHTML = renderFeed();
    else if (ui.activeTab === 'teams') content.innerHTML = renderTeamsHub();
    else if (ui.activeTab === 'workshop') content.innerHTML = window.PikWorkshop ? window.PikWorkshop.renderWorkshopView(getV3Context()) : '';
    else if (ui.activeTab === 'hub') content.innerHTML = window.PikModulesV3 ? window.PikModulesV3.renderHubView(getV3Context()) : '';
    else if (ui.activeTab === 'events') content.innerHTML = renderEvents();
    else if (ui.activeTab === 'tasks') content.innerHTML = renderTasks();
    else if (ui.activeTab === 'messages') content.innerHTML = renderMessages();
    else if (ui.activeTab === 'members') content.innerHTML = renderMembers();
    else if (ui.activeTab === 'profile') content.innerHTML = renderProfile();
    bindViewEvents();
    window.PikI18n?.translateSubtree(content);
  }

  function hideSplash() {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.classList.add('hidden');
  }

  // ========================================================================
  // PWA MOBİL UYGULAMA KURULUMU (APK GİBİ TEK DOKUNUŞLA YÜKLEME)
  // ========================================================================
  let deferredInstallPrompt = null;

  function isStandalonePwa() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function updatePwaButtonsVisibility() {
    const standalone = isStandalonePwa();
    document.querySelectorAll('[data-install-pwa]').forEach((btn) => {
      btn.classList.toggle('hidden', standalone);
    });
    const mobileBanner = document.getElementById('pwa-mobile-banner');
    if (mobileBanner) {
      const dismissed = sessionStorage.getItem('mcbu_pik_pwa_banner_dismissed') === '1';
      const isMobileOrPrompt = /android|iphone|ipad|ipod/i.test(navigator.userAgent) || Boolean(deferredInstallPrompt);
      mobileBanner.classList.toggle('hidden', standalone || dismissed || !isMobileOrPrompt);
    }
  }

  function openPwaInstallGuide() {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const defaultOs = isIos ? 'ios' : 'android';

    const iosSteps = `
      <div class="pwa-guide-step"><span class="pwa-guide-num">1</span><span>Siteyi <strong>Safari</strong> (veya iOS Chrome) ile aç; alt kısımdaki <strong>Paylaş (↑)</strong> simgesine dokun.</span></div>
      <div class="pwa-guide-step"><span class="pwa-guide-num">2</span><span>Açılan menüyü aşağı kaydır ve <strong>"Ana Ekrana Ekle"</strong> seçeneğine dokun.</span></div>
      <div class="pwa-guide-step"><span class="pwa-guide-num">3</span><span>Sağ üstten <strong>"Ekle"</strong> butonuna bas — MCBÜ PİK iPhone/iPad ana ekranında tam ekran uygulama gibi açılır.</span></div>
    `;
    const androidSteps = `
      <div class="pwa-guide-step"><span class="pwa-guide-num">1</span><span>Chrome / Edge tarayıcısının sağ üstündeki <strong>⋮ (Üç Nokta)</strong> menüsüne dokun.</span></div>
      <div class="pwa-guide-step"><span class="pwa-guide-num">2</span><span><strong>"Uygulamayı yükle"</strong> veya <strong>"Ana ekrana ekle"</strong> seçeneğini seç.</span></div>
      <div class="pwa-guide-step"><span class="pwa-guide-num">3</span><span><strong>"Yükle"</strong> onayı ver — Android cihazına uygulama olarak kurulup uygulama çekmecesine eklenir.</span></div>
    `;

    openModal('MCBÜ PİK Uygulamasını Kur', `
      <p style="font-size:0.86rem;color:var(--text-secondary);line-height:1.55">
        MCBÜ PİK hem <strong>iOS (iPhone/iPad)</strong> hem de <strong>Android</strong> cihazlara mağaza veya APK gerekmeden kurulabilir; aynı hesapla web tarayıcısından da giriş yapılabilir.
      </p>
      <div class="pwa-os-tabs" role="tablist">
        <button type="button" class="pwa-os-tab ${defaultOs === 'android' ? 'active' : ''}" data-pwa-os="android">🤖 Android</button>
        <button type="button" class="pwa-os-tab ${defaultOs === 'ios' ? 'active' : ''}" data-pwa-os="ios">🍎 iOS (iPhone / iPad)</button>
      </div>
      <div class="pwa-guide-steps" id="pwa-steps-container">
        ${defaultOs === 'ios' ? iosSteps : androidSteps}
      </div>
      <button type="button" class="btn btn-primary btn-full" id="pwa-guide-ok">Anladım</button>
    `);

    const container = document.getElementById('pwa-steps-container');
    document.querySelectorAll('[data-pwa-os]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const os = tab.getAttribute('data-pwa-os');
        document.querySelectorAll('[data-pwa-os]').forEach((t) => t.classList.toggle('active', t === tab));
        if (container) container.innerHTML = os === 'ios' ? iosSteps : androidSteps;
      });
    });
    document.getElementById('pwa-guide-ok')?.addEventListener('click', closeModal);
  }

  async function triggerPwaInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('MCBÜ PİK uygulaması telefonuna kuruluyor! 🎉');
      }
      deferredInstallPrompt = null;
      return;
    }
    openPwaInstallGuide();
  }

  function isMaintenanceModeOn() {
    return String(state.settings.maintenanceBanner || '').startsWith('MAINT_ON::');
  }

  function getMaintenanceMessage() {
    const raw = String(state.settings.maintenanceBanner || '');
    const custom = raw.startsWith('MAINT_ON::') ? raw.slice('MAINT_ON::'.length).trim() : '';
    return custom || 'Size daha iyi hizmet verebilmek için sitemizi güncelliyoruz. Yeni özellikler ve iyileştirmelerle birazdan tekrar yayındayız!';
  }

  function getPublicBannerText() {
    const raw = String(state.settings.maintenanceBanner || '').trim();
    return raw.startsWith('MAINT_ON::') ? '' : raw;
  }

  function showUpdatingOverlay(title, msg) {
    const el = document.getElementById('maintenance-screen');
    if (!el) return;
    const tEl = document.getElementById('maintenance-title');
    const mEl = document.getElementById('maintenance-message');
    if (tEl && title) tEl.textContent = title;
    if (mEl && msg) mEl.textContent = msg;
    el.classList.remove('hidden');
  }

  function initPwaSupport() {
    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker kaydı yapılamadı:', err);
      });
      if (hadController) {
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          showUpdatingOverlay('Size Daha İyi Hizmet Verebilmek İçin Sitemizi Güncelliyoruz', 'Yeni sürüm indirildi, uygulama güncelleniyor...');
          setTimeout(() => window.location.reload(), 1200);
        });
      }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      updatePwaButtonsVisibility();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      updatePwaButtonsVisibility();
      showToast('MCBÜ PİK uygulaması başarıyla kuruldu! 📲');
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-install-pwa]');
      if (btn) triggerPwaInstall();
    });

    document.getElementById('btn-dismiss-pwa-banner')?.addEventListener('click', () => {
      sessionStorage.setItem('mcbu_pik_pwa_banner_dismissed', '1');
      document.getElementById('pwa-mobile-banner')?.classList.add('hidden');
    });

    updatePwaButtonsVisibility();
  }

  function setupLandingNavigation() {
    const openPortal = (panel = 'login-form') => {
      ui.showPortal = true;
      showAuthPanel(panel);
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const backToLanding = () => {
      ui.showPortal = false;
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.getElementById('btn-open-portal')?.addEventListener('click', () => openPortal('login-form'));
    document.querySelectorAll('[data-goto-portal]').forEach((el) => {
      el.addEventListener('click', () => openPortal(el.getAttribute('data-goto-portal') || 'login-form'));
    });
    document.querySelectorAll('[data-apply-team-landing]').forEach((el) => {
      el.addEventListener('click', () => {
        const slug = el.getAttribute('data-apply-team-landing') || '';
        if (slug) {
          ui.pendingApplyTeamSlug = slug;
          try { sessionStorage.setItem('mcbu_pik_pending_team', slug); } catch (_) {}
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('kayit', '1');
            url.searchParams.set('takim', slug);
            window.history.replaceState({}, '', url.toString());
          } catch (_) {}
        }
        if (currentUser()) {
          ui.activeTab = 'teams';
          renderApp();
          const team = getClubTeamsList().find((t) => t.id === slug);
          if (team) openTeamApplyModal(team);
        } else {
          openPortal('register-form');
        }
      });
    });
    document.getElementById('btn-back-to-landing')?.addEventListener('click', backToLanding);
    document.getElementById('auth-footer-home')?.addEventListener('click', backToLanding);
    document.getElementById('landing-theme-btn')?.addEventListener('click', toggleTheme);

    const menuBtn = document.getElementById('landing-menu-btn');
    const navLinks = document.getElementById('landing-nav-links');
    menuBtn?.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
    navLinks?.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn?.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function renderApp() {
    applyTheme();
    hideSplash();
    const maintScreen = document.getElementById('maintenance-screen');
    const landingScreen = document.getElementById('landing-screen');
    const authScreen = document.getElementById('auth-screen');
    const appShell = document.getElementById('app-shell');

    if (isMaintenanceModeOn() && !isSiteAdmin() && !ui.maintAdminBypass) {
      showUpdatingOverlay('Size Daha İyi Hizmet Verebilmek İçin Sitemizi Güncelliyoruz', getMaintenanceMessage());
      landingScreen?.classList.add('hidden');
      authScreen.classList.add('hidden');
      appShell.classList.add('hidden');
      return;
    }

    maintScreen?.classList.add('hidden');

    if (ui.isRecoveryMode || !currentUser()) {
      document.body.classList.remove('has-bottom-nav');
      appShell.classList.add('hidden');
      if (ui.showPortal || ui.isRecoveryMode) {
        landingScreen?.classList.add('hidden');
        authScreen.classList.remove('hidden');
      } else {
        authScreen.classList.add('hidden');
        landingScreen?.classList.remove('hidden');
      }
      updatePwaButtonsVisibility();
      return;
    }

    document.body.classList.add('has-bottom-nav');
    landingScreen?.classList.add('hidden');
    authScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
    renderShellChrome();
    renderCurrentView();
    updatePwaButtonsVisibility();

    // Giriş sonrası bekleyen takım başvurusu varsa doğrudan ilgili takımın başvuru ekranını aç
    const pendingSlug = ui.pendingApplyTeamSlug || sessionStorage.getItem('mcbu_pik_pending_team') || '';
    if (pendingSlug) {
      ui.pendingApplyTeamSlug = '';
      try { sessionStorage.removeItem('mcbu_pik_pending_team'); } catch (_) {}
      const team = getClubTeamsList().find((t) => t.id === pendingSlug);
      if (team) {
        ui.activeTab = 'teams';
        renderShellChrome();
        renderCurrentView();
        openTeamApplyModal(team);
      }
    }
  }

  // ========================================================================
  // BAŞLATMA VE SUPABASE OTURUM DİNLEYİCİSİ
  // ========================================================================
  async function init() {
    applyTheme();
    setupAuthEvents();
    setupLandingNavigation();
    setupPasswordToggles(document);
    initPwaSupport();

    const params = new URLSearchParams(window.location.search);
    const yoklamaParam = params.get('yoklama');
    if (yoklamaParam) {
      ui.pendingYoklamaEventId = yoklamaParam;
      ui.showPortal = true;
    }
    const donusParam = params.get('donus');
    if (donusParam) {
      ui.pendingDonusEventId = donusParam;
      ui.showPortal = true;
    }
    const takimParam = params.get('takim');
    if (takimParam) {
      ui.pendingApplyTeamSlug = takimParam;
      try { sessionStorage.setItem('mcbu_pik_pending_team', takimParam); } catch (_) {}
      ui.showPortal = true;
    }
    const dogrulaParam = params.get('dogrula');
    if (dogrulaParam) {
      ui.pendingVerifyCertCode = dogrulaParam;
    }

    // PWA kurulu uygulama modunda veya ?portal=1 / ?kayit=1 ile açıldığında doğrudan portala git
    if (isStandalonePwa() || params.get('portal') === '1' || params.get('kayit') === '1') {
      ui.showPortal = true;
    }

    // Davet linki (?kayit=1) ile gelenleri doğrudan Kayıt Ol sekmesine yönlendir
    if (params.get('kayit') === '1') {
      showAuthPanel('register-form');
    }

    document.getElementById('btn-theme').addEventListener('click', toggleTheme);
    document.getElementById('auth-theme-btn').addEventListener('click', toggleTheme);
    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => window.PikI18n?.toggleLang());
    });
    window.addEventListener('pik:langchange', () => {
      window.PikI18n?.applyStaticDom();
      if (currentUser()) {
        renderShellChrome();
        renderCurrentView();
      }
    });
    window.PikI18n?.applyStaticDom();
    const syncOfflineBanner = () => {
      const ob = document.getElementById('offline-banner');
      if (ob) ob.classList.toggle('hidden', navigator.onLine !== false);
    };
    window.addEventListener('online', syncOfflineBanner);
    window.addEventListener('offline', syncOfflineBanner);
    syncOfflineBanner();
    window.PikModulesV3?.initSiteFeedbackWidget(getV3Context);
    window.PikModulesV4?.initLandingSponsorForm(getV3Context);
    if (sb) window.PikModulesV4?.hydrateLandingTeamGalleries(sb);
    document.getElementById('btn-notifs').addEventListener('click', openNotificationsModal);
    document.getElementById('btn-profile-shortcut').addEventListener('click', () => {
      ui.activeTab = 'profile';
      renderShellChrome();
      renderCurrentView();
    });
    document.getElementById('fab-btn').addEventListener('click', () => {
      if (ui.activeTab === 'events' && hasPerm('manage_events')) openNewEventModal();
      else if (ui.activeTab === 'members' && ui.memberSubTab === 'roles' && hasPerm('manage_roles')) openRoleModal(null);
      else openNewTaskModal();
    });

    document.getElementById('btn-maint-refresh')?.addEventListener('click', () => window.location.reload());
    document.getElementById('btn-maint-admin-login')?.addEventListener('click', () => {
      ui.maintAdminBypass = true;
      ui.showPortal = true;
      renderApp();
    });

    if (sb) {
      try {
        const { data: pubSet } = await sb.from('site_settings').select('maintenance_banner').eq('id', 1).maybeSingle();
        if (pubSet && pubSet.maintenance_banner) {
          state.settings.maintenanceBanner = pubSet.maintenance_banner;
        }
      } catch (_) {}

      let authBootstrapped = false;

      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          ui.isRecoveryMode = true;
          renderApp();
          showAuthPanel('forgot-step2-form');
        } else if (event === 'SIGNED_IN' && session && session.user && !ui.isRecoveryMode) {
          setTimeout(() => {
            handleSignedIn(session.user);
          }, 0);
        } else if (event === 'SIGNED_OUT' && authBootstrapped) {
          teardownRealtimeChat();
          clearSensitiveState();
          renderApp();
        }
      });

      const { data } = await sb.auth.getSession();
      authBootstrapped = true;
      if (data && data.session && data.session.user && !ui.isRecoveryMode) {
        await handleSignedIn(data.session.user);
      } else {
        renderApp();
      }
    } else {
      renderApp();
    }

    if (ui.pendingVerifyCertCode) {
      const code = ui.pendingVerifyCertCode;
      ui.pendingVerifyCertCode = '';
      openVerifyCertificateModal(code);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
