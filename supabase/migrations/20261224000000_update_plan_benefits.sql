-- Perbarui deskripsi dan keunggulan (display_features) tiap paket
-- agar konsisten antara web panel dan aplikasi Jurnal Mengajar.

UPDATE plans
SET
  description = '{"id": "Paket gratis untuk sekolah kecil yang baru memulai digitalisasi jurnal mengajar.", "en": "Free plan for small schools starting their digital teaching journal journey."}'::jsonb,
  display_features = '{
    "id": [
      "1 sekolah terdaftar",
      "Hingga 30 guru",
      "1 admin sekolah",
      "Jurnal mengajar, presensi & monitoring kelas",
      "Kode aktivasi paket Gratis"
    ],
    "en": [
      "1 registered school",
      "Up to 30 teachers",
      "1 school administrator",
      "Teaching journals, attendance & classroom monitoring",
      "Free plan activation code"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'free';

UPDATE plans
SET
  description = '{"id": "Paket terbaik untuk sekolah menengah dengan dukungan multi-sekolah dan ekspor data jurnal.", "en": "Best value for growing schools with multi-school support and journal data export."}'::jsonb,
  display_features = '{
    "id": [
      "Hingga 2 sekolah",
      "Hingga 50 guru",
      "2 admin sekolah",
      "Jurnal mengajar, presensi & monitoring kelas",
      "Ekspor data jurnal (CSV/Excel)",
      "Kode aktivasi Gratis & Pro"
    ],
    "en": [
      "Up to 2 schools",
      "Up to 50 teachers",
      "2 school administrators",
      "Teaching journals, attendance & classroom monitoring",
      "Journal data export (CSV/Excel)",
      "Free & Pro activation codes"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'pro';

UPDATE plans
SET
  description = '{"id": "Solusi lengkap untuk grup sekolah dengan kapasitas guru besar dan kontrol multi-sekolah.", "en": "Complete solution for school groups with high teacher capacity and multi-school control."}'::jsonb,
  display_features = '{
    "id": [
      "Hingga 10 sekolah",
      "Hingga 150 guru",
      "10 admin sekolah",
      "Jurnal mengajar, presensi & monitoring kelas",
      "Ekspor data jurnal (CSV/Excel)",
      "Kode aktivasi tanpa batas"
    ],
    "en": [
      "Up to 10 schools",
      "Up to 150 teachers",
      "10 school administrators",
      "Teaching journals, attendance & classroom monitoring",
      "Journal data export (CSV/Excel)",
      "Unlimited activation codes"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'ultra';

UPDATE plans
SET
  description = '{"id": "Solusi khusus untuk jaringan sekolah besar dengan kapasitas dan lisensi yang dapat disesuaikan.", "en": "Custom solution for large school networks with flexible capacity and licensing."}'::jsonb,
  display_features = '{
    "id": [
      "Sekolah tanpa batas",
      "Kapasitas guru kustom",
      "Admin sekolah tanpa batas",
      "Jurnal mengajar, presensi & monitoring kelas",
      "Ekspor data jurnal lengkap (CSV/Excel)",
      "Kode aktivasi kustom & lisensi khusus"
    ],
    "en": [
      "Unlimited schools",
      "Custom teacher capacity",
      "Unlimited school administrators",
      "Teaching journals, attendance & classroom monitoring",
      "Full journal data export (CSV/Excel)",
      "Custom activation codes & licensing"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'enterprise';
