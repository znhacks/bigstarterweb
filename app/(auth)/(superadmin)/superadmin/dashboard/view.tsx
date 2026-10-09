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
  ArrowUpRight,
  BarChart3,
  LineChart,
  AlertCircle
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
import { getLocalizedValue } from "@/lib/i18n/localize";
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
  periodBillingMetrics,
  revenueAndBillingMetrics,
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

  // State tampilan grafik: tipe visualisasi (area | bar)
  const [chartType, setChartType] = React.useState<"area" | "bar">("area");

  const formatPrice = (amount: number, currency?: string) =>
    formatCurrency(amount, locale, { currencyCode: currency ?? APP_BASE_CURRENCY });

  const formatYAxis = (val: number) => {
    if (val === 0) return "0";
    if (val >= 1_000_000) {
      const m = val / 1_000_000;
      return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}jt`;
    }
    if (val >= 1_000) {
      return `${(val / 1_000).toFixed(0)}rb`;
    }
    return `${val}`;
  };

  // Custom tooltip informatif tanpa visual noise
  const CustomRevenueBillingTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]?.payload;
      if (!data) return null;
      const rev = Number(data.Revenue || 0);
      const bill = Number(data.Billing || 0);
      const pending = Math.max(0, bill - rev);
      const rate = bill > 0 ? Math.round((rev / bill) * 100) : rev > 0 ? 100 : 0;

      return (
        <div className="rounded-lg border border-border/80 bg-popover/95 backdrop-blur-sm p-2.5 shadow-md space-y-1.5 min-w-[190px] text-xs">
          <p className="font-semibold text-foreground text-[11px] pb-1 border-b border-border/50">
            {label}
          </p>
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                Pendapatan
              </span>
              <span className="font-semibold text-foreground">{formatPrice(rev)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shrink-0" />
                Tagihan
              </span>
              <span className="font-semibold text-foreground">{formatPrice(bill)}</span>
            </div>
            {bill > rev && (
              <div className="flex items-center justify-between gap-3 pt-0.5">
                <span className="flex items-center gap-1.5 text-amber-500 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  Sisa Tagihan
                </span>
                <span className="font-semibold text-amber-500">{formatPrice(pending)}</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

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
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {getLocalizedValue(row.original.plan_name, locale) || "-"}
          </span>
        )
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

      {/* REVENUE & BILLING ANALYTICS ROW */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* 1. ANALITIK (Chart) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b space-y-0">
            <CardTitle className="text-sm sm:text-base font-semibold tracking-tight">
              Analitik
            </CardTitle>

            {/* Minimalist Controls: Chart Type & Time Range */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Chart Style Toggle: Area vs Bar */}
              <div className="flex items-center rounded-md border bg-muted/30 p-0.5">
                <button
                  type="button"
                  onClick={() => setChartType("area")}
                  className={`rounded px-2 py-1 text-xs transition-colors ${chartType === "area"
                      ? "bg-background text-foreground font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                  title="Grafik Tren Area"
                >
                  <LineChart className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartType("bar")}
                  className={`rounded px-2 py-1 text-xs transition-colors ${chartType === "bar"
                      ? "bg-background text-foreground font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                  title="Grafik Batang Komparasi"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Time Range Filter: 7d / 30d / 12m */}
              <div className="flex items-center rounded-md border bg-muted/30 p-0.5">
                {(["7d", "30d", "12m"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setRevenueFilter(filter)}
                    className={`rounded px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium uppercase transition-colors ${revenueFilter === filter
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-3 sm:pt-4 px-1 sm:px-6">
            <div className="h-44 sm:h-52 lg:h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "area" ? (
                  <AreaChart data={revenueChartData}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorBill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                    <XAxis
                      dataKey="name"
                      stroke="#888888"
                      fontSize={10}
                      minTickGap={14}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={10}
                      width={38}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatYAxis}
                    />
                    <Tooltip content={<CustomRevenueBillingTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="Billing"
                      name="Tagihan"
                      stroke="#0284c7"
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                      fill="url(#colorBill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="Revenue"
                      name="Pendapatan"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#colorRev)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={revenueChartData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                    <XAxis
                      dataKey="name"
                      stroke="#888888"
                      fontSize={10}
                      minTickGap={14}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={10}
                      width={38}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatYAxis}
                    />
                    <Tooltip content={<CustomRevenueBillingTooltip />} />
                    <Bar
                      dataKey="Revenue"
                      name="Pendapatan"
                      fill="#10b981"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={22}
                    />
                    <Bar
                      dataKey="Billing"
                      name="Tagihan"
                      fill="#0284c7"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={22}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Subtle inline legend */}
            <div className="flex items-center justify-end gap-4 pt-2 text-[11px] text-muted-foreground pr-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>Pendapatan</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                <span>Tagihan</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. PENDAPATAN VS TAGIHAN (Komparasi & Status) */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2.5 border-b">
            <CardTitle className="text-sm sm:text-base font-semibold tracking-tight">
              Pendapatan vs Tagihan
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-3 pt-3 pb-3">
            {/* Visual Progress Bar Realisasi */}
            <div className="space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60 flex">
                <div
                  className="bg-emerald-500 transition-all duration-300"
                  style={{ width: `${revenueAndBillingMetrics.collectionRate}%` }}
                />
                <div
                  className="bg-sky-500 transition-all duration-300"
                  style={{ width: `${revenueAndBillingMetrics.pendingRate}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Lunas: {formatPrice(revenueAndBillingMetrics.totalRevenue)}</span>
                <span>Total: {formatPrice(revenueAndBillingMetrics.totalBilling)}</span>
              </div>
            </div>

            {/* Clean Key-Value Status List */}
            <div className="space-y-1 pt-0.5">
              {/* Lunas */}
              <div className="flex items-center justify-between text-xs py-1 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-medium text-foreground">Lunas</span>
                  <span className="text-[11px] text-muted-foreground">
                    ({revenueAndBillingMetrics.paidCount})
                  </span>
                </div>
                <span className="font-semibold text-foreground">
                  {formatPrice(revenueAndBillingMetrics.totalRevenue)}
                </span>
              </div>

              {/* Pending / Tertunda */}
              <div className="flex items-center justify-between text-xs py-1 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-500 shrink-0" />
                  <span className="font-medium text-foreground">Tertunda</span>
                  <span className="text-[11px] text-muted-foreground">
                    ({revenueAndBillingMetrics.pendingCount})
                  </span>
                </div>
                <span className="font-semibold text-foreground">
                  {formatPrice(revenueAndBillingMetrics.totalPending)}
                </span>
              </div>

              {/* Dibatalkan */}
              <div className="flex items-center justify-between text-xs py-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground/40 shrink-0" />
                  <span className="font-medium text-muted-foreground">Dibatalkan</span>
                  <span className="text-[11px] text-muted-foreground">
                    ({revenueAndBillingMetrics.failedCount})
                  </span>
                </div>
                <span className="font-medium text-muted-foreground">
                  {formatPrice(revenueAndBillingMetrics.totalFailed)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SUBSCRIPTION STATUS & PAYMENT GATEWAY ROW */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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
      </div>

      {/* 8. LATEST TENANTS & TOP PAYING TENANTS ROW */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Sekolah Terbaru */}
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

        {/* 15. Pelanggan Teratas */}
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

      {/* STATUS KUPON, DISTRIBUSI DATABASE & STATUS PENGGUNA */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* 10. Coupon Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Status Kupon</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Digunakan
              </span>
              <h5 className="text-foreground mt-1 text-lg font-extrabold">
                {couponStats.totalRedeemed}x
              </h5>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Populer
              </span>
              <h5 className="text-foreground mt-1 truncate text-xs font-extrabold">
                {couponStats.mostUsed}
              </h5>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Belum Dipakai
              </span>
              <h5 className="text-foreground mt-1 text-lg font-extrabold">
                {couponStats.unusedCount}
              </h5>
            </div>
            <div className="rounded-lg border p-2.5 text-center">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                Kedaluwarsa
              </span>
              <h5 className="mt-1 text-lg font-extrabold text-red-500">
                {couponStats.expiredCount}
              </h5>
            </div>
          </CardContent>
        </Card>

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
