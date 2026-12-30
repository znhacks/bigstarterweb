-- Paket gratis menjadi "Gratis Terbatas".
-- Untuk akses full unlimited, sekolah diarahkan menghubungi WhatsApp 08123406725
-- dengan teks: "Saya tertarik pakai Jurnal Mengajar di sekolah saya".

UPDATE public.plans
SET
  name = '{
    "id": "Gratis Terbatas",
    "en": "Free (Limited)",
    "ar": "مجاني (محدود)"
  }'::jsonb,
  description = '{
    "id": "Paket gratis dengan fitur terbatas. Untuk akses full unlimited, hubungi WhatsApp 08123406725 dengan teks: Saya tertarik pakai Jurnal Mengajar di sekolah saya.",
    "en": "Free plan with limited features. For full unlimited access, contact WhatsApp 08123406725 with the message: Saya tertarik pakai Jurnal Mengajar di sekolah saya.",
    "ar": "خطة مجانية بميزات محدودة. للوصول الكامل غير المحدود، تواصل عبر واتساب 08123406725 برسالة: Saya tertarik pakai Jurnal Mengajar di sekolah saya."
  }'::jsonb,
  display_features = '{
    "id": [
      "Hingga 30 guru",
      "1 kode aktivasi sekolah (paket Gratis Terbatas)",
      "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
      "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
      "Full unlimited: hubungi WhatsApp 08123406725"
    ],
    "en": [
      "Up to 30 teachers",
      "1 school activation code (Free Limited plan)",
      "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
      "Export PDF & Excel from the app + document validation QR",
      "Full unlimited: contact WhatsApp 08123406725"
    ],
    "ar": [
      "حتى 30 معلمًا",
      "رمز تفعيل واحد للمدرسة (الخطة المجانية المحدودة)",
      "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
      "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
      "وصول كامل غير محدود: تواصل عبر واتساب 08123406725"
    ]
  }'::jsonb,
  updated_at = NOW()
WHERE id = 'free';
