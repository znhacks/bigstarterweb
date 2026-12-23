"use server";

import { getServerSession } from "@/lib/session";
import { getStorageService } from "@/lib/providers";
import { profileRepository } from "@/supabase/repositories/profiles";
import { tenantRepository } from "@/supabase/repositories/tenants";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS, hasPermission } from "@/modules/rbac/shared";
import { revalidatePath } from "next/cache";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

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

function validateImageFile(file: File): { error?: string } {
  if (!file || file.size === 0) {
    return { error: "File tidak ditemukan" };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { error: "Ukuran file terlalu besar (maksimal 5 MB)." };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: "Format file tidak didukung. Harap gunakan format gambar (JPEG, PNG, WebP, GIF)." };
  }
  return {};
}

export async function uploadUserAvatarAction(formData: FormData) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return { error: "Belum terautentikasi" };
    }

    const file = formData.get("file") as File;
    const validation = validateImageFile(file);
    if (validation.error) return { error: validation.error };

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return { error: "Isi file bukan gambar yang valid." };
    }

    const storage = getStorageService();
    const filePath = `users/${session.user.id}/${Date.now()}.${extensionForType(detectedType)}`;
    const publicUrl = await storage.uploadFile("avatars", filePath, buffer, detectedType);

    // Update DB profiles via supabaseAdmin agar dipastikan tersimpan permanen
    const profileRepo = await profileRepository(supabaseAdmin);
    const { error: dbError } = await profileRepo
      .query()
      .update({ avatar: publicUrl })
      .eq("id", session.user.id);

    if (dbError) throw dbError;

    // Revalidate seluruh halaman agar cache server-side diperbarui
    revalidatePath("/", "layout");

    return { success: true, publicUrl };
  } catch (err: any) {
    console.error("Gagal upload avatar via server action:", err);
    return { error: "Gagal mengunggah foto profil" };
  }
}

export async function uploadOrganizationLogoAction(formData: FormData) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return { error: "Belum terautentikasi" };
    }

    const tenantId = formData.get("tenantId") as string;
    const file = formData.get("file") as File;

    if (!tenantId) {
      return { error: "ID Sekolah tidak valid" };
    }
    const validation = validateImageFile(file);
    if (validation.error) return { error: validation.error };

    // Wajib permission organization.update (superadmin otomatis lolos).
    const authority = await resolveTenantAuthorityFull(supabaseAdmin as any, session.user.id, tenantId);
    if (!hasPermission(authority.permissions, PERMISSIONS.organizationUpdate)) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk mengubah logo sekolah." };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return { error: "Isi file bukan gambar yang valid." };
    }

    const storage = getStorageService();
    const filePath = `organizations/${tenantId}/${Date.now()}.${extensionForType(detectedType)}`;
    const publicUrl = await storage.uploadFile("avatars", filePath, buffer, detectedType);

    // Update DB tenants via supabaseAdmin (service role)
    const tenantRepo = await tenantRepository(supabaseAdmin);
    const { error: dbError } = await tenantRepo
      .query()
      .update({ logo: publicUrl })
      .eq("id", tenantId);

    if (dbError) throw dbError;

    // Revalidate seluruh halaman agar cache server-side diperbarui
    revalidatePath("/", "layout");

    return { success: true, publicUrl };
  } catch (err: any) {
    console.error("Gagal upload logo via server action:", err);
    return { error: "Gagal mengunggah logo sekolah" };
  }
}
