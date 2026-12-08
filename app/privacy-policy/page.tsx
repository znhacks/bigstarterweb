import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";

export default async function PrivacyPolicyPage() {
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
          <h1 className="text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
          <p className="text-muted-foreground">Terakhir diperbarui: {new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          
          <div className="space-y-6 text-muted-foreground leading-relaxed">
            <p>
              Selamat datang di Jurnal Mengajarku. Kami sangat menghargai privasi Anda dan berkomitmen untuk melindungi informasi pribadi yang Anda bagikan kepada kami. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi Anda saat Anda menggunakan layanan kami.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">1. Informasi yang Kami Kumpulkan</h2>
            <p>
              Kami mengumpulkan informasi yang Anda berikan langsung kepada kami, seperti saat Anda membuat akun, memperbarui profil, atau mengisi jurnal mengajar. Informasi ini mungkin termasuk nama, alamat email, peran (guru/admin), dan data sekolah.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">2. Penggunaan Informasi</h2>
            <p>
              Informasi yang kami kumpulkan digunakan untuk menyediakan, memelihara, dan meningkatkan layanan kami. Ini termasuk otentikasi pengguna, manajemen lisensi melalui Dashboard Jurnal Mengajar, dan menyediakan laporan aktivitas mengajar bagi pihak sekolah.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">3. Keamanan Data</h2>
            <p>
              Kami mengambil langkah-langkah keamanan yang wajar untuk melindungi informasi pribadi Anda dari akses, penggunaan, atau pengungkapan yang tidak sah. Namun, perlu diingat bahwa tidak ada metode transmisi di internet atau penyimpanan elektronik yang 100% aman.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">4. Berbagi Informasi</h2>
            <p>
              Kami tidak akan menjual atau menyewakan informasi pribadi Anda kepada pihak ketiga. Kami hanya dapat membagikan informasi Anda dengan pihak sekolah/institusi Anda sesuai dengan persetujuan lisensi yang berlaku.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">5. Perubahan Kebijakan</h2>
            <p>
              Kami mungkin memperbarui Kebijakan Privasi ini dari waktu ke waktu. Kami akan memberi tahu Anda tentang perubahan apa pun dengan memposting Kebijakan Privasi yang baru di halaman ini.
            </p>
          </div>
        </div>
      </div>
      <LandingFooter />
    </main>
  );
}
