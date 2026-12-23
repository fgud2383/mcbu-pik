/* ==========================================================================
   MCBÜ PİK — Proje ve İnovasyon Kulübü Veri Modeli (v6: Güvenlik & Takımlar)
   Çoklu Rol (roleIds), Rol İstekleri ve Teknoloji Takımları Varsayılan Verileri
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = 'mcbu_pik_portal_v6';

  const CLUB_TEAMS = ['Üye', 'Yetkili', 'Vorion Robotics', 'A2 Stardust', 'UARTEK Rover Team'];

  const PROJECT_TEAMS = [
    {
      id: 'vorion-robotics',
      name: 'Vorion Robotics',
      shortBadge: '🤖 Vorion Robotics',
      badgeColor: 'blue',
      accentColor: 'blue',
      icon: '🤖',
      category: 'Robotik & Gömülü Sistemler',
      tagline: 'İZTECH RoboLeague & Ulusal Robotik Yarışmaları ve Uygulamalı Eğitim Takımı',
      description: 'İZTECH RoboLeague ve ulusal robotik yarışmalarında derece hedefleyen; Mega Sumo / Mega Futro, Hızlı Çizgi İzleyen ve Arazi Robotu geliştiren uygulamalı robotik ve teknik eğitim takımı.',
      competitions: ['İZTECH RoboLeague', 'Ulusal Robotik Yarışmaları', 'Mega Sumo / Mega Futro', 'Hızlı Çizgi İzleyen', 'Arazi Robotu'],
      subteams: [
        { name: 'Mekanik Tasarım', focus: 'SolidWorks & AutoCAD ile şasi, bıçak ve aktarma organı tasarımı' },
        { name: 'Elektronik & PCB', focus: 'Altium Designer ile motor sürücü, sensör dizisi ve özel PCB tasarımı' },
        { name: 'Gömülü Yazılım', focus: 'Arduino / C++ ile yüksek hızlı sensör okuma ve PID kontrol algoritmaları' },
        { name: 'Sponsorluk & Organizasyon', focus: 'Yarışma lojistiği, malzeme tedariki ve atölye eğitim koordinasyonu' }
      ],
      techSpecs: [
        { label: 'Robot Kategorileri', value: 'Mega Sumo / Mega Futro, Hızlı Çizgi İzleyen, Arazi Robotu' },
        { label: 'Teknik Eğitimler', value: 'AutoCAD, SolidWorks, Arduino, Altium Designer (PCB)' },
        { label: 'Odak Alanı', value: 'Hızlı prototipleme, sensör füzyonu ve uygulamalı atölye' },
        { label: 'Hedef', value: 'İZTECH RoboLeague ve ulusal pistlerde kürsü' }
      ],
      sponsorshipNeeds: [
        'Yüksek torklu DC/Fırçasız motorlar ve sürücüler',
        'LiPo batarya & şarj ekipmanları',
        'PCB üretim ve SMD komponent desteği',
        'CNC/3D yazıcı filament ve şasi malzemeleri'
      ],
      socialLinks: {},
      captainId: null,
      recruitingOpen: true
    },
    {
      id: 'a2-stardust',
      name: 'A2 Stardust',
      shortBadge: '🚀 A2 Stardust',
      badgeColor: 'purple',
      accentColor: 'purple',
      icon: '🚀',
      category: 'Havacılık & Uzay',
      tagline: 'Stardust Roket Takımı — TEKNOFEST A2 Orta İrtifa & GreenTech / COP31',
      description: 'MCBÜ bünyesinde TEKNOFEST Roket Yarışması (A2 Orta İrtifa / Görev Yüklü) ile GreenTech ve COP31 odaklı yenilikçi projeler geliştiren havacılık ve uzay takımı.',
      competitions: ['TEKNOFEST Roket Yarışması (A2 Orta İrtifa)', 'GreenTech', 'COP31 Projeleri'],
      subteams: [
        { name: 'Yönetim ve Sistem Entegrasyonu', focus: 'Proje takvimi, teknik raporlama (KTR/ÖTR/ATİR) ve alt sistem uyumu' },
        { name: 'Aerodinamik ve Mekanik Tasarım', focus: 'OpenRocket & ANSYS akış/yapısal analizleri, kompozit gövde üretimi' },
        { name: 'Aviyonik ve Gömülü Yazılım', focus: 'Çift yedekli STM32 uçuş bilgisayarı, Kalman filtresi, LoRa telemetri' },
        { name: 'Kurtarma ve Piroteknik Sistemler', focus: '2 aşamalı paraşüt kurtarma ve ayrılma mekanizmaları' },
        { name: 'Sosyal Medya ve Tanıtım', focus: 'Marka iletişimi, sponsorluk sunumları ve içerik üretimi' }
      ],
      techSpecs: [
        { label: 'Roket Mimarisi', value: 'Apollonia / A2 (~2745 mm boy, 140 mm çap, kompozit/fiberglas gövde)' },
        { label: 'Hedef İrtifa & Yük', value: '~3028 m hedef apogee • 4000 g bilimsel görev yükü' },
        { label: 'Aviyonik & Telemetri', value: 'Çift yedekli STM32, Kalman filtresi, LoRa 433/868 MHz' },
        { label: 'Kurtarma Sistemi', value: '2 aşamalı sürüklenme + ana paraşüt kurtarma' }
      ],
      sponsorshipNeeds: [
        'Fiberglas kumaş & epoksi reçine',
        'Alüminyum levha ve hassas CNC işleme',
        'Aviyonik sensörler (IMU, barometre, GPS, LoRa)',
        'Çok katmanlı PCB üretimi ve dizgi'
      ],
      socialLinks: {
        website: 'https://stardustroket.com.tr',
        instagram: 'https://instagram.com/STARDUST_ROKET'
      },
      captainId: null,
      recruitingOpen: true
    },
    {
      id: 'uartek-rover',
      name: 'UARTEK Rover Team',
      shortBadge: '🛞 UARTEK Rover',
      badgeColor: 'green',
      accentColor: 'green',
      icon: '🛞',
      category: 'Uzay Robotik & Astrobiyoloji',
      tagline: 'ERC, ARC & TEKNOFEST Gezegen Keşif Aracı (Planetary Rover) Takımı',
      description: 'European Rover Challenge (ERC), Anatolian Rover Challenge (ARC) ve TEKNOFEST standartlarında engebeli arazi gezegen keşif aracı ve astrobiyoloji bilim modülü geliştiren disiplinlerarası takım.',
      competitions: ['European Rover Challenge (ERC)', 'Anatolian Rover Challenge (ARC)', 'TEKNOFEST'],
      subteams: [
        { name: 'Mekanik (Şasi & Robotik Kol)', focus: 'Engebeli arazi süspansiyon şasisi ve çok eksenli robotik kol (manipülatör)' },
        { name: 'Elektronik & Güç Sistemleri', focus: 'Batarya yönetim sistemi (BMS), güç dağıtımı ve motor kontrol kartları' },
        { name: 'Otonom Yazılım & Yer İstasyonu', focus: 'Otonom sürüş, navigasyon, görüntü işleme ve yer kontrol istasyonu' },
        { name: 'Bilim (Astrobiyoloji & Toprak Analizi)', focus: 'Toprakta NPK sensörleri, mikrobiyal yaşam/organik analiz, atmosferik ölçüm' },
        { name: 'Organizasyon & Sponsorluk', focus: 'Uluslararası yarışma başvuruları, kurumsal iş birlikleri ve bütçe yönetimi' }
      ],
      techSpecs: [
        { label: 'Mobilite & Kol', value: 'Engebeli arazi şasi/süspansiyon + robotik kol (manipülatör)' },
        { label: 'Otonom Sürüş', value: 'Otonom navigasyon, engel aşma ve yer istasyonu telemetri' },
        { label: 'Astrobiyoloji Bilim', value: 'Toprakta NPK (Azot-Fosfor-Potasyum), mikrobiyal & organik analiz' },
        { label: 'Atmosferik İzleme', value: 'Basınç, sıcaklık ve nem sensör dizisi' }
      ],
      sponsorshipNeeds: [
        'Yüksek torklu tekerlek ve eklem aktüatörleri',
        'LiDAR, stereo kamera ve NVIDIA/SBC işlem kartları',
        'NPK toprak & atmosferik bilim sensörleri',
        'Karbon fiber / alüminyum profil ve yarışma lojistiği'
      ],
      socialLinks: {
        instagram: 'https://instagram.com/uartekrover'
      },
      captainId: null,
      recruitingOpen: true
    }
  ];

  const PERMISSION_DEFS = [
    { id: 'manage_events', label: 'Etkinlik oluşturma ve silme' },
    { id: 'manage_announcements', label: 'Duyuru yayınlama ve silme' },
    { id: 'manage_tasks', label: 'Tüm görevleri yönetme ve silme' },
    { id: 'manage_members', label: 'Üye onaylama, ekleme ve çıkarma (Yalnızca Admin, Başkan & Başkan Yardımcısı)', superOnly: true },
    { id: 'manage_roles', label: 'Özel rol oluşturma, düzenleme ve atama (Yalnızca Admin, Başkan & Başkan Yardımcısı)', superOnly: true }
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
        id: 'role-baskan-yardimcisi',
        name: 'Başkan Yardımcısı',
        color: 'purple',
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
        id: 'role-takim-kaptani',
        name: 'Takım Kaptanı',
        color: 'amber',
        system: false,
        fullAccess: false,
        permissions: ['manage_tasks', 'manage_announcements']
      },
      {
        id: 'role-takim-yardimcisi',
        name: 'Takım Kaptan Yardımcısı',
        color: 'blue',
        system: false,
        fullAccess: false,
        permissions: ['manage_tasks']
      },
      {
        id: 'role-vorion-kaptan',
        name: 'Vorion Robotics Kaptanı',
        color: 'blue',
        system: false,
        fullAccess: false,
        permissions: ['manage_tasks', 'manage_announcements']
      },
      {
        id: 'role-a2-stardust-kaptan',
        name: 'A2 Stardust Kaptanı',
        color: 'purple',
        system: false,
        fullAccess: false,
        permissions: ['manage_tasks', 'manage_announcements']
      },
      {
        id: 'role-uartek-kaptan',
        name: 'UARTEK Rover Kaptanı',
        color: 'green',
        system: false,
        fullAccess: false,
        permissions: ['manage_tasks', 'manage_announcements']
      },
      {
        id: 'role-takim-uyesi',
        name: 'Takım Üyesi',
        color: 'green',
        system: false,
        fullAccess: false,
        permissions: []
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
      const merged = Object.assign(clone(DEFAULT_DATA), parsed);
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
    CLUB_TEAMS,
    PROJECT_TEAMS,
    PERMISSION_DEFS,
    DEFAULT_DATA,
    loadState,
    saveState,
    resetState
  };
})(window);
