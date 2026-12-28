-- Bersihkan teks keunggulan paket:
-- 1. Hapus prefix kategori "Dashboard web:" / "Web dashboard:" / "لوحة تحكم الويب:".
-- 2. Hapus poin "Aplikasi (mobile & web): ..." beserta terjemahannya.
-- Teks keunggulan lainnya dipertahankan.

UPDATE public.plans
SET
  display_features = '{
    "id": [
      "Hingga 30 guru",
      "1 kode aktivasi sekolah (paket Gratis)",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen"
    ],
    "en": [
      "Up to 30 teachers",
      "1 school activation code (Free plan)",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR"
    ],
    "ar": [
      "حتى 30 معلمًا",
      "رمز تفعيل واحد للمدرسة (الخطة المجانية)",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'free';

UPDATE public.plans
SET
  display_features = '{
    "id": [
      "Hingga 50 guru",
      "hingga 2 kode aktivasi sekolah (Gratis & Pro)",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Up to 50 teachers",
      "up to 2 school activation codes (Free & Pro)",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "export journal data as CSV/Excel"
    ],
    "ar": [
      "حتى 50 معلمًا",
      "حتى رمزان لتفعيل المدرسة (المجانية وPro)",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'pro';

UPDATE public.plans
SET
  display_features = '{
    "id": [
      "Hingga 150 guru",
      "hingga 10 kode aktivasi sekolah (Gratis, Pro & Ultra)",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Up to 150 teachers",
      "up to 10 school activation codes (Free, Pro & Ultra)",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "export journal data as CSV/Excel"
    ],
    "ar": [
      "حتى 150 معلمًا",
      "حتى 10 رموز تفعيل للمدرسة (المجانية وPro وUltra)",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'ultra';

UPDATE public.plans
SET
  display_features = '{
    "id": [
      "Kapasitas guru kustom (default 999 guru)",
      "kode aktivasi tanpa batas (Gratis, Pro, Ultra & Enterprise) & lisensi khusus",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "ekspor data jurnal CSV/Excel"
    ],
    "en": [
      "Custom teacher capacity (default 999 teachers)",
      "unlimited activation codes (Free, Pro, Ultra & Enterprise) & custom licensing",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "export journal data as CSV/Excel"
    ],
    "ar": [
      "سعة معلمين مخصصة (الافتراضي 999 معلمًا)",
      "رموز تفعيل غير محدودة (المجانية وPro وUltra وEnterprise) وترخيص مخصص",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "تصدير بيانات السجلات CSV/Excel"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'enterprise';
