import { z } from "zod";

/**
 * Standard ID Validator (UUID atau CUID/alphanumeric string)
 */
export const idParamSchema = z.string().min(1, "Identifier tidak boleh kosong");

export const uuidSchema = z.string().uuid("Format ID harus UUID valid");

/**
 * Standard Pagination & Filter Query Schema
 */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc")
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/**
 * Helper validasi payload dengan format error terstruktur
 */
export function validatePayload<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string; issues: Record<string, string> } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const fieldPath = issue.path.join(".");
      issues[fieldPath || "general"] = issue.message;
    }
    const firstErrorMessage = result.error.issues[0]?.message || "Validasi data gagal";
    return {
      success: false,
      error: firstErrorMessage,
      issues
    };
  }
  return { success: true, data: result.data };
}
