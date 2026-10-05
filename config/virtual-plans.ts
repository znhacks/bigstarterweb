export const VIRTUAL_PLANS_CONFIG = {
  free: {
    enabled: true,
    plan: {
      id: "free",
      name: { en: "Free", id: "Gratis", ar: "مجاني" },
      description: {
        en: "Basic plan for small schools",
        id: "Paket dasar untuk sekolah kecil",
        ar: "خطة أساسية للمدارس الصغيرة"
      },
      displayFeatures: {
        en: [
          "Control 1 school",
          "30 Teachers in Jurnal Mengajarku",
          "1 User in organization",
          "Free tier activation code"
        ],
        id: [
          "Kontrol 1 sekolah",
          "30 Guru di Jurnal Mengajarku",
          "1 Pengguna di organisasi",
          "Kode aktivasi tier Gratis"
        ],
        ar: [
          "تحكم في مدرسة واحدة",
          "30 معلمًا في Jurnal Mengajarku",
          "مستخدم واحد في المنظمة",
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
        en: "Custom solutions for large school networks",
        id: "Solusi khusus untuk jaringan sekolah besar",
        ar: "حلول مخصصة لشبكات المدارس الكبيرة"
      },
      displayFeatures: {
        en: [
          "Unlimited schools control",
          "Custom teacher capacity",
          "Unlimited organization users",
          "Custom activation codes & licensing"
        ],
        id: [
          "Kontrol sekolah tanpa batas",
          "Kapasitas guru kustom",
          "Pengguna organisasi tanpa batas",
          "Kode aktivasi kustom & lisensi khusus"
        ],
        ar: [
          "تحكم غير محدود في المدارس",
          "سعة معلمين مخصصة",
          "مستخدمين غير محدودين في المنظمة",
          "رموز تفعيل وترخيص مخصص"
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
