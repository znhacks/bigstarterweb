// lib/jobs/handlers/billing-reminders.ts
//
// Job berkala untuk memeriksa masa aktif paket prabayar (Opsi A: Model Prabayar Manual):
// 1. Memeriksa langganan yang akan kedaluwarsa dalam <= 7 hari lalu mengirim notifikasi pengingat perpanjangan.
// 2. Memeriksa langganan yang sudah melewati tanggal berakhir (ends_at), mengupdate status ke 'expired',
//    dan menurunkan lisensi sekolah ke paket gratis sesuai batas kuota.

import { defineJob } from "@/lib/jobs/registry";
import { supabaseAdmin } from "@/lib/api/supabase-server";

export const CHECK_BILLING_EXPIRATIONS = "billing-check-expirations";

defineJob(CHECK_BILLING_EXPIRATIONS, async (_payload, ctx) => {
  const now = new Date();

  // 1. Ambil langganan yang aktif dan memiliki tanggal berakhir
  const { data: subs, error } = await supabaseAdmin
    .from("subscriptions")
    .select("id, tenant_id, plan_id, interval, status, ends_at, tenants(name, slug, school_code)")
    .eq("status", "active")
    .not("ends_at", "is", null);

  if (error) {
    throw new Error(`Failed to fetch subscriptions: ${error.message}`);
  }

  let processedCount = 0;
  let expiredCount = 0;
  let reminderCount = 0;

  for (const sub of subs || []) {
    if (!sub.ends_at) continue;
    const endsAt = new Date(sub.ends_at);
    const diffMs = endsAt.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const tenant = (sub as any).tenants;
    const tenantSlug = tenant?.slug || "";
    const tenantName = tenant?.name || "Organisasi";

    // Cari user pengelola (memberships)
    const { data: members } = await supabaseAdmin
      .from("memberships")
      .select("user_id")
      .eq("tenant_id", sub.tenant_id);

    const userIds = members?.map((m) => m.user_id) || [];

    // KASUS 1: Masa aktif sudah habis (Expired)
    if (diffMs <= 0) {
      await supabaseAdmin
        .from("subscriptions")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", sub.id);

      // Downgrade kuota sekolah yang terdaftar jika ada
      if (tenant?.school_code) {
        const codes = tenant.school_code
          .split(",")
          .map((c: string) => c.trim())
          .filter(Boolean);
        if (codes.length > 0) {
          await supabaseAdmin
            .from("schools")
            .update({ subscription_plan: "free", max_teachers: 30 })
            .in("code", codes)
            .neq("subscription_plan", "free");
        }
      }

      // Kirim in-app notification ke member pengelola
      const dateStr = now.toISOString().split("T")[0];
      const sourceRef = `expired-notice-${sub.id}-${dateStr}`;

      for (const uid of userIds) {
        const { data: existing } = await supabaseAdmin
          .from("notifications")
          .select("id")
          .eq("user_id", uid)
          .eq("source_ref", sourceRef)
          .maybeSingle();

        if (!existing) {
          await supabaseAdmin.from("notifications").insert({
            user_id: uid,
            tenant_id: sub.tenant_id,
            category: "billing",
            title: `Masa Aktif Paket ${tenantName} Telah Berakhir`,
            body: `Paket prabayar untuk ${tenantName} telah kedaluwarsa. Silakan perpanjang paket untuk mengembalikan kuota guru dan fitur premium.`,
            link: tenantSlug ? `/${tenantSlug}/pricing` : "/dashboard",
            source: "system",
            source_ref: sourceRef
          });
        }
      }

      expiredCount++;
      processedCount++;
      continue;
    }

    // KASUS 2: Masa aktif mendekati jatuh tempo (H-7 s/d H-1)
    if (daysLeft <= 7 && daysLeft > 0) {
      const dateStr = now.toISOString().split("T")[0];
      const sourceRef = `reminder-${daysLeft}d-${sub.id}-${dateStr}`;

      for (const uid of userIds) {
        const { data: existing } = await supabaseAdmin
          .from("notifications")
          .select("id")
          .eq("user_id", uid)
          .eq("source_ref", sourceRef)
          .maybeSingle();

        if (!existing) {
          const title = `Masa Aktif ${tenantName} Tersisa ${daysLeft} Hari`;
          const body = `Paket untuk ${tenantName} akan berakhir dalam ${daysLeft} hari (${endsAt.toLocaleDateString("id-ID")}). Silakan perpanjang paket Anda agar layanan tetap berjalan tanpa gangguan.`;
          const link = tenantSlug ? `/${tenantSlug}/pricing` : "/dashboard";

          await supabaseAdmin.from("notifications").insert({
            user_id: uid,
            tenant_id: sub.tenant_id,
            category: "billing",
            title,
            body,
            link,
            source: "system",
            source_ref: sourceRef
          });
        }
      }

      reminderCount++;
      processedCount++;
    }

    // Pastikan tagihan perpanjangan (invoice pending) otomatis terbit
    if (daysLeft <= 7) {
      try {
        const { ensureUpcomingInvoiceForTenant } = await import("@/lib/billing/invoice-generator");
        await ensureUpcomingInvoiceForTenant(sub.tenant_id, sub, tenantSlug);
      } catch (invErr) {
        console.warn("[billing-reminders] Gagal memastikan invoice pending:", invErr);
      }
    }
  }

  return { processed: processedCount, expired: expiredCount, remindersSent: reminderCount };
});
