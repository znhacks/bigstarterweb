-- Sinkronkan deskripsi dan keunggulan (display_features) tiap paket.
-- Hanya fitur/limit yang benar-benar ada di kode yang dicantumkan.
-- Kuota kode aktivasi dikelola di dashboard web; ekspor aplikasi tersedia untuk semua paket.

UPDATE plans
SET
  description = '{
    "id": "Paket gratis untuk sekolah kecil yang baru memulai digitalisasi jurnal mengajar.",
    "en": "Free plan for small schools starting their digital teaching journal journey.",
    "ar": "خطة مجانية للمدارس الصغيرة التي تبدأ رحلة السجلات التعليمية الرقمية."
  }'::jsonb,
  display_features = '{
    "id": [
      "Hingga 30 guru",
      "Dashboard web: 1 kode aktivasi sekolah (paket Gratis)",
      "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen"
    ],
    "en": [
      "Up to 30 teachers",
      "Web dashboard: 1 school activation code (Free plan)",
      "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR"
    ],
    "ar": [
      "حتى 30 معلمًا",
      "لوحة تحكم الويب: رمز تفعيل واحد للمدرسة (الخطة المجانية)",
      "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'free';

UPDATE plans
SET
  description = '{
    "id": "Paket terbaik untuk sekolah menengah dengan dukungan multi-sekolah dan ekspor data jurnal.",
    "en": "Best value for growing schools with multi-school support and journal data export.",
    "ar": "الخيار الأفضل للمدارس المتوسطة مع دعم متعدد المدارس وتصدير بيانات السجلات."
  }'::jsonb,
  display_features = '{
    "id": [
      "Hingga 50 guru",
      "Dashboard web: hingga 2 kode aktivasi sekolah (Gratis & Pro)",
      "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "Dashboard web: ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Up to 50 teachers",
      "Web dashboard: up to 2 school activation codes (Free & Pro)",
      "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "Web dashboard: export journal data as CSV/Excel"
    ],
    "ar": [
      "حتى 50 معلمًا",
      "لوحة تحكم الويب: حتى رمزان لتفعيل المدرسة (المجانية وPro)",
      "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "لوحة تحكم الويب: تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'pro';

UPDATE plans
SET
  description = '{
    "id": "Solusi lengkap untuk grup sekolah dengan kapasitas guru besar dan kontrol multi-sekolah.",
    "en": "Complete solution for school groups with high teacher capacity and multi-school control.",
    "ar": "حل متكامل لمجموعات المدارس بقدرة معلمين كبيرة وتحكم متعدد المدارس."
  }'::jsonb,
  display_features = '{
    "id": [
      "Hingga 150 guru",
      "Dashboard web: hingga 10 kode aktivasi sekolah (Gratis, Pro & Ultra)",
      "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "Dashboard web: ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Up to 150 teachers",
      "Web dashboard: up to 10 school activation codes (Free, Pro & Ultra)",
      "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "Web dashboard: export journal data as CSV/Excel"
    ],
    "ar": [
      "حتى 150 معلمًا",
      "لوحة تحكم الويب: حتى 10 رموز تفعيل للمدرسة (المجانية وPro وUltra)",
      "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "لوحة تحكم الويب: تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'ultra';

UPDATE plans
SET
  description = '{
    "id": "Solusi khusus untuk jaringan sekolah besar dengan kapasitas dan lisensi yang dapat disesuaikan.",
    "en": "Custom solution for large school networks with flexible capacity and licensing.",
    "ar": "حل مخصص لشبكات المدارس الكبيرة مع سعة وترخيص مرنين."
  }'::jsonb,
  display_features = '{
    "id": [
      "Kapasitas guru kustom (default 999 guru)",
      "Dashboard web: kode aktivasi tanpa batas (Gratis, Pro, Ultra & Enterprise) & lisensi khusus",
      "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "Dashboard web: ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Custom teacher capacity (default 999 teachers)",
      "Web dashboard: unlimited activation codes (Free, Pro, Ultra & Enterprise) & custom licensing",
      "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "Web dashboard: export journal data as CSV/Excel"
    ],
    "ar": [
      "سعة معلمين مخصصة (الافتراضي 999 معلمًا)",
      "لوحة تحكم الويب: رموز تفعيل غير محدودة (المجانية وPro وUltra وEnterprise) وترخيص مخصص",
      "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "لوحة تحكم الويب: تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'enterprise';
