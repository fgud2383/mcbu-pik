/* ==========================================================================
   MCBÜ PİK — Veri Modeli (v2: Özel Roller, E-posta Doğrulama & OTP)
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = 'mcbu_pik_portal_v2';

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
        id: 'role-media',
        name: 'Medya & Tasarım Sorumlusu',
        color: 'amber',
        system: false,
        permissions: ['manage_announcements', 'manage_events']
      },
      {
        id: 'role-member',
        name: 'Üye',
        color: 'gray',
        system: true,
        permissions: []
      }
    ],
    users: [
      {
        id: 'u-1',
        name: 'Ahmet Yılmaz',
        email: 'baskan@mcbupik.org',
        password: 'pik2026',
        studentNo: '210301001',
        department: 'Bilgisayar Mühendisliği',
        team: 'Yönetim Kurulu',
        roleId: 'role-admin',
        status: 'active',
        emailVerified: true,
        phone: '0532 410 20 30',
        bio: 'MCBÜ PİK Yönetim Kurulu Başkanı. Proje yönetimi ve teknoloji toplulukları.',
        joinedAt: '2024-10-01'
      },
      {
        id: 'u-2',
        name: 'Elif Demir',
        email: 'koordinator@mcbupik.org',
        password: 'pik2026',
        studentNo: '220304018',
        department: 'Endüstri Mühendisliği',
        team: 'Proje & Ar-Ge',
        roleId: 'role-coord',
        status: 'active',
        emailVerified: true,
        phone: '0541 212 45 60',
        bio: 'Proje ve Ar-Ge Koordinatörü. Teknofest ve TÜBİTAK proje ekipleri sorumlusu.',
        joinedAt: '2024-10-12'
      },
      {
        id: 'u-3',
        name: 'Mert Arslan',
        email: 'uye@mcbupik.org',
        password: 'pik2026',
        studentNo: '230302045',
        department: 'Yazılım Mühendisliği',
        team: 'Organizasyon',
        roleId: 'role-member',
        status: 'active',
        emailVerified: true,
        phone: '0553 601 88 12',
        bio: 'MCBÜ PİK aktif üyesi. Web geliştirme ve etkinlik organizasyonu.',
        joinedAt: '2025-02-15'
      },
      {
        id: 'u-4',
        name: 'Selin Aydın',
        email: 'selin.aydin@ogr.cbu.edu.tr',
        password: 'pik2026',
        studentNo: '220501033',
        department: 'İşletme',
        team: 'İletişim & Medya',
        roleId: 'role-media',
        status: 'active',
        emailVerified: true,
        phone: '0538 770 14 29',
        bio: 'Sosyal medya, tasarım ve kulüp içi iletişim sorumlusu.',
        joinedAt: '2024-11-05'
      },
      {
        id: 'u-5',
        name: 'Caner Öztürk',
        email: 'caner.ozturk@ogr.cbu.edu.tr',
        password: 'pik2026',
        studentNo: '240301089',
        department: 'Elektrik-Elektronik Müh.',
        team: 'Proje & Ar-Ge',
        roleId: 'role-member',
        status: 'pending',
        emailVerified: true,
        phone: '0544 330 91 04',
        bio: 'Gömülü sistemler ve akıllı kampüs projelerine katılmak istiyorum.',
        joinedAt: '2026-12-20'
      }
    ],
    mailbox: [],
    announcements: [
      {
        id: 'a-1',
        title: 'Bahar Dönemi Proje Başvuruları Başladı!',
        body: 'TÜBİTAK 2209-A ve kulüp içi inovasyon projeleri için ekip başvuruları açılmıştır. Proje fikri olan üyelerimizin Cuma 17:00’ye kadar görev panelinden kayıt oluşturması gerekmektedir.',
        priority: 'important',
        authorId: 'u-1',
        createdAt: '2026-12-21T14:30:00',
        likes: ['u-1', 'u-2', 'u-3']
      },
      {
        id: 'a-2',
        title: 'Haftalık Yönetim & Koordinatörler Toplantısı',
        body: 'Çarşamba günü saat 16:30’da Mühendislik Fakültesi B-Blok Toplantı Salonu’nda dönem sonu zirvesi planlaması yapılacaktır. Tüm birim sorumlularının katılımı beklenmektedir.',
        priority: 'event',
        authorId: 'u-2',
        createdAt: '2026-12-20T10:15:00',
        likes: ['u-1', 'u-4']
      },
      {
        id: 'a-3',
        title: 'Dijital Üye Kartlarınız Yayında',
        body: 'Etkinlik girişlerinde hızlı yoklama alabilmek için Profil sekmesindeki MCBÜ PİK Dijital Üye Kartınızı kullanabilirsiniz.',
        priority: 'general',
        authorId: 'u-4',
        createdAt: '2026-12-18T18:00:00',
        likes: ['u-2', 'u-3']
      }
    ],
    events: [
      {
        id: 'e-1',
        title: 'MCBÜ PİK Yapay Zeka & Girişimcilik Zirvesi',
        category: 'Seminer',
        date: '2026-12-26',
        time: '14:00',
        location: 'Şehit Prof. Dr. İlhan Varank Yerleşkesi • Konferans Salonu',
        capacity: 120,
        description: 'Sektör liderleri ve mezun girişimcilerle yapay zeka destekli ürün geliştirme ve yatırım süreçleri üzerine söyleşi.',
        attendees: ['u-1', 'u-2', 'u-3', 'u-4'],
        status: 'upcoming'
      },
      {
        id: 'e-2',
        title: 'Uygulamalı UI/UX & Mobil Tasarım Atölyesi',
        category: 'Atölye',
        date: '2026-12-29',
        time: '15:30',
        location: 'Mühendislik Fakültesi • Bilgisayar Lab 3',
        capacity: 40,
        description: 'Figma ile sıfırdan mobil uygulama arayüzü tasarlama ve prototipleme atölyesi. Bilgisayarınızı getirmeniz önerilir.',
        attendees: ['u-2', 'u-4'],
        status: 'upcoming'
      },
      {
        id: 'e-3',
        title: 'Manisa OSB Teknoloji & Ar-Ge Teknik Gezisi',
        category: 'Teknik Gezi',
        date: '2027-01-06',
        time: '09:30',
        location: 'Manisa Organize Sanayi Bölgesi (Servis Muradiye’den)',
        capacity: 35,
        description: 'Akıllı fabrika sistemleri ve Ar-Ge laboratuvarlarını yerinde inceleme fırsatı.',
        attendees: ['u-1', 'u-3'],
        status: 'upcoming'
      },
      {
        id: 'e-4',
        title: 'Güz Dönemi Tanışma ve Piknik Buluşması',
        category: 'Sosyal',
        date: '2026-11-15',
        time: '12:00',
        location: 'Spil Dağı Milli Parkı',
        capacity: 80,
        description: 'Yeni katılan üyelerimizle tanışma, takım oyunları ve dönem hedeflerinin paylaşımı.',
        attendees: ['u-1', 'u-2', 'u-3', 'u-4'],
        status: 'completed'
      }
    ],
    tasks: [
      {
        id: 't-1',
        title: 'Zirve konuşmacı afişlerini hazırla',
        description: 'Instagram hikaye, gönderi ve kampüs panoları için dikey/yatay tasarım seti.',
        team: 'İletişim & Medya',
        assigneeId: 'u-4',
        priority: 'high',
        status: 'in_progress',
        dueDate: '2026-12-24'
      },
      {
        id: 't-2',
        title: 'Konferans salonu ses & projeksiyon kontrolü',
        description: 'SKS birimi ile görüşüp mikrofon ve HDMI bağlantılarının teyidini al.',
        team: 'Organizasyon',
        assigneeId: 'u-3',
        priority: 'high',
        status: 'todo',
        dueDate: '2026-12-25'
      },
      {
        id: 't-3',
        title: 'TÜBİTAK 2209-A proje ekiplerini eşleştir',
        description: 'Başvuran öğrencileri danışman akademisyenlerle gruplandır.',
        team: 'Proje & Ar-Ge',
        assigneeId: 'u-2',
        priority: 'medium',
        status: 'in_progress',
        dueDate: '2026-12-27'
      },
      {
        id: 't-4',
        title: 'Sponsorluk dosyasını güncelle',
        description: '2026-2027 dönemi etkinlik takvimi ve paket bilgilerini PDF olarak yenile.',
        team: 'Sponsorluk & Dış İlişkiler',
        assigneeId: 'u-1',
        priority: 'low',
        status: 'done',
        dueDate: '2026-12-19'
      }
    ],
    notifications: [
      {
        id: 'n-1',
        text: 'Caner Öztürk kulüp üyeliği için onay bekliyor.',
        time: '2 saat önce',
        read: false
      },
      {
        id: 'n-2',
        text: 'Yapay Zeka & Girişimcilik Zirvesi etkinliğine 4 gün kaldı.',
        time: '5 saat önce',
        read: false
      },
      {
        id: 'n-3',
        text: 'Yeni duyuru yayınlandı: Bahar Dönemi Proje Başvuruları.',
        time: 'Dün',
        read: true
      }
    ]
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
