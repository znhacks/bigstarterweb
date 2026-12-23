import { NextResponse } from "next/server";
import { profileRepository } from "@/supabase/repositories/profiles";
import { couponRepository } from "@/supabase/repositories/coupons";
import { supabaseAdmin } from "@/lib/api/supabase-server";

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

    const { data: coupons, error: couponsErr } = await (
      await couponRepository(supabaseAdmin)
    )
      .query()
      .select("*")
      .order("created_at", { ascending: false });

    if (couponsErr) throw couponsErr;

    return NextResponse.json({ success: true, coupons });
  } catch (error: any) {
    console.error("Admin Coupons Fetch Error:", error);
    const message = String(error?.message || "");
    const status =
      message === "Unauthorized" || message === "Invalid token"
        ? 401
        : message.includes("Hanya Superadmin")
          ? 403
          : 500;
    return NextResponse.json(
      {
        error:
          status === 401
            ? "Unauthorized"
            : status === 403
              ? "Forbidden: Hanya Superadmin yang diizinkan"
              : "Internal Server Error"
      },
      { status }
    );
  }
}

export async function POST(req: Request) {
  try {
    await validateSuperadmin(req);
    const body = await req.json();

    const { code, discountType, discountValue, validUntil, maxRedemptions } = body;

    if (!code || !discountType || discountValue === undefined) {
      return NextResponse.json(
        { error: "Kode, tipe diskon, dan nilai kupon wajib diisi" },
        { status: 400 }
      );
    }

    const formattedCode = code.trim();

    const { error: insertErr } = await (await couponRepository(supabaseAdmin)).query().insert({
      code: formattedCode,
      discount_type: discountType,
      discount_value: parseFloat(discountValue),
      valid_until: validUntil ? new Date(validUntil).toISOString() : null,
      max_redemptions: maxRedemptions ? parseInt(maxRedemptions) : null,
      redeemed_count: 0
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json({ error: "Kode kupon tersebut sudah digunakan" }, { status: 400 });
      }
      throw insertErr;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Coupon Save Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await validateSuperadmin(req);
    const body = await req.json();

    const { id, code, discountType, discountValue, validUntil, maxRedemptions } = body;

    if (!id || !code || !discountType || discountValue === undefined) {
      return NextResponse.json(
        { error: "ID, Kode, tipe diskon, dan nilai kupon wajib diisi" },
        { status: 400 }
      );
    }

    const formattedCode = code.trim();

    const { error: updateErr } = await (await couponRepository(supabaseAdmin))
      .query()
      .update({
        code: formattedCode,
        discount_type: discountType,
        discount_value: parseFloat(discountValue),
        valid_until: validUntil ? new Date(validUntil).toISOString() : null,
        max_redemptions: maxRedemptions ? parseInt(maxRedemptions) : null
      })
      .eq("id", id);

    if (updateErr) {
      if (updateErr.code === "23505") {
        return NextResponse.json({ error: "Kode kupon tersebut sudah digunakan" }, { status: 400 });
      }
      throw updateErr;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Coupon Update Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await validateSuperadmin(req);
    const { searchParams } = new URL(req.url);
    const couponId = searchParams.get("id");

    if (!couponId) {
      return NextResponse.json({ error: "ID kupon wajib dikirimkan" }, { status: 400 });
    }

    const { error: deleteErr } = await (
      await couponRepository(supabaseAdmin)
    )
      .query()
      .delete()
      .eq("id", couponId);

    if (deleteErr) throw deleteErr;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Coupon Delete Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
