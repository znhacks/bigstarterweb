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
          "1 registered school",
          "Up to 30 teachers",
          "1 school administrator",
          "Teaching journals, attendance & classroom monitoring",
          "Free plan activation code"
        ],
        id: [
          "1 sekolah terdaftar",
          "Hingga 30 guru",
          "1 admin sekolah",
          "Jurnal mengajar, presensi & monitoring kelas",
          "Kode aktivasi paket Gratis"
        ],
        ar: [
          "مدرسة واحدة مسجلة",
          "حتى 30 معلمًا",
          "مسؤول واحد للمدرسة",
          "سجلات التدريس والحضور ومراقبة الفصول",
          "رمز تفعيل الخطة المجانية"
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
          "Unlimited schools",
          "Custom teacher capacity",
          "Unlimited school administrators",
          "Teaching journals, attendance & classroom monitoring",
          "Full journal data export (CSV/Excel)",
          "Custom activation codes & licensing"
        ],
        id: [
          "Sekolah tanpa batas",
          "Kapasitas guru kustom",
          "Admin sekolah tanpa batas",
          "Jurnal mengajar, presensi & monitoring kelas",
          "Ekspor data jurnal lengkap (CSV/Excel)",
          "Kode aktivasi kustom & lisensi khusus"
        ],
        ar: [
          "عدد غير محدود من المدارس",
          "سعة معلمين مخصصة (حتى 9,999)",
          "مسؤولون غير محدودون للمدرسة",
          "سجلات التدريس والحضور ومراقبة الفصول",
          "تصدير كامل لبيانات السجلات (CSV/Excel)",
          "رموز تفعيل وترخيص مخصصة"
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
