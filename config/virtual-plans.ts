export const VIRTUAL_PLANS_CONFIG = {
  free: {
    enabled: true,
    plan: {
      id: "free",
      name: { en: "Free (Limited)", id: "Gratis Terbatas", ar: "مجاني (محدود)" },
      description: {
        en: "Free plan with limited features. For full unlimited access, contact WhatsApp 08123406725.",
        id: "Paket gratis dengan fitur terbatas. Untuk akses full unlimited, hubungi WhatsApp 08123406725.",
        ar: "خطة مجانية بميزات محدودة. للوصول الكامل غير المحدود، تواصل عبر واتساب 08123406725."
      },
      displayFeatures: {
        en: [
          "Up to 30 teachers",
          "1 school activation code (Free plan)",
          "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
          "Export PDF & Excel from the app + document validation QR",
          "Full unlimited: contact WhatsApp 08123406725"
        ],
        id: [
          "Hingga 30 guru",
          "1 kode aktivasi sekolah (paket Gratis Terbatas)",
          "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
          "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
          "Full unlimited: hubungi WhatsApp 08123406725"
        ],
        ar: [
          "حتى 30 معلمًا",
          "رمز تفعيل واحد للمدرسة (الخطة المجانية المحدودة)",
          "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
          "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
          "وصول كامل غير محدود: تواصل عبر واتساب 08123406725"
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
          "unlimited activation codes (Free, Pro, Ultra & Enterprise) & custom licensing",
          "Journal approval, classroom monitoring, teacher statistics, leave, warning letters & holidays",
          "Export PDF & Excel from the app + document validation QR",
          "export journal data as CSV/Excel"
        ],
        id: [
          "Kapasitas guru kustom (default 999 guru)",
          "kode aktivasi tanpa batas (Gratis, Pro, Ultra & Enterprise) & lisensi khusus",
          "Approval jurnal, monitoring kelas, statistik guru, cuti, surat peringatan & hari libur",
          "Ekspor PDF & Excel dari aplikasi + QR validasi dokumen",
          "ekspor data jurnal CSV/Excel"
        ],
        ar: [
          "سعة معلمين مخصصة (الافتراضي 999 معلمًا)",
          "رموز تفعيل غير محدودة (المجانية وPro وUltra وEnterprise) وترخيص مخصص",
          "اعتماد السجلات ومراقبة الفصول وإحصاءات المعلمين والإجازات ورسائل التنبيه والعطلات",
          "تصدير PDF وExcel من التطبيق + رمز QR للتحقق من المستند",
          "تصدير بيانات السجلات CSV/Excel"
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
