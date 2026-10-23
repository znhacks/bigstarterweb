import Link from "next/link";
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
          <h1 className="text-4xl font-extrabold tracking-tight">Tentang Jurnal Mengajarku</h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Jurnal Mengajarku hadir sebagai solusi modern untuk memudahkan para guru dalam mencatat, memantau, dan melaporkan aktivitas belajar mengajar di kelas. Kami percaya bahwa teknologi harus menjadi alat bantu yang meringankan beban administratif, sehingga guru dapat lebih fokus pada hal yang paling penting: mendidik siswa.
          </p>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Misi Kami</h2>
            <p className="text-muted-foreground leading-relaxed">
              Misi kami adalah mendigitalisasi administrasi sekolah, khususnya jurnal mengajar, agar menjadi lebih efisien, transparan, dan mudah diakses dari mana saja. Dengan JM Panel, kepala sekolah dan staf administrasi juga dapat dengan mudah memantau kehadiran dan aktivitas mengajar secara real-time.
            </p>
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Hubungi Kami</h2>
            <p className="text-muted-foreground leading-relaxed">
              Kami terus berinovasi untuk memberikan pengalaman terbaik bagi ekosistem pendidikan di Indonesia. Jangan ragu untuk menghubungi kami jika Anda memiliki masukan atau pertanyaan lebih lanjut.
            </p>
            <div>
              <Link href="/contact" className="inline-flex items-center text-primary font-medium hover:underline text-sm">
                Buka Formulir Kontak &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
      <LandingFooter />
    </main>
  );
}
