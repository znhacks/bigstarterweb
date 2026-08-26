import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { LandingHeader } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/hero-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { IntegrationSection } from "@/components/landing/integration-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { LandingFooter } from "@/components/landing/footer";

export default async function LandingPage() {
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

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col">
      <LandingHeader isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
      <div className="flex-1">
        <HeroSection isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
        <FeaturesSection />
        <IntegrationSection />
        <PricingSection />
      </div>
      <LandingFooter />
    </main>
  );
}
