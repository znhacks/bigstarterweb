import type { ReactNode } from "react";
import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  Clock,
  ExternalLink,
  Gauge,
  Globe,
  Hash,
  Mail,
  Map,
  MapPin,
  Ruler,
  School as SchoolIcon,
  ShieldCheck,
  Users,
  Wifi,
  Zap,
  type LucideIcon
} from "lucide-react";
import { CopyAddressButton } from "@/components/schools/copy-address-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatArea,
  formatCoordinate,
  formatPower,
  formatStudentCount,
  getSchoolCoordinates,
  getSchoolFullAddress,
  getSchoolMapsEmbedUrl,
  getSchoolMapsUrl,
  getWebsiteLabel,
  type School
} from "@/lib/schools";

const EMPTY_VALUE = <span className="font-normal text-muted-foreground">—</span>;

const LINK_CLASS =
  "flex w-full max-w-full items-start gap-1.5 rounded-sm text-[13px] font-medium leading-snug text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function InfoCell({
  icon: Icon,
  label,
  className,
  children
}: {
  icon: LucideIcon;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-3.5", className)}>
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary"
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <dt className="text-xs leading-5 text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold leading-relaxed text-foreground">{children}</dd>
      </div>
    </div>
  );
}

function WebsiteLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={href}
      className={LINK_CLASS}
    >
      <span className="min-w-0 break-words">{getWebsiteLabel(href)}</span>
      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
    </a>
  );
}

function EmailLink({ email }: { email: string }) {
  return (
    <a href={`mailto:${email}`} title={email} className={LINK_CLASS}>
      <span className="min-w-0 break-words">{email}</span>
    </a>
  );
}

export function SchoolIdentityCard({ school }: { school: School }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 md:p-7 lg:sticky lg:top-24">
      <h2 className="border-b border-border/70 pb-4 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Data sekolah
      </h2>

      <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <InfoCell icon={Award} label="Akreditasi">
          {school.accreditation ?? EMPTY_VALUE}
        </InfoCell>

        <InfoCell icon={Hash} label="NPSN">
          {school.npsn ?? EMPTY_VALUE}
        </InfoCell>

        <InfoCell icon={ShieldCheck} label="Status sekolah">
          {school.status ?? EMPTY_VALUE}
        </InfoCell>

        <InfoCell icon={SchoolIcon} label="Bentuk pendidikan">
          {school.level}
        </InfoCell>

        <InfoCell icon={Mail} label="Email" className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
          {school.email ? <EmailLink email={school.email} /> : EMPTY_VALUE}
        </InfoCell>

        <InfoCell
          icon={Globe}
          label="Website sekolah"
          className="sm:col-span-2 lg:col-span-1 xl:col-span-2"
        >
          {school.website ? <WebsiteLink href={school.website} /> : EMPTY_VALUE}
        </InfoCell>

        <InfoCell
          icon={Building2}
          label="Yayasan"
          className="sm:col-span-2 lg:col-span-1 xl:col-span-2"
        >
          {school.foundation ? (
            <span className="break-words">{school.foundation}</span>
          ) : (
            EMPTY_VALUE
          )}
        </InfoCell>

        {school.students ? (
          <InfoCell
            icon={Users}
            label="Jumlah siswa"
            className="sm:col-span-2 lg:col-span-1 xl:col-span-2"
          >
            {formatStudentCount(school.students)}
          </InfoCell>
        ) : null}
      </dl>
    </div>
  );
}

export function SchoolUtilities({ school }: { school: School }) {
  const internet = [school.internetAccess, school.internetType].filter(Boolean).join(" · ");

  const items: { icon: LucideIcon; label: string; value?: string }[] = [
    { icon: BookOpen, label: "Kurikulum", value: school.curriculum },
    { icon: Clock, label: "Penyelenggaraan", value: school.schedule },
    { icon: CalendarDays, label: "Semester data", value: school.semester },
    { icon: Wifi, label: "Akses internet", value: internet || undefined },
    { icon: Zap, label: "Sumber listrik", value: school.electricitySource },
    {
      icon: Gauge,
      label: "Daya listrik",
      value: school.electricityPower ? formatPower(school.electricityPower) : undefined
    },
    {
      icon: Ruler,
      label: "Luas tanah",
      value: school.landArea ? formatArea(school.landArea) : undefined
    }
  ];

  return (
    <div>
      <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
        Kurikulum dan utilitas
      </h2>

      <div className="mt-5 rounded-2xl border border-border bg-card p-6 md:p-8">
        <dl className="grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-2">
          {items.map((item) => (
            <InfoCell key={item.label} icon={item.icon} label={item.label}>
              {item.value ?? EMPTY_VALUE}
            </InfoCell>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function SchoolAddress({ school }: { school: School }) {
  const fullAddress = getSchoolFullAddress(school);
  const coordinates = getSchoolCoordinates(school);
  const mapsUrl = getSchoolMapsUrl(school);
  const embedUrl = getSchoolMapsEmbedUrl(school);

  return (
    <section className="pb-14 md:pb-20">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
          Alamat
        </h2>

        <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
          <div className={cn(embedUrl && "grid lg:grid-cols-12")}>
            {embedUrl ? (
              <div className="relative min-h-[300px] lg:col-span-7 lg:min-h-[400px]">
                <iframe
                  title={`Peta lokasi ${school.name}`}
                  src={embedUrl}
                  className="absolute inset-0 h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            ) : null}

            <div
              className={cn(
                "flex flex-col justify-between gap-7 p-6 md:p-8",
                embedUrl && "border-t border-border lg:col-span-5 lg:border-l lg:border-t-0"
              )}
            >
              <div>
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary"
                  >
                    <MapPin className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <p className="pt-1.5 text-sm leading-relaxed text-foreground md:text-[15px]">
                    {fullAddress}
                  </p>
                </div>

                {coordinates ? (
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border/80 pt-5">
                    <div>
                      <dt className="text-xs text-muted-foreground">Lintang</dt>
                      <dd className="mt-1 text-sm font-semibold text-foreground">
                        {formatCoordinate(coordinates.latitude)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Bujur</dt>
                      <dd className="mt-1 text-sm font-semibold text-foreground">
                        {formatCoordinate(coordinates.longitude)}
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                {mapsUrl ? (
                  <Button
                    asChild
                    variant="outline"
                    className="h-10 rounded-lg border-border bg-background px-4 font-semibold text-foreground shadow-none hover:bg-accent hover:text-accent-foreground"
                  >
                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                      <Map className="h-4 w-4" />
                      Buka di Google Maps
                    </a>
                  </Button>
                ) : null}

                <CopyAddressButton address={fullAddress} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
