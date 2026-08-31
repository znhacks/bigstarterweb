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
    const currentCodeCount = existingCodes.filter((c: string) => /^(PRO-)?[0-9A-F]{8}$/.test(c)).length;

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

    if (!hasPro && currentCodeCount >= 1) {
      return { success: false, error: "Paket Gratis hanya dapat membuat maksimal 1 kode. Upgrade ke Pro untuk menambah batas." };
    }
    if (hasPro && currentCodeCount >= 2) {
      return { success: false, error: "Anda telah mencapai batas maksimal 2 kode untuk akun Pro." };
    }

    // 2. Generate a unique code
    const randomHex = crypto.randomBytes(4).toString("hex").toUpperCase();
    const generatedCode = planType === "pro" ? `PRO-${randomHex}` : randomHex;
    const maxTeachers = planType === "pro" ? 50 : 30;

    // 3. Insert into Jurnal Mengajarku supabase
    const { error: insertError } = await dbClient
      .from("schools")
      .insert({
        name: tenant.name,
        code: generatedCode,
        max_teachers: maxTeachers,
        subscription_plan: planType
      });

    if (insertError) {
      console.error("Failed to insert into Jurnal Mengajar schools:", insertError);
      return { success: false, error: "Gagal membuat kode di database Jurnal Mengajarku." };
    }

    // 4. Update the tenant in jmpanel to associate this code (APPENDS existing code)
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

export async function getJurnalActivationCodeData(tenantSlug: string): Promise<{ codes: string[]; tenantName: string; tenantId: string; rawSchoolCode: string; hasPro: boolean }> {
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



    const allCodes = tenant.school_code ? tenant.school_code.split(",").map((c: string) => c.trim()).filter(Boolean) : [];
    
    // Hanya tampilkan kode yang sesuai dengan format generatedCode (8 karakter HEX kapital, opsi prefix PRO-)
    // agar kode manual (seperti NPSN) tidak ikut tampil di layar pengaktifan.
    const codes = allCodes.filter((c: string) => /^(PRO-)?[0-9A-F]{8}$/.test(c));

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

    // 2. Hapus dari database Jurnal Mengajarku
    const { error: deleteError } = await dbClient
      .from("schools")
      .delete()
      .eq("code", codeToDelete);

    if (deleteError) {
      console.error("Failed to delete from Jurnal Mengajar schools:", deleteError);
      return { success: false, error: "Gagal menghapus kode dari database Jurnal Mengajarku." };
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
    const isPro = code.startsWith("PRO-");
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
