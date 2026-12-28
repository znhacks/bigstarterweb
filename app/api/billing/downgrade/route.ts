import { NextResponse } from "next/server";
import { PaymentFactory } from "@/services/payment/factory";
import { isTenantMember, canManageBilling } from "@/lib/billing/tenant-auth";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { resolveBillingOwner, ownerFilter } from "@/lib/billing/owner";
import { planRepository } from "@/supabase/repositories/plans";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const tenantId = body?.tenantId;
    const targetPlanId = body?.targetPlanId;

    if (typeof tenantId !== "string" || !UUID_PATTERN.test(tenantId)) {
      return NextResponse.json({ error: "tenantId tidak valid" }, { status: 400 });
    }
    if (typeof targetPlanId !== "string" || !targetPlanId.trim() || targetPlanId.length > 100) {
      return NextResponse.json({ error: "Paket target tidak valid" }, { status: 400 });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const isMember = await isTenantMember(supabaseAdmin, user.id, tenantId);
    if (!isMember) {
      return NextResponse.json({ error: "Forbidden: bukan anggota tenant" }, { status: 403 });
    }

    const canBilling = await canManageBilling(supabaseAdmin, user.id, tenantId);
    if (!canBilling) {
      return NextResponse.json(
        { error: "Forbidden: tidak memiliki izin mengelola billing tenant" },
        { status: 403 }
      );
    }

    const planRepo = await planRepository(supabaseAdmin);
    const { data: targetPlan } = await planRepo
      .query()
      .select("id")
      .eq("id", targetPlanId)
      .maybeSingle();
    if (!targetPlan) {
      return NextResponse.json({ error: "Paket target tidak ditemukan" }, { status: 400 });
    }

    const owner = resolveBillingOwner({ tenantId, userId: user.id });
    if (!owner) {
      return NextResponse.json({ error: "Owner tidak teridentifikasi" }, { status: 400 });
    }
    const { column: ownerCol, value: ownerId } = ownerFilter(owner);

    const subscriptionRepo = await subscriptionRepository(supabaseAdmin);
    const { data: activeSub, error: subError } = await subscriptionRepo
      .query()
      .select("id, provider, provider_subscription_id")
      .eq(ownerCol, ownerId)
      .eq("status", "active")
      .single();

    if (subError || !activeSub) {
      return NextResponse.json(
        { error: "Tidak ditemukan langganan aktif untuk tenant ini" },
        { status: 400 }
      );
    }

    if (activeSub.provider && activeSub.provider_subscription_id) {
      const paymentProvider = PaymentFactory.getProvider(activeSub.provider);
      await paymentProvider.cancelSubscription(activeSub.provider_subscription_id);
    }

    const { error: updateError } = await subscriptionRepo
      .query()
      .update({
        pending_plan_id: targetPlanId,
        cancel_at_period_end: true,
        updated_at: new Date().toISOString()
      })
      .eq("id", activeSub.id);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Downgrade API Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat memproses penurunan paket." }, { status: 500 });
  }
}
