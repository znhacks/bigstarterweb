"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { jurnalMengajarSupabase } from "@/lib/jurnalmengajar-supabase";
import crypto from "crypto";

export async function generateJurnalActivationCode(tenantSlug: string, planType: "free" | "pro" = "free"): Promise<{ success: boolean; code?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    // 1. Get tenant
    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, name, school_code")
      .eq("slug", tenantSlug)
      .single();

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    // 1.5 Cek langganan & batas kuota kode
    const existingCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    const currentCodeCount = existingCodes.filter((c: string) => 
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c) || /^(PRO-)?[0-9A-F]{8}$/.test(c)
    ).length;

    const { data: subscription } = await dbClient
      .from("subscriptions")
      .select("status, ends_at")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    let hasPro = false;
    let endsAt: Date | null = null;
    if (subscription) {
      endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
      const isExpired = endsAt ? new Date() > endsAt : false;
      hasPro = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
    }

    if (!hasPro && currentCodeCount >= 1) {
      return { success: false, error: "Paket Gratis hanya dapat membuat maksimal 1 kode. Upgrade ke Pro untuk menambah batas." };
    }
    if (hasPro && currentCodeCount >= 2) {
      return { success: false, error: "Anda telah mencapai batas maksimal 2 kode untuk akun Pro." };
    }

    // 2. Generate a standard UUID as activation code
    const generatedCode = crypto.randomUUID();

    // 3. Update the tenant in jmpanel to store this activation code
    const newCodes = [...existingCodes, generatedCode];
    
    await dbClient.from("tenants").update({
      school_code: newCodes.join(",")
    }).eq("id", tenant.id);

    return { success: true, code: generatedCode };
  } catch (error: any) {
    console.error("Error generating code:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function getJurnalActivationCodeData(tenantSlug: string): Promise<{ 
  codes: { code: string; status: boolean; isPro: boolean; isUsed: boolean; schoolName: string | null }[]; 
  tenantName: string; 
  tenantId: string; 
  rawSchoolCode: string; 
  hasPro: boolean 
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
      return { codes: [], tenantName: "", tenantId: "", rawSchoolCode: "", hasPro: false };
    }

    const { data: subscription } = await dbClient
      .from("subscriptions")
      .select("status, ends_at")
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    let hasPro = false;
    if (subscription) {
      const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
      const isExpired = endsAt ? new Date() > endsAt : false;
      hasPro = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
    }

    let allCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    
    // Filter codes (support both UUID and legacy hex)
    const codesList = allCodes.filter((c: string) => 
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c) || /^(PRO-)?[0-9A-F]{8}$/.test(c)
    );

    // Auto-downgrade in schools table if subscription is expired
    if (!hasPro && codesList.length > 0) {
      await dbClient
        .from("schools")
        .update({ subscription_plan: "free", max_teachers: 30 })
        .in("code", codesList)
        .eq("subscription_plan", "pro");
    }

    // Fetch statuses and plan info from schools table
    let codes: { code: string; status: boolean; isPro: boolean; isUsed: boolean; schoolName: string | null }[] = [];
    
    if (codesList.length > 0) {
      const { data: schoolsData } = await dbClient
        .from("schools")
        .select("name, code, status, subscription_plan")
        .in("code", codesList);

      codes = codesList.map((code: string) => {
        const schoolData = schoolsData?.find((s: any) => s.code === code);
        return { 
          code, 
          status: schoolData ? schoolData.status === "active" : true,
          isPro: schoolData ? (schoolData.subscription_plan === "pro") : hasPro,
          isUsed: !!schoolData,
          schoolName: schoolData?.name || null
        };
      });
    }

    return { 
      codes, 
      tenantName: tenant.name || "", 
      tenantId: tenant.id, 
      rawSchoolCode: tenant.school_code || "",
      hasPro
    };
  } catch (error) {
    return { codes: [], tenantName: "", tenantId: "", rawSchoolCode: "", hasPro: false };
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

    // Jika diaktifkan kembali dan tenant memiliki langganan Pro aktif, pulihkan juga subscription_plan ke pro
    if (isActive) {
      const { data: subscription } = await dbClient
        .from("subscriptions")
        .select("status, ends_at")
        .eq("tenant_id", tenant.id)
        .maybeSingle();

      let hasPro = false;
      if (subscription) {
        const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
        const isExpired = endsAt ? new Date() > endsAt : false;
        hasPro = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
      }

      if (hasPro) {
        updatePayload.subscription_plan = "pro";
        updatePayload.max_teachers = 50;
      }
    }

    const { error } = await dbClient.from("schools").update(updatePayload).eq("code", codeToToggle);
    if (error) return { success: false, error: error.message };

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateCodeTierAction(
  tenantSlug: string,
  codeToUpdate: string,
  targetPlan: "pro" | "free" = "pro"
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const dbClient = supabaseAdmin || supabase;

    // 1. Verifikasi tenant
    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, school_code")
      .eq("slug", tenantSlug)
      .single();

    if (!tenant) return { success: false, error: "Tenant tidak ditemukan." };

    const tenantCodes = tenant.school_code
      ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean)
      : [];

    if (!tenantCodes.includes(codeToUpdate)) {
      return { success: false, error: "Kode tidak valid untuk organisasi ini." };
    }

    // 2. Cek apakah tenant berhak atas paket Pro
    if (targetPlan === "pro") {
      const { data: subscription } = await dbClient
        .from("subscriptions")
        .select("status, ends_at")
        .eq("tenant_id", tenant.id)
        .maybeSingle();

      let hasPro = false;
      if (subscription) {
        const endsAt = subscription.ends_at ? new Date(subscription.ends_at) : null;
        const isExpired = endsAt ? new Date() > endsAt : false;
        hasPro = (subscription.status === "active" || subscription.status === "trialing") && !isExpired;
      }

      if (!hasPro) {
        return {
          success: false,
          error: "Organisasi Anda belum memiliki paket Pro aktif. Silakan upgrade paket terlebih dahulu."
        };
      }

      // Cek kuota Pro (maks 2 kode Pro)
      const { data: currentProSchools } = await dbClient
        .from("schools")
        .select("code")
        .in("code", tenantCodes)
        .eq("subscription_plan", "pro");

      const proCodes = currentProSchools?.map((s: any) => s.code) || [];
      if (proCodes.length >= 2 && !proCodes.includes(codeToUpdate)) {
        return {
          success: false,
          error: "Anda telah mencapai batas maksimal 2 kode Pro."
        };
      }
    }

    // 3. Update tabel schools
    const { data: existingSchool } = await dbClient
      .from("schools")
      .select("id, max_teachers")
      .eq("code", codeToUpdate)
      .maybeSingle();

    const maxTeachers =
      targetPlan === "pro"
        ? Math.max(50, existingSchool?.max_teachers || 0)
        : 30;

    if (existingSchool) {
      const { error } = await dbClient
        .from("schools")
        .update({
          subscription_plan: targetPlan,
          status: "active",
          max_teachers: maxTeachers
        })
        .eq("code", codeToUpdate);

      if (error) return { success: false, error: error.message };
    } else {
      // Jika sekolah belum terdaftar di tabel schools, siapkan entri awal
      const { error } = await dbClient.from("schools").insert({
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
    const dbClient = supabaseAdmin || supabase;

    // 1. Get tenant
    const { data: tenant } = await (await tenantRepository(dbClient))
      .query()
      .select("id, school_code")
      .eq("slug", tenantSlug)
      .single();

    if (!tenant) {
      return { success: false, error: "Tenant not found." };
    }

    // 2. Putuskan hubungan di database Jurnal Mengajarku (kosongkan kodenya, JANGAN hapus sekolahnya!)
    await dbClient
      .from("schools")
      .update({ code: "", subscription_plan: "free" })
      .eq("code", codeToDelete);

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
    const { data, error } = await supabaseAdmin
      .from("schools")
      .select("name, address, phone, max_teachers")
      .eq("code", code)
      .maybeSingle();

    if (error) {
      console.error("Error fetching school data:", error);
      return { success: false, error: "Gagal memuat data sekolah." };
    }

    return { success: true, data };
  } catch (error: any) {
    console.error("Exception fetching school data:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

export async function updateSchoolDataAction(code: string, payload: { name: string; address: string; phone: string; max_teachers: number }) {
  try {
    const { data: school } = await supabaseAdmin
      .from("schools")
      .select("subscription_plan")
      .eq("code", code)
      .maybeSingle();

    const isPro = school?.subscription_plan === "pro" || code.startsWith("PRO-");
    const maxLimit = isPro ? 50 : 30;

    if (payload.max_teachers > maxLimit) {
      return { 
        success: false, 
        error: `Maksimal ${maxLimit} guru untuk paket ${isPro ? 'Pro' : 'Gratis'}. Silakan upgrade ke paket berbayar untuk menambah kuota.` 
      };
    }

    const { error } = await supabaseAdmin
      .from("schools")
      .update(payload)
      .eq("code", code);

    if (error) {
      console.error("Error updating school data:", error);
      return { success: false, error: "Gagal menyimpan data sekolah." };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Exception updating school data:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem." };
  }
}

