import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";

export default async function AboutPage() {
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
      <div className="flex-1 container mx-auto px-4 py-20">
        <div className="max-w-3xl mx-auto space-y-8">
          <h1 className="text-4xl font-extrabold tracking-tight">Tentang Jurnal Mengajar</h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Jurnal Mengajar mempermudah para guru dan pihak sekolah mencatat, memantau, dan melaporkan aktivitas belajar mengajar di kelas. Kami membangun platform ini untuk meringankan beban administratif harian, sehingga guru dapat sepenuhnya berfokus pada pendampingan siswa.
          </p>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Misi Kami</h2>
            <p className="text-muted-foreground leading-relaxed">
              Misi kami adalah mendigitalisasi administrasi sekolah, khususnya jurnal mengajar, agar menjadi lebih efisien, transparan, dan mudah diakses dari mana saja. Dengan Dashboard Jurnal Mengajar, kepala sekolah dan staf administrasi juga dapat dengan mudah memantau kehadiran dan aktivitas mengajar secara langsung.
            </p>
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Hubungi Kami</h2>
            <p className="text-muted-foreground leading-relaxed">
              Kami terus menyempurnakan platform ini untuk ekosistem pendidikan di Indonesia. Jika Anda memiliki pertanyaan atau masukan, jangan ragu untuk menghubungi kami.
            </p>
            <div>
              <a
                href="https://wa.me/6282230090067?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20Jurnal%20Mengajar."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-primary font-medium hover:underline text-sm"
              >
                Hubungi via WhatsApp ↗
              </a>
            </div>
          </div>
        </div>
      </div>
      <LandingFooter />
    </main>
  );
}
