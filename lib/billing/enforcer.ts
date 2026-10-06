// lib/billing/enforcer.ts
//
// Enforcer batas seat & usage  -  kini DB-driven via getTenantPlan (decode plans.features).
// FIX BUG sebelumnya: membaca planConfig.maxUsers dari root plan (undefined) sehingga
// selalu fallback ke default (2 seat). Sekarang membaca featureGates.maxUsers.

import { supabaseAdmin } from "@/lib/api/supabase-server";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { screenshotLogRepository } from "@/supabase/repositories/screenshot-logs";
import { getActivePlan } from "@/services/payment/billing/gating";

interface LimitCheckResult {
  allowed: boolean;
  current: number;
  max: number;
  planName: string;
}

export async function checkSeatLimit(tenantId: string): Promise<LimitCheckResult> {
  const plan = await getActivePlan(tenantId);

  const membershipRepo = await membershipRepository(supabaseAdmin);
  const { count, error } = await membershipRepo
    .query()
    .select("*", { count: "exact", head: true })
    .eq("tenant_id", tenantId);

  if (error) throw error;

  const currentSeats = count || 0;
  const maxSeats = plan.featureGates.maxUsers ?? 1;

  const rawName = plan.name;
  const planNameStr =
    typeof rawName === "object" && rawName !== null
      ? (rawName as any).id || (rawName as any).en || plan.id
      : String(rawName || plan.id);

  return {
    allowed: currentSeats < maxSeats,
    current: currentSeats,
    max: maxSeats,
    planName: planNameStr
  };
}

export async function checkUsageLimit(tenantId: string): Promise<LimitCheckResult> {
  const plan = await getActivePlan(tenantId);

  // Hitung penggunaan fitur di bulan kalender berjalan saat ini
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  // Catatan: 'screenshot_logs' adalah tabel pencatatan aktivitas fitur (usage metering).
  const screenshotLogRepo = await screenshotLogRepository(supabaseAdmin);
  const { count, error } = await screenshotLogRepo
    .query()
    .select("*", { count: "exact", head: true })
    .eq("tenant_id", tenantId)
    .gte("created_at", startOfMonth);

  if (error) throw error;

  const currentUsage = count || 0;
  const maxUsage = 100;

  return {
    allowed: currentUsage < maxUsage,
    current: currentUsage,
    max: maxUsage,
    planName: plan.name
  };
}
