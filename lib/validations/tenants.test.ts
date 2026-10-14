import test from "node:test";
import assert from "node:assert/strict";
import { tenantConfig } from "@/config/tenant";
import { normalizeTenantUpdatePayload, updateTenantSchema } from "./tenants";

test("normalizeTenantUpdatePayload fills missing regional values with defaults", () => {
  const payload = {
    description: "",
    website: "",
    currency: undefined,
    timezone: undefined,
    default_locale: undefined
  };

  const normalized = normalizeTenantUpdatePayload(payload);

  assert.equal(normalized.description, null);
  assert.equal(normalized.website, null);
  if (tenantConfig.features.enableRegionalSettings) {
    assert.equal(normalized.currency, tenantConfig.defaults.currency);
    assert.equal(normalized.timezone, tenantConfig.defaults.timezone);
    assert.equal(normalized.default_locale, tenantConfig.defaults.locale);
  }

  const parsed = updateTenantSchema.safeParse(normalized);
  assert.equal(parsed.success, true);
});

test("partial tenant updates do not require name", () => {
  const parsed = updateTenantSchema.safeParse({
    currency: "USD",
    timezone: "UTC"
  });

  assert.equal(parsed.success, true);
});
