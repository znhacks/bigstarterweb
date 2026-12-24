import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { constructMetadata } from "@/lib/metadata";
import { LandingHeader } from "@/components/landing/header";
import { PricingSection } from "@/components/landing/pricing-section";
import { LandingFooter } from "@/components/landing/footer";

export const metadata: Metadata = constructMetadata({
  title: "Harga Paket Jurnal Mengajar",
  description:
    "Pilih paket Jurnal Mengajar yang sesuai untuk sekolah Anda, mulai dari paket Gratis hingga Pro dan Ultra."
});

export default async function PricingPage() {
  const session = await getServerSession();
  let dashboardUrl = "/create-tenant";

  if (session) {
    if (session.user.isSuperadmin) {
      dashboardUrl = "/superadmin/dashboard";
    } else {
      const tenants = await getUserTenants();
      if (tenants && tenants.length > 0) {
        dashboardUrl = `/${tenants[0].tenant.slug}/dashboard`;
      }
    }
  }

  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("id, name, description, display_features, is_enterprise, is_recommended, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  const { data: planPrices } = await supabase
    .from("plan_prices")
    .select("plan_id, interval, amount, currency");

  return (
    <main className="landing-editorial min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/15 selection:text-primary">
      <LandingHeader isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
      <div className="flex-1">
        <PricingSection
          plans={plans ?? []}
          planPrices={planPrices ?? []}
          isAuthenticated={!!session}
          dashboardUrl={dashboardUrl}
        />
      </div>
      <LandingFooter />
    </main>
  );
}
