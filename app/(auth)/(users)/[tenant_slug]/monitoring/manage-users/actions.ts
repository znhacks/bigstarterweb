"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabase, jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";

import { recordAuditLog } from "@/lib/audit";

export interface ManageUserItem {
  id: string;
  school_id: string;
  school_name: string;
  school_code: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: string;
  position: string | null;
  created_at: string;
}

export interface ConnectedSchoolOption {
  id: string;
  name: string;
  code: string;
}

export async function getManageUsersData(tenantSlug: string): Promise<{
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools: ConnectedSchoolOption[];
  users: ManageUserItem[];
  stats: {
    totalUsers: number;
    totalTeachers: number;
    totalAdmins: number;
  };
}> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, name, school_code")
      .eq("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) {
      return {
        schoolCode: null,
        tenantName: null,
        connectedSchools: [],
        users: [],
        stats: { totalUsers: 0, totalTeachers: 0, totalAdmins: 0 }
      };
    }

    const [ { data: tSchools }, { data: { user } } ] = await Promise.all([
      dbClient.from("tenant_schools").select("school_id, school_code").eq("tenant_id", tenant.id),
      supabase.auth.getUser()
    ]);

    const schoolCodeSet = new Set<string>();
    if (tenant.school_code) {
      tenant.school_code.split(",").forEach((c: string) => {
        if (c.trim()) schoolCodeSet.add(c.trim());
      });
    }

    (tSchools || []).forEach((ts: any) => {
      if (ts.school_id) schoolCodeSet.add(ts.school_id.toString());
      if (ts.school_code) schoolCodeSet.add(ts.school_code.toString());
    });

    if (user) {
      const { data: uSchools } = await dbClient
        .from("user_schools")
        .select("school_id, school_code")
        .eq("user_id", user.id);

      (uSchools || []).forEach((us: any) => {
        if (us.school_id) schoolCodeSet.add(us.school_id.toString());
        if (us.school_code) schoolCodeSet.add(us.school_code.toString());
      });
    }

    const schoolCodes = Array.from(schoolCodeSet);

    // Ambil hanya sekolah yang terdaftar di basis data Jurnal Mengajar
    const { data: schools } = await jurnalMengajarSupabaseAdmin
      .from("schools")
      .select("id, name, code, npsn");

    const tenantNameLower = (tenant.name || "").trim().toLowerCase();

    const matchedSchoolsRaw = (schools || []).filter((s: any) => {
      const sCode = (s.code || "").trim().toLowerCase();
      const sId = (s.id || "").toString().trim().toLowerCase();
      const sNpsn = (s.npsn || "").toString().trim().toLowerCase();
      const sName = (s.name || "").trim().toLowerCase();
      const sCodes = sCode.split(",").map((c: string) => c.trim()).filter(Boolean);

      const codeMatch = schoolCodes.some((code: string) => {
        const cLower = code.trim().toLowerCase();
        if (!cLower) return false;
        const cTokens = cLower.split(",").map((t: string) => t.trim()).filter(Boolean);
        return cTokens.some((token) =>
          token === sCode ||
          sCodes.includes(token) ||
          token === sId ||
          (sNpsn && token === sNpsn) ||
          (sName && (sName === token || sName.includes(token)))
        );
      });

      const nameMatch = Boolean(
        tenantNameLower &&
        sName &&
        (sName === tenantNameLower || sName.includes(tenantNameLower) || tenantNameLower.includes(sName))
      );

      return codeMatch || nameMatch;
    });

    const namedSchools = matchedSchoolsRaw.filter((s: any) => s.name && s.name.trim() !== "");
    const matchedSchools = namedSchools.length > 0 ? namedSchools : matchedSchoolsRaw;

    const schoolIds = matchedSchools.map((s: any) => s.id);
    const tenantNameDisplay = matchedSchools.map((s: any) => s.name).filter(Boolean).join(", ") || tenant.name;
    const connectedSchools: ConnectedSchoolOption[] = matchedSchools.map((s: any) => ({
      id: s.id,
      name: s.name || tenant.name || s.code,
      code: s.code || ""
    }));

    const schoolMap = new Map<string, { name: string; code: string }>();
    matchedSchools.forEach((s) => schoolMap.set(s.id, { name: s.name || tenant.name, code: s.code || "" }));

    const users: ManageUserItem[] = [];

    if (schoolIds.length > 0) {
      const { data: jUsers } = await jurnalMengajarSupabaseAdmin
        .from("users")
        .select("id, full_name, email, phone, role, position, created_at, school_id")
        .in("school_id", schoolIds)
        .order("created_at", { ascending: false });

      (jUsers || []).forEach((u: any) => {
        const sInfo = schoolMap.get(u.school_id) || { name: tenantNameDisplay, code: schoolCodes[0] || "" };
        users.push({
          id: u.id,
          school_id: u.school_id,
          school_name: sInfo.name,
          school_code: sInfo.code,
          full_name: u.full_name || "Pengguna Jurnal",
          email: u.email || null,
          phone: u.phone || null,
          role: u.role || "guru",
          position: u.position || null,
          created_at: u.created_at || new Date().toISOString()
        });
      });
    }

    const totalUsers = users.length;
    const totalTeachers = users.filter((u) => u.role === "guru" || u.role === "pending_guru").length;
    const totalAdmins = users.filter((u) => u.role === "admin").length;

    return {
      schoolCode: schoolCodes.join(", "),
      tenantName: tenantNameDisplay,
      connectedSchools,
      users,
      stats: { totalUsers, totalTeachers, totalAdmins }
    };
  } catch (error) {
    console.error("Failed to fetch manage users data:", error);
    return {
      schoolCode: null,
      tenantName: null,
      connectedSchools: [],
      users: [],
      stats: { totalUsers: 0, totalTeachers: 0, totalAdmins: 0 }
    };
  }
}

export async function createJurnalUserAction(
  tenantSlug: string,
  data: {
    fullName: string;
    email?: string;
    phone?: string;
    role: string;
    position?: string;
    schoolId: string;
  }
): Promise<{ success?: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const { data: tenant } = await (await tenantRepository(supabase))
      .query()
      .select("id")
      .eq("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) return { error: "Organisasi tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk mengelola pengguna." };
    }

    const { error: dbErr } = await jurnalMengajarSupabaseAdmin.from("users").insert({
      full_name: data.fullName.trim(),
      email: data.email?.trim() || null,
      phone: data.phone?.trim() || null,
      role: data.role.trim(),
      position: data.position?.trim() || null,
      school_id: data.schoolId
    });

    if (dbErr) return { error: dbErr.message };

    recordAuditLog({
      tenantId: tenant.id,
      schoolId: data.schoolId,
      userId: user.id,
      userRole: authority.isSuperadmin ? "superadmin" : "member",
      action: "TEACHER_CREATED",
      entity: "user",
      payloadChanges: {
        full_name: data.fullName.trim(),
        role: data.role.trim(),
        school_id: data.schoolId
      }
    }).catch(console.warn);

    return { success: true };
  } catch (e: any) {
    return { error: e?.message || "Gagal menambahkan pengguna baru." };
  }
}

export async function updateJurnalUserAction(
  tenantSlug: string,
  userId: string,
  data: {
    fullName: string;
    email?: string;
    phone?: string;
    role: string;
    position?: string;
    schoolId?: string;
  }
): Promise<{ success?: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const { data: tenant } = await (await tenantRepository(supabase))
      .query()
      .select("id")
      .eq("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) return { error: "Organisasi tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk memperbarui pengguna." };
    }

    const updatePayload: any = {
      full_name: data.fullName.trim(),
      email: data.email?.trim() || null,
      phone: data.phone?.trim() || null,
      role: data.role.trim(),
      position: data.position?.trim() || null
    };

    if (data.schoolId) {
      updatePayload.school_id = data.schoolId;
    }

    const { error: dbErr } = await jurnalMengajarSupabaseAdmin
      .from("users")
      .update(updatePayload)
      .eq("id", userId);

    if (dbErr) return { error: dbErr.message };

    recordAuditLog({
      tenantId: tenant.id,
      schoolId: data.schoolId || null,
      userId: user.id,
      userRole: authority.isSuperadmin ? "superadmin" : "member",
      action: "TEACHER_UPDATED",
      entity: "user",
      entityId: userId,
      payloadChanges: updatePayload
    }).catch(console.warn);

    return { success: true };
  } catch (e: any) {
    return { error: e?.message || "Gagal memperbarui data pengguna." };
  }
}

export async function deleteJurnalUserAction(
  tenantSlug: string,
  userId: string
): Promise<{ success?: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return { error: "Tidak terautentikasi." };

    const { data: tenant } = await (await tenantRepository(supabase))
      .query()
      .select("id")
      .eq("slug", tenantSlug)
      .maybeSingle();

    if (!tenant) return { error: "Organisasi tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk menghapus pengguna." };
    }

    const { error: dbErr } = await jurnalMengajarSupabaseAdmin
      .from("users")
      .delete()
      .eq("id", userId);

    if (dbErr) return { error: dbErr.message };

    recordAuditLog({
      tenantId: tenant.id,
      userId: user.id,
      userRole: authority.isSuperadmin ? "superadmin" : "member",
      action: "TEACHER_DELETED",
      entity: "user",
      entityId: userId
    }).catch(console.warn);

    return { success: true };
  } catch (e: any) {
    return { error: e?.message || "Gagal menghapus pengguna." };
  }
}
