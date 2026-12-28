export const VIRTUAL_PLANS_CONFIG = {
  free: {
    enabled: true,
    plan: {
      id: "free",
      name: { en: "Free", id: "Gratis", ar: "مجاني" },
      description: {
        en: "Free plan for small schools starting their digital teaching journal journey.",
        id: "Paket gratis untuk sekolah kecil yang baru memulai digitalisasi jurnal mengajar.",
        ar: "خطة مجانية للمدارس الصغيرة التي تبدأ رحلة السجلات التعليمية الرقمية."
      },
      displayFeatures: {
        en: [
          "Up to 30 teachers",
          "Web dashboard: 1 school activation code (Free plan)",
          "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
          "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
          "Export PDF & Excel from the app + document validation QR"
        ],
        id: [
          "Hingga 30 guru",
          "Dashboard web: 1 kode aktivasi sekolah (paket Gratis)",
          "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
          "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
          "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen"
        ],
        ar: [
          "حتى 30 معلمًا",
          "لوحة تحكم الويب: رمز تفعيل واحد للمدرسة (الخطة المجانية)",
          "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
          "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
          "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند"
        ]
      }
    }
  },
  enterprise: {
    enabled: true,
    plan: {
      id: "enterprise",
      name: { en: "Enterprise", id: "Enterprise", ar: "Enterprise" },
      description: {
        en: "Custom solution for large school networks with flexible capacity and licensing.",
        id: "Solusi khusus untuk jaringan sekolah besar dengan kapasitas dan lisensi yang dapat disesuaikan.",
        ar: "حل مخصص لشبكات المدارس الكبيرة مع سعة وترخيص مرنين."
      },
      displayFeatures: {
        en: [
          "Custom teacher capacity (default 999 teachers)",
          "Web dashboard: unlimited activation codes (Free, Pro, Ultra & Enterprise) & custom licensing",
          "App (mobile & web): teaching journals, attendance, schedules, teacher/student/class data & offline mode",
          "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
          "Export PDF & Excel from the app + document validation QR",
          "Web dashboard: export journal data as CSV/Excel"
        ],
        id: [
          "Kapasitas guru kustom (default 999 guru)",
          "Dashboard web: kode aktivasi tanpa batas (Gratis, Pro, Ultra & Enterprise) & lisensi khusus",
          "Aplikasi (mobile & web): jurnal mengajar, presensi, jadwal, data guru/siswa/kelas & mode offline",
          "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
          "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
          "Dashboard web: ekspor data jurnal CSV/Excel"
        ],
        ar: [
          "سعة معلمين مخصصة (الافتراضي 999 معلمًا)",
          "لوحة تحكم الويب: رموز تفعيل غير محدودة (المجانية وPro وUltra وEnterprise) وترخيص مخصص",
          "التطبيق (الجوال والويب): سجلات التدريس والحضور والجداول وبيانات المعلمين/الطلاب/الفصول ووضع عدم الاتصال",
          "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
          "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
          "لوحة تحكم الويب: تصدير بيانات السجلات CSV/Excel"
        ]
      }
    }
  }
};

type VirtualPlanDef = (typeof VIRTUAL_PLANS_CONFIG)[keyof typeof VIRTUAL_PLANS_CONFIG]["plan"];

export function buildVirtualPlan(def: VirtualPlanDef, isEnterprise: boolean) {
  return {
    id: def.id,
    name: def.name,
    description: def.description,
    displayFeatures: def.displayFeatures,
    features: def.displayFeatures,
    featureGates: null,
    isEnterprise,
    isRecommended: false,
    trialDays: 0,
    prices: {
      monthly: { amount: 0, currency: "IDR", convertedAmount: 0, productId: null, providers: {} },
      yearly: { amount: 0, currency: "IDR", convertedAmount: 0, productId: null, providers: {} }
    }
  };
}

export function getActiveVirtualPlans() {
  const plans: ReturnType<typeof buildVirtualPlan>[] = [];
  if (VIRTUAL_PLANS_CONFIG.free.enabled) {
    plans.push(buildVirtualPlan(VIRTUAL_PLANS_CONFIG.free.plan, false));
  }
  if (VIRTUAL_PLANS_CONFIG.enterprise.enabled) {
    plans.push(buildVirtualPlan(VIRTUAL_PLANS_CONFIG.enterprise.plan, true));
  }
  return plans;
}
