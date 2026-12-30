"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";

const FAQS = [
  {
    id: "unlimited",
    question: "Apakah ada paket Gratis Terbatas dan bagaimana cara mendapatkan Full Unlimited?",
    answer:
      "Ya. Jurnal Mengajar dapat digunakan gratis dengan fitur dan kapasitas terbatas. Jika sekolah Anda membutuhkan akses full unlimited, hubungi WhatsApp 08123406725 dengan mengetik pesan: \"Saya tertarik pakai Jurnal Mengajar di sekolah saya\"."
  },
  {
    id: "ecosystem",
    question: "Apa perbedaan Aplikasi Jurnal Mengajar dan Dashboard Sekolah?",
    answer:
      "Aplikasi Jurnal Mengajar (Mobile & Web di aplikasi.jurnalmengajar.com) digunakan langsung oleh guru untuk mencatat kehadiran siswa, materi pelajaran, dan jadwal mengajar harian. Sedangkan Dashboard Sekolah (jurnalmengajar.com) digunakan oleh kepala sekolah dan admin untuk memantau rekapitulasi jurnal, mengunduh laporan Excel, serta mengelola langganan sekolah."
  },
  {
    id: "activation",
    question: "Bagaimana cara menghubungkan data guru di aplikasi dengan Dashboard Sekolah?",
    answer:
      "Setelah mendaftarkan sekolah di Dashboard Sekolah, Anda akan mendapatkan kode aktivasi unik. Admin atau guru cukup memasukkan kode aktivasi tersebut pada aplikasi Jurnal Mengajar agar seluruh data jadwal, kelas, dan jurnal guru otomatis tersinkronisasi ke dashboard sekolah."
  },
  {
    id: "platforms",
    question: "Apakah guru harus menginstal aplikasi di HP, atau bisa lewat laptop?",
    answer:
      "Keduanya bisa. Guru dapat menggunakan versi web melalui browser laptop atau ponsel di aplikasi.jurnalmengajar.com tanpa perlu instalasi. Aplikasi mobile di Google Play dan App Store juga sedang dipersiapkan untuk pengalaman yang lebih praktis."
  },
  {
    id: "export",
    question: "Format laporan apa saja yang bisa diunduh dari Dashboard Sekolah?",
    answer:
      "Admin sekolah dapat memfilter riwayat jurnal berdasarkan sekolah, rentang tanggal, maupun status verifikasi, lalu mengekspor rekapitulasi jam mengajar, materi, dan ketidakhadiran siswa ke format Microsoft Excel (.xls) dan CSV siap cetak."
  },
  {
    id: "guide",
    question: "Di mana saya bisa melihat panduan lengkap penggunaan untuk sekolah?",
    answer:
      "Panduan langkah demi langkah mulai dari pembuatan akun sekolah, aktivasi kode, hingga ekspor laporan tersedia lengkap di portal dokumentasi kami pada tutorial.jurnalmengajar.com."
  }
];

export function FaqSection() {
  return (
    <section id="faq" className="py-20 md:py-28 bg-muted border-t border-border/80">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
            Tanya Jawab
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-4">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Informasi cepat seputar penggunaan aplikasi Jurnal Mengajar dan Dashboard Sekolah untuk sekolah Anda.
          </p>
        </div>

        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 shadow-xs">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((item) => (
              <AccordionItem key={item.id} value={item.id} className="border-border/80 last:border-b-0">
                <AccordionTrigger className="text-left text-sm sm:text-base font-semibold text-foreground hover:no-underline hover:text-primary py-4">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
