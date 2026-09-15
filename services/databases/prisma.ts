import { PrismaClient } from "@prisma/client";
import { IDatabaseService } from "@/interfaces/database";
import { withAuditLogging } from "@/lib/prisma-audit";

const globalPrisma = new PrismaClient();
const connectionCache: Record<string, any> = {};

export class PrismaDatabaseService implements IDatabaseService<any> {
  async getClient(subdomain: string) {
    const tenant = (await globalPrisma.tenant.findFirst({
      where: { slug: subdomain }
    })) as any;

    if (!tenant) throw new Error("Tenant tidak terdaftar");

    if (tenant.dbModel === "SHARED") {
      const auditedClient = withAuditLogging(globalPrisma, tenant.id);
      return { client: auditedClient, tenantId: tenant.id, dbModel: "SHARED" as const };
    }

    if (!connectionCache[tenant.id]) {
      const baseClient = new PrismaClient({
        datasources: {
          db: { url: tenant.db_connection_string! }
        }
      });
      connectionCache[tenant.id] = withAuditLogging(baseClient, tenant.id);
    }

    return {
      client: connectionCache[tenant.id],
      tenantId: tenant.id,
      dbModel: "ISOLATED" as const
    };
  }
}
