"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, X, CheckCircle2, AlertCircle, Loader2, ArrowUpRight, Star, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

import { useOrganizationBilling } from "./logic";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/lib/i18n/format";
import { formatTransactionAmount } from "@/lib/i18n/currency";
import { printInvoiceDocument } from "@/lib/print-invoice";
import { Input } from "@/components/ui/input";
import { getLocaleMeta } from "@/config/i18n-culture";
import { billingConfig } from "@/config/payment";
import { calculateCheckoutBreakdown } from "@/config/billing-rates";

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
    title: "Mayar",
    color: "text-emerald-600"
  },
  braintree: {
    title: "Braintree",
    subtitle: "PayPal Service Secure",
    color: "text-teal-600"
  }
};

export function OrganizationBilling({ initialEnabledProviders }: { initialEnabledProviders?: string[] }) {
  const tBilling = useTranslations("billing");
  const {
    locale,
    targetCurrency,
    t,
    formatPrice,
    activeOrgId,
    billingCycle,
    setBillingCycle,
    alertMessage,
    setAlertMessage,
    activeSub,
    isLoading,
    isUpdatingSub,
    isVerifyingPayment,
    convertedPlans,
    selectedPlan,
    isCheckoutOpen,
    setIsCheckoutOpen,
    isRefundDialogOpen,
    setIsRefundDialogOpen,
    transactions,
    selectedInvoice,
    setSelectedInvoice,
    isInvoiceOpen,
    setIsInvoiceOpen,
    enabledProviders,
    handleChoosePlan,
    handleClaimRefund,
    handleInitiateCheckout,
    getUpgradePrice,
    getPlanActionType,
    isSubActive,
    isSubExpired,
    hasUsedTrial,
    daysLeft,
    showWarningBanner,
    handleDowngrade,
    isDowngrading,
    getYearlyDiscountPercent,
    couponCodeInput,
    setCouponCodeInput,
    appliedCoupon,
    setAppliedCoupon,
    couponError,
    isValidatingCoupon,
    handleApplyCoupon,
    isEnterpriseOpen,
    setIsEnterpriseOpen,
    enterpriseTarget,
    enterpriseForm,
    setEnterpriseForm,
    isSubmittingEnterprise,
    handleOpenEnterprise,
    handleEnterpriseSubmit,
    isStartingTrial,
    handleStartTrial,
    isPurchaseEnabled
  } = useOrganizationBilling(initialEnabledProviders);

  const [planCategory, setPlanCategory] = useState<"standard" | "enterprise">("standard");
  const [checkoutCycle, setCheckoutCycle] = useState<"monthly" | "yearly">("yearly");
  const [selectedProvider, setSelectedProvider] = useState<string>(() => {
    return (
      (initialEnabledProviders && initialEnabledProviders[0]) ||
      billingConfig.activeProvider ||
      "xendit"
    );
  });

  React.useEffect(() => {
    if (isCheckoutOpen) {
      setCheckoutCycle(billingCycle);
    }
  }, [isCheckoutOpen, billingCycle]);

  React.useEffect(() => {
    if (enabledProviders.length > 0) {
      if (!selectedProvider || !enabledProviders.includes(selectedProvider)) {
        setSelectedProvider(enabledProviders[0]);
      }
    }
  }, [enabledProviders, selectedProvider]);

  const meta = getLocaleMeta(locale);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!activeOrgId) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10" dir={meta.dir}>
        <Alert variant="destructive" className="rounded-2xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("alert.title")}</AlertTitle>
          <AlertDescription>{t("alert.desc")}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const activeSubLocalizedName = activeSub?.planName || "";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4" dir={meta.dir}>
      {isVerifyingPayment && (
        <div className="fixed inset-0 z-[9999] flex h-full flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-white" />
          <p className="mt-4 text-sm font-semibold text-white">{t("connectToGateway")}</p>
        </div>
      )}

      {alertMessage && (
        <Alert
          variant={alertMessage.variant === "destructive" ? "destructive" : "default"}
          className="border-border/80 relative flex items-start gap-3 rounded-xl border pe-10">
          {alertMessage.variant === "destructive" ? (
            <AlertCircle className="text-destructive mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <div className="space-y-1">
            <AlertTitle className="font-semibold">{alertMessage.title}</AlertTitle>
            <AlertDescription className="text-muted-foreground">
              {alertMessage.description}
            </AlertDescription>
          </div>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-muted-foreground hover:text-foreground absolute end-4 top-4 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </Alert>
      )}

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

      <div className="space-y-6">
        <div className="flex flex-col items-center justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("changeTitle")}</h2>
          </div>

          <div className="flex flex-col items-center justify-center w-full gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
            {/* Category Toggle: Paket vs Enterprise */}
            <div className="inline-flex items-center p-1 rounded-full bg-muted/80 border border-border/50">
              <button
                type="button"
                onClick={() => setPlanCategory("standard")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${planCategory === "standard"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Paket
              </button>
              <button
                type="button"
                onClick={() => setPlanCategory("enterprise")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${planCategory === "enterprise"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Enterprise
              </button>
            </div>

            {/* Monthly / Yearly cycle switch (only in standard) */}
            {planCategory === "standard" && (
              <div className="flex items-center justify-center gap-3 py-1 select-none">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`text-sm font-semibold transition-colors focus:outline-none ${billingCycle === "monthly"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                    }`}>
                  {t("cycles.monthly")}
                </button>

                <Switch
                  checked={billingCycle === "yearly"}
                  onCheckedChange={(checked) => setBillingCycle(checked ? "yearly" : "monthly")}
                  className="bg-muted"
                />

                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={`text-sm font-semibold transition-colors focus:outline-none ${billingCycle === "yearly" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}>
                  {t("cycles.yearly")}
                </button>
              </div>
            )}
          </div>
        </div>

        <div
          className={
            planCategory === "enterprise"
              ? "flex justify-center items-stretch gap-6 pt-4 pb-6"
              : "grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 pt-4 pb-6"
          }
        >
          {convertedPlans
            .filter((plan) => {
              if (planCategory === "enterprise") {
                return plan.isEnterprise;
              }
              if (plan.isEnterprise) return false;
              if (plan.id === "free") return true;

              const price =
                billingCycle === "yearly"
                  ? plan.prices?.yearly?.amount
                  : plan.prices?.monthly?.amount;

              return price !== undefined && price !== null && price > 0;
            })
            .map((plan) => {
              const actionType = getPlanActionType(plan.id);

              const isThisPlanActive =
                (plan.id === "free" && (!isSubActive || !activeSub)) ||
                actionType === "active";

              const isDisabled = activeSub?.status === "refund_requested" || isLoading;

              const planPrice =
                billingCycle === "yearly"
                  ? plan.prices.yearly.convertedAmount
                  : plan.prices.monthly.convertedAmount;

              const localizedName = plan.name;
              const localizedFeatures = plan.features || [];

              return (
                <Card
                  key={plan.id}
                  className={`relative flex w-full flex-col justify-between overflow-hidden py-0 transition-all hover:shadow-md ${plan.isRecommended
                    ? "ring-ring border-border border py-0 ring-3 hover:shadow-xl"
                    : ""
                    } ${planCategory === "enterprise" ? "max-w-xl" : ""}`}>
                  {plan.isRecommended && (
                    <div className="from-primary/50 via-primary/80 to-primary absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r" />
                  )}

                  {plan.isRecommended && (
                    <div className="absolute -top-px -right-px">
                      <div className="bg-primary flex h-9 w-9 items-center justify-center rounded-bl-2xl">
                        <Star className="h-4 w-4 fill-white text-white" />
                      </div>
                    </div>
                  )}

                  <CardContent className="flex h-full flex-col justify-between gap-0 p-5 pt-6">
                    <div className="min-w-0 space-y-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                          <h3 className="truncate text-xl font-bold tracking-tight text-foreground">
                            {localizedName}
                          </h3>
                          {billingCycle === "yearly" && plan.id !== "free" && (
                            <span className="border-border/30 text-primary bg-primary/10 inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold">
                              {t("saveDiscount", { discount: getYearlyDiscountPercent(plan) })}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex min-w-0 flex-wrap items-baseline gap-1.5 pt-1">
                        {plan.isEnterprise ? (
                          <span className="text-2xl font-bold tracking-tight text-foreground">
                            Hubungi Kami
                          </span>
                        ) : (
                          <>
                            <span className="text-3xl font-extrabold tracking-tight whitespace-nowrap text-foreground sm:text-4xl">
                              {formatPrice(planPrice)}
                            </span>
                            <span className="shrink-0 text-sm font-medium text-muted-foreground whitespace-nowrap">
                              /{billingCycle === "yearly" ? "thn" : "bln"}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="space-y-3 border-t border-border pt-2">
                        <ul className="space-y-2.5 text-sm text-foreground">
                          {localizedFeatures.map((feature: string, idx: number) => (
                            <li key={idx} className="flex min-w-0 items-start gap-2.5">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                              <span className="text-[13px] leading-relaxed break-words text-muted-foreground">
                                {feature}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="shrink-0 pt-4">
                      <div className="shrink-0 pt-4">
                        {plan.isEnterprise ? (
                          <Button
                            onClick={() => handleOpenEnterprise(plan)}
                            className="w-full font-semibold">
                            Hubungi Kami
                          </Button>
                        ) : activeSub && activeSub.pendingPlanId === plan.id ? (
                          <Button
                            disabled
                            className="border-secondary/20 bg-secondary/10 text-secondary/500 w-full cursor-default border font-semibold">
                            {t("buttons.schedule-downgrade")}
                          </Button>
                        ) : isThisPlanActive &&
                          getPlanActionType(plan.id) !== "upgrade_cycle" &&
                          getPlanActionType(plan.id) !== "downgrade_cycle" ? (
                          <div className="w-full space-y-2">
                            <Button
                              disabled
                              className="border-primary-/20 bg-primary/10 text-primary hover:bg-primary/20 w-full cursor-default border font-semibold">
                              {t("buttons.planActive")}
                            </Button>
                            {activeSub?.endsAt && (
                              <p className="text-muted-foreground px-2 text-center text-[11px] leading-normal font-medium">
                                Masa aktif s/d {new Date(activeSub.endsAt).toLocaleDateString(locale)}
                              </p>
                            )}
                          </div>
                        ) : !isPurchaseEnabled ? (
                          <Button
                            disabled
                            variant="outline"
                            className="w-full font-semibold cursor-not-allowed opacity-75 border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5">
                            Tidak Tersedia
                          </Button>
                        ) : getPlanActionType(plan.id) === "upgrade_cycle" ? (
                          <Button
                            onClick={() => handleChoosePlan(plan)}
                            disabled={isDisabled}
                            className="inline-flex w-full items-center justify-center gap-1.5 font-semibold text-white transition-all">
                            <ArrowUpRight className="h-4 w-4 shrink-0" />
                            <span>{t("buttons.switchToYearly")}</span>
                          </Button>
                        ) : getPlanActionType(plan.id) === "downgrade_cycle" || (actionType === "downgrade" && isSubActive) ? (
                          <Button
                            disabled
                            variant="outline"
                            className="w-full font-semibold cursor-default text-muted-foreground opacity-50 border-secondary">
                            Tidak Tersedia
                          </Button>
                        ) : actionType === "upgrade" && isSubActive ? (
                          <Button
                            onClick={() => handleChoosePlan(plan)}
                            disabled={isDisabled}
                            className="inline-flex w-full items-center justify-center gap-1.5 font-semibold">
                            <ArrowUpRight className="h-4 w-4 shrink-0" />
                            <span className="truncate">{t("buttons.upgrade")}</span>
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleChoosePlan(plan)}
                            disabled={isDisabled}
                            className="w-full truncate font-semibold transition-all">
                            {t("buttons.choose")}
                          </Button>
                        )}
                      </div>
                      {!plan.isEnterprise &&
                        !!plan.trialDays &&
                        plan.trialDays > 0 &&
                        !isSubActive &&
                        !hasUsedTrial &&
                        isPurchaseEnabled && (
                          <Button
                            variant="outline"
                            onClick={() => handleStartTrial(plan.id)}
                            disabled={isStartingTrial}
                            className="mt-2 w-full text-xs font-semibold text-muted-foreground">
                            {isStartingTrial && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                            Mulai Trial {plan.trialDays} Hari
                          </Button>
                        )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
        </div>
      </div>

      {/* Expiry / Warning Alert Banner */}
      {isSubExpired && activeSub && (
        <Alert className="flex items-start gap-3 rounded-2xl border-red-500/30 bg-red-50/10 p-4 text-red-700 dark:text-red-400">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="space-y-1">
            <AlertTitle className="font-bold">Masa Aktif Paket Telah Berakhir</AlertTitle>
            <AlertDescription className="text-sm leading-normal break-words opacity-90">
              Paket prabayar Anda ({activeSubLocalizedName}) telah berakhir pada{" "}
              {activeSub.endsAt ? new Date(activeSub.endsAt).toLocaleDateString(locale) : ""}.
              Silakan perpanjang atau pilih paket di bawah untuk mengaktifkan kembali fitur Pro/Ultra.
            </AlertDescription>
          </div>
        </Alert>
      )}

      {showWarningBanner && activeSub && !isSubExpired && (
        <Alert className="flex items-start gap-3 rounded-2xl border-amber-500/30 bg-amber-50/10 p-4 text-amber-700 dark:text-amber-400">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <AlertTitle className="font-bold">{t("warning.title")}</AlertTitle>
            <AlertDescription className="text-sm leading-normal break-words opacity-90">
              {t("warning.desc", { planName: activeSubLocalizedName, days: daysLeft })}
            </AlertDescription>
          </div>
        </Alert>
      )}

      { }
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent
          className="max-h-[90vh] w-[95vw] max-w-[550px] overflow-y-auto rounded-2xl border border-border bg-card p-6 sm:p-8 text-card-foreground shadow-2xl"
          dir={meta.dir}>
          {selectedInvoice && (
            <div className="space-y-6">
              <div id="printable-invoice" className="space-y-6 print:p-0">
                <div className="flex items-start justify-between border-b border-border pb-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">
                      {t("invoice.title")}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {t("invoice.id")}: #{selectedInvoice.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                  <div className="text-end">
                    <h3 className="text-sm font-bold text-foreground">
                      {t("invoice.prepaidService")}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("invoice.date")}: {formatDateTime(selectedInvoice.created_at, locale)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold tracking-wider text-muted-foreground uppercase">
                      {t("invoice.billedTo")}:
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">{t("invoice.orgId")}</p>
                    <p className="mt-0.5 font-mono break-all text-muted-foreground">
                      {selectedInvoice.tenant_id}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="font-semibold tracking-wider text-muted-foreground uppercase">
                      {t("invoice.paymentMethod")}:
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">
                      {selectedInvoice.provider
                        ? selectedInvoice.provider.toUpperCase()
                        : "Gateway Payment"}
                    </p>
                    <p className="mt-0.5 break-all text-muted-foreground">
                      {t("invoice.refId")}: {selectedInvoice.order_id.slice(0, 15)}...
                    </p>
                  </div>
                </div>

                <div className="mt-4 overflow-hidden rounded-xl border border-border">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted font-semibold text-muted-foreground uppercase">
                        <th className="px-4 py-3">{t("invoice.table.desc")}</th>
                        <th className="px-4 py-3 text-end">{t("invoice.table.total")}</th>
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

                <div className="border-t border-border pt-4 text-center text-[10px] text-muted-foreground">
                  Terima kasih atas kepercayaan Anda menggunakan layanan kami.
                </div>
              </div>

              <DialogFooter className="gap-2 border-t border-border pt-4 sm:gap-0 print:hidden">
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

      <Dialog
        open={isCheckoutOpen}
        onOpenChange={(open) => {
          setIsCheckoutOpen(open);
          if (!open) {
            setAppliedCoupon(null);
            setCouponCodeInput("");
          }
        }}>
        <DialogContent
          className="w-[95vw] max-w-[450px] border border-border p-6 sm:p-8"
          dir={meta.dir}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              {t("dialogPurchase.title")}
            </DialogTitle>
            <DialogDescription>{t("dialogPurchase.desc")}</DialogDescription>
          </DialogHeader>

          {selectedPlan &&
            (() => {
              const isYearly = checkoutCycle === "yearly";
              const yearlyAmount = selectedPlan.prices.yearly.convertedAmount;
              const monthlyAmount = selectedPlan.prices.monthly.convertedAmount;
              const hasBothPrices = yearlyAmount > 0 && monthlyAmount > 0;

              const targetPlanAmount = isYearly ? yearlyAmount : monthlyAmount;

              const { finalPrice, creditUsed } = getUpgradePrice(selectedPlan);
              const isUpgrade =
                getPlanActionType(selectedPlan.id) === "upgrade" ||
                getPlanActionType(selectedPlan.id) === "upgrade_cycle";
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
                  {/* Toggle Pilihan Pembayaran di Modal Checkout (Hanya muncul jika posisi memilih Tahunan) */}
                  {billingCycle === "yearly" && hasBothPrices && (
                    <div className="flex justify-center">
                      <div className="inline-flex items-center p-1 rounded-full bg-muted/80 border border-border/50 w-full">
                        <button
                          type="button"
                          onClick={() => setCheckoutCycle("yearly")}
                          className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 text-center ${checkoutCycle === "yearly"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                          Bayar Sekaligus
                        </button>
                        <button
                          type="button"
                          onClick={() => setCheckoutCycle("monthly")}
                          className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 text-center ${checkoutCycle === "monthly"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                          Bayar Bulanan
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 border border-border bg-muted/40 rounded-lg p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        {selectedPlanLocalizedName} ({checkoutCycle === "yearly" ? "Tahunan" : "Bulanan"})
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatPrice(targetPlanAmount)}
                      </span>
                    </div>

                    {isUpgrade && creditUsed > 0 && (
                      <div className="flex items-center justify-between text-xs font-medium text-emerald-600">
                        <span>{t("dialogPurchase.creditApplied")}</span>
                        <span>-{formatPrice(creditUsed)}</span>
                      </div>
                    )}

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
                      <span>{t("dialogPurchase.amountToPay")}</span>
                      <span className="text-lg text-emerald-600">{formatPrice(breakdown.totalBuyerPays)}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-border pt-3">
                    <Label
                      htmlFor="coupon-input"
                      className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                      Punya Kode Promo?
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="coupon-input"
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
                        {t("dialogPurchase.payNow")}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      { }
      <Dialog open={isRefundDialogOpen} onOpenChange={setIsRefundDialogOpen}>
        <DialogContent
          className="w-[95vw] max-w-[450px] rounded-2xl border border-border p-6 sm:p-8"
          dir={meta.dir}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              {t("dialogRefund.title")}
            </DialogTitle>
            <DialogDescription>
              {t("dialogRefund.desc", { planName: activeSubLocalizedName })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3 text-sm leading-relaxed text-muted-foreground">
            <p>{t("dialogRefund.warn1")}</p>
            <p className="rounded-xl border border-dashed border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {t("dialogRefund.warn2")}
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              disabled={isUpdatingSub}
              onClick={() => setIsRefundDialogOpen(false)}
              className="rounded-xl">
              {t("buttons.cancel")}
            </Button>
            <Button
              onClick={handleClaimRefund}
              disabled={isUpdatingSub}
              className="inline-flex items-center gap-1.5 rounded-xl bg-destructive text-white hover:bg-destructive/90">
              {isUpdatingSub && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("buttons.confirmRefund")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      { }
      <Dialog open={isEnterpriseOpen} onOpenChange={setIsEnterpriseOpen}>
        <DialogContent
          className="w-[95vw] max-w-[450px] rounded-2xl border border-border p-6 sm:p-8"
          dir={meta.dir}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              {enterpriseTarget?.name ? `Hubungi Kami: ${enterpriseTarget.name}` : "Hubungi Kami"}
            </DialogTitle>
            <DialogDescription>
              Sampaikan kebutuhan Anda; tim kami akan menghubungi Anda untuk penawaran enterprise.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Nama
              </Label>
              <Input
                value={enterpriseForm.name}
                onChange={(e: any) => setEnterpriseForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nama lengkap"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Email
              </Label>
              <Input
                type="email"
                value={enterpriseForm.email}
                onChange={(e: any) => setEnterpriseForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="anda@perusahaan.com"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Pesan
              </Label>
              <textarea
                value={enterpriseForm.message}
                onChange={(e: any) => setEnterpriseForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Jumlah seat, kebutuhan khusus, dll."
                rows={4}
                className="w-full rounded-md border border-border bg-background p-2 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsEnterpriseOpen(false)}
              className="rounded-xl">
              Batal
            </Button>
            <Button
              onClick={handleEnterpriseSubmit}
              disabled={isSubmittingEnterprise || !enterpriseForm.email}
              className="inline-flex items-center gap-1.5 rounded-xl">
              {isSubmittingEnterprise && <Loader2 className="h-4 w-4 animate-spin" />}
              Kirim Permintaan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
