"use server";

import { randomUUID } from "crypto";
import { getStorageService } from "@/lib/providers";
import { getTenantSubdomain } from "@/lib/tenant";
import { projectRepository } from "@/supabase/repositories/projects";
import { requireTenantAccessBySlug } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { PERMISSIONS } from "@/modules/rbac/shared";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type DetectedImageType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

function detectImageType(buffer: Buffer): DetectedImageType | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    buffer.length >= 6 &&
    (buffer.toString("ascii", 0, 6) === "GIF87a" || buffer.toString("ascii", 0, 6) === "GIF89a")
  ) {
    return "image/gif";
  }
  return null;
}

function extensionForType(type: DetectedImageType): string {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  if (type === "image/gif") return "gif";
  return "webp";
}

export async function createProjectAction(formData: FormData) {
  try {
    const subdomain = await getTenantSubdomain();
    if (!subdomain) return { error: "Akses ditolak" };

    const access = await requireTenantAccessBySlug(subdomain, PERMISSIONS.organizationUpdate);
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
      const detectedType = detectImageType(buffer);
      if (!detectedType || detectedType !== file.type) {
        return { error: "Isi file bukan gambar yang valid." };
      }

      logoUrl = await storageProvider.uploadFile(
        "project-assets",
        `logos/${randomUUID()}.${extensionForType(detectedType)}`,
        buffer,
        detectedType,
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
