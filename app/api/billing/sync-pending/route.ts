import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { paymentOrderRepository } from "@/supabase/repositories/payment-orders";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { resolveBillingOwner, ownerFilter } from "@/lib/billing/owner";
import { isTenantMember } from "@/lib/billing/tenant-auth";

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

    const body = await req.json();
    const { tenantId } = body;
    if (!tenantId) {
      return NextResponse.json({ error: "tenantId wajib disertakan" }, { status: 400 });
    }

    const isMember = await isTenantMember(supabaseAdmin, user.id, tenantId);
    if (!isMember) {
      return NextResponse.json({ error: "Forbidden: bukan anggota tenant" }, { status: 403 });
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
            }
          }
        } catch (xErr) {
          console.error(`[sync-pending] Gagal cek Xendit order ${order.provider_order_id}:`, xErr);
        }
      }

      // 3. Bila terkonfirmasi bayar, mutasikan database
      if (isPaid) {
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

        const subPayload = {
          [billCol]: billId,
          plan_id: order.plan_id,
          status: "active",
          starts_at: new Date().toISOString(),
          ends_at: computeEndsAt(order.interval),
          interval: order.interval || "monthly",
          updated_at: new Date().toISOString()
        };

        if (existingSub) {
          await subscriptionRepo.query().update(subPayload).eq("id", existingSub.id);
        } else {
          await subscriptionRepo.query().insert(subPayload);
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

        await supabaseAdmin.from("transactions").upsert(
          {
            tenant_id: tenantId,
            order_id: order.provider_order_id,
            provider: order.provider,
            amount: finalGrossAmount,
            tax_amount: taxAmount,
            fee_amount: feeAmount,
            net_amount: netAmount,
            currency: order.charge_currency || "IDR",
            status: "paid",
            created_at: new Date().toISOString()
          },
          { onConflict: "order_id" }
        );

        if (order.coupon_code) {
          await redeemCouponIfPresent(order.coupon_code, tenantId);
        }

        updatedCount++;
      }
    }

    return NextResponse.json({ success: true, updatedCount });
  } catch (error: any) {
    console.error("[sync-pending] Error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
