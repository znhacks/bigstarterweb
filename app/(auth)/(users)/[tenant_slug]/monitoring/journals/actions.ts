"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";
import { recordAuditLog } from "@/lib/audit";

export interface JournalLogItem {
  id: string;
  school_code: string;
  school_id?: string;
  teacher_id?: string;
  class_id?: string;
  subject_id?: string;
  teacher_name: string;
  class_name: string;
  subject: string;
  teaching_date: string;
  teaching_hour: number;
  start_time: string;
  end_time: string;
  topic: string;
  attendance_summary: string;
  sick_count: number;
  permission_count: number;
  alpha_count: number;
  note: string;
  teacher_attendance_status: string;
  status: "terverifikasi" | "pending" | "draf" | "rejected";
  created_at: string;
}

export interface JournalEditOptions {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  teachers: { id: string; name: string }[];
}

export interface UpdateJournalPayload {
  date: string;
  teachingHour: number;
  material: string;
  classId?: string;
  subjectId?: string;
  teacherId?: string;
  status: "terverifikasi" | "pending" | "draf" | "rejected";
  sickCount: number;
  permissionCount: number;
  alphaCount: number;
  note?: string;
  teacherAttendanceStatus?: string;
}

export async function getJournalLogsData(tenantSlug: string): Promise<{
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools: { id: string; name: string; code: string }[];
  journals: JournalLogItem[];
  stats: {
    totalJournals: number;
    verifiedJournals: number;
    totalClasses: number;
  };
  canExport: boolean;
  canManage: boolean;
}> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    // 1. Ambil data tenant dari Bigstarter DB via dbClient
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
        journals: [],
        stats: { totalJournals: 0, verifiedJournals: 0, totalClasses: 0 },
        canExport: false,
        canManage: false
      };
    }

    // Periksa paket langganan tenant apakah berhak ekspor data (Pro / Ultra / Enterprise)
    const { data: subscription } = await dbClient
      .from("subscriptions")
      .select("status, ends_at, plan_id")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    let canExport = false;
    if (subscription) {
      const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
      const isExpired = endsAt ? new Date() > endsAt : false;
      const isActive = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
      if (isActive) {
        const planId = (subscription.plan_id || "").toLowerCase();
        canExport = planId === "pro" || planId === "ultra" || planId === "enterprise";
      }
    }

    // Ambil dari junction table tenant_schools & user_schools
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

    let canManage = false;
    if (user && tenant) {
      const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
      canManage =
        authority.isSuperadmin ||
        (authority.hierarchy ?? 0) >= 50 ||
        authority.roleName === "Admin" ||
        authority.roleName === "Owner" ||
        hasPermission(authority.permissions, PERMISSIONS.membersManage) ||
        hasPermission(authority.permissions, PERMISSIONS.organizationUpdate);
    }

    // 2. Cari data sekolah di DB Jurnal Mengajar berdasar `schoolCodes` (hanya yang terhubung)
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
    const schoolMap = new Map<string, { name: string; code: string }>();
    matchedSchools.forEach((s: any) => schoolMap.set(s.id, { name: s.name || tenant.name, code: s.code || "" }));

    const journals: JournalLogItem[] = [];

    const connectedSchools = matchedSchools.map((s: any) => ({
      id: s.id,
      name: s.name || s.code,
      code: s.code || ""
    }));

    if (schoolIds.length === 0) {
      return {
        schoolCode: schoolCodes.join(", "),
        tenantName: tenantNameDisplay,
        connectedSchools: [],
        journals: [],
        stats: { totalJournals: 0, verifiedJournals: 0, totalClasses: 0 },
        canExport,
        canManage
      };
    }

    // Peta pembantu untuk guru, kelas, mapel dari DB Jurnal Mengajar
    const teacherMap = new Map<string, string>();
    const classMap = new Map<string, string>();
    const subjectMap = new Map<string, string>();

    const [{ data: jTeachers }, { data: jClasses }, { data: jSubjects }] = await Promise.all([
      jurnalMengajarSupabaseAdmin.from("users").select("id, full_name"),
      jurnalMengajarSupabaseAdmin.from("classes").select("id, name"),
      jurnalMengajarSupabaseAdmin.from("subjects").select("id, name")
    ]);

    (jTeachers || []).forEach((t: any) => teacherMap.set(t.id, t.full_name));
    (jClasses || []).forEach((c: any) => classMap.set(c.id, c.name));
    (jSubjects || []).forEach((s: any) => subjectMap.set(s.id, s.name));

    // 3. Query data jurnal mengajar asli dari DB Jurnal Mengajar (`journals`)
    const { data: dbJournals } = await jurnalMengajarSupabaseAdmin
      .from("journals")
      .select("id, date, teaching_hour, material, sick_count, permission_count, alpha_count, note, teacher_attendance_status, status, teacher_id, class_id, subject_id, created_at, school_id")
      .in("school_id", schoolIds)
      .order("date", { ascending: false })
      .limit(3000);

    (dbJournals || []).forEach((j: any) => {
      const teacherName = teacherMap.get(j.teacher_id) || "Guru Pengajar";
      const className = classMap.get(j.class_id) || "Kelas XII";
      const subjectName = subjectMap.get(j.subject_id) || "Mata Pelajaran";
      const sInfo = schoolMap.get(j.school_id);
      const schoolLabel = sInfo ? `${sInfo.name} (${sInfo.code})` : schoolCodes.join(", ");

      const sick = j.sick_count || 0;
      const perm = j.permission_count || 0;
      const alpha = j.alpha_count || 0;
      const attendanceSummary = `Sakit: ${sick}, Izin: ${perm}, Alfa: ${alpha}`;

      let statusFormatted: JournalLogItem["status"] = "draf";
      const stLower = (j.status || "").toLowerCase();
      if (
        stLower === "verified" ||
        stLower === "terverifikasi" ||
        stLower === "approved" ||
        stLower === "disetujui"
      ) {
        statusFormatted = "terverifikasi";
      } else if (stLower === "pending" || stLower === "menunggu") {
        statusFormatted = "pending";
      } else if (stLower === "rejected" || stLower === "ditolak") {
        statusFormatted = "rejected";
      }

      const tHour = j.teaching_hour || 1;
      const startTime = `Jam Ke-${tHour}`;
      const endTime = `Jam Ke-${tHour + 1}`;

      journals.push({
        id: j.id,
        school_code: schoolLabel,
        school_id: j.school_id,
        teacher_id: j.teacher_id,
        class_id: j.class_id,
        subject_id: j.subject_id,
        teacher_name: teacherName,
        class_name: className,
        subject: subjectName,
        teaching_date: j.date || new Date().toISOString().split("T")[0],
        teaching_hour: tHour,
        start_time: startTime,
        end_time: endTime,
        topic: j.material || "Materi Pembelajaran",
        attendance_summary: attendanceSummary,
        sick_count: sick,
        permission_count: perm,
        alpha_count: alpha,
        note: j.note || "",
        teacher_attendance_status: j.teacher_attendance_status || "hadir",
        status: statusFormatted,
        created_at: j.created_at || new Date().toISOString()
      });
    });

    const totalJournals = journals.length;
    const verifiedJournals = journals.filter((j) => j.status === "terverifikasi").length;
    const totalClasses = new Set(journals.map((j) => j.class_name)).size;

    return {
      schoolCode: schoolCodes.join(", "),
      tenantName: tenantNameDisplay,
      connectedSchools,
      journals,
      stats: { totalJournals, verifiedJournals, totalClasses },
      canExport,
      canManage
    };
  } catch (error) {
    console.error("Failed to fetch journal logs from Jurnal Mengajar DB:", error);
    return {
      schoolCode: null,
      tenantName: null,
      connectedSchools: [],
      journals: [],
      stats: { totalJournals: 0, verifiedJournals: 0, totalClasses: 0 },
      canExport: false,
      canManage: false
    };
  }
}

export async function getJournalEditOptionsAction(
  tenantSlug: string,
  schoolId?: string
): Promise<JournalEditOptions> {
  try {
    const [classesRes, subjectsRes, teachersRes] = await Promise.all([
      schoolId
        ? jurnalMengajarSupabaseAdmin.from("classes").select("id, name").eq("school_id", schoolId)
        : jurnalMengajarSupabaseAdmin.from("classes").select("id, name").limit(100),
      jurnalMengajarSupabaseAdmin.from("subjects").select("id, name").limit(100),
      schoolId
        ? jurnalMengajarSupabaseAdmin
            .from("users")
            .select("id, full_name")
            .eq("school_id", schoolId)
        : jurnalMengajarSupabaseAdmin.from("users").select("id, full_name").limit(100)
    ]);

    return {
      classes: (classesRes.data || []).map((c: any) => ({ id: c.id, name: c.name || "Kelas" })),
      subjects: (subjectsRes.data || []).map((s: any) => ({ id: s.id, name: s.name || "Mata Pelajaran" })),
      teachers: (teachersRes.data || []).map((t: any) => ({ id: t.id, name: t.full_name || "Guru" }))
    };
  } catch (error) {
    console.error("Failed to fetch journal edit options:", error);
    return { classes: [], subjects: [], teachers: [] };
  }
}

export async function updateJournalAction(
  tenantSlug: string,
  journalId: string,
  payload: UpdateJournalPayload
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

    if (!tenant) return { error: "Sekolah / Organisasi tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    const canManage =
      authority.isSuperadmin ||
      (authority.hierarchy ?? 0) >= 50 ||
      authority.roleName === "Admin" ||
      authority.roleName === "Owner" ||
      hasPermission(authority.permissions, PERMISSIONS.membersManage) ||
      hasPermission(authority.permissions, PERMISSIONS.organizationUpdate);

    if (!canManage) {
      return { error: "Akses ditolak: Hanya Pengurus Sekolah (Admin/Owner) yang dapat mengubah data atau status jurnal." };
    }

    const statusDb =
      payload.status === "terverifikasi"
        ? "verified"
        : payload.status === "draf"
        ? "draft"
        : payload.status;

    const updateData: Record<string, any> = {
      date: payload.date,
      teaching_hour: payload.teachingHour,
      material: payload.material.trim(),
      status: statusDb,
      sick_count: Math.max(0, payload.sickCount || 0),
      permission_count: Math.max(0, payload.permissionCount || 0),
      alpha_count: Math.max(0, payload.alphaCount || 0),
      note: payload.note?.trim() || null,
      updated_at: new Date().toISOString()
    };

    if (payload.classId) updateData.class_id = payload.classId;
    if (payload.subjectId) updateData.subject_id = payload.subjectId;
    if (payload.teacherId) updateData.teacher_id = payload.teacherId;
    if (payload.teacherAttendanceStatus) updateData.teacher_attendance_status = payload.teacherAttendanceStatus;

    const { error: updateErr } = await jurnalMengajarSupabaseAdmin
      .from("journals")
      .update(updateData)
      .eq("id", journalId);

    if (updateErr) return { error: updateErr.message };

    recordAuditLog({
      tenantId: tenant.id,
      userId: user.id,
      userRole: authority.isSuperadmin ? "superadmin" : "member",
      action: "JOURNAL_UPDATED",
      entity: "journal",
      entityId: journalId,
      payloadChanges: updateData
    }).catch(console.warn);

    return { success: true };
  } catch (e: any) {
    return { error: e?.message || "Gagal memperbarui jurnal." };
  }
}

export async function deleteJournalAction(
  tenantSlug: string,
  journalId: string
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

    if (!tenant) return { error: "Sekolah / Organisasi tidak ditemukan." };

    const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
    const canManage =
      authority.isSuperadmin ||
      (authority.hierarchy ?? 0) >= 50 ||
      authority.roleName === "Admin" ||
      authority.roleName === "Owner" ||
      hasPermission(authority.permissions, PERMISSIONS.membersManage) ||
      hasPermission(authority.permissions, PERMISSIONS.organizationUpdate);

    if (!canManage) {
      return { error: "Akses ditolak: Hanya Pengurus Sekolah (Admin/Owner) yang dapat menghapus data jurnal." };
    }

    const { error: delErr } = await jurnalMengajarSupabaseAdmin
      .from("journals")
      .delete()
      .eq("id", journalId);

    if (delErr) return { error: delErr.message };

    recordAuditLog({
      tenantId: tenant.id,
      userId: user.id,
      userRole: authority.isSuperadmin ? "superadmin" : "member",
      action: "JOURNAL_DELETED",
      entity: "journal",
      entityId: journalId
    }).catch(console.warn);

    return { success: true };
  } catch (e: any) {
    return { error: e?.message || "Gagal menghapus jurnal." };
  }
}
