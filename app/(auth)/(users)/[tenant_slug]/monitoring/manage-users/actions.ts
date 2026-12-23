"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";
import { requireTenantAccessBySlug } from "@/lib/authz";
import { getTenantSchoolCodes, resolveTenantMonitoredSchools } from "@/lib/monitoring/scope";

import { recordAuditLog } from "@/lib/audit";

async function getConnectedSchoolIdSet(tenant: any): Promise<Set<string>> {
  const schoolCodes = await getTenantSchoolCodes(supabaseAdmin, tenant);
  const matched = await resolveTenantMonitoredSchools(tenant.name || "", schoolCodes);
  return new Set(matched.map((s: any) => String(s.id)));
}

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
    const access = await requireTenantAccessBySlug(
      tenantSlug,
      PERMISSIONS.monitoringManageUsers
    );
    if (!access.ok) {
      return {
        schoolCode: null,
        tenantName: null,
        connectedSchools: [],
        users: [],
        stats: { totalUsers: 0, totalTeachers: 0, totalAdmins: 0 }
      };
    }

    const tenant = access.data.tenant;
    const schoolCodes = await getTenantSchoolCodes(supabaseAdmin, tenant);

    // Ambil hanya sekolah yang terdaftar di basis data Jurnal Mengajar
    const matchedSchools = await resolveTenantMonitoredSchools(tenant.name || "", schoolCodes);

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

    if (!tenant) return { error: "Sekolah tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk mengelola pengguna." };
    }

    const allowedSchools = await getConnectedSchoolIdSet(tenant);
    if (!data.schoolId || !allowedSchools.has(String(data.schoolId))) {
      return { error: "Akses ditolak: sekolah tidak terhubung dengan tenant ini." };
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

    if (!tenant) return { error: "Sekolah tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk memperbarui pengguna." };
    }

    const allowedSchools = await getConnectedSchoolIdSet(tenant);
    const { data: targetUser } = await jurnalMengajarSupabaseAdmin
      .from("users")
      .select("id, school_id")
      .eq("id", userId)
      .maybeSingle();
    if (!targetUser || !allowedSchools.has(String(targetUser.school_id))) {
      return { error: "Akses ditolak: pengguna tidak terdaftar di sekolah tenant ini." };
    }
    if (data.schoolId && !allowedSchools.has(String(data.schoolId))) {
      return { error: "Akses ditolak: sekolah tidak terhubung dengan tenant ini." };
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

    if (!tenant) return { error: "Sekolah tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    if (!hasPermission(authority.permissions, PERMISSIONS.monitoringManageUsers)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk menghapus pengguna." };
    }

    const allowedSchools = await getConnectedSchoolIdSet(tenant);
    const { data: targetUser } = await jurnalMengajarSupabaseAdmin
      .from("users")
      .select("id, school_id")
      .eq("id", userId)
      .maybeSingle();
    if (!targetUser || !allowedSchools.has(String(targetUser.school_id))) {
      return { error: "Akses ditolak: pengguna tidak terdaftar di sekolah tenant ini." };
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
