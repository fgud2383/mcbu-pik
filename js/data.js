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
      logo: './assets/teams/vorion-robotics.png',
      badgeColor: 'blue',
      accentColor: 'blue',
      icon: '🤖',
      category: 'İHA, Robotik & Gömülü Sistemler',
      tagline: 'TEKNOFEST İHA Yarışması, Otonom Hava Araçları & Teknik Eğitim Takımı',
      description: 'TEKNOFEST Uluslararası İnsansız Hava Araçları (İHA) Yarışması hedefiyle özgün İHA prototipleri geliştiren; mekanik tasarım, aviyonik, uçuş kontrol ve otonom görev yazılımlarını kendi bünyesinde üreten teknoloji takımı. İlk İHA prototiplerini tamamlayarak test ve paylaşım aşamasına geçen ekip, aynı zamanda üyelerine AutoCAD, SolidWorks, Arduino ve Altium Designer (PCB) eğitimleri sunar.',
      competitions: ['TEKNOFEST Uluslararası İHA', 'Otonom Uçuş & Görev Yükü', 'Ulusal Robot Yarışmaları'],
      subteams: [
        { name: 'Mekanik & Gövde Tasarımı', focus: 'SolidWorks & AutoCAD ile İHA gövde, kanat/şasi ve mekanik prototip üretimi' },
        { name: 'Aviyonik, Elektronik & PCB', focus: 'Uçuş kontrolcü entegrasyonu, güç dağıtımı, telemetri ve Altium Designer ile PCB tasarımı' },
        { name: 'Otonom & Gömülü Yazılım', focus: 'Otonom uçuş görevleri, görüntü işleme, yer kontrol istasyonu ve Arduino/C++ kontrol algoritmaları' },
        { name: 'Sponsorluk & Organizasyon', focus: 'TEKNOFEST İHA süreç yönetimi, malzeme tedariki ve teknik eğitim programları' }
      ],
      techSpecs: [
        { label: 'Hedef Yarışma', value: 'TEKNOFEST Uluslararası İnsansız Hava Araçları (İHA) Yarışması' },
        { label: 'Proje Durumu', value: 'İHA prototipleri üretildi — test ve görsel/video paylaşımları yakında!' },
        { label: 'Eğitim Programları', value: 'AutoCAD, SolidWorks, Arduino, Altium Designer (PCB)' },
        { label: 'Odak Alanı', value: 'İHA gövde & prototipleme, otonom uçuş, aviyonik ve uygulamalı eğitim' }
      ],
      sponsorshipNeeds: [
        'Fırçasız İHA motorları, ESC ve pervane setleri',
        'Uçuş kontrol kartı (Pixhawk/Cube), GPS ve telemetri modülleri',
        'LiPo batarya, şarj cihazları ve karbon/kompozit gövde malzemeleri',
        'PCB üretim, SMD komponent ve 3D yazıcı filament desteği'
      ],
      socialLinks: {
        instagram: 'https://www.instagram.com/vorionrobotics/'
      },
      gallery: [
        { url: './assets/teams/gallery/vorion-iha-prototip.jpg', caption: 'Vorion İHA — Uçan Kanat Prototip v1' },
        { url: './assets/teams/gallery/vorion-aviyonik-pcb.jpg', caption: '485g Gövde, XA2212 Motor & Aviyonik Entegrasyonu' }
      ],
      captainId: null,
      recruitingOpen: true
    },
    {
      id: 'a2-stardust',
      name: 'A2 Stardust',
      shortBadge: '🚀 A2 Stardust',
      logo: './assets/teams/a2-stardust.png',
      badgeColor: 'purple',
      accentColor: 'purple',
      icon: '🚀',
      category: 'Havacılık & Uzay',
      tagline: 'Stardust Roket Takımı • Yerli ve Milli Yüksek İrtifa Havacılık Teknolojileri (2023)',
      description: '2023 yılında Manisa Celal Bayar Üniversitesi bünyesinde kurulan Stardust Roket Takımı; teorik mühendislik bilgisini saha tecrübesiyle birleştirerek TEKNOFEST A2 Orta İrtifa Roket Yarışması için yerli suborbital roket sistemleri, çift yedekli aviyonik ve otonom kurtarma çözümleri geliştirir. Ekip ayrıca GREENTECH (COP31) başarı sertifikalı sürdürülebilir teknoloji projeleri yürütmektedir.',
      competitions: ['TEKNOFEST A2 Orta İrtifa Roket', 'GREENTECH (COP31)', '2000m İleri Düzey Roket'],
      subteams: [
        { name: 'Yönetim ve Sistem Entegrasyonu', focus: 'Proje yönetimi, şartname kontrolü, koordinasyon ve 3D CAD montaj entegrasyonu' },
        { name: 'Aerodinamik ve Mekanik Tasarım', focus: 'Gövde kompozit sarımı, OpenRocket & ANSYS analizleri, motor kundağı ve burun konisi' },
        { name: 'Aviyonik ve Gömülü Yazılım', focus: 'STM32/ATmega2560 özgün PCB, Kalman Filtresi ve E32 LoRa telemetri entegrasyonu' },
        { name: 'Kurtarma ve Piroteknik Sistemler', focus: '2 aşamalı kara barut ateşleme, paraşüt boyutlandırma ve şok kordonu testleri' },
        { name: 'Sosyal Medya ve Tanıtım', focus: 'Sosyal medya yönetimi, içerik/görsel üretimi ve takım tanıtımı' }
      ],
      techSpecs: [
        { label: 'Apollonia / A2 Roket', value: '2745 mm boy • 140 mm çap • 27.132 g kalkış / 18.783 g kuru • Cesaroni 8429-M2020' },
        { label: 'Uçuş & Görev Yükü', value: '3028 m apogee • 272 m/s (0,81 Mach) • 4000 g yük (BF350-3AA & HX711)' },
        { label: 'Aviyonik & Telemetri', value: 'STM32/ATmega2560 PCB, BMP390/BMI088 + Kalman, RRC3 yedek, LoRa 433/868 MHz (5+ km)' },
        { label: 'Kurtarma Sistemi', value: '2 aşamalı kara barut; 90 cm Marş, 300 cm Ana ve 120 cm Bağımsız Uydu Paraşütü' }
      ],
      sponsorshipNeeds: [
        'Fiberglas ve epoksi (kompozit gövde üretimi)',
        'Alüminyum levha (mekanik parçalar)',
        'Aviyonik sensörler & telemetri bileşenleri',
        'Çok katmanlı PCB üretimi ve dizgi'
      ],
      socialLinks: {
        website: 'https://stardustroket.com.tr',
        instagram: 'https://instagram.com/STARDUST_ROKET'
      },
      gallery: [
        { url: './assets/teams/gallery/stardust-a2-roket.jpg', caption: 'Teknofest A2 Roket Tasarımı (OpenRocket 3D)' },
        { url: './assets/teams/gallery/stardust-ileri-roket.jpg', caption: 'Roket İç Yerleşimi — Kurtarma, Aviyonik & Motor' },
        { url: './assets/teams/gallery/stardust-cop31.jpg', caption: 'Stardust Ekibi — GREENTECH (COP31) Başarı Sertifikaları' }
      ],
      captainId: null,
      recruitingOpen: true
    },
    {
      id: 'uartek-rover',
      name: 'UARTEK Rover Team',
      shortBadge: '🛞 UARTEK Rover',
      logo: './assets/teams/uartek-rover.png',
      badgeColor: 'green',
      accentColor: 'green',
      icon: '🛞',
      category: 'Uzay Robotik & Astrobiyoloji',
      tagline: 'ERC, ARC & TEKNOFEST Gezegen Keşif Aracı (Planetary Rover) Takımı',
      description: 'European Rover Challenge (ERC), Anatolian Rover Challenge (ARC) ve TEKNOFEST standartlarında engebeli arazi gezegen keşif aracı (planetary rover) geliştiren disiplinlerarası uzay robotiği takımı. Astrobiyoloji bilim görevinde nükleik asit ve organik analizler, toprakta NPK (azot-fosfor-potasyum) ölçümü ve basınç/sıcaklık/nem atmosferik izleme gerçekleştirir.',
      competitions: ['European Rover Challenge (ERC)', 'Anatolian Rover Challenge (ARC)', 'TEKNOFEST'],
      subteams: [
        { name: 'Mekanik (Şasi & Robotik Kol)', focus: 'Engebeli arazi süspansiyon şasisi ve çok eksenli robotik kol (manipülatör)' },
        { name: 'Elektronik & Güç Sistemleri', focus: 'Batarya yönetim sistemi (BMS), güç dağıtımı ve motor kontrol kartları' },
        { name: 'Otonom Yazılım & Yer İstasyonu', focus: 'Otonom sürüş, navigasyon, görüntü işleme ve yer kontrol istasyonu' },
        { name: 'Bilim (Astrobiyoloji & Toprak Analizi)', focus: 'Nükleik asit/mikrobiyal analiz, toprakta NPK sensörleri ve atmosferik ölçüm' },
        { name: 'Organizasyon & Sponsorluk', focus: 'Uluslararası yarışma başvuruları, kurumsal iş birlikleri ve bütçe yönetimi' }
      ],
      techSpecs: [
        { label: 'Mobilite & Kol', value: 'Engebeli arazi şasi/süspansiyon + robotik kol (manipülatör)' },
        { label: 'Otonom Sürüş', value: 'Otonom navigasyon, engel aşma ve yer istasyonu telemetri' },
        { label: 'Astrobiyoloji Bilim', value: 'Nükleik asit & mikrobiyal analiz + toprakta NPK (Azot-Fosfor-Potasyum) ölçümü' },
        { label: 'Atmosferik İzleme', value: 'Basınç, sıcaklık ve nem sensör dizisi ile hava/ortam izleme' }
      ],
      sponsorshipNeeds: [
        'Yüksek torklu tekerlek ve eklem aktüatörleri',
        'LiDAR, stereo kamera ve NVIDIA/SBC işlem kartları',
        'NPK toprak & atmosferik bilim sensörleri',
        'Karbon fiber / alüminyum profil ve yarışma lojistiği'
      ],
      socialLinks: {
        instagram: 'https://instagram.com/uartekrover',
        youtube: 'https://www.youtube.com/@uartekrover'
      },
      gallery: [
        { url: './assets/teams/gallery/uartek-erc25.jpg', caption: 'UARTEK Rover — European Rover Challenge (ERC \'25) Saha Aracı' },
        { url: './assets/teams/gallery/uartek-erc24.jpg', caption: 'UARTEK Rover — 6 Tekerlekli Arazi Şasisi (ERC \'24)' }
      ],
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
        id: 'role-atolye',
        name: 'Atölye Üyesi',
        color: 'amber',
        system: true,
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
