import { getJournalLogsData } from "./actions";
import { JournalLogsView } from "./view";
import { requirePermission } from "@/lib/auth";
import { PERMISSIONS } from "@/modules/rbac/shared";

interface PageProps {
  params: Promise<{
    tenant_slug: string;
  }>;
}

export default async function JournalLogsPage({ params }: PageProps) {
  const { tenant_slug } = await params;
  await requirePermission(PERMISSIONS.monitoringJournals, tenant_slug);
  const data = await getJournalLogsData(tenant_slug);

  return (
    <JournalLogsView
      schoolCode={data.schoolCode}
      tenantName={data.tenantName}
      connectedSchools={data.connectedSchools}
      journals={data.journals}
      stats={data.stats}
      canExport={data.canExport}
      canManage={data.canManage}
    />
  );
}
