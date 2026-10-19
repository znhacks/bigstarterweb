"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabase } from "@/lib/jurnalmengajar-supabase";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";
import { recordAuditLog } from "@/lib/audit";
import crypto from "crypto";

export type CodeTier = "free" | "pro" | "ultra";

function resolveTier(planId?: string | null): CodeTier | "enterprise" {
  if (!planId) return "free";
  const normalized = planId.toLowerCase().trim();
  if (normalized === "enterprise" || normalized.startsWith("enterprise")) return "enterprise";
  if (normalized === "ultra" || normalized.startsWith("ultra")) return "ultra";
  if (normalized === "pro" || normalized.startsWith("pro")) return "pro";
  return "free";
}

async function verifyActivationPermission(
  supabase: any,
  tenantSlug: string
): Promise<{ user: any; tenant: any; authority: any; error?: string }> {
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return { user: null, tenant: null, authority: null, error: "Tidak terautentikasi." };
  }

  const { data: tenant } = await (await tenantRepository(supabase))
    .query()
    .select("id, name, school_code")
    .eq("slug", tenantSlug)
    .maybeSingle();

  if (!tenant) {
    return { user, tenant: null, authority: null, error: "Sekolah / Organisasi tidak ditemukan." };
  }

  const authority = await resolveTenantAuthorityFull(supabase, user.id, tenant.id);
  if (!hasPermission(authority.permissions, PERMISSIONS.monitoringActivation) && !authority.isSuperadmin) {
    return {
      user,
      tenant,
      authority,
      error: "Akses ditolak: Anda tidak memiliki izin untuk mengelola kode aktivasi sekolah."
    };
  }

  return { user, tenant, authority };
}

export async function generateJurnalActivationCode(
  tenantSlug: string, 
  planType: CodeTier = "free"
): Promise<{ success: boolean; code?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const { user, tenant, authority, error: authError } = await verifyActivationPermission(supabase, tenantSlug);
    if (authError || !tenant) {
      return { success: false, error: authError || "Izin ditolak." };
    }
    const dbClient = supabaseAdmin || supabase;

    // 1.5 Cek langganan & batas kuota kode organisasi
    const existingCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    const currentCodeCount = existingCodes.length;

    const { data: subscription } = await dbClient
      .from("subscriptions")
      .select("status, ends_at, plan_id")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    let activeTier: CodeTier | "enterprise" = "free";
    if (subscription) {
      const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
      const isExpired = endsAt ? new Date() > endsAt : false;
      const isActive = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
      if (isActive) {
        activeTier = resolveTier(subscription.plan_id);
      }
    }

    // Validasi izin tier pembuatan kode
    const tierLevel: Record<string, number> = { free: 1, pro: 2, ultra: 3, enterprise: 4 };
    const orgLevel = tierLevel[activeTier] || 1;
    const requestedLevel = tierLevel[planType] || 1;

    if (requestedLevel > orgLevel) {
      return { 
        success: false, 
        error: `Organisasi Anda saat ini berada di paket ${activeTier.toUpperCase()}. Silakan upgrade ke paket yang sesuai untuk membuat kode tier ${planType.toUpperCase()}.` 
      };
    }

    // Kuota kode berdasarkan paket organisasi
    if (activeTier === "free" && currentCodeCount >= 1) {
      return { success: false, error: "Paket Gratis hanya dapat membuat maksimal 1 kode sekolah. Upgrade ke Pro atau Ultra untuk menambah batas." };
    }
    if (activeTier === "pro" && currentCodeCount >= 2) {
      return { success: false, error: "Paket Pro hanya dapat membuat maksimal 2 kode sekolah. Upgrade ke Ultra untuk menambah batas." };
    }
    if (activeTier === "ultra" && currentCodeCount >= 10) {
      return { success: false, error: "Paket Ultra dapat membuat maksimal 10 kode sekolah. Hubungi Enterprise untuk batas lebih besar." };
    }

    // 2. Generate plan-based random code (e.g. PRO-1234, ULTRA-1234, FREE-1234)
    const prefix = (planType || "free").trim().toUpperCase();
    let generatedCode = "";
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 15) {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const candidate = `${prefix}-${randomNum}`;

      const { data: existingSchool } = await dbClient
        .from("schools")
        .select("id")
        .eq("code", candidate)
        .maybeSingle();

      if (!existingSchool && !existingCodes.includes(candidate)) {
        generatedCode = candidate;
        isUnique = true;
      }
      attempts++;
    }

    if (!generatedCode) {
      const fallbackNum = Math.floor(10000 + Math.random() * 90000);
      generatedCode = `${prefix}-${fallbackNum}`;
    }

    // 3. Update the tenant in jmpanel to store this activation code
    const newCodes = [...existingCodes, generatedCode];
    
    await dbClient.from("tenants").update({
      school_code: newCodes.join(",")
    }).eq("id", tenant.id);

    // 4. Inisialisasi awal di tabel schools jika perlu
    const maxTeachers = planType === "ultra" ? 150 : planType === "pro" ? 50 : 30;
    await dbClient.from("schools").upsert({
      name: "",
      code: generatedCode,
      subscription_plan: planType,
      status: "active",
      max_teachers: maxTeachers
    }, { onConflict: "code" });

    return { success: true, code: generatedCode };
  } catch (error: any) {
    console.error("Error generating code:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function getJurnalActivationCodeData(tenantSlug: string): Promise<{ 
  codes: { code: string; status: boolean; isPro: boolean; tier: CodeTier; isUsed: boolean; schoolName: string | null }[]; 
  tenantName: string; 
  tenantId: string; 
  rawSchoolCode: string; 
  hasPro: boolean;
  tenantTier: CodeTier | "enterprise";
}> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, name, school_code")
      .eq("slug", tenantSlug)
      .single();

    if (!tenant) {
      return { codes: [], tenantName: "", tenantId: "", rawSchoolCode: "", hasPro: false, tenantTier: "free" };
    }

    const { data: subscription } = await dbClient
      .from("subscriptions")
      .select("status, ends_at, plan_id")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    let tenantTier: CodeTier | "enterprise" = "free";
    let hasPaidPlan = false;
    if (subscription) {
      const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
      const isExpired = endsAt ? new Date() > endsAt : false;
      const isActive = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
      if (isActive) {
        tenantTier = resolveTier(subscription.plan_id);
        hasPaidPlan = tenantTier !== "free";
      }
    }

    let allCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    const codesList = allCodes;

    // Auto-downgrade in schools table if subscription is expired
    if (!hasPaidPlan && codesList.length > 0) {
      await dbClient
        .from("schools")
        .update({ subscription_plan: "free", max_teachers: 30 })
        .in("code", codesList)
        .neq("subscription_plan", "free");
    }

    // Fetch statuses and plan info from schools table
    let codes: { code: string; status: boolean; isPro: boolean; tier: CodeTier; isUsed: boolean; schoolName: string | null }[] = [];
    
    if (codesList.length > 0) {
      const { data: allSchoolsData } = await dbClient
        .from("schools")
        .select("id, name, code, status, subscription_plan");

      codes = codesList.map((code: string) => {
        const cLower = code.trim().toLowerCase();

        // Find matching schools for this code (support exact, comma-separated, or token match)
        const matchingSchools = (allSchoolsData || []).filter((s: any) => {
          const sCodes = (s.code || "").split(",").map((c: string) => c.trim().toLowerCase()).filter(Boolean);
          return sCodes.includes(cLower) || (s.code && s.code.toLowerCase() === cLower);
        });

        // Prioritize school with a non-empty name
        const schoolData = matchingSchools.find((s: any) => s.name && s.name.trim() !== "") || matchingSchools[0];

        let plan = (schoolData?.subscription_plan || "").toLowerCase() as CodeTier;
        if (!plan || plan === "free") {
          const upperCode = code.toUpperCase();
          if (upperCode.startsWith("ULTRA-") || upperCode.startsWith("ULTRA")) plan = "ultra";
          else if (upperCode.startsWith("PRO-") || upperCode.startsWith("PRO")) plan = "pro";
          else plan = "free";
        }
        const finalTier: CodeTier = plan === "ultra" ? "ultra" : plan === "pro" ? "pro" : "free";
        return { 
          code, 
          status: schoolData ? schoolData.status === "active" : true,
          isPro: finalTier === "pro" || finalTier === "ultra",
          tier: finalTier,
          isUsed: !!schoolData && !!schoolData.name && schoolData.name.trim() !== "",
          schoolName: schoolData?.name || null
        };
      });
    }

    return { 
      codes, 
      tenantName: tenant.name || "", 
      tenantId: tenant.id, 
      rawSchoolCode: tenant.school_code || "",
      hasPro: hasPaidPlan,
      tenantTier
    };
  } catch (error) {
    return { codes: [], tenantName: "", tenantId: "", rawSchoolCode: "", hasPro: false, tenantTier: "free" };
  }
}

export async function toggleJurnalActivationCode(tenantSlug: string, codeToToggle: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;
    
    // Verifikasi tenant
    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, school_code")
      .eq("slug", tenantSlug)
      .single();

    if (!tenant) return { success: false, error: "Tenant not found." };
    if (!tenant.school_code?.includes(codeToToggle)) return { success: false, error: "Invalid code." };

    const newStatus = isActive ? "active" : "inactive";
    const updatePayload: any = { status: newStatus };

    const { data: allSchools } = await dbClient.from("schools").select("id, code");
    const cLower = codeToToggle.trim().toLowerCase();
    const targetSchools = (allSchools || []).filter((s: any) => {
      const sCodes = (s.code || "").split(",").map((c: string) => c.trim().toLowerCase()).filter(Boolean);
      return sCodes.includes(cLower) || (s.code && s.code.toLowerCase() === cLower);
    });

    if (targetSchools.length > 0) {
      const ids = targetSchools.map((s: any) => s.id);
      const { error } = await dbClient.from("schools").update(updatePayload).in("id", ids);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await dbClient.from("schools").update(updatePayload).eq("code", codeToToggle);
      if (error) return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateCodeTierAction(
  tenantSlug: string,
  codeToUpdate: string,
  targetPlan: CodeTier = "pro"
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { user, tenant, authority, error: authError } = await verifyActivationPermission(supabase, tenantSlug);
    if (authError || !tenant) {
      return { success: false, error: authError || "Izin ditolak." };
    }
    const dbClient = supabaseAdmin || supabase;

    const tenantCodes = tenant.school_code
      ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean)
      : [];

    if (!tenantCodes.includes(codeToUpdate)) {
      return { success: false, error: "Kode tidak valid untuk organisasi ini." };
    }

    // 2. Cek apakah tenant berhak atas paket yang diminta
    if (targetPlan !== "free") {
      const { data: subscription } = await dbClient
        .from("subscriptions")
        .select("status, ends_at, plan_id")
        .eq("tenant_id", tenant.id)
        .maybeSingle();

      let tenantTier: CodeTier | "enterprise" = "free";
      if (subscription) {
        const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
        const isExpired = endsAt ? new Date() > endsAt : false;
        const isActive = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
        if (isActive) {
          tenantTier = resolveTier(subscription.plan_id);
        }
      }

      const tierLevel: Record<string, number> = { free: 1, pro: 2, ultra: 3, enterprise: 4 };
      const orgLevel = tierLevel[tenantTier] || 1;
      const requestedLevel = tierLevel[targetPlan] || 1;

      if (requestedLevel > orgLevel) {
        return {
          success: false,
          error: `Organisasi Anda saat ini berada di paket ${tenantTier.toUpperCase()}. Silakan upgrade untuk mengaktifkan kode ke tier ${targetPlan.toUpperCase()}.`
        };
      }
    }

    // 3. Update tabel schools
    const { data: allSchools } = await dbClient
      .from("schools")
      .select("id, name, code, max_teachers");

    const cLower = codeToUpdate.trim().toLowerCase();
    const matchingSchools = (allSchools || []).filter((s: any) => {
      const sCodes = (s.code || "").split(",").map((c: string) => c.trim().toLowerCase()).filter(Boolean);
      return sCodes.includes(cLower) || (s.code && s.code.toLowerCase() === cLower);
    });

    const targetSchool = matchingSchools.find((s: any) => s.name && s.name.trim() !== "") || matchingSchools[0];
    const maxTeachers =
      targetPlan === "ultra"
        ? Math.max(150, targetSchool?.max_teachers || 0)
        : targetPlan === "pro"
        ? Math.max(50, targetSchool?.max_teachers || 0)
        : 30;

    if (matchingSchools.length > 0) {
      const ids = matchingSchools.map((s: any) => s.id);
      const { error } = await dbClient
        .from("schools")
        .update({
          subscription_plan: targetPlan,
          status: "active",
          max_teachers: maxTeachers
        })
        .in("id", ids);

      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await dbClient.from("schools").insert({
        name: "",
        code: codeToUpdate,
        subscription_plan: targetPlan,
        status: "active",
        max_teachers: maxTeachers
      });

      if (error) return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error updating code tier:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function deleteJurnalActivationCode(tenantSlug: string, codeToDelete: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { user, tenant, authority, error: authError } = await verifyActivationPermission(supabase, tenantSlug);
    if (authError || !tenant) {
      return { success: false, error: authError || "Izin ditolak." };
    }
    const dbClient = supabaseAdmin || supabase;

    // 2. Putuskan hubungan di database Jurnal Mengajarku (kosongkan kodenya, JANGAN hapus sekolahnya!)
    const { data: allSchools } = await dbClient
      .from("schools")
      .select("id, code");

    const cLower = codeToDelete.trim().toLowerCase();
    for (const s of allSchools || []) {
      const sCodes = (s.code || "").split(",").map((c: string) => c.trim()).filter(Boolean);
      if (sCodes.map((c: string) => c.toLowerCase()).includes(cLower) || (s.code && s.code.toLowerCase() === cLower)) {
        const remaining = sCodes.filter((c: string) => c.toLowerCase() !== cLower);
        await dbClient
          .from("schools")
          .update({
            code: remaining.join(","),
            ...(remaining.length === 0 ? { subscription_plan: "free" } : {})
          })
          .eq("id", s.id);
      }
    }

    // 3. Update the tenant in jmpanel to remove this code
    const existingCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    const newCodes = existingCodes.filter((c: string) => c !== codeToDelete);
    
    await dbClient.from("tenants").update({
      school_code: newCodes.join(",")
    }).eq("id", tenant.id);

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting code:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function getSchoolDataAction(code: string) {
  try {
    const { data: allSchools, error } = await supabaseAdmin
      .from("schools")
      .select("id, name, address, phone, max_teachers, code");

    if (error) {
      console.error("Error fetching school data:", error);
      return { success: false, error: "Gagal memuat data sekolah." };
    }

    const cLower = code.trim().toLowerCase();
    const matches = (allSchools || []).filter((s: any) => {
      const sCodes = (s.code || "").split(",").map((c: string) => c.trim().toLowerCase()).filter(Boolean);
      return sCodes.includes(cLower) || (s.code && s.code.toLowerCase() === cLower);
    });

    const target = matches.find((s: any) => s.name && s.name.trim() !== "") || matches[0];

    return { success: true, data: target || null };
  } catch (error: any) {
    console.error("Exception fetching school data:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function updateSchoolDataAction(code: string, payload: { name: string; address: string; phone: string; max_teachers: number }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Tidak terautentikasi." };
    }

    const { data: allSchools } = await supabaseAdmin
      .from("schools")
      .select("id, name, code, subscription_plan");

    const cLower = code.trim().toLowerCase();
    const matches = (allSchools || []).filter((s: any) => {
      const sCodes = (s.code || "").split(",").map((c: string) => c.trim().toLowerCase()).filter(Boolean);
      return sCodes.includes(cLower) || (s.code && s.code.toLowerCase() === cLower);
    });

    const school = matches.find((s: any) => s.name && s.name.trim() !== "") || matches[0];

    const plan = (school?.subscription_plan || "free").toLowerCase();
    const maxLimit = plan === "ultra" ? 150 : plan === "pro" ? 50 : 30;

    if (payload.max_teachers > maxLimit) {
      return { 
        success: false, 
        error: `Maksimal ${maxLimit} guru untuk paket ${plan.toUpperCase()}. Silakan upgrade ke paket berbayar untuk menambah kuota.` 
      };
    }

    if (school) {
      const { error } = await supabaseAdmin
        .from("schools")
        .update(payload)
        .eq("id", school.id);

      if (error) {
        console.error("Error updating school data:", error);
        return { success: false, error: "Gagal menyimpan data sekolah." };
      }
    } else {
      const { error } = await supabaseAdmin
        .from("schools")
        .update(payload)
        .eq("code", code);

      if (error) {
        console.error("Error updating school data:", error);
        return { success: false, error: "Gagal menyimpan data sekolah." };
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error("Exception updating school data:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

