"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ColumnDef } from "@tanstack/react-table";
import { formatDateTime } from "@/lib/i18n/format";
import { formatCurrency, formatTransactionAmount } from "@/lib/i18n/currency";
import { printInvoiceDocument } from "@/lib/print-invoice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle, CreditCard, RefreshCw, Zap, Calendar, ShieldCheck, CheckCircle2, ChevronDown, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  useDataGrid,
  DataGrid,
  DataGridContent,
  DataGridToolbar,
  DataGridTable,
  DataGridSearch,
  DataGridPagination,
  DataGridColumnHeader
} from "@/components/data-table";

import { useOrganizationBilling } from "../pricing/logic";
import { billingConfig } from "@/config/payment";
import { calculateCheckoutBreakdown } from "@/config/billing-rates";
import { getUserCurrencyClient } from "@/lib/i18n/user-currency";

const PROVIDER_LABELS: Record<string, { title: string; subtitle?: string; color: string }> = {
  stripe: { title: "Credit Card", subtitle: "Stripe Global Secure", color: "text-indigo-600" },
  paypal: { title: "PayPal Wallet", subtitle: "International Wallet", color: "text-amber-600" },
  paddle: { title: "Paddle", subtitle: "International Tax Compliant", color: "text-purple-600" },
  lemonsqueezy: {
    title: "Lemon Squeezy",
    subtitle: "Fast Global Checkout",
    color: "text-yellow-600"
  },
  midtrans: {
    title: "Midtrans",
    color: "text-sky-600"
  },
  xendit: {
    title: "Xendit",
    color: "text-blue-600"
  },
  mayar: {
    title: "Mayar.id",
    color: "text-emerald-600"
  }
};

export function ManageBillingView() {
  const t = useTranslations("billing");
  const tBilling = useTranslations("organization.organization-billing");
  const tPricing = useTranslations("pricing");
  const params = useParams();
  const tenantSlug = (params?.tenant_slug as string) || "";

  const {
    locale,
    activeOrgId,
    transactions,
    isLoading,
    selectedInvoice,
    setSelectedInvoice,
    isInvoiceOpen,
    setIsInvoiceOpen,
    activeSub,
    convertedPlans,
    daysLeft,
    isSubActive,
    isSubExpired,
    billingCycle,
    setBillingCycle,
    handleChoosePlan,
    isCheckoutOpen,
    setIsCheckoutOpen,
    selectedPlan,
    handleInitiateCheckout,
    isVerifyingPayment,
    enabledProviders,
    couponCodeInput,
    setCouponCodeInput,
    appliedCoupon,
    setAppliedCoupon,
    couponError,
    isValidatingCoupon,
    handleApplyCoupon,
    getUpgradePrice,
    getPlanActionType,
    getActiveSubscriptionInterval,
    isPurchaseEnabled
  } = useOrganizationBilling();

  const [checkoutCycle, setCheckoutCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedProvider, setSelectedProvider] = useState<string>(
    billingConfig.activeProvider !== "xendit" ? billingConfig.activeProvider : "midtrans"
  );

  React.useEffect(() => {
    if (enabledProviders.length > 0) {
      if (!selectedProvider || !enabledProviders.includes(selectedProvider)) {
        setSelectedProvider(enabledProviders[0]);
      }
    }
  }, [enabledProviders, selectedProvider]);

  const targetCurrency = getUserCurrencyClient(locale);
  const formatPrice = (price: number, currencyCode?: string) => {
    return formatCurrency(price, locale, {
      currencyCode: currencyCode ?? targetCurrency ?? "IDR"
    });
  };

  const currentPlan = convertedPlans.find((p) => p.id === activeSub?.planId);
  const subInterval = getActiveSubscriptionInterval();
  const isPaidPlan = activeSub && activeSub.planId && activeSub.planId !== "free";

  const columns: ColumnDef<any, unknown>[] = [
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title={tBilling("history.table.date") || "Tanggal"} />
      ),
      cell: ({ row }) => (
        <span className="font-medium whitespace-nowrap">
          {formatDateTime(row.getValue("created_at"), locale, { dateStyle: "long" })}
        </span>
      )
    },
    {
      accessorKey: "plan_name",
      header: tBilling("history.table.planName") || "Nama Paket",
      cell: ({ row }) => (
        <Badge variant="outline" className="border-slate-200 font-semibold capitalize">
          {row.getValue("plan_name")}
        </Badge>
      )
    },
    {
      accessorKey: "amount",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title={tBilling("history.table.amount") || "Total"} />
      ),
      cell: ({ row }) => (
        <span className="font-bold whitespace-nowrap">
          {formatTransactionAmount(
            row.original.amount,
            row.original.currency,
            row.original.amount_in_idr,
            locale
          )}
        </span>
      )
    },
    {
      accessorKey: "status",
      header: tBilling("history.table.status") || "Status",
      cell: ({ row }) => {
        const rawStatus = String(row.getValue("status")).toLowerCase();
        const isPaid = ["paid", "completed", "success", "settlement"].includes(rawStatus);
        const isPending = rawStatus === "pending";
        return (
          <Badge
            className={`rounded-full font-semibold text-[10px] uppercase ${isPaid
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 hover:bg-emerald-500/20"
              : isPending
                ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-500 hover:bg-red-500/20"
              }`}>
            {isPaid ? "LUNAS" : isPending ? "BELUM DIBAYAR" : rawStatus.toUpperCase()}
          </Badge>
        );
      }
    },
    {
      id: "actions",
      header: () => <span className="block text-end">{tBilling("history.table.action") || "Aksi"}</span>,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="text-end">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedInvoice(row.original as any);
              setIsInvoiceOpen(true);
            }}
            className="h-8 border-slate-200 text-xs font-semibold hover:bg-slate-50 dark:border-border dark:hover:bg-muted/50">
            {tBilling("history.table.viewInvoice") || "Lihat Invoice"}
          </Button>
        </div>
      )
    }
  ];

  const table = useDataGrid({ columns, data: transactions });

  return (
    <div className="space-y-6">
      {!isPurchaseEnabled && (
        <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 flex items-start gap-3 rounded-xl p-4">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <AlertTitle className="font-semibold text-sm flex items-center gap-2">
              <span>Fitur dinonaktifkan</span>
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300 text-[10px] uppercase font-bold tracking-wider">
                Demo Mode
              </Badge>
            </AlertTitle>
            <AlertDescription className="text-xs text-amber-800/90 dark:text-amber-300/90">
              Fitur pembelian paket dan pembayaran sedang dinonaktifkan sementara.
            </AlertDescription>
          </div>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kelola Langganan</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Kelola rincian paket, status masa aktif, perpanjangan, dan riwayat pembayaran.
          </p>
        </div>
      </div>

      {/* Rincian Langganan Saat Ini */}
      <Card className="overflow-hidden border border-border shadow-xs">
        <CardHeader className="bg-muted/20 border-b py-3">
          <div className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold">
              Langganan Saat Ini
            </CardTitle>
            {activeSub && (
              <Badge
                className={
                  activeSub.status === "active"
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 px-3 py-1 font-bold text-xs"
                    : "bg-red-500/10 text-red-600 border-red-500/20 px-3 py-1 font-bold text-xs"
                }
              >
                {activeSub.status === "active" ? "AKTIF" : "KEDALUWARSA"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="flex min-h-[140px] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : activeSub ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border bg-card flex flex-col justify-center space-y-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Paket Terdaftar
                </span>
                <p className="text-lg font-extrabold text-foreground uppercase tracking-tight">
                  {activeSub.planId || "FREE"}
                </p>
              </div>

              <div className="p-4 rounded-xl border bg-card flex flex-col justify-center space-y-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Berlangganan
                </span>
                <p className="text-sm font-bold text-foreground">
                  {activeSub.startsAt
                    ? formatDateTime(activeSub.startsAt, locale, { dateStyle: "long" })
                    : "-"}
                </p>
              </div>

              <div className="p-4 rounded-xl border bg-card flex flex-col justify-center space-y-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Berakhir
                </span>
                <p className="text-sm font-bold text-foreground">
                  {activeSub.endsAt
                    ? formatDateTime(activeSub.endsAt, locale, { dateStyle: "long" })
                    : "Tanpa Batas"}
                </p>
                <span className="text-[11px]">
                  {daysLeft !== null && daysLeft !== undefined ? (
                    daysLeft <= 0 ? (
                      <span className="text-red-500 font-semibold">Telah berakhir</span>
                    ) : daysLeft <= 7 ? (
                      <span className="text-amber-600 font-semibold">Segera berakhir ({daysLeft} hari lagi)</span>
                    ) : (
                      <span className="text-emerald-600 font-semibold">Sisa {daysLeft} hari lagi</span>
                    )
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </span>
              </div>

              <div className="p-4 rounded-xl border bg-primary/5 border-primary/20 flex flex-col justify-center space-y-2.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Aksi Langganan
                </span>
                {isPaidPlan ? (
                  <Button
                    disabled={!isPurchaseEnabled}
                    onClick={() => {
                      if (!isPurchaseEnabled) return;
                      const planToRenew = currentPlan || convertedPlans.find((p) => p.id === activeSub.planId);
                      if (planToRenew) {
                        const targetCycle = (subInterval as "monthly" | "yearly") || "monthly";
                        setBillingCycle(targetCycle);
                        setCheckoutCycle(targetCycle);
                        handleChoosePlan(planToRenew);
                      } else {
                        toast.error("Data paket tidak ditemukan.");
                      }
                    }}
                    className={`w-full font-bold text-xs gap-1.5 shadow-sm ${!isPurchaseEnabled ? "opacity-75 cursor-not-allowed" : ""}`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {isPurchaseEnabled ? "Perpanjang Paket" : "Perpanjangan Dinonaktifkan"}
                  </Button>
                ) : (
                  <Button asChild={isPurchaseEnabled} disabled={!isPurchaseEnabled} size="sm" className="w-full text-xs font-semibold">
                    {isPurchaseEnabled ? (
                      <Link href={`/${tenantSlug}/pricing`}>
                        <Zap className="h-3.5 w-3.5" /> Tingkatkan Paket
                      </Link>
                    ) : (
                      <span>Tingkatkan Paket (Demo)</span>
                    )}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Tidak ada langganan aktif.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tagihan Menunggu Pembayaran (HANYA muncul jika masa aktif <= 7 hari atau kedaluwarsa) */}
      {(() => {
        // Jika masa aktif masih lebih dari 7 hari (> 1 minggu), jangan tampilkan tagihan
        if (daysLeft === null || daysLeft === undefined || daysLeft > 7) {
          return null;
        }

        const pendingInvoice = transactions.find(
          (tx) => tx.status?.toLowerCase() === "pending"
        );
        if (!pendingInvoice) return null;

        return (
          <Card className="overflow-hidden border-2 border-amber-500/40 bg-amber-500/5 shadow-xs">
            <CardHeader className="bg-amber-500/10 border-b border-amber-500/20 py-3">
              <div className="flex flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <CardTitle className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Tagihan Menunggu Pembayaran
                  </CardTitle>
                </div>
                <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 px-2.5 py-0.5 font-bold text-xs">
                  BELUM DIBAYAR
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {pendingInvoice.order_id}
                    </span>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-sm font-bold text-foreground">
                      {pendingInvoice.plan_name}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Jatuh tempo:{" "}
                    <strong className="text-foreground">
                      {activeSub?.endsAt
                        ? formatDateTime(activeSub.endsAt, locale, { dateStyle: "long" })
                        : formatDateTime(pendingInvoice.created_at, locale, { dateStyle: "long" })}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                      Total Tagihan
                    </span>
                    <p className="text-xl font-extrabold text-foreground">
                      {formatTransactionAmount(
                        pendingInvoice.amount,
                        pendingInvoice.currency,
                        pendingInvoice.amount_in_idr,
                        locale
                      )}
                    </p>
                  </div>
                  <Button
                    disabled={!isPurchaseEnabled}
                    onClick={() => {
                      if (!isPurchaseEnabled) return;
                      const planToRenew =
                        currentPlan || convertedPlans.find((p) => p.id === activeSub?.planId);
                      if (planToRenew) {
                        const targetCycle = (subInterval as "monthly" | "yearly") || "monthly";
                        setBillingCycle(targetCycle);
                        setCheckoutCycle(targetCycle);
                        handleChoosePlan(planToRenew);
                      } else {
                        toast.error("Data paket tidak ditemukan.");
                      }
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm h-10 px-4"
                  >
                    <CreditCard className="h-4 w-4" />
                    Bayar Sekarang
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {/* Riwayat Transaksi */}
      <Card>
        <CardHeader>
          <CardTitle>{tBilling("history.title") || "Riwayat Pembayaran"}</CardTitle>
          <CardDescription>
            {tBilling("history.desc") || "Daftar invoice dan transaksi pembayaran yang telah dilakukan."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
            </div>
          ) : !activeOrgId ? (
            <Alert variant="destructive" className="rounded-2xl">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{tBilling("alert.title") || "Tidak Ada Organisasi Aktif"}</AlertTitle>
              <AlertDescription>
                {tBilling("alert.desc") || "Silakan pilih organisasi."}
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <DataGrid table={table} columns={columns} noResultsText={tBilling("history.table.empty") || "Belum ada riwayat transaksi"}>
                <DataGridToolbar>
                  <DataGridSearch columnId="plan_name" placeholder={tBilling("history.table.search") || "Cari nama paket..."} />
                </DataGridToolbar>
                <DataGridContent>
                  <DataGridTable
                    onRowClick={(row) => {
                      setSelectedInvoice(row.original as any);
                      setIsInvoiceOpen(true);
                    }}
                  />
                  <DataGridPagination />
                </DataGridContent>
              </DataGrid>
            </>
          )}
        </CardContent>
      </Card>

      {/* Checkout Dialog untuk Perpanjangan Langganan */}
      <Dialog
        open={isCheckoutOpen}
        onOpenChange={(open) => {
          setIsCheckoutOpen(open);
          if (!open) {
            setAppliedCoupon(null);
            setCouponCodeInput("");
          }
        }}>
        <DialogContent className="w-[95vw] max-w-[450px] border border-border p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              Konfirmasi Perpanjangan Paket
            </DialogTitle>
            <DialogDescription>
              Masa aktif paket akan ditambahkan secara akumulatif setelah pembayaran berhasil.
            </DialogDescription>
          </DialogHeader>

          {selectedPlan &&
            (() => {
              const isYearly = checkoutCycle === "yearly";
              const yearlyAmount = selectedPlan.prices.yearly.convertedAmount;
              const monthlyAmount = selectedPlan.prices.monthly.convertedAmount;

              const targetPlanAmount = isYearly ? yearlyAmount : monthlyAmount;
              const selectedPlanLocalizedName = selectedPlan.name;

              let couponDiscountValue = 0;
              if (appliedCoupon) {
                if (appliedCoupon.type === "percentage") {
                  couponDiscountValue = (appliedCoupon.value / 100) * targetPlanAmount;
                } else {
                  couponDiscountValue = appliedCoupon.value;
                }
              }

              const basePlanPrice = Math.max(
                1,
                parseFloat((targetPlanAmount - couponDiscountValue).toFixed(2))
              );

              const activeProv = selectedProvider || billingConfig.activeProvider;
              const breakdown = calculateCheckoutBreakdown(
                basePlanPrice,
                activeProv,
                targetCurrency || "IDR",
                "ID"
              );

              return (
                <div className="space-y-4 py-2">
                  {/* Selector Pilihan Siklus Perpanjangan */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                      Pilihan Durasi Perpanjangan
                    </Label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-muted/60 rounded-xl border border-border/60">
                      <button
                        type="button"
                        onClick={() => {
                          setBillingCycle("monthly");
                          setCheckoutCycle("monthly");
                        }}
                        className={`py-2 px-3 rounded-lg text-xs transition-all flex flex-col items-center justify-center gap-0.5 border ${checkoutCycle === "monthly"
                          ? "bg-card text-foreground border-border shadow-xs font-bold"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                          }`}
                      >
                        <span className="font-semibold">
                          +30 Hari
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatPrice(monthlyAmount)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setBillingCycle("yearly");
                          setCheckoutCycle("yearly");
                        }}
                        className={`py-2 px-3 rounded-lg text-xs transition-all flex flex-col items-center justify-center gap-0.5 border ${checkoutCycle === "yearly"
                          ? "bg-card text-foreground border-border shadow-xs font-bold"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                          }`}
                      >
                        <span className="font-semibold">
                          +1 Tahun
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatPrice(yearlyAmount)}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 border border-border bg-muted/40 rounded-lg p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        {selectedPlanLocalizedName} ({checkoutCycle === "yearly" ? "Tahunan" : "Bulanan"})
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatPrice(targetPlanAmount)}
                      </span>
                    </div>

                    {appliedCoupon && (
                      <div className="flex items-center justify-between text-xs font-medium text-blue-600">
                        <span>Diskon Kupon ({appliedCoupon.code})</span>
                        <span>-{formatPrice(couponDiscountValue)}</span>
                      </div>
                    )}

                    {breakdown.feeAmount > 0 && (
                      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                        <span>Biaya Transaksi & Gateway ({activeProv.toUpperCase()})</span>
                        <span>+{formatPrice(breakdown.feeAmount)}</span>
                      </div>
                    )}

                    {breakdown.taxAmount > 0 && (
                      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                        <span>Pajak (PPN {Math.round(breakdown.taxRate * 100)}%)</span>
                        <span>+{formatPrice(breakdown.taxAmount)}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-border pt-2 text-base font-bold text-foreground">
                      <span>Total Tagihan</span>
                      <span className="text-lg text-emerald-600">{formatPrice(breakdown.totalBuyerPays)}</span>
                    </div>
                  </div>

                  {/* Input Kupon */}
                  <div className="space-y-1.5 border-t border-border pt-3">
                    <Label
                      htmlFor="coupon-input-billing"
                      className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                      Punya Kode Promo?
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="coupon-input-billing"
                        placeholder="Contoh: DISKONSAAS20"
                        value={couponCodeInput}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setCouponCodeInput(e.target.value)
                        }
                        disabled={isValidatingCoupon || !!appliedCoupon}
                        className="h-9 text-xs uppercase"
                      />
                      <Button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={isValidatingCoupon || !couponCodeInput.trim() || !!appliedCoupon}
                        className="h-9 shrink-0 rounded-lg px-4 text-xs font-semibold">
                        {isValidatingCoupon && <Loader2 className="me-1 h-3 w-3 animate-spin" />}
                        Terapkan
                      </Button>
                    </div>
                    {couponError && <p className="mt-1 text-xs text-red-500">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="mt-1 flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2 text-xs text-emerald-600">
                        <span>
                          Kupon <b>{appliedCoupon.code}</b> sukses diterapkan!
                        </span>
                        <button
                          onClick={() => setAppliedCoupon(null)}
                          className="font-bold text-emerald-500 hover:text-emerald-700">
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pilihan Payment Provider */}
                  {enabledProviders.length > 1 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <Label className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                        Pilih Provider
                      </Label>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {enabledProviders.map((prov) => {
                          const info = PROVIDER_LABELS[prov] || {
                            title: prov.toUpperCase(),
                            subtitle: "Payment Gateway",
                            color: "text-primary"
                          };
                          const isSelected = selectedProvider === prov;

                          return (
                            <div
                              key={prov}
                              onClick={() => setSelectedProvider(prov)}
                              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border p-3 transition-all ${isSelected
                                ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs"
                                : "border-border hover:border-primary/50 hover:bg-muted/30"
                                }`}>
                              <div className="flex items-center justify-center w-full">
                                <span className={`text-sm font-bold text-center ${info.color}`}>{info.title}</span>
                              </div>
                              {info.subtitle && (
                                <p className="mt-1 text-center text-[11px] text-muted-foreground leading-tight">
                                  {info.subtitle}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 border-t border-border pt-3">
                    {!isPurchaseEnabled ? (
                      <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-center">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          Transaksi Dinonaktifkan di Demo Mode
                        </p>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleInitiateCheckout(selectedProvider || billingConfig.activeProvider, checkoutCycle)}
                        disabled={isVerifyingPayment || !selectedProvider}
                        className="flex h-9 w-full items-center justify-center gap-2 text-base font-bold text-white">
                        {isVerifyingPayment && <Loader2 className="h-5 w-5 animate-spin" />}
                        Bayar Perpanjangan Sekarang
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      {/* Invoice Dialog */}
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent className="max-h-[90vh] w-[95vw] max-w-[550px] overflow-y-auto rounded-2xl border border-border bg-card p-6 sm:p-8 text-card-foreground shadow-2xl">
          {selectedInvoice && (
            <div className="space-y-6">
              <div id="printable-invoice" className="space-y-6 print:p-0">
                <div className="flex items-start justify-between border-b border-border pb-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">
                      Invoice
                    </h2>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      ID: #{selectedInvoice.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                  <div className="text-end">
                    <h3 className="text-sm font-bold text-foreground">
                      Layanan Prabayar
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Tanggal: {formatDateTime(selectedInvoice.created_at, locale)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold tracking-wider text-muted-foreground uppercase">
                      Ditagihkan Ke:
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">ID Organisasi</p>
                    <p className="mt-0.5 font-mono break-all text-muted-foreground">
                      {selectedInvoice.tenant_id}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="font-semibold tracking-wider text-muted-foreground uppercase">
                      Metode Pembayaran:
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">
                      {selectedInvoice.provider
                        ? selectedInvoice.provider.toUpperCase()
                        : "Gateway Payment"}
                    </p>
                    <p className="mt-0.5 break-all text-muted-foreground">
                      Ref ID: {selectedInvoice.order_id.slice(0, 15)}...
                    </p>
                  </div>
                </div>

                <div className="mt-4 overflow-hidden rounded-xl border border-border">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted font-semibold text-muted-foreground uppercase">
                        <th className="px-4 py-3">Deskripsi Item</th>
                        <th className="px-4 py-3 text-end">Total Biaya</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-foreground">
                      <tr>
                        <td className="px-4 py-4">
                          <p className="font-bold text-foreground capitalize">
                            Paket {selectedInvoice.plan_name}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Langganan paket layanan
                          </p>
                        </td>
                        <td className="px-4 py-4 text-end text-sm font-bold text-foreground">
                          {formatTransactionAmount(
                            selectedInvoice.amount,
                            selectedInvoice.currency,
                            selectedInvoice.amount_in_idr,
                            locale
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/50 p-4 text-sm font-bold text-foreground">
                  <span>Total Dibayar</span>
                  <span className="text-lg">
                    {formatTransactionAmount(
                      selectedInvoice.amount,
                      selectedInvoice.currency,
                      selectedInvoice.amount_in_idr,
                      locale
                    )}
                  </span>
                </div>
              </div>

              <DialogFooter className="gap-2 border-t border-border pt-4 sm:gap-2 print:hidden">
                <Button
                  variant="outline"
                  onClick={() => setIsInvoiceOpen(false)}
                  className="rounded-xl">
                  Tutup
                </Button>
                <Button
                  onClick={() => {
                    printInvoiceDocument({
                      invoice: selectedInvoice,
                      locale,
                      planDisplayName: `Paket ${selectedInvoice.plan_name.charAt(0).toUpperCase() + selectedInvoice.plan_name.slice(1)}`
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl">
                  Cetak PDF
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
