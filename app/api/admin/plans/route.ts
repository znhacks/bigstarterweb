import { NextResponse } from "next/server";
import { invalidatePlanCache } from "@/services/payment/billing/gating";
import { profileRepository } from "@/supabase/repositories/profiles";
import { planRepository } from "@/supabase/repositories/plans";

import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { planPriceRepository } from "@/supabase/repositories/plan-pices";

function getErrorStatus(message: string): number {
  if (message === "Unauthorized") return 401;
  if (message.includes("Hanya Superadmin")) return 403;
  return 500;
}

async function validateSuperadmin(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Unauthorized");

  const token = authHeader.replace("Bearer ", "");
  const {
    data: { user },
    error: authError
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !user) throw new Error("Invalid token");

  const { data: profile, error: profileErr } = await (
    await profileRepository(supabaseAdmin)
  )
    .query()
    .select("is_superadmin")
    .eq("id", user.id)
    .maybeSingle();

  if (profileErr || !profile || profile.is_superadmin !== true) {
    throw new Error("Forbidden: Hanya Superadmin yang diizinkan");
  }

  return user;
}

export async function GET(req: Request) {
  try {
    await validateSuperadmin(req);

    const { data: plans, error: plansErr } = await (
      await planRepository(supabaseAdmin)
    )
      .query()
      .select("*")
      .order("created_at", { ascending: true });

    if (plansErr) {
      if (plansErr.code === "PGRST205" || plansErr.message?.includes("schema cache")) {
        throw new Error(
          "Tabel 'public.plans' belum dibuat di Supabase atau schema cache belum diperbarui. Silakan jalankan migrasi database atau eksekusi `NOTIFY pgrst, 'reload schema';` di Supabase SQL Editor."
        );
      }
      throw plansErr;
    }

    const { data: prices, error: pricesErr } = await (
      await planPriceRepository(supabaseAdmin)
    )
      .query()
      .select("*");

    if (pricesErr) throw pricesErr;

    return NextResponse.json({ success: true, plans, prices });
  } catch (error: any) {
    console.error("Admin Plans Fetch Error:", error);
    const status = getErrorStatus(String(error?.message || ""));
    return NextResponse.json(
      { error: status === 403 ? "Forbidden: Hanya Superadmin yang diizinkan" : "Internal Server Error" },
      { status }
    );
  }
}

export async function POST(req: Request) {
  try {
    await validateSuperadmin(req);
    const body = await req.json();

    const {
      id,
      name,
      description,
      isActive,
      displayFeatures,
      features,
      prices,
      isEnterprise,
      isRecommended,
      trialDays,
      sortOrder,
      sort_order,
      weight,
      resolveConflict
    } = body;

    if (!id || !name || !description) {
      return NextResponse.json(
        { error: "ID, Nama, dan Deskripsi paket wajib diisi" },
        { status: 400 }
      );
    }

    const normalizedId = id.toLowerCase().trim();

    const resolvedSortOrder =
      sort_order !== undefined
        ? sort_order
        : sortOrder !== undefined
          ? sortOrder
          : weight !== undefined
            ? weight
            : 0;

    const planRepo = await planRepository(supabaseAdmin);

    // Diubah agar menggunakan pola Repository
    if (resolveConflict === true && resolvedSortOrder > 0) {
      const { data: conflictingPlans, error: getConflictingErr } = await planRepo
        .query()
        .select("id, sort_order, weight")
        .gte("sort_order", resolvedSortOrder)
        .neq("id", normalizedId);

      if (getConflictingErr) throw getConflictingErr;

      if (conflictingPlans && conflictingPlans.length > 0) {
        const sortedConflicting = conflictingPlans.sort(
          (a, b) => (b.sort_order ?? b.weight ?? 0) - (a.sort_order ?? a.weight ?? 0)
        );

        for (const plan of sortedConflicting) {
          const currentOrder = plan.sort_order ?? plan.weight ?? resolvedSortOrder;
          const nextOrder = currentOrder + 1;

          await planRepo
            .query()
            .update({
              sort_order: nextOrder,
              weight: nextOrder
            })
            .eq("id", plan.id);
        }
      }
    }

    const { error: planErr } = await planRepo.query().upsert({
      id: normalizedId,
      name,
      description,
      is_active: isActive !== undefined ? isActive : true,
      is_enterprise: isEnterprise ?? false,
      is_recommended: isRecommended ?? false,
      trial_days: trialDays ?? 0,
      sort_order: resolvedSortOrder,
      weight: resolvedSortOrder,
      display_features: displayFeatures || [],
      features: features || [],
      updated_at: new Date().toISOString()
    });

    if (planErr) throw planErr;

    invalidatePlanCache(normalizedId);

    const planPriceRepo = await planPriceRepository(supabaseAdmin);
    if (prices?.monthly) {
      const { error: mPriceErr } = await planPriceRepo.query().upsert(
        {
          plan_id: normalizedId,
          interval: "monthly",
          amount: prices.monthly.amount,
          currency: prices.monthly.currency || "IDR",
          product_id: prices.monthly.productId || null
        },
        { onConflict: "plan_id,interval" }
      );

      if (mPriceErr) throw mPriceErr;
    }

    if (prices?.yearly) {
      const { error: yPriceErr } = await planPriceRepo.query().upsert(
        {
          plan_id: normalizedId,
          interval: "yearly",
          amount: prices.yearly.amount,
          currency: prices.yearly.currency || "IDR",
          product_id: prices.yearly.productId || null
        },
        { onConflict: "plan_id,interval" }
      );

      if (yPriceErr) throw yPriceErr;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Plans Save Error:", error);
    const status = getErrorStatus(String(error?.message || ""));
    return NextResponse.json(
      { error: status === 403 ? "Forbidden: Hanya Superadmin yang diizinkan" : "Internal Server Error" },
      { status }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    await validateSuperadmin(req);
    const { searchParams } = new URL(req.url);
    const planId = searchParams.get("id");
    const action = searchParams.get("action");

    if (!planId) {
      return NextResponse.json({ error: "ID paket wajib dikirimkan" }, { status: 400 });
    }

    const { count, error: countErr } = await (
      await subscriptionRepository(supabaseAdmin)
    )
      .query()
      .select("*", { count: "exact", head: true })
      .eq("plan_id", planId)
      .eq("status", "active");

    if (countErr) throw countErr;

    if (count && count > 0) {
      return NextResponse.json(
        { error: `Gagal menghapus. Paket ini sedang digunakan oleh ${count} pelanggan aktif.` },
        { status: 400 }
      );
    }

    const planRepo = await planRepository(supabaseAdmin);

    if (action === "delete") {
      const { error: deleteErr } = await planRepo.query().delete().eq("id", planId);

      if (deleteErr) throw deleteErr;
    } else {
      const { error: deactivateErr } = await planRepo
        .query()
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("id", planId);

      if (deactivateErr) throw deactivateErr;
    }

    invalidatePlanCache(planId);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Plans Delete Error:", error);
    const status = getErrorStatus(String(error?.message || ""));
    return NextResponse.json(
      { error: status === 403 ? "Forbidden: Hanya Superadmin yang diizinkan" : "Internal Server Error" },
      { status }
    );
  }
}
