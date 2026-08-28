import { createClient } from "@/lib/supabase/server";
import { tenantConfig } from "@/config/tenant";
import { supabaseAdmin } from "@/lib/api/supabase-server";
import { redirect } from "next/navigation";
import { SubscriptionGuard } from "@/components/subscription-guard";
import { ShieldAlert } from "lucide-react";

export default async function TenantLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ tenant_slug: string }>;
}) {
  const { tenant_slug } = await params;

  // ── Member limit guard (only check for authenticated users) ──
  const limit = tenantConfig.organizations.freeMemberLimit;
  if (limit > 0) {
    try {
      const supabase = await createClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        // Ambil tenant_id dari slug
        const { data: tenant } = await supabaseAdmin
          .from("tenants")
          .select("id")
          .ilike("slug", tenant_slug)
          .maybeSingle();

        if (tenant) {
          // Hitung anggota aktual
          const { count: memberCount } = await supabaseAdmin
            .from("memberships")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tenant.id);

          // Cek apakah user ini adalah anggota tenant ini
          const { data: myMembership } = await supabaseAdmin
            .from("memberships")
            .select("id")
            .eq("tenant_id", tenant.id)
            .eq("user_id", user.id)
            .maybeSingle();

          // Jika user bukan anggota → tolak aksesnya
          if (!myMembership) {
            // Cek apakah dia superadmin
            const { data: profile } = await supabaseAdmin
              .from("profiles")
              .select("is_superadmin")
              .eq("id", user.id)
              .maybeSingle();

            if (!profile?.is_superadmin && user.app_metadata?.role !== "superadmin") {
              return (
                <div className="mx-auto w-full max-w-md px-4 py-16">
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center space-y-3">
                    <div className="flex justify-center">
                      <ShieldAlert className="h-10 w-10 text-destructive animate-pulse" />
                    </div>
                    <h2 className="text-lg font-bold">Akses Ditolak</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Anda tidak memiliki akses ke organisasi ini. Jika Anda merasa ini adalah kesalahan, 
                      silakan minta pemilik organisasi untuk mengundang Anda.
                    </p>
                  </div>
                </div>
              );
            }
          }

        } else {
          // Tenant tidak ditemukan -> arahkan ke dashboard utama
          return redirect("/");
        }
      } else {
        // User tidak login
        return redirect("/login");
      }
    } catch {
      // Jika terjadi error sistem, lebih aman memblokir akses (fail-close) 
      return (
        <div className="mx-auto w-full max-w-md px-4 py-16 text-center">
          <h2 className="text-lg font-bold text-destructive">Terjadi Kesalahan</h2>
          <p className="text-sm text-muted-foreground">Tidak dapat memverifikasi akses Anda saat ini.</p>
        </div>
      );
    }
  }
  // ─────────────────────────────────────────────────────────────

  return <SubscriptionGuard>{children}</SubscriptionGuard>;
}
