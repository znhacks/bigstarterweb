// lib/billing/invoice-generator.ts
//
// Layanan otomatis untuk memeriksa dan menerbitkan draft tagihan (invoice pending)
// bagi sekolah yang masa aktif langganannya mendekati jatuh tempo (H-7 s/d H-0) atau kedaluwarsa.

import { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/api/supabase-server";

export interface UpcomingInvoiceResult {
  created: boolean;
  invoice: any | null;
  reason?: string;
}

/**
 * Memeriksa dan memastikan tagihan perpanjangan (invoice pending) tersedia
 * untuk sekolah jika masa aktif tersisa <= 7 hari (atau sudah lewat) dan paketnya berbayar.
 */
export async function ensureUpcomingInvoiceForTenant(
  tenantId: string,
  subInput?: any,
  tenantSlug?: string,
  client?: SupabaseClient
): Promise<UpcomingInvoiceResult> {
  const db = client || supabaseAdmin;

  try {
    let sub = subInput;
    if (!sub) {
      const { data: fetchedSub } = await db
        .from("subscriptions")
        .select("id, tenant_id, plan_id, interval, status, ends_at, starts_at")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      sub = fetchedSub;
    }

    if (!sub || !sub.ends_at) {
      return { created: false, invoice: null, reason: "No active subscription with ends_at" };
    }

    const planId = (sub.plan_id || "").toLowerCase().trim();
    // Paket gratis atau trial tanpa paket berbayar tidak dibuatkan tagihan berbayar
    if (!planId || planId === "free") {
      return { created: false, invoice: null, reason: "Plan is free or empty" };
    }

    const now = new Date();
    const endsAt = new Date(sub.ends_at);
    const diffMs = endsAt.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    // Terbitkan tagihan HANYA jika masa aktif tersisa <= 7 hari (H-7 s/d H-0 atau kedaluwarsa)
    if (daysLeft > 7) {
      // Jika masa aktif masih jauh (> 7 hari), batalkan tagihan pending usang yang mungkin masih tersisa
      await db
        .from("transactions")
        .update({ status: "cancelled" })
        .eq("tenant_id", tenantId)
        .eq("status", "pending");

      return { created: false, invoice: null, reason: `More than 7 days left (${daysLeft} days)` };
    }

    // 1. Buat ID invoice unik berdasarkan periode perpanjangan agar idempotent
    const periodStr = endsAt.toISOString().slice(0, 10).replace(/-/g, "");
    const cleanSlug = (tenantSlug || tenantId)
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 8);
    const orderId = `INV-${cleanSlug}-${periodStr}`;

    // 2. Cek apakah sudah ada tagihan pending yang belum dibayar untuk tenant ini
    const { data: existingPending } = await db
      .from("transactions")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPending) {
      if (existingPending.order_id === orderId) {
        return { created: false, invoice: existingPending, reason: "Pending invoice already exists" };
      }
      // Jika ada tagihan pending lama yang beda periode, batalkan tagihan lama tersebut
      await db
        .from("transactions")
        .update({ status: "cancelled" })
        .eq("id", existingPending.id);
    }

    // Cek apakah invoice dengan kode periode ini sudah pernah tercatat (misal sudah pernah paid)
    const { data: existingByOrderId } = await db
      .from("transactions")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

    if (existingByOrderId) {
      return { created: false, invoice: existingByOrderId, reason: "Invoice for this period already exists" };
    }

    // 3. Cari harga paket dari tabel plan_prices
    const interval = sub.interval || "monthly";
    const { data: priceRecord } = await db
      .from("plan_prices")
      .select("amount, currency")
      .eq("plan_id", sub.plan_id)
      .eq("interval", interval)
      .maybeSingle();

    let amount = priceRecord ? parseFloat(priceRecord.amount) : 0;
    if (!amount || amount <= 0) {
      // Fallback estimasi harga umum jika belum diset di master plan_prices
      const isUltra = planId.includes("ultra");
      amount = isUltra ? 300000 : 150000;
    }

    // 4. Cari nama paket dari tabel plans
    const { data: planRecord } = await db
      .from("plans")
      .select("name")
      .eq("id", sub.plan_id)
      .maybeSingle();

    let planDisplayName = "Perpanjangan Paket";
    if (planRecord?.name) {
      const rawName = planRecord.name;
      if (typeof rawName === "string") {
        try {
          const parsed = JSON.parse(rawName);
          planDisplayName = parsed.id || parsed.en || rawName;
        } catch {
          planDisplayName = rawName;
        }
      } else if (typeof rawName === "object") {
        planDisplayName =
          (rawName as any)?.id ||
          (rawName as any)?.en ||
          Object.values(rawName)[0] ||
          "Perpanjangan Paket";
      }
    } else if (sub.plan_id) {
      planDisplayName = `Paket ${String(sub.plan_id).toUpperCase()}`;
    }

    // 5. Simpan draft tagihan (invoice pending) ke tabel transactions
    const invoicePayload = {
      tenant_id: tenantId,
      amount: amount,
      currency: "IDR",
      plan_name: planDisplayName,
      order_id: orderId,
      status: "pending",
      amount_in_idr: amount,
      net_amount: amount,
      tax_amount: 0,
      fee_amount: 0,
      provider: "midtrans",
      created_at: new Date().toISOString()
    };

    const { data: newInvoice, error: insertErr } = await db
      .from("transactions")
      .insert(invoicePayload)
      .select()
      .single();

    if (insertErr) {
      console.error("[ensureUpcomingInvoiceForTenant] Gagal insert invoice tagihan:", insertErr.message);
      return { created: false, invoice: null, reason: insertErr.message };
    }

    console.log(`[Invoice Generator] Sukses membuat tagihan baru: ${orderId} untuk tenant ${tenantId}`);
    return { created: true, invoice: newInvoice };
  } catch (err: any) {
    console.error("[ensureUpcomingInvoiceForTenant] Exception:", err);
    return { created: false, invoice: null, reason: err?.message };
  }
}
