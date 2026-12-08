import { getServerSession } from "@/lib/session";
import { getUserTenants } from "@/services/tenant";
import { LandingHeader } from "@/components/landing/header";
import { LandingFooter } from "@/components/landing/footer";

export default async function TermsOfServicePage() {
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
          <h1 className="text-4xl font-extrabold tracking-tight">Terms of Service</h1>
          <p className="text-muted-foreground">Terakhir diperbarui: {new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          
          <div className="space-y-6 text-muted-foreground leading-relaxed">
            <p>
              Dengan mengakses atau menggunakan layanan Jurnal Mengajarku, Anda menyetujui untuk terikat dengan Syarat dan Ketentuan (Terms of Service) ini. Jika Anda tidak setuju dengan bagian mana pun dari syarat ini, Anda tidak diperkenankan mengakses layanan kami.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">1. Penggunaan Layanan</h2>
            <p>
              Anda setuju untuk menggunakan Jurnal Mengajarku hanya untuk tujuan pendidikan dan administrasi sekolah yang sah dan sesuai dengan semua hukum yang berlaku. Anda dilarang menggunakan layanan kami untuk melakukan tindakan penipuan atau melanggar hak privasi orang lain.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">2. Akun dan Keamanan</h2>
            <p>
              Anda bertanggung jawab untuk menjaga kerahasiaan kata sandi dan informasi akun Anda. Kami tidak bertanggung jawab atas kerugian atau kerusakan yang timbul karena kelalaian Anda dalam melindungi informasi akun.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">3. Lisensi dan Langganan</h2>
            <p>
              Penggunaan beberapa fitur lanjutan (Pro) memerlukan langganan berbayar melalui Dashboard Jurnal Mengajar. Kode lisensi yang Anda peroleh bersifat unik untuk institusi Anda dan tidak boleh didistribusikan kepada pihak luar tanpa izin dari kami.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">4. Penghentian Layanan</h2>
            <p>
              Kami berhak untuk menangguhkan atau menghentikan akses Anda ke layanan kapan saja, tanpa pemberitahuan sebelumnya, apabila kami menemukan adanya pelanggaran terhadap Syarat dan Ketentuan ini.
            </p>

            <h2 className="text-2xl font-bold text-foreground mt-8 mb-4">5. Penolakan Tanggung Jawab (Disclaimer)</h2>
            <p>
              Layanan kami disediakan "sebagaimana adanya". Kami tidak menjamin bahwa layanan akan selalu bebas dari gangguan, aman, atau bebas dari kesalahan. Penggunaan layanan adalah risiko Anda sendiri.
            </p>
          </div>
        </div>
      </div>
      <LandingFooter />
    </main>
  );
}
