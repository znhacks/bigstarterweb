import { getActivityLogsData } from "./actions";
import { ActivityLogsView } from "./view";
import { requirePermission } from "@/lib/auth";
import { PERMISSIONS } from "@/modules/rbac/shared";

interface PageProps {
  params: Promise<{
    tenant_slug: string;
  }>;
}

export default async function ActivityLogsPage({ params }: PageProps) {
  const { tenant_slug } = await params;
  await requirePermission(PERMISSIONS.monitoringActivityLogs, tenant_slug);
  const data = await getActivityLogsData(tenant_slug);

  return (
    <ActivityLogsView
      schoolCode={data.schoolCode}
      tenantName={data.tenantName}
      connectedSchools={data.connectedSchools}
      logs={data.logs}
      stats={data.stats}
    />
  );
}
