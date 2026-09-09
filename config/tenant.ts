export const tenantConfig = {
  organizations: {
    enabled: true,
    requireOrganization: true,
    hideOrganization: false,
    enableUsersToCreateOrganizations: true,
    /** Batas maksimum anggota untuk paket Free (0 = tidak ada batas) */
    freeMemberLimit: 1
  },

  features: {
    enableAddress: true,
    enableTaxId: false,
    enableBusinessContact: true,
    enableRegionalSettings: false
  },

  defaults: {
    locale: "id",
    timezone: "UTC",
    currency: "IDR"
  },
  supported: {
    locales: [
      { code: "id", label: "Bahasa Indonesia" }
    ],

    currencies: [
      { code: "USD", symbol: "$" },
      { code: "IDR", symbol: "Rp" },
      { code: "SGD", symbol: "S$" }
    ]
  },

  labels: {
    singular: "Organization",
    plural: "Organizations"
  }
};
export type TenantConfig = typeof tenantConfig;
