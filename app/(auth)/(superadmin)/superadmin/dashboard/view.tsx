"use client";

import * as React from "react";
import { useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  Loader2,
  Building2,
  CreditCard,
  DollarSign,
  Users,
  Database,
  Ticket,
  TrendingUp,
  Activity,
  Plus,
  ArrowRight,
  RefreshCw,
  Bell,
  Clock,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight
} from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid
} from "recharts";

import { useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/i18n/currency";
import { useSuperadminMainDashboard } from "./logic";
import { APP_BASE_CURRENCY } from "@/config/billing-rates";

// Komponen tabel transaksi dashboard
import {
  useDataGrid,
  DataGrid,
  DataGridContent,
  DataGridTable,
  DataGridColumnHeader
} from "@/components/data-table";

const COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#6b7280"];

interface RecentTransactionRow {
  id: string;
  amount: number;
  amount_in_idr?: number | null;
  net_amount?: number | null;
  currency?: string | null;
  plan_name: string;
  provider?: string | null;
  status: string;
  created_at: string;
  tenants: { name: string } | null;
}

export function SuperadminMainDashboard() {
  const state = useSuperadminMainDashboard();
  return <SuperadminMainDashboardView {...state} />;
}

function SuperadminMainDashboardView({
  locale,
  isLoading,
  revenueFilter,
  setRevenueFilter,
  metrics,
  revenueChartData,
  subscriptionStatusData,
  tenantGrowthData,
  revenueByProviderData,
  recentTransactions,
  latestTenants,
  couponStats,
  dbModelDistribution,
  userStatusData,
  currencyDistribution,
  topPayingTenants,
  notifications,
  loadAllDashboardData
}: ReturnType<typeof useSuperadminMainDashboard>) {
  const t = useTranslations("superadmin.dashboard");

  const formatPrice = (amount: number, currency?: string) =>
    formatCurrency(amount, locale, { currencyCode: currency ?? APP_BASE_CURRENCY });

  // Kolom transaksi terbaru
  const transactionColumns = useMemo<ColumnDef<RecentTransactionRow, unknown>[]>(
    () => [
      {
        accessorKey: "tenants.name",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Tenant" />,
        cell: ({ row }) => (
          <span className="text-foreground font-semibold">
            {row.original.tenants?.name || "Tenant Tidak Diketahui"}
          </span>
        )
      },
      {
        accessorKey: "plan_name",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Paket" />,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.plan_name}</span>
      },
      {
        accessorKey: "amount",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Jumlah" />,
        cell: ({ row }) => {
          const tx = row.original;
          return (
            <span className="text-foreground font-extrabold">
              {formatPrice(
                tx.net_amount || tx.amount_in_idr || tx.amount,
                tx.currency ?? undefined
              )}
            </span>
          );
        }
      },
      {
        accessorKey: "provider",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Penyedia" />,
        cell: ({ row }) => (
          <span className="font-mono text-[10px] uppercase">
            {row.original.provider || "Manual"}
          </span>
        )
      },
      {
        accessorKey: "status",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Status" />,
        cell: ({ row }) => {
          const status = row.original.status;
          const isSuccess = ["paid", "completed", "success", "settlement"].includes(
            status?.toLowerCase()
          );
          return (
            <Badge
              className={`rounded-full text-[9px] font-bold uppercase ${isSuccess
                ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/15"
                : "bg-red-500/15 text-red-600 hover:bg-red-500/15"
                }`}>
              {status}
            </Badge>
          );
        }
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => <DataGridColumnHeader column={column} title="Tanggal" />,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.created_at).toLocaleDateString(
              locale === "id" ? "id-ID" : "en-US"
            )}
          </span>
        )
      }
    ],
    [locale]
  );

  const transactionsTable = useDataGrid({
    columns: transactionColumns,
    data: recentTransactions as RecentTransactionRow[],
    initialPageSize: 10
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full space-y-3">
      {/* HEADER SECTION */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">Dashboard</h1>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {/* Active Subs */}
        <Card className="py-2.5 gap-0">
          <CardContent className="px-3 sm:px-4 py-0">
            <span className="text-muted-foreground text-[9px] sm:text-[10px] font-bold tracking-wider uppercase truncate block">
              Langganan Aktif
            </span>
            <h4 className="text-foreground text-lg sm:text-xl font-extrabold mt-1 truncate">
              {metrics.activeSubs}
            </h4>
          </CardContent>
        </Card>

        {/* Total Revenue */}
        <Card className="py-2.5 gap-0">
          <CardContent className="px-3 sm:px-4 py-0">
            <span className="text-muted-foreground text-[9px] sm:text-[10px] font-bold tracking-wider uppercase truncate block">
              Pendapatan
            </span>
            <h4
              className="text-lg sm:text-xl font-extrabold text-emerald-600 mt-1 truncate"
              title={formatPrice(metrics.totalRevenue)}
            >
              {formatPrice(metrics.totalRevenue)}
            </h4>
          </CardContent>
        </Card>

        {/* Transactions */}
        <Card className="py-2.5 gap-0">
          <CardContent className="px-3 sm:px-4 py-0">
            <span className="text-muted-foreground text-[9px] sm:text-[10px] font-bold tracking-wider uppercase truncate block">
              Transaksi
            </span>
            <h4 className="text-foreground text-lg sm:text-xl font-extrabold mt-1 truncate">
              {metrics.totalTransactions} Tx
            </h4>
          </CardContent>
        </Card>

        {/* Coupons */}
        <Card className="py-2.5 gap-0">
          <CardContent className="px-3 sm:px-4 py-0">
            <span className="text-muted-foreground text-[9px] sm:text-[10px] font-bold tracking-wider uppercase truncate block">
              Kupon Aktif
            </span>
            <h4 className="text-foreground text-lg sm:text-xl font-extrabold mt-1 truncate">
              {metrics.activeCoupons} Promo
            </h4>
          </CardContent>
        </Card>
      </div>

      {/* REVENUE CHART & SUBSCRIPTION STATUS ROW */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* 2. Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-3 sm:pb-4">
            <CardTitle className="text-sm sm:text-base font-bold">Analitik Pendapatan</CardTitle>
            <div className="bg-muted/30 flex rounded-lg border p-0.5">
              {(["7d", "30d", "12m"] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setRevenueFilter(filter)}
                  className={`rounded-md px-2.5 py-1 sm:px-3 text-[11px] sm:text-xs font-semibold uppercase transition-all ${revenueFilter === filter
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                    }`}>
                  {filter}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-3 sm:pt-6 px-1 sm:px-6">
            <div className="h-48 sm:h-64 lg:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis
                    dataKey="name"
                    stroke="#888888"
                    fontSize={10}
                    minTickGap={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={10}
                    width={38}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: any) => [formatPrice(value), "Pendapatan"]}
                    contentStyle={{
                      backgroundColor: "var(--background)",
                      borderColor: "var(--border)"
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Revenue"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#colorRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 3. Subscription Overview (Pie Status) */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base font-bold">Status Langganan</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center pb-6">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subscriptionStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value">
                    {subscriptionStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => [`${val} Langganan`]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
              {subscriptionStatusData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1.5 rounded-lg border p-1.5">
                  <div
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-muted-foreground truncate font-semibold uppercase">
                    {entry.name}
                  </span>
                  <span className="text-foreground ml-auto font-bold">{entry.percentage}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* REVENUE BY PROVIDER & LATEST TENANTS */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* 4. Revenue by Provider */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base font-bold">Payment Gateway</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center pb-6">
            <div className="h-44 w-full">
              {revenueByProviderData.length === 0 ? (
                <div className="text-muted-foreground flex h-full items-center justify-center text-xs">
                  Belum ada data pembayaran
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={revenueByProviderData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={2}
                      dataKey="value">
                      {revenueByProviderData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => [formatPrice(value)]} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-xs">
              {revenueByProviderData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-foreground font-medium uppercase">{entry.name}</span>
                  <span className="text-muted-foreground">({formatPrice(entry.value)})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 8. LATEST TENANTS (List layout) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3 space-y-0">
            <CardTitle className="text-base font-bold">Sekolah Terbaru</CardTitle>
            <Link
              href="/superadmin/organizations"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium transition-colors group"
              title="Lihat semua sekolah"
            >
              <span>Semua</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {latestTenants.length === 0 ? (
                <p className="text-muted-foreground py-2 text-center text-xs">
                  Belum ada tenant baru
                </p>
              ) : (
                latestTenants.map((tenant) => (
                  <div
                    key={tenant.id}
                    className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-9 w-9 shrink-0 rounded-lg border border-border/60">
                        {tenant.logo ? (
                          <AvatarImage
                            src={tenant.logo}
                            alt={tenant.name || "Sekolah"}
                            className="object-cover"
                          />
                        ) : null}
                        <AvatarFallback className="rounded-lg bg-primary/10 text-primary font-bold text-xs uppercase">
                          {tenant.name ? tenant.name.substring(0, 2).toUpperCase() : "SK"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <h4 className="text-foreground text-xs font-bold truncate">{tenant.name}</h4>
                        <p className="text-muted-foreground flex items-center gap-1 text-[10px]">
                          <Clock className="h-3 w-3 shrink-0" /> {tenant.relativeTime}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="font-mono text-[9px] uppercase">
                        {tenant.db_model}
                      </Badge>
                      <Badge className="bg-emerald-500/10 text-[9px] text-emerald-600 uppercase hover:bg-emerald-500/10">
                        {tenant.status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 7. RECENT TRANSACTIONS */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">Transaksi Terbaru</CardTitle>
        </CardHeader>
        <CardContent>
          <DataGrid
            table={transactionsTable}
            columns={transactionColumns}
            noResultsText="Tidak ada transaksi baru">
            <DataGridContent>
              <DataGridTable />
            </DataGridContent>
          </DataGrid>
        </CardContent>
      </Card>

      {/* TOP PAYING TENANTS & COUPON STATS ROW */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* 15. Top Paying Tenant */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Pelanggan Teratas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topPayingTenants.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                Belum ada pembayaran terverifikasi
              </p>
            ) : (
              topPayingTenants.map((customer, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-mono text-xs font-bold">
                      #{index + 1}
                    </span>
                    <span className="text-foreground text-xs font-bold">{customer.name}</span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-600">
                    {formatPrice(customer.totalPaid)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* 10. Coupon Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Status Kupon</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-3 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Digunakan
              </span>
              <h5 className="text-foreground mt-1 text-xl font-extrabold">
                {couponStats.totalRedeemed}x
              </h5>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Populer
              </span>
              <h5 className="text-foreground mt-1 truncate text-xs font-extrabold">
                {couponStats.mostUsed}
              </h5>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Belum Dipakai
              </span>
              <h5 className="text-foreground mt-1 text-xl font-extrabold">
                {couponStats.unusedCount}
              </h5>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Kedaluwarsa
              </span>
              <h5 className="mt-1 text-xl font-extrabold text-red-500">
                {couponStats.expiredCount}
              </h5>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* 11. Database Model Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Distribusi Database</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dbModelDistribution.map((item, index) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-foreground">{item.name}</span>
                  <span className="text-muted-foreground">
                    {item.value} ({item.percentage}%)
                  </span>
                </div>
                <div className="bg-secondary h-2 w-full overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: COLORS[index % COLORS.length]
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 13. User Status */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base font-bold">Status Pengguna</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 pb-6">
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[9px] font-bold uppercase">Aktif</span>
              <h6 className="text-foreground mt-0.5 text-lg font-bold">{userStatusData.active}</h6>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[9px] font-bold uppercase">Dihapus</span>
              <h6 className="text-foreground mt-0.5 text-lg font-bold">{userStatusData.deleted}</h6>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[9px] font-bold uppercase">
                Blokir Permanen
              </span>
              <h6 className="mt-0.5 text-lg font-bold text-red-500">{userStatusData.banned}</h6>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[9px] font-bold uppercase">
                Blokir Sementara
              </span>
              <h6 className="mt-0.5 text-lg font-bold text-amber-500">
                {userStatusData.currentlyBanned}
              </h6>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
