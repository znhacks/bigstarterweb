export const PERMISSIONS = {
  organizationRead: "organization.read",
  organizationUpdate: "organization.update",
  organizationDelete: "organization.delete",

  membersRead: "members.read",
  membersInvite: "members.invite",
  membersManage: "members.manage",
  membersRemove: "members.remove",

  billingRead: "billing.read",
  billingManage: "billing.manage",

  dashboardView: "dashboard.view",

  // Monitoring Domain (Jurnal Mengajarku)
  monitoringJournals: "monitoring.journals",
  monitoringActivityLogs: "monitoring.activity_logs",
  monitoringManageUsers: "monitoring.manage_users",
  monitoringActivation: "monitoring.activation",
} as const;

export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: PermissionName[] = Object.values(PERMISSIONS);

export const PERMISSION_DESCRIPTIONS: Record<PermissionName, string> = {
  "organization.read": "View organization details",
  "organization.update": "Update organization settings",
  "organization.delete": "Delete the organization",
  "members.read": "View organization members",
  "members.invite": "Invite new members",
  "members.manage": "Change member roles",
  "members.remove": "Remove members from the organization",
  "billing.read": "View billing and transaction history",
  "billing.manage": "Manage subscription, cancel, resume, downgrade",
  "dashboard.view": "Access the organization dashboard",

  // Monitoring
  "monitoring.journals": "Access and monitor teacher learning journals",
  "monitoring.activity_logs": "View system and user activity audit logs",
  "monitoring.manage_users": "Manage & assign school users in monitoring",
  "monitoring.activation": "Manage journal integration and activation codes",
};

export const PERMISSION_GROUPS: {
  domain: string;
  label: string;
  names: PermissionName[];
}[] = [
    {
      domain: "organization",
      label: "Organization",
      names: [
        PERMISSIONS.organizationRead,
        PERMISSIONS.organizationUpdate,
        PERMISSIONS.organizationDelete
      ]
    },
    {
      domain: "members",
      label: "Members",
      names: [
        PERMISSIONS.membersRead,
        PERMISSIONS.membersInvite,
        PERMISSIONS.membersManage,
        PERMISSIONS.membersRemove
      ]
    },
    {
      domain: "monitoring",
      label: "Monitoring",
      names: [
        PERMISSIONS.monitoringJournals,
        PERMISSIONS.monitoringActivityLogs,
        PERMISSIONS.monitoringManageUsers,
        PERMISSIONS.monitoringActivation
      ]
    },
    {
      domain: "billing",
      label: "Billing",
      names: [PERMISSIONS.billingRead, PERMISSIONS.billingManage]
    },
    {
      domain: "general",
      label: "General",
      names: [PERMISSIONS.dashboardView]
    }
  ];

export const PERMISSION_LABELS: Record<string, { id: string; en: string; ar: string }> = {
  "organization.read": {
    id: "Lihat Profil Sekolah",
    en: "View School Profile",
    ar: "عرض ملف المدرسة"
  },
  "organization.update": {
    id: "Ubah Pengaturan Sekolah",
    en: "Update School Settings",
    ar: "تحديث إعدادات المدرسة"
  },
  "organization.delete": {
    id: "Hapus Sekolah",
    en: "Delete School",
    ar: "حذف المدرسة"
  },

  "members.read": {
    id: "Lihat Daftar Anggota",
    en: "View Members List",
    ar: "عرض قائمة الأعضاء"
  },
  "members.invite": {
    id: "Undang Anggota Baru",
    en: "Invite New Members",
    ar: "دعوة أعضاء جدد"
  },
  "members.manage": {
    id: "Kelola & Ubah Peran Anggota",
    en: "Manage Member Roles",
    ar: "إدارة وتغيير أدوار الأعضاء"
  },
  "members.remove": {
    id: "Hapus/Keluarkan Anggota",
    en: "Remove Members",
    ar: "إزالة الأعضاء من المؤسسة"
  },

  "billing.read": {
    id: "Lihat Penagihan & Transaksi",
    en: "View Billing & Transactions",
    ar: "عرض الفواتير والمعاملات"
  },
  "billing.manage": {
    id: "Kelola Paket & Langganan",
    en: "Manage Subscription & Billing",
    ar: "إدارة الاشتراكات والخطط"
  },

  "dashboard.view": {
    id: "Akses Dashboard Sekolah",
    en: "Access School Dashboard",
    ar: "الوصول إلى لوحة التحكم"
  },

  // Monitoring Labels
  "monitoring.journals": {
    id: "Monitoring Jurnal Mengajar",
    en: "Monitor Learning Journals",
    ar: "مراقبة سجلات التدريس"
  },
  "monitoring.activity_logs": {
    id: "Monitoring Log Aktivitas",
    en: "Monitor Activity Logs",
    ar: "مراقبة سجلات النشاط"
  },
  "monitoring.manage_users": {
    id: "Kelola Guru & Pengguna",
    en: "Manage Teachers & Users",
    ar: "إدارة المعلمين والمستخدمين"
  },
  "monitoring.activation": {
    id: "Kelola Aktivasi & Integrasi",
    en: "Manage Activation & Integration",
    ar: "إدارة التفعيل والتكامل"
  }
};

export const GROUP_LABELS: Record<string, { id: string; en: string; ar: string }> = {
  organization: { id: "Sekolah & Profil", en: "School & Profile", ar: "المدرسة والملف" },
  members: { id: "Admin & Anggota", en: "Admins & Members", ar: "الأعضاء" },
  monitoring: { id: "Jurnal Mengajarku", en: "Jurnal Mengajarku", ar: "المراقبة والخدمات" },
  billing: { id: "Penagihan & Langganan", en: "Billing & Subscriptions", ar: "الاشتراكات والفلترة" },
  general: { id: "Umum", en: "General", ar: "عام" }
};

export function formatPermissionLabel(name: string, locale = "id"): string {
  const item = PERMISSION_LABELS[name];
  if (item) {
    if (locale === "ar") return item.ar;
    if (locale === "en") return item.en;
    return item.id;
  }
  return name
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export function formatGroupLabel(domain: string, defaultLabel: string, locale = "id"): string {
  const item = GROUP_LABELS[domain];
  if (item) {
    if (locale === "ar") return item.ar;
    if (locale === "en") return item.en;
    return item.id;
  }
  return defaultLabel;
}
