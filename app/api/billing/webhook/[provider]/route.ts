import { NextResponse } from "next/server";
import { PaymentFactory } from "@/services/payment/factory";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { convertToIdr } from "@/services/exchange-rate";
import { planPriceRepository } from "@/supabase/repositories/plan-pices";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { planRepository } from "@/supabase/repositories/plans";
import { transactionRepository } from "@/supabase/repositories/transactions";
import { paymentOrderRepository } from "@/supabase/repositories/payment-orders";
import { resolveBillingOwner, ownerFilter } from "@/lib/billing/owner";
import { getLocalizedValue } from "@/lib/i18n/localize";

export const dynamic = "force-dynamic";

function calculateGatewayFee(amount: number, provider: string, currency: string = "IDR"): number {
  const p = provider.toLowerCase().trim();

  if (p === "stripe") {
    return amount * 0.029 + (currency === "USD" ? 0.3 : 5000);
  }
  if (p === "paypal" || p === "braintree") {
    return amount * 0.034 + (currency === "USD" ? 0.3 : 5000);
  }
  if (p === "paddle" || p === "lemonsqueezy") {
    return amount * 0.05 + (currency === "USD" ? 0.5 : 7500);
  }
  if (p === "midtrans" || p === "xendit" || p === "mayar") {
    return 4000;
  }
  return 0;
}

function computeEndsAt(interval?: string, provided?: string, currentEndsAt?: string | null): string {
  if (provided) return provided;
  
  let base = new Date();
  if (currentEndsAt) {
    const parsedCurrent = new Date(currentEndsAt);
    if (!isNaN(parsedCurrent.getTime()) && parsedCurrent.getTime() > base.getTime()) {
      base = parsedCurrent;
    }
  }

  const resultDate = new Date(base.getTime());
  if (interval === "yearly") {
    resultDate.setFullYear(resultDate.getFullYear() + 1);
  } else {
    resultDate.setMonth(resultDate.getMonth() + 1);
  }
  return resultDate.toISOString();
}

async function redeemCouponIfPresent(
  couponCode: string | undefined,
  tenantId: string
): Promise<void> {
  if (!couponCode) return;
  try {
    const { data: redeemResult, error: redeemErr } = await supabaseAdmin.rpc("redeem_coupon", {
      p_code: couponCode,
      p_tenant_id: tenantId
    });
    if (redeemErr) {
      console.error(`[webhook] redeem_coupon error: ${redeemErr.message}`);
    } else if (redeemResult && redeemResult !== "redeemed" && redeemResult !== "already_redeemed") {
      console.warn(`[webhook] Kupon ${couponCode} tidak ter-redeem: ${redeemResult}`);
    }
  } catch (redeemEx) {
    console.error("[webhook] redeem_coupon exception:", redeemEx);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const providerName = provider;

  try {
    const paymentProvider = PaymentFactory.getProvider(providerName);
    const result = await paymentProvider.handleWebhook(req);

    const {
      eventType,
      tenantId: rawTenantId,
      planId: rawPlanId,
      interval: rawInterval,
      couponCode: rawCouponCode,
      startsAt,
      endsAt,
      status,
      providerSubscriptionId,
      providerCustomerId,
      amount,
      currency,
      orderId,
      taxAmount,
      feeAmount
    } = result;

    console.log(
      `========== WEBHOOK [${providerName}] ==========\n` +
        `Event: ${eventType} | Tenant: ${rawTenantId} | Plan: ${rawPlanId} | Status: ${status}\n` +
        `================================================`
    );

    let paymentOrder: any = null;
    if (orderId) {
      const { data: orderRow } = await (
        await paymentOrderRepository(supabaseAdmin)
      ).findByProviderOrder(providerName, orderId);
      if (orderRow) paymentOrder = orderRow;
    }

    const tenantId = paymentOrder?.tenant_id || rawTenantId;
    const planId = paymentOrder ? paymentOrder.plan_id : rawPlanId;
    const interval = paymentOrder ? paymentOrder.interval : rawInterval;
    const couponCode = paymentOrder ? paymentOrder.coupon_code : rawCouponCode;

    if (!tenantId) {
      return NextResponse.json(
        {
          error:
            "Tenant ID tidak ditemukan: tidak ada payment_orders untuk order ini & provider tidak meng-echo context."
        },
        { status: 400 }
      );
    }

    const billOwner = resolveBillingOwner({ tenantId, userId: paymentOrder?.user_id });
    const billCol: "tenant_id" | "user_id" = billOwner
      ? ownerFilter(billOwner).column
      : "tenant_id";
    const billId: string = billOwner ? ownerFilter(billOwner).value : tenantId;

    const normalizedStatus = String(status || "").toLowerCase().trim();
    let finalPlanId = planId;

    const subscriptionRepo = await subscriptionRepository(supabaseAdmin);

    if (!finalPlanId && providerSubscriptionId) {
      const { data: priceRecord, error: priceErr } = await (
        await planPriceRepository(supabaseAdmin)
      )
        .query()
        .select("plan_id")
        .eq("product_id", providerSubscriptionId)
        .maybeSingle();

      if (!priceErr && priceRecord) {
        finalPlanId = priceRecord.plan_id;
      }
    }

    if (eventType === "subscription.created" || eventType === "subscription.updated") {
      const allowedSubscriptionStatuses = new Set([
        "active",
        "trialing",
        "past_due",
        "paused",
        "canceled",
        "expired",
        "incomplete",
        "incomplete_expired",
        "unpaid",
        "on_hold",
        "pending",
        "approval_pending"
      ]);
      if (!allowedSubscriptionStatuses.has(normalizedStatus)) {
        console.warn(
          `[webhook] subscription event ditolak: status provider tidak dikenal (${normalizedStatus})`
        );
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Status langganan tidak dikenal."
        });
      }

      if (normalizedStatus === "approval_pending" || normalizedStatus === "pending") {
        console.log(
          `[Webhook Ignored] Status masih pending (${normalizedStatus}) untuk tenant: ${tenantId}`
        );
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Transaksi belum dibayar (status pending). Database tidak diubah."
        });
      }

      if (!finalPlanId) {
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Paket langganan tidak ditemukan."
        });
      }

      const { data: existingSub } = await subscriptionRepo.query()
        .select("id")
        .eq(billCol, billId)
        .maybeSingle();

      const subPayload = {
        [billCol]: billId,
        plan_id: finalPlanId,
        status: normalizedStatus,
        starts_at: startsAt || new Date().toISOString(),
        ends_at: endsAt || null,
        updated_at: new Date().toISOString()
      };

      let upsertError;
      if (existingSub) {
        const { error } = await subscriptionRepo.query().update(subPayload).eq("id", existingSub.id);
        upsertError = error;
      } else {
        const { error } = await subscriptionRepo.query().insert(subPayload);
        upsertError = error;
      }

      if (upsertError) {
        throw new Error(`Database Upsert Subscriptions Failed: ${upsertError.message}`);
      }

      await redeemCouponIfPresent(couponCode, tenantId);
    } else if (eventType === "subscription.deleted") {
      const { error: deleteError } = await subscriptionRepo
        .query()
        .update({
          plan_id: null,
          status: "expired",
          ends_at: null,
          updated_at: new Date().toISOString()
        })
        .eq(billCol, billId);

      if (deleteError) {
        throw new Error(`Database Delete Subscription Failed: ${deleteError.message}`);
      }
    } else if (eventType === "payment.succeeded") {
      const paidStatuses = new Set([
        "paid",
        "captured",
        "completed",
        "settlement",
        "success",
        "succeeded",
        "active"
      ]);
      if (!paidStatuses.has(normalizedStatus)) {
        console.warn(
          `[webhook] payment.succeeded ditolak: status provider tidak valid (${normalizedStatus})`
        );
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Status pembayaran belum lunas."
        });
      }

      if (!paymentOrder) {
        console.warn(
          `[webhook] payment.succeeded tanpa payment_order untuk order ${orderId || "-"}`
        );
        return NextResponse.json({
          received: true,
          ignored: true,
          reason: "Order pembayaran tidak ditemukan."
        });
      }

      const grossAmount = Number(amount);
      const activeCurrency = String(currency || "IDR").toUpperCase();
      if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
        return NextResponse.json({ error: "Nominal pembayaran tidak valid." }, { status: 400 });
      }

      const expectedAmount = Number(paymentOrder.amount_in_idr ?? paymentOrder.amount);
      const expectedCurrency = String(paymentOrder.charge_currency || "IDR").toUpperCase();
      let amountMatches = false;

      if (Number.isFinite(expectedAmount) && expectedAmount > 0) {
        if (activeCurrency === expectedCurrency) {
          const tolerance = expectedCurrency === "IDR" ? 1 : 0.01;
          amountMatches = Math.abs(grossAmount - expectedAmount) <= tolerance;
        } else if (expectedCurrency === "IDR") {
          try {
            const conv = await convertToIdr(grossAmount, activeCurrency);
            const tolerance = Math.max(1, expectedAmount * 0.02);
            amountMatches = Math.abs(conv.amountInIdr - expectedAmount) <= tolerance;
          } catch {
            amountMatches = false;
          }
        }
      }

      if (!amountMatches) {
        console.warn(
          `[webhook] Nominal/currency tidak cocok untuk order ${paymentOrder.id}: expected ${expectedAmount} ${expectedCurrency}, received ${grossAmount} ${activeCurrency}`
        );
        return NextResponse.json(
          { error: "Nominal atau mata uang pembayaran tidak sesuai." },
          { status: 400 }
        );
      }

      const calculatedFee =
        feeAmount !== undefined
          ? feeAmount
          : calculateGatewayFee(grossAmount, providerName, activeCurrency);

      let calculatedNet = grossAmount;
      let calculatedTax = 0;

      if (paymentOrder?.plan_amount) {
        calculatedNet = Number(paymentOrder.plan_amount);
        calculatedTax = Math.max(0, parseFloat((grossAmount - calculatedNet - calculatedFee).toFixed(2)));
      } else {
        if (providerName === "midtrans" || providerName === "xendit" || providerName === "mayar") {
          const dpp = Math.round((grossAmount - calculatedFee) / 1.11);
          calculatedTax = Math.max(0, parseFloat((grossAmount - calculatedFee - dpp).toFixed(2)));
          calculatedNet = dpp;
        } else {
          calculatedTax = taxAmount !== undefined ? taxAmount : 0;
          calculatedNet = Math.max(0, parseFloat((grossAmount - calculatedTax - calculatedFee).toFixed(2)));
        }
      }

      let amountInIdr: number | null = grossAmount;
      let exchangeRate: number | null = 1;
      let exchangeApiUsed: string | null = "base";
      try {
        const conv = await convertToIdr(grossAmount, activeCurrency);
        amountInIdr = conv.amountInIdr;
        exchangeRate = conv.rate;
        exchangeApiUsed = conv.providerUsed;
      } catch (convErr) {
        console.warn(`[webhook] Konversi IDR gagal untuk ${activeCurrency}:`, convErr);
        amountInIdr = null;
        exchangeRate = null;
        exchangeApiUsed = null;
      }

      let resolvedPlanName = finalPlanId || "unknown";
      if (finalPlanId) {
        const { data: planRow } = await (
          await planRepository(supabaseAdmin)
        )
          .query()
          .select("name")
          .eq("id", finalPlanId)
          .maybeSingle();
        if (planRow?.name) {
          const nm = planRow.name;
          resolvedPlanName = typeof nm === "string" ? nm : getLocalizedValue(nm, "en");
        }
      }

      const resolvedOrderId = orderId || `${providerName}-${providerSubscriptionId || tenantId}`;

      const txRepo = await transactionRepository(supabaseAdmin);
      const { data: existingTx } = await txRepo.query()
        .select("id, status")
        .eq("order_id", resolvedOrderId)
        .maybeSingle();

      // [IDEMPOTENCY] Jika order ini sudah berstatus paid, cegah pemrosesan ulang/double charge
      if (paymentOrder?.status === "paid" || existingTx?.status === "paid") {
        console.log(`[webhook] Idempotency: Order ${resolvedOrderId} sudah pernah diproses (status: paid). Melewati proses ulang.`);
        return NextResponse.json({ received: true, already_processed: true });
      }

      const txPayload = {
        tenant_id: tenantId,
        amount: grossAmount,
        currency: activeCurrency,
        plan_id: finalPlanId || null,
        plan_name: resolvedPlanName,
        order_id: resolvedOrderId,
        status: "paid",
        provider: providerName,
        tax_amount: parseFloat(calculatedTax.toFixed(2)),
        fee_amount: parseFloat(calculatedFee.toFixed(2)),
        net_amount: parseFloat(calculatedNet.toFixed(2)),
        amount_in_idr: amountInIdr !== null ? parseFloat(amountInIdr.toFixed(2)) : null,
        exchange_rate: exchangeRate,
        exchange_api_used: exchangeApiUsed
      };

      // Cari apakah ada draft invoice pending untuk tenant ini yang menunggu pelunasan
      const { data: pendingDraftTx } = await txRepo.query()
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      let txError;
      if (existingTx) {
        const { error } = await txRepo.query().update(txPayload).eq("id", existingTx.id);
        txError = error;
      } else if (pendingDraftTx) {
        const { error } = await txRepo.query().update(txPayload).eq("id", pendingDraftTx.id);
        txError = error;
      } else {
        const { error } = await txRepo.query().insert({
          ...txPayload,
          created_at: new Date().toISOString()
        });
        txError = error;
      }

      if (txError) {
        throw new Error(`Database Insert Transaction Failed: ${txError.message}`);
      }

      if (finalPlanId) {
        const { data: existingSub } = await subscriptionRepo.query()
          .select("id, ends_at, starts_at, plan_id, status")
          .eq(billCol, billId)
          .maybeSingle();

        const planMatches =
          Boolean(existingSub?.plan_id) &&
          String(existingSub?.plan_id).toLowerCase().trim() === String(finalPlanId).toLowerCase().trim();

        const currentEndsAt = (planMatches || existingSub?.status === "active") && existingSub?.ends_at
          ? existingSub.ends_at
          : null;

        const computedEndsAt = computeEndsAt(interval, endsAt, currentEndsAt);
        const originalStartsAt = (planMatches && existingSub?.starts_at)
          ? existingSub.starts_at
          : (startsAt || new Date().toISOString());

        console.log(`[Webhook Subscription Grant] tenantId=${billId} planId=${finalPlanId} interval=${interval} currentEndsAt=${currentEndsAt} -> computedEndsAt=${computedEndsAt}`);

        const subPayload = {
          [billCol]: billId,
          plan_id: finalPlanId.toLowerCase().trim(),
          status: "active",
          starts_at: originalStartsAt,
          ends_at: computedEndsAt,
          interval: interval || "monthly",
          updated_at: new Date().toISOString()
        };

        let subGrantError;
        if (existingSub?.id) {
          const { error } = await subscriptionRepo.query().update(subPayload).eq("id", existingSub.id);
          subGrantError = error;
        } else {
          const { error } = await subscriptionRepo.query().insert(subPayload);
          subGrantError = error;
        }

        if (subGrantError) {
          console.error(`[webhook] Grant subscription gagal: ${subGrantError.message}`);
        } else if (tenantId) {
          // Pulihkan tier kuota sekolah di database jika ada
          const { data: tenantRow } = await supabaseAdmin
            .from("tenants")
            .select("school_code")
            .eq("id", tenantId)
            .maybeSingle();

          if (tenantRow?.school_code) {
            const codes = tenantRow.school_code
              .split(",")
              .map((c: string) => c.trim())
              .filter(Boolean);
            if (codes.length > 0) {
              const normalizedPlan = (finalPlanId || "").toLowerCase();
              const tier = normalizedPlan.includes("ultra") ? "ultra" : normalizedPlan.includes("pro") ? "pro" : "free";
              const maxTeachers = tier === "ultra" ? 150 : tier === "pro" ? 50 : 30;
              await supabaseAdmin
                .from("schools")
                .update({ subscription_plan: tier, status: "active", max_teachers: maxTeachers })
                .in("code", codes);
            }
          }
        }
      }

      await redeemCouponIfPresent(couponCode, tenantId);

      if (paymentOrder) {
        await (
          await paymentOrderRepository(supabaseAdmin)
        ).markStatus(paymentOrder.id, "paid", { paid_at: new Date().toISOString() });
      }
    } else if (eventType === "payment.failed") {
      if (paymentOrder) {
        await (await paymentOrderRepository(supabaseAdmin)).markStatus(paymentOrder.id, "failed");
      }
      console.warn(`[webhook] Payment FAILED untuk order ${orderId} (tenant ${tenantId})`);
    } else if (eventType === "payment.pending") {
      console.log(`[webhook] Payment PENDING untuk order ${orderId} (tenant ${tenantId})`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error(`Webhook Error [${providerName}]:`, error?.message || error);
    return NextResponse.json({ error: "Webhook Handler Error" }, { status: 500 });
  }
}
