"use client";

import * as React from "react";
import Link from "next/link";
import {
  Loader2,
  Building2,
  Users,
  CreditCard,
  Clock,
  Settings,
  Globe,
  DollarSign,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Zap,
  UserPlus,
  Receipt,
  AlertTriangle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/i18n/currency";
import { getLocalizedValue } from "@/lib/i18n/localize";
import { useUserWorkspaceDashboard } from "./logic";

export function UserWorkspaceDashboard() {
  const state = useUserWorkspaceDashboard();
  return <UserWorkspaceDashboardView {...state} />;
}

function UserWorkspaceDashboardView({
  locale,
  isLoading,
  profile,
  memberships,
  activeTenant,
  tenantMembers,
  tenantSubscription,
  tenantTransactions,
  tenantSchools,
  metrics,
  recentActivities,
  getRelativeTime,
  reloadWorkspaceData
}: ReturnType<typeof useUserWorkspaceDashboard>) {
  const isId = true; // Always Indonesian

  const formatPrice = (amount: number, currency?: string) =>
    formatCurrency(amount, "id", { currencyCode: currency ?? activeTenant?.currency ?? "IDR" });

  if (isLoading) {
    return (
      <div className="flex min-h-[450px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="text-primary h-8 w-8 animate-spin" />
          <p className="text-muted-foreground text-xs font-medium">
            Memuat Dashboard workspace...
          </p>
        </div>
      </div>
    );
  }

  const tenantSlug = activeTenant?.slug || "";
  const activeMembership = memberships.find((m) => m.tenant_id === activeTenant?.id);
  const userRole = activeMembership?.roles?.name || "Anggota";
  const [showGuide, setShowGuide] = React.useState(false);

  const planPrefix = tenantSubscription?.plan_id
    ? tenantSubscription.plan_id.toUpperCase().includes("ULTRA")
      ? "ULTRA"
      : tenantSubscription.plan_id.toUpperCase().includes("PRO")
        ? "PRO"
        : "FREE"
    : "FREE";

  return (
    <div className="mx-auto w-full space-y-6 py-4">

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between pb-3 border-b border-border/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Selamat datang, {profile?.full_name || "Bapak/Ibu Guru"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Panel monitoring dan rekapitulasi jurnal mengajar sekolah.
          </p>
        </div>
        {!showGuide ? (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors p-0 h-auto self-start sm:self-auto hover:underline underline-offset-4 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Panduan?
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors p-0 h-auto self-start sm:self-auto hover:underline underline-offset-4 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Tutup &times;
          </button>
        )}
      </div>

      {showGuide && (
        <div className="rounded-xl border border-border/80 bg-card p-5 shadow-xs transition-all">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">
              Alur Menghubungkan Sekolah
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted-foreground font-bold">01.</span>
                  Salin Kode Aktivasi
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Ambil kode unik sekolah berformat <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[11px] font-medium text-foreground">{planPrefix}-xxxx</code> dari menu aktivasi.
                </p>
              </div>
              {tenantSlug && (
                <div>
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs font-medium">
                    <Link href={`/${tenantSlug}/monitoring/activation`}>
                      Salin
                    </Link>
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-3 md:border-l md:border-border/60 md:pl-6">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted-foreground font-bold">02.</span>
                  Admin Sekolah Masukkan Kode
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Buka portal <strong>jurnal-mengajar-ebcc6.web.app</strong> lalu masukkan kode aktivasi tersebut untuk menautkan sekolah.
                </p>
              </div>
              <div>
                <Button asChild size="sm" variant="outline" className="h-7 text-xs font-medium">
                  <a href="https://jurnal-mengajar-ebcc6.web.app/" target="_blank" rel="noopener noreferrer">
                    Buka
                  </a>
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-3 md:border-l md:border-border/60 md:pl-6">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted-foreground font-bold">03.</span>
                  Pantau Rekap Real-time
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Data jam mengajar, materi, dan riwayat jurnal guru yang terhubung akan otomatis tampil di panel ini.
                </p>
              </div>
              {tenantSlug && (
                <div>
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs font-medium">
                    <Link href={`/${tenantSlug}/monitoring/journals`}>
                      Lihat
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b pb-4">
              <div>
                <CardTitle className="text-base font-bold">
                  Riwayat Transaksi
                </CardTitle>
              </div>
              {tenantSlug && (
                <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
                  <Link href={`/${tenantSlug}/organization/history-billing`}>
                    Lihat Semua <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="text-muted-foreground border-b font-semibold">
                      <th className="py-2.5">Tanggal</th>
                      <th className="py-2.5">Deskripsi</th>
                      <th className="py-2.5">Jumlah</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenantTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-muted-foreground">
                          <div className="flex flex-col items-center gap-1.5">
                            <Receipt className="h-6 w-6 text-muted-foreground/60" />
                            <span>Belum ada riwayat transaksi.</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      tenantTransactions.map((tx) => {
                        const isSuccess = ["paid", "completed", "success", "settlement"].includes(
                          tx.status?.toLowerCase()
                        );
                        const isPending = tx.status?.toLowerCase() === "pending";
                        return (
                          <tr
                            key={tx.id}
                            className="hover:bg-muted/20 border-b transition last:border-0">
                            <td className="text-muted-foreground py-3 font-mono">
                              {new Date(tx.created_at).toLocaleDateString("id-ID")}
                            </td>
                            <td className="text-foreground py-3 font-semibold">
                              {getLocalizedValue(tx.plan_name, locale) || tx.plan_name || "-"}
                            </td>
                            <td className="text-foreground py-3 font-bold font-mono">
                              {formatPrice(tx.amount_in_idr || tx.amount || tx.net_amount, tx.currency)}
                            </td>
                            <td className="py-3">
                              <Badge
                                className={`rounded-full text-[10px] font-bold uppercase ${isSuccess
                                    ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/15"
                                    : isPending
                                      ? "bg-amber-500/15 text-amber-600 hover:bg-amber-500/15"
                                      : "bg-red-500/15 text-red-600 hover:bg-red-500/15"
                                  }`}>
                                {isSuccess ? "Lunas" : isPending ? "Belum Dibayar" : tx.status}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b pb-4">
              <div>
                <CardTitle className="text-base font-bold">Tim Pengelola Panel</CardTitle>
              </div>
              {tenantSlug && (
                <Button asChild variant="ghost" size="sm" className="h-8 text-xs px-2">
                  <Link href={`/${tenantSlug}/organization/member`}>Kelola Anggota</Link>
                </Button>
              )}
            </CardHeader>
            <CardContent className="pt-4">
              <div className="max-h-[280px] space-y-3 overflow-y-auto pr-1">
                {tenantMembers.length === 0 ? (
                  <p className="py-4 text-center text-muted-foreground text-xs">
                    Tidak ada anggota tim ditemukan
                  </p>
                ) : (
                  tenantMembers.map((member) => {
                    const memberName =
                      member.profiles?.full_name ||
                      member.profiles?.name ||
                      (member.user_id === profile?.id ? profile?.full_name : null) ||
                      "Anggota Workspace";
                    const initials = memberName
                      .split(" ")
                      .map((n: string) => n[0])
                      .filter(Boolean)
                      .join("")
                      .substring(0, 2)
                      .toUpperCase();
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between border-b pb-2.5 last:border-0 last:pb-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="bg-primary/10 text-primary flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-foreground truncate text-xs font-bold">
                              {memberName}
                            </p>
                            {member.profiles?.email && (
                              <p className="text-muted-foreground truncate text-[10px]">
                                {member.profiles.email}
                              </p>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px] uppercase font-semibold shrink-0">
                          {member.roles?.name || "Anggota"}
                        </Badge>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-bold">Aktivitas Terbaru</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {recentActivities.length === 0 ? (
                <p className="py-6 text-center text-muted-foreground text-xs">
                  Belum ada riwayat aktivitas terbaru di workspace ini.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {recentActivities.map((activity, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs">
                      <div className="mt-0.5 bg-primary/10 text-primary rounded-full p-1">
                        <Activity className="h-3.5 w-3.5" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-foreground font-medium text-xs leading-tight">
                          {activity.event}
                        </p>
                        <span className="text-muted-foreground text-[10px] block">
                          {activity.time}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-bold">
                Rincian Langganan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {tenantSubscription ? (() => {
                const endsAtDate = tenantSubscription.ends_at ? new Date(tenantSubscription.ends_at) : null;
                const isExpired = endsAtDate ? new Date() > endsAtDate : false;
                const daysLeft = endsAtDate ? Math.ceil((endsAtDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null;
                const isUrgent = daysLeft !== null && daysLeft <= 7 && !isExpired;

                return (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground">Paket</span>
                      <Badge variant="outline" className="font-bold uppercase">
                        {tenantSubscription.plan_id || "Gratis"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground">Status</span>
                      <Badge
                        className={`rounded-full text-[10px] font-bold uppercase ${isExpired
                          ? "bg-red-500/15 text-red-600 hover:bg-red-500/15"
                          : tenantSubscription.status === "active"
                            ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/15"
                            : "bg-amber-500/15 text-amber-600 hover:bg-amber-500/15"
                          }`}>
                        {isExpired ? "Kedaluwarsa" : tenantSubscription.status}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground">Tipe Pembayaran</span>
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        Prabayar (Manual)
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground">Tanggal Berlangganan</span>
                      <span className="text-foreground font-medium">
                        {tenantSubscription.created_at
                          ? new Date(tenantSubscription.created_at).toLocaleDateString("id-ID")
                          : "-"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-muted-foreground">Tanggal Berakhir</span>
                      <span className="text-foreground font-medium">
                        {endsAtDate
                          ? endsAtDate.toLocaleDateString("id-ID")
                          : "Seumur Hidup / Tanpa Batas"}
                      </span>
                    </div>

                    {endsAtDate && (
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-muted-foreground">Sisa Masa Aktif</span>
                        {isExpired ? (
                          <Badge variant="destructive" className="text-[10px] font-semibold">
                            Kedaluwarsa
                          </Badge>
                        ) : isUrgent ? (
                          <Badge className="bg-amber-500/15 text-amber-600 hover:bg-amber-500/15 text-[10px] font-semibold">
                            {daysLeft} hari lagi
                          </Badge>
                        ) : (
                          <span className="text-foreground font-medium">{daysLeft} hari</span>
                        )}
                      </div>
                    )}

                    {isExpired && (
                      <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-2.5 text-xs text-red-600 dark:text-red-400 space-y-1">
                        <p className="font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Masa Aktif Berakhir
                        </p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Paket Anda telah kedaluwarsa. Perpanjang paket sekarang untuk memulihkan kuota dan fitur premium.
                        </p>
                      </div>
                    )}

                    {isUrgent && (
                      <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-700 dark:text-amber-400 space-y-1">
                        <p className="font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Segera Berakhir ({daysLeft} hari lagi)
                        </p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Masa aktif paket Anda hampir habis. Silakan perpanjang paket untuk melanjutkan layanan.
                        </p>
                      </div>
                    )}

                    {tenantSlug && (
                      <Button
                        asChild
                        className={`w-full text-xs font-semibold gap-1 mt-2 ${isExpired
                          ? "bg-red-600 hover:bg-red-700 text-white shadow-sm"
                          : isUrgent
                            ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                            : ""
                          }`}
                        size="sm">
                        <Link href={`/${tenantSlug}/pricing`}>
                          <Zap className="h-3.5 w-3.5" />
                          {isExpired || isUrgent ? "Perpanjang Paket" : "Kelola"}
                        </Link>
                      </Button>
                    )}
                  </div>
                );
              })() : (
                <div className="space-y-3 py-4 text-center">
                  <p className="text-muted-foreground text-xs">
                    Tidak ada langganan berbayar yang aktif.
                  </p>
                  {tenantSlug && (
                    <Button asChild size="sm" className="w-full text-xs font-semibold gap-1">
                      <Link href={`/${tenantSlug}/pricing`}>
                        <Zap className="h-3.5 w-3.5" /> Tingkatkan Paket
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Memberships / Workspaces list */}
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-bold">Sekolah Anda</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-2.5">
                {memberships.map((m) => {
                  const isActive = m.tenants?.id === activeTenant?.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between rounded-lg border p-2.5 text-xs transition ${isActive ? "border-primary/50 bg-primary/5" : "bg-card hover:bg-muted/30"
                        }`}>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-foreground truncate font-bold">
                            {m.tenants?.name}
                          </span>
                          {isActive && (
                            <Badge className="text-[9px] py-0 px-1 bg-primary text-primary-foreground">
                              Aktif
                            </Badge>
                          )}
                        </div>
                        <p className="text-muted-foreground text-[10px]">
                          Role: <span className="font-semibold">{m.roles?.name || "Anggota"}</span>
                        </p>
                      </div>
                      {m.tenants?.slug && !isActive && (
                        <Button asChild variant="ghost" size="sm" className="h-7 text-[11px] px-2">
                          <Link href={`/${m.tenants.slug}/dashboard`}>Pindah</Link>
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>


        </div>
      </div>
    </div>
  );
}
