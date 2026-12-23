import { NextResponse } from "next/server";
import { profileRepository } from "@/supabase/repositories/profiles";
import { enterpriseInquiryRepository } from "@/supabase/repositories/enterprise-inquiries";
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

const VALID_STATUSES = ["new", "contacted", "closed"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await validateSuperadmin(req);

    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }

    const { error } = await (
      await enterpriseInquiryRepository(supabaseAdmin)
    ).markStatus(id, status);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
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
