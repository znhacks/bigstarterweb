"use server";

import { supabaseAdmin } from "@/lib/api/supabase-server";
import { jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";
import { requireTenantAccessBySlug } from "@/lib/authz";
import { getTenantSchoolCodes, resolveTenantMonitoredSchools } from "@/lib/monitoring/scope";
import { PERMISSIONS } from "@/modules/rbac/shared";

export interface SchoolUserItem {
  id: string;
  school_code: string;
  full_name: string;
  email: string | null;
  nip: string | null;
  subject: string | null;
  role: string;
  status: "aktif" | "nonaktif";
  last_active_at: string;
  created_at: string;
}

export async function getSchoolUsersData(tenantSlug: string): Promise<{
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools: { id: string; name: string; code: string }[];
  users: SchoolUserItem[];
  stats: {
    totalTeachers: number;
    activeUsers: number;
    totalSubjects: number;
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
        stats: { totalTeachers: 0, activeUsers: 0, totalSubjects: 0 }
      };
    }

    const tenant = access.data.tenant;
    const schoolCodes = await getTenantSchoolCodes(supabaseAdmin, tenant);

    // 2. Cari data sekolah di DB Jurnal Mengajar berdasar `schoolCodes`
    const matchedSchools = await resolveTenantMonitoredSchools(tenant.name || "", schoolCodes);

    const schoolIds = matchedSchools.map((s: any) => s.id);
    const tenantNameDisplay = matchedSchools.map((s: any) => s.name).filter(Boolean).join(", ") || tenant.name;
    const schoolMap = new Map<string, { name: string; code: string }>();
    matchedSchools.forEach((s: any) => schoolMap.set(s.id, { name: s.name || tenant.name, code: s.code || "" }));

    const users: SchoolUserItem[] = [];

    // 3. Ambil data pengguna/guru asli dari DB Jurnal Mengajar (`users`)
    if (schoolIds.length > 0) {
      const { data: jUsers } = await jurnalMengajarSupabaseAdmin
        .from("users")
        .select("id, full_name, email, role, position, created_at, phone, school_id")
        .in("school_id", schoolIds)
        .order("full_name", { ascending: true });

      (jUsers || []).forEach((u: any) => {
        const roleName = u.role === "admin" ? "Admin Sekolah" : u.role === "pending_guru" ? "Pending Guru" : "Guru Pengajar";
        const isPending = u.role === "pending_guru" || /pending/i.test(u.role || "");
        const sInfo = schoolMap.get(u.school_id);
        const schoolLabel = sInfo ? `${sInfo.name} (${sInfo.code})` : schoolCodes.join(", ");

        users.push({
          id: u.id,
          school_code: schoolLabel,
          full_name: u.full_name || "Guru Sekolah",
          email: u.email || null,
          nip: u.phone || "-",
          subject: u.position || "Mata Pelajaran Umum",
          role: roleName,
          status: isPending ? "nonaktif" : "aktif",
          last_active_at: u.created_at || new Date().toISOString(),
          created_at: u.created_at || new Date().toISOString()
        });
      });
    }

    const totalTeachers = users.length;
    const activeUsers = users.filter((u) => u.status === "aktif").length;
    const totalSubjects = new Set(users.map((u) => u.subject).filter((s) => s && s !== "-")).size;

    const connectedSchools = matchedSchools.map((s: any) => ({
      id: s.id,
      name: s.name || s.code,
      code: s.code
    }));

    return {
      schoolCode: schoolCodes.join(", "),
      tenantName: tenantNameDisplay,
      connectedSchools,
      users,
      stats: { totalTeachers, activeUsers, totalSubjects }
    };
  } catch (error) {
    console.error("Failed to fetch school users from Jurnal Mengajar DB:", error);
    return {
      schoolCode: null,
      tenantName: null,
      connectedSchools: [],
      users: [],
      stats: { totalTeachers: 0, activeUsers: 0, totalSubjects: 0 }
    };
  }
}
