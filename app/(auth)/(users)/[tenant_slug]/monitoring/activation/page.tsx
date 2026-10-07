import { getJurnalActivationCodeData } from "./actions";
import { ActivationView } from "./view";
import { requirePermission } from "@/lib/auth";
import { PERMISSIONS } from "@/modules/rbac/shared";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{
    tenant_slug: string;
  }>;
}

export default async function ActivationPage({ params }: PageProps) {
  const { tenant_slug } = await params;
  await requirePermission(PERMISSIONS.monitoringActivation, tenant_slug);
  const data = await getJurnalActivationCodeData(tenant_slug);

  return (
    <ActivationView
      tenantSlug={tenant_slug}
      initialCodes={data.codes}
      tenantName={data.tenantName}
      tenantId={data.tenantId}
      rawSchoolCode={data.rawSchoolCode}
      hasPro={data.hasPro}
      tenantTier={data.tenantTier}
    />
  );
}
