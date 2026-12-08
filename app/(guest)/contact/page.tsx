import { ContactForm } from "./contact-form";
import { getTranslations } from "next-intl/server";
import { constructMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const t = await getTranslations("metadata.guest.contact");
  return constructMetadata({
    title: t?.("title") || "Contact",
    description: t?.("description") || "Hubungi kami"
  });
}

export default function ContactPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Hubungi Kami</h1>
          <p className="text-muted-foreground text-sm">
            Punya pertanyaan? Kirim pesan kepada tim kami, atau{" "}
            <a
              href="https://wa.me/6282230090067?text=Halo%2C%20saya%20tertarik%20dengan%20Paket%20Enterprise%20Jurnal%20Mengajar."
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              hubungi via WhatsApp untuk kebutuhan Enterprise
            </a>
            .
          </p>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
