import { z } from "zod";
import { normalizePhoneNumber } from "@/lib/i18n/phone";

const phoneNumberSchema = z
  .string({ message: "Nomor telepon wajib diisi" })
  .trim()
  .min(1, "Nomor telepon wajib diisi")
  .refine((value) => normalizePhoneNumber(value) !== null, {
    message: "Format nomor telepon tidak valid"
  });

/**
 * Deterministic Zod Schema untuk Login (Kompatibel Zod v4)
 * Mendukung login memakai email atau nomor telepon.
 */
export const loginSchema = z
  .object({
    email: z
      .union([
        z.string().trim().toLowerCase().email("Format email tidak valid"),
        z.literal("")
      ])
      .optional(),
    phone: z.union([phoneNumberSchema, z.literal("")]).optional(),
    password: z
      .string({ message: "Password wajib diisi" })
      .min(6, "Password minimal 6 karakter"),
    turnstileToken: z.string().optional()
  })
  .refine((data) => Boolean(data.email?.trim() || data.phone?.trim()), {
    message: "Email atau nomor telepon wajib diisi",
    path: ["email"]
  });

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Deterministic Zod Schema untuk Registrasi Pengguna & Sekolah (Kompatibel Zod v4)
 */
export const registerSchema = z.object({
  firstName: z
    .string({ message: "Nama depan wajib diisi" })
    .trim()
    .min(1, "Nama depan tidak boleh kosong")
    .max(50, "Nama depan maksimal 50 karakter"),
  lastName: z
    .string()
    .trim()
    .max(50, "Nama belakang maksimal 50 karakter")
    .optional()
    .default(""),
  email: z
    .string({ message: "Email wajib diisi" })
    .trim()
    .toLowerCase()
    .email("Format email tidak valid"),
  phone: phoneNumberSchema,
  password: z
    .string({ message: "Password wajib diisi" })
    .min(8, "Password minimal 8 karakter")
    .regex(/[A-Za-z]/, "Password harus mengandung minimal satu huruf")
    .regex(/[0-9]/, "Password harus mengandung minimal satu angka"),
  regType: z.enum(["create", "join"]),
  orgName: z
    .string()
    .trim()
    .max(100, "Nama sekolah maksimal 100 karakter")
    .optional(),
  schoolCode: z.string().trim().optional(),
  inviteCode: z.string().trim().optional(),
  turnstileToken: z.string().optional()
}).refine(
  (data) => {
    if (data.regType === "create") {
      return Boolean(data.orgName && data.orgName.trim().length >= 2);
    }
    return true;
  },
  {
    message: "Nama institusi / sekolah wajib diisi minimal 2 karakter untuk pendaftaran baru.",
    path: ["orgName"]
  }
).refine(
  (data) => {
    if (data.regType === "join") {
      return Boolean(data.inviteCode && data.inviteCode.trim().length > 0);
    }
    return true;
  },
  {
    message: "Kode undangan (invite code) wajib diisi untuk bergabung.",
    path: ["inviteCode"]
  }
);

export type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Deterministic Zod Schema untuk Reset & Change Password
 */
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter")
    .regex(/[A-Za-z]/, "Password baru harus mengandung huruf")
    .regex(/[0-9]/, "Password baru harus mengandung angka"),
  confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Konfirmasi password baru tidak cocok",
  path: ["confirmPassword"]
});

export type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;
