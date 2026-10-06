import { NextResponse } from "next/server";
import { checkSeatLimit } from "@/lib/billing/enforcer";
import { getUser } from "@/lib/auth";
import { resolveTenantPermissions } from "@/lib/billing/tenant-auth";
import { signInviteToken } from "@/lib/invite/token";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { roleRepository } from "@/supabase/repositories/roles";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { invitationRepository } from "@/supabase/repositories/invitations";
import { hasPermission } from "@/modules/rbac/shared";
import { PERMISSIONS } from "@/modules/rbac/shared";
import { sendEmail } from "@/lib/mail/dispatcher";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { email, roleId, orgName, tenantId, tenantSlug } = body;

    if (!email || !roleId) {
      return NextResponse.json({ error: "Email dan role wajib diisi." }, { status: 400 });
    }

    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    // 1. Validasi Role
    const { data: roleData, error: roleError } = await (
      await roleRepository(supabase)
    )
      .query()
      .select("name")
      .eq("id", roleId)
      .maybeSingle();

    if (roleError || !roleData) {
      return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
    }
    const role = roleData.name;

    // 2. Temukan tenant berbasis tenantId atau tenantSlug (prioritas UUID / slug unik)
    let tenantQuery = (await tenantRepository(dbClient)).query().select("id, name, slug");
    if (tenantId) {
      tenantQuery = tenantQuery.eq("id", tenantId);
    } else if (tenantSlug) {
      tenantQuery = tenantQuery.eq("slug", tenantSlug);
    } else if (orgName) {
      tenantQuery = tenantQuery.eq("name", orgName);
    } else {
      return NextResponse.json({ error: "Identitas sekolah (tenantId atau tenantSlug) wajib disertakan." }, { status: 400 });
    }

    const { data: tenantData, error: tenantError } = await tenantQuery.maybeSingle();

    if (tenantError || !tenantData) {
      return NextResponse.json(
        { error: "Sekolah tidak ditemukan di database." },
        { status: 404 }
      );
    }

    const effectiveOrgName = tenantData.name || orgName || "Organisasi";

    // 3. Validasi Otorisasi (Permission check)
    const permissions = await resolveTenantPermissions(supabase, user.id, tenantData.id);
    const canInvite = hasPermission(permissions, PERMISSIONS.membersInvite);
    if (!canInvite) {
      return NextResponse.json(
        { error: "Akses ditolak: hanya pengguna dengan izin members.invite yang dapat mengundang anggota." },
        { status: 403 }
      );
    }

    // 4. Periksa Batas Kuota Anggota
    const seatCheck = await checkSeatLimit(tenantData.id);
    if (!seatCheck.allowed) {
      return NextResponse.json(
        {
          error: "Limit Terlampaui",
          message: `Paket ${seatCheck.planName} Anda hanya mengizinkan maksimal ${seatCheck.max} anggota. Saat ini organisasi Anda sudah memiliki ${seatCheck.current} anggota. Silakan lakukan upgrade paket untuk mengundang lebih banyak anggota.`
        },
        { status: 403 }
      );
    }

    // 5. Simpan / Perbarui Undangan di Database
    const invitationRepo = await invitationRepository(dbClient);
    const normalizedEmail = email.trim().toLowerCase();

    const { data: existingInvite } = await invitationRepo
      .query()
      .select("id")
      .eq("tenant_id", tenantData.id)
      .eq("email", normalizedEmail)
      .maybeSingle();

    let invitationId: string;
    if (existingInvite) {
      const { error: updateError } = await invitationRepo
        .query()
        .update({ role_id: roleId, invited_by: user.id })
        .eq("id", existingInvite.id);

      if (updateError) throw updateError;
      invitationId = existingInvite.id;
    } else {
      const { data: inserted, error: insertError } = await invitationRepo
        .query()
        .insert({
          tenant_id: tenantData.id,
          email: normalizedEmail,
          role_id: roleId,
          invited_by: user.id
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      invitationId = inserted.id;
    }

    // 6. Buat Token & Tautan Bergabung (Join Link)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const token = signInviteToken(invitationId, normalizedEmail, effectiveOrgName, role);
    const joinLink = `${appUrl}/join?token=${token}`;

    const htmlContent = `
      <div style="font-family: sans-serif; padding: 24px; max-width: 520px; border: 1px solid #eaeaea; border-radius: 12px; background-color: #ffffff; color: #111111;">
        <h2 style="margin-top: 0; font-size: 20px; color: #111111;">Undangan Bergabung ke ${effectiveOrgName}</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #444444;">Halo,</p>
        <p style="font-size: 14px; line-height: 1.6; color: #444444;">
          Anda telah diundang untuk bergabung dengan organisasi <strong>${effectiveOrgName}</strong> dengan peran sebagai <strong>${role}</strong>.
        </p>
        <div style="margin: 28px 0;">
          <a href="${joinLink}" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
            Terima Undangan &amp; Bergabung
          </a>
        </div>
        <p style="font-size: 12px; color: #777777; line-height: 1.5; margin-top: 24px; border-top: 1px solid #eeeeee; pt: 16px;">
          Atau salin tautan berikut ke peramban Anda:<br />
          <a href="${joinLink}" style="color: #2563eb; word-break: break-all;">${joinLink}</a>
        </p>
        <p style="color: #999999; font-size: 11px; margin-top: 16px;">
          Jika Anda merasa tidak mengenali undangan ini, Anda dapat mengabaikan email ini.
        </p>
      </div>
    `;

    // 7. Pengiriman Email via Dispatcher (Resend / MailerSend / Nodemailer)
    let emailSent = false;
    let emailWarning: string | null = null;

    try {
      await sendEmail({
        to: normalizedEmail,
        subject: `Undangan bergabung ke ${effectiveOrgName}`,
        html: htmlContent
      });
      emailSent = true;
    } catch (mailErr: any) {
      console.warn("[InviteAPI] Pengiriman email gagal:", mailErr?.message || mailErr);
      emailWarning = mailErr?.message || "Email otomatis tidak dapat dikirim.";
    }

    // 8. Catat Log Audit Keamanan
    recordAuditLog({
      tenantId: tenantData.id,
      userId: user.id,
      action: "MEMBER_INVITED",
      entity: "invitation",
      entityId: invitationId,
      payloadChanges: {
        email: normalizedEmail,
        role_id: roleId,
        role_name: role,
        email_sent: emailSent
      }
    }).catch(console.warn);

    return NextResponse.json({
      success: true,
      emailSent,
      joinLink,
      warning: emailSent ? undefined : emailWarning,
      invitationId
    });
  } catch (error: any) {
    console.error("CRITICAL_INVITE_API_ERROR:", error);
    return NextResponse.json({ error: error.message || "Terjadi kesalahan saat memproses undangan." }, { status: 500 });
  }
}
