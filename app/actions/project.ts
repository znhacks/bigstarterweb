"use server";

import { getStorageService } from "@/lib/providers";
import { getTenantSubdomain } from "@/lib/tenant";
import { projectRepository } from "@/supabase/repositories/projects";
import { requireTenantAccessBySlug } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/api/supabase-server";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function createProjectAction(formData: FormData) {
  try {
    const subdomain = await getTenantSubdomain();
    if (!subdomain) return { error: "Akses ditolak" };

    const access = await requireTenantAccessBySlug(subdomain);
    if (!access.ok) return { error: access.error };

    const tenantId = access.data.tenant.id as string;

    const projectName = String(formData.get("name") || "").trim().slice(0, 150);
    const file = formData.get("logo") as File | null;

    if (!projectName) return { error: "Nama project wajib diisi" };

    if (file && file.size > 0) {
      if (file.size > MAX_FILE_SIZE) {
        return { error: "Ukuran file terlalu besar (maksimal 5 MB)." };
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return { error: "Format file tidak didukung." };
      }
    }

    const storageProvider = getStorageService();
    let logoUrl = "";

    if (file && file.size > 0) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const ext = file.type.split("/")[1] || "bin";

      logoUrl = await storageProvider.uploadFile(
        "project-assets",
        `logos/${Date.now()}.${ext}`,
        buffer,
        file.type,
        tenantId,
        "SHARED"
      );
    }

    const { data, error } = await (await projectRepository(supabaseAdmin as any))
      .query()
      .insert({
        name: projectName,
        logo_url: logoUrl,
        tenant_id: tenantId
      })
      .select();

    if (error) throw error;

    return { success: true, data };
  } catch (err: any) {
    console.error("[createProjectAction] Error:", err);
    return { error: "Terjadi kesalahan" };
  }
}
