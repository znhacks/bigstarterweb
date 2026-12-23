import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { paymentOrderRepository } from "@/supabase/repositories/payment-orders";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { planRepository } from "@/supabase/repositories/plans";
import { resolveBillingOwner, ownerFilter } from "@/lib/billing/owner";
import { canManageBilling } from "@/lib/billing/tenant-auth";
import { extractBearerToken } from "@/lib/security/secret";

function computeEndsAt(interval?: string, provided?: string): string {
  if (provided) return provided;
  const now = new Date();
  if (interval === "yearly") now.setFullYear(now.getFullYear() + 1);
  else now.setMonth(now.getMonth() + 1);
  return now.toISOString();
}

async function redeemCouponIfPresent(
  couponCode: string | undefined,
  tenantId: string
): Promise<void> {
  if (!couponCode) return;
  try {
    await supabaseAdmin.rpc("redeem_coupon", {
      p_code: couponCode.trim().toUpperCase(),
      p_tenant_id: tenantId
    });
  } catch (err) {
    console.error("[sync-pending] Gagal redeem kupon:", err);
  }
}

export async function POST(req: Request) {
  try {
    const token = extractBearerToken(req.headers.get("Authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      data: { user },
      error: authError
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await req.json();
    const { tenantId } = body;
    if (!tenantId) {
      return NextResponse.json({ error: "tenantId wajib disertakan" }, { status: 400 });
    }

    const allowed = await canManageBilling(supabaseAdmin, user.id, tenantId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden: tidak memiliki izin billing" }, { status: 403 });
    }

    const orderRepo = await paymentOrderRepository(supabaseAdmin);
    const { data: pendingOrders } = await orderRepo
      .query()
      .select("*")
      .eq("tenant_id", tenantId)
      .in("status", ["pending", "expired"])
      .order("created_at", { ascending: false })
      .limit(10);

    if (!pendingOrders || pendingOrders.length === 0) {
      return NextResponse.json({ success: true, updatedCount: 0 });
    }

    const subscriptionRepo = await subscriptionRepository(supabaseAdmin);
    let updatedCount = 0;

    for (const order of pendingOrders) {
      if (!order.provider_order_id) continue;

      let isPaid = false;
      let finalGrossAmount = order.amount || 0;
      let providerCurrency = String(order.charge_currency || "IDR").toUpperCase();

      // 1. Cek status ke Midtrans jika provider = midtrans
      if (order.provider === "midtrans") {
        const serverKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
        const isProduction = (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true";
        const auth = Buffer.from(`${serverKey}:`).toString("base64");
        const apiBase = isProduction
          ? "https://api.midtrans.com/v2"
          : "https://api.sandbox.midtrans.com/v2";

        try {
          const res = await fetch(`${apiBase}/${order.provider_order_id}/status`, {
            headers: {
              Authorization: `Basic ${auth}`,
              Accept: "application/json"
            }
          });

          if (res.ok) {
            const data = await res.json();
            const txStatus = data.transaction_status;
            const fraudStatus = data.fraud_status;

            if (
              txStatus === "settlement" ||
              (txStatus === "capture" && fraudStatus === "accept")
            ) {
              isPaid = true;
              if (data.gross_amount) finalGrossAmount = parseFloat(data.gross_amount);
              if (data.currency) providerCurrency = String(data.currency).toUpperCase();
            }
          }
        } catch (mErr) {
          console.error(`[sync-pending] Gagal cek Midtrans order ${order.provider_order_id}:`, mErr);
        }
      }

      // 2. Cek status ke Xendit jika provider = xendit
      if (order.provider === "xendit") {
        const apiKey = (process.env.XENDIT_API_KEY || "").trim();
        const auth = Buffer.from(`${apiKey}:`).toString("base64");

        try {
          const res = await fetch(`https://api.xendit.co/v2/invoices/${order.provider_order_id}`, {
            headers: {
              Authorization: `Basic ${auth}`,
              Accept: "application/json"
            }
          });

          if (res.ok) {
            const data = await res.json();
            if (data.status === "PAID" || data.status === "SETTLED") {
              isPaid = true;
              if (data.amount) finalGrossAmount = data.amount;
              if (data.currency) providerCurrency = String(data.currency).toUpperCase();
            }
          }
        } catch (xErr) {
          console.error(`[sync-pending] Gagal cek Xendit order ${order.provider_order_id}:`, xErr);
        }
      }

      // 3. Bila terkonfirmasi bayar, verifikasi nominal & mata uang lalu mutasikan database
      if (isPaid) {
        const expectedAmount = Number(order.amount || 0);
        const expectedCurrency = String(order.charge_currency || "IDR").toUpperCase();
        const paidAmount = Number(finalGrossAmount);
        if (
          !Number.isFinite(paidAmount) ||
          providerCurrency !== expectedCurrency ||
          Math.abs(paidAmount - expectedAmount) > 0.01
        ) {
          console.warn(
            `[sync-pending] Nominal/mata uang tidak cocok untuk order ${order.id}; transaksi diabaikan.`
          );
          continue;
        }

        await orderRepo.markStatus(order.id, "paid", {
          paid_at: new Date().toISOString()
        });

        const billOwner = resolveBillingOwner({ tenantId, userId: order.user_id });
        const billCol = billOwner ? ownerFilter(billOwner).column : "tenant_id";
        const billId = billOwner ? ownerFilter(billOwner).value : tenantId;

        const { data: existingSub } = await subscriptionRepo
          .query()
          .select("id")
          .eq(billCol, billId)
          .maybeSingle();

        const subPayload: Record<string, any> = {
          [billCol]: billId,
          plan_id: order.plan_id,
          status: "active",
          starts_at: new Date().toISOString(),
          ends_at: computeEndsAt(order.interval),
          updated_at: new Date().toISOString()
        };

        if (existingSub) {
          const { error: subErr } = await subscriptionRepo.query().update(subPayload).eq("id", existingSub.id);
          if (subErr) console.error("[sync-pending] Update subscription failed:", subErr);
        } else {
          const { error: subErr } = await subscriptionRepo.query().insert(subPayload);
          if (subErr) console.error("[sync-pending] Insert subscription failed:", subErr);
        }

        const feeAmount = 4000;
        let netAmount = finalGrossAmount;
        let taxAmount = 0;

        if (order.plan_amount) {
          netAmount = Number(order.plan_amount);
          taxAmount = Math.max(0, parseFloat((finalGrossAmount - netAmount - feeAmount).toFixed(2)));
        } else {
          taxAmount = Math.round(finalGrossAmount * 0.11);
          netAmount = Math.max(0, finalGrossAmount - taxAmount - feeAmount);
        }

        let planName = order.plan_id || "Pro";
        try {
          const { data: planRow } = await (await planRepository(supabaseAdmin))
            .query()
            .select("name")
            .eq("id", order.plan_id)
            .maybeSingle();
          if (planRow?.name) {
            planName = typeof planRow.name === "string" ? planRow.name : (planRow.name as any).id || (planRow.name as any).en || order.plan_id;
          }
        } catch {}

        const { data: existingTx } = await supabaseAdmin
          .from("transactions")
          .select("id")
          .eq("order_id", order.provider_order_id)
          .maybeSingle();

        const txPayload = {
          tenant_id: tenantId,
          order_id: order.provider_order_id,
          provider: order.provider,
          plan_id: order.plan_id,
          plan_name: planName,
          amount: finalGrossAmount,
          amount_in_idr: finalGrossAmount,
          tax_amount: taxAmount,
          fee_amount: feeAmount,
          net_amount: netAmount,
          currency: order.charge_currency || "IDR",
          status: "paid"
        };

        if (existingTx) {
          const { error: txErr } = await supabaseAdmin
            .from("transactions")
            .update(txPayload)
            .eq("id", existingTx.id);
          if (txErr) console.error("[sync-pending] Update transaction failed:", txErr);
        } else {
          const { error: txErr } = await supabaseAdmin
            .from("transactions")
            .insert({
              ...txPayload,
              created_at: new Date().toISOString()
            });
          if (txErr) console.error("[sync-pending] Insert transaction failed:", txErr);
        }

        if (order.coupon_code) {
          await redeemCouponIfPresent(order.coupon_code, tenantId);
        }

        updatedCount++;
      }
    }

    return NextResponse.json({ success: true, updatedCount });
  } catch (error: any) {
    console.error("[sync-pending] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
