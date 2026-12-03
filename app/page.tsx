import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { createClient } from "@/lib/supabase/server";
import { LandingHeader } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/hero-section";
import { PromoSection } from "@/components/landing/promo-section";
import { VideoSection } from "@/components/landing/video-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { IntegrationSection } from "@/components/landing/integration-section";
import { ScreenshotsSection } from "@/components/landing/screenshots-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";
import { CtaSection } from "@/components/landing/cta-section";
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

  // Fetch pricing data from Supabase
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
        <HeroSection isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
        <PromoSection />
        <VideoSection />
        <IntegrationSection />
        <ScreenshotsSection />
        <HowItWorksSection />
        <FeaturesSection />
        <PricingSection 
          plans={plans ?? []} 
          planPrices={planPrices ?? []} 
          isAuthenticated={!!session}
          dashboardUrl={dashboardUrl}
        />
        <FaqSection />
        <CtaSection isAuthenticated={!!session} dashboardUrl={dashboardUrl} />
      </div>
      <LandingFooter />
    </main>
  );
}
