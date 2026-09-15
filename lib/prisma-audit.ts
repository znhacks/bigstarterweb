import { PrismaClient } from "@prisma/client";
import { recordAuditLog } from "@/lib/audit";

/**
 * Membungkus instance PrismaClient dengan extension auditing otomatis.
 * Setiap mutasi data (create, update, delete) akan tercatat ke tabel audit_logs.
 */
export function withAuditLogging<T extends PrismaClient>(
  prisma: T,
  tenantId?: string | null
) {
  return prisma.$extends({
    name: "auditLoggingExtension",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const isMutation = [
            "create",
            "update",
            "delete",
            "updateMany",
            "deleteMany",
            "upsert"
          ].includes(operation);

          // Jalankan query asli ke database
          const result = await query(args);

          // Jika operasi adalah mutasi data, catat ke audit log secara background
          if (isMutation) {
            try {
              let entityId: string | undefined = undefined;
              if (result && typeof result === "object" && "id" in result) {
                entityId = String((result as any).id);
              } else if (args && typeof args === "object" && "where" in args && (args as any).where?.id) {
                entityId = String((args as any).where.id);
              }

              // Filter field sensitif seperti password / secret
              const cleanPayload = JSON.parse(
                JSON.stringify(args, (key, value) => {
                  if (/password|secret|token|key_hash/i.test(key)) return "[REDACTED]";
                  return value;
                })
              );

              recordAuditLog({
                tenantId: tenantId || null,
                action: `${model.toUpperCase()}_${operation.toUpperCase()}`,
                entity: model,
                entityId,
                payloadChanges: {
                  operation,
                  args: cleanPayload
                }
              }).catch((err) => {
                console.warn("[PrismaAudit] Failed to log mutation:", err);
              });
            } catch (err) {
              console.warn("[PrismaAudit] Error during audit interception:", err);
            }
          }

          return result;
        }
      }
    }
  });
}
