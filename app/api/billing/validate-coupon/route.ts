import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { couponRepository } from "@/supabase/repositories/coupons";
import { couponRedemptionRepository } from "@/supabase/repositories/coupon-redemptions";
import { canManageBilling } from "@/lib/billing/tenant-auth";
import { checkRateLimitPersistent, getClientIp } from "@/lib/rate-limit";
import { extractBearerToken } from "@/lib/security/secret";

const COUPON_CODE_PATTERN = /^[A-Za-z0-9_-]{2,50}$/;

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateLimit = await checkRateLimitPersistent(`validate-coupon:${clientIp}`, {
      limit: 20,
      windowMs: 60_000
    });
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Silakan tunggu 1 menit." },
        { status: 429 }
      );
    }

    const token = extractBearerToken(req.headers.get("authorization"));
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
    const { code, tenantId } = body || {};

    if (typeof code !== "string" || !code.trim() || typeof tenantId !== "string" || !tenantId.trim()) {
      return NextResponse.json({ error: "Kode kupon dan Tenant ID wajib diisi" }, { status: 400 });
    }

    const allowed = await canManageBilling(supabaseAdmin, user.id, tenantId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden: tidak memiliki izin billing" }, { status: 403 });
    }

    const formattedCode = code.trim();
    if (!COUPON_CODE_PATTERN.test(formattedCode)) {
      return NextResponse.json({ error: "Kode kupon tidak valid" }, { status: 404 });
    }

    const { data: coupon, error: couponError } = await (
      await couponRepository(supabaseAdmin)
    )
      .query()
      .select("*")
      .ilike("code", formattedCode)
      .maybeSingle();

    if (couponError || !coupon) {
      return NextResponse.json({ error: "Kode kupon tidak valid" }, { status: 404 });
    }

    if (coupon.valid_until && new Date() > new Date(coupon.valid_until)) {
      return NextResponse.json({ error: "Masa berlaku kupon sudah habis" }, { status: 400 });
    }

    if (coupon.max_redemptions !== null && coupon.redeemed_count >= coupon.max_redemptions) {
      return NextResponse.json({ error: "Kuota penukaran kupon sudah habis" }, { status: 400 });
    }

    const { data: redemption } = await (
      await couponRedemptionRepository(supabaseAdmin)
    )
      .query()
      .select("id")
      .eq("coupon_id", coupon.id)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (redemption) {
      return NextResponse.json(
        { error: "Sekolah Anda sudah pernah menggunakan kupon ini" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      id: coupon.id,
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: parseFloat(coupon.discount_value)
    });
  } catch (error: any) {
    console.error("Validate Coupon Error:", error);
    return NextResponse.json({ error: "Gagal memproses validasi kupon" }, { status: 500 });
  }
}
