"use client";

import React, { useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import {
  Loader2,
  Plus,
  Trash2,
  ShieldAlert,
  Check,
  Ticket,
  Calendar,
  Users,
  ChevronDown,
  ChevronUp,
  Trash,
  Pencil
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter
} from "@/components/ui/sheet";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

import {
  useDataGrid,
  DataGrid,
  DataGridToolbar,
  DataGridContent,
  DataGridSearch,
  DataGridFacetedFilter,
  DataGridViewOptions,
  DataGridBulkActions,
  DataGridTable,
  DataGridPagination,
  actionCol,
  dateCol,
  numCol,
  textCol,
  createSelectColumn,
  multiSelectFilterFn
} from "@/components/data-table";

import { DateTimePicker } from "@/components/date-time-picker";

import { useAdminCoupons, getExpiryStatus, DBCoupon } from "./logic";

interface DBRedemption {
  id: string;
  tenant_name: string;
  redeemed_at: string;
}

const containsFilterFn = (row: any, columnId: string, filterValue: string) => {
  if (!filterValue) return true;
  return String(row.getValue(columnId)).toLowerCase().includes(filterValue.toLowerCase());
};

export function AdminCouponsPage() {
  const {
    t,
    locale,
    coupons,
    isLoading,
    isSaving,
    errorMsg,
    successMsg,
    dialogOpen,
    setDialogOpen,
    form,
    setForm,
    selectedCoupon,
    redemptions,
    isLoadingRedemptions,
    deleteTarget,
    setDeleteTarget,
    bulkConfirmOpen,
    setBulkConfirmOpen,
    isBulkDeleting,
    formatDiscount,
    handleBulkDelete,
    handleOpenCreate,
    handleOpenView,
    handleSaveCoupon,
    confirmDelete,
    handleOpenEdit
  } = useAdminCoupons();

  const isRtl = locale === "ar";
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>({
    details: true,
    redemptionsList: true
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const columns: ColumnDef<DBCoupon>[] = [
    createSelectColumn<DBCoupon>(),
    textCol<DBCoupon>({
      key: "code",
      header: t("table.code"),
      enableHiding: true,
      cell: (row) => (
        <button
          onClick={() => handleOpenView(row)}
          className="flex items-center gap-2 text-left select-none focus:outline-none">
          <Ticket className="text-muted-foreground h-4 w-4" />
          <span className="text-primary font-mono font-bold tracking-wider">{row.code}</span>
        </button>
      )
    }),
    textCol<DBCoupon>({
      key: "discount_type",
      header: t("form.typeLabel"),
      enableHiding: true,
      cell: (row) => (
        <div onClick={() => handleOpenView(row)} className="cursor-pointer select-none">
          <Badge variant="outline" className="capitalize">
            {row.discount_type === "percentage" ? t("form.percentage") : t("form.fixedAmount")}
          </Badge>
        </div>
      )
    }),
    numCol<DBCoupon>({
      key: "discount_value",
      header: t("table.discount"),
      enableHiding: true
    }),
    dateCol<DBCoupon>({
      key: "valid_until",
      header: t("table.expiry"),
      enableHiding: true,
      format: (v) => formatDateTime(v, locale),
      locale: locale
    }),
    textCol<DBCoupon>({
      key: "expiryStatus",
      header: t("table.expiry-status"),
      enableHiding: true,
      cell: (row) => <span className="capitalize">{getExpiryStatus(row)}</span>
    }),
    textCol<DBCoupon>({
      key: "redeemed_count",
      header: t("table.quota"),
      enableHiding: true,
      cell: (row) => {
        const c = row;
        const pct = c.max_redemptions
          ? Math.min(100, (c.redeemed_count / c.max_redemptions) * 100)
          : 0;
        return (
          <div
            onClick={() => handleOpenView(c)}
            className="max-w-50 cursor-pointer space-y-1 select-none">
            <div className="text-muted-foreground flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {formatNumber(c.redeemed_count, locale)}{" "}
                {t("table.redeemed")}
              </span>
              <span>
                {c.max_redemptions !== null && c.max_redemptions !== undefined
                  ? `${formatNumber(c.max_redemptions, locale)} ${t("table.limit")}`
                  : t("table.unlimited")}
              </span>
            </div>
            {c.max_redemptions ? <Progress value={pct} className="bg-muted h-1.5 w-full" /> : null}
          </div>
        );
      }
    }),
    actionCol<DBCoupon>({
      header: t("table.actions"),
      enableSorting: false,
      cell: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenEdit(row)}
            className="text-muted-foreground hover:bg-muted hover:text-foreground">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )
    })
  ];

  const table = useDataGrid({
    columns,
    data: coupons,
    initialColumnVisibility: { expiryStatus: false }
  });

  const redemptionColumns: ColumnDef<DBRedemption>[] = [
    textCol<DBRedemption>({
      key: "tenant_name",
      header: t("detail.tenantName"),
      cell: (row) => (
        <span className="text-foreground text-xs font-semibold">{row.tenant_name}</span>
      )
    }),
    textCol<DBRedemption>({
      key: "redeemed_at",
      header: t("detail.redeemedAt"),
      cell: (row) => (
        <span className="text-muted-foreground text-xs">
          {formatDateTime(row.redeemed_at, locale)}
        </span>
      )
    })
  ];

  const redemptionsTable = useDataGrid({
    columns: redemptionColumns,
    data: redemptions || []
  });

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const rawSelectedCoupons = useMemo(() => selectedRows.map((r) => r.original), [selectedRows]);

  const discountTypeOptions = [
    { value: "percentage", label: t("form.percentage") },
    { value: "fixed_amount", label: t("form.fixedAmount") }
  ];

  const expiryStatusOptions = [
    { value: "active", label: t("table.active") },
    { value: "expired", label: t("table.expired") },
    { value: "no_expiry", label: t("table.noExpiry") }
  ];

  return (
    <div className="mx-auto w-full space-y-3">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight md:text-2xl">
          {t("title")}
        </h1>
        <Button onClick={handleOpenCreate}>
          <Plus className="me-1.5 h-4 w-4" /> {t("buttons.create")}
        </Button>
      </div>

      {successMsg && (
        <Alert className="border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400">
          <Check className="h-4 w-4" />
          <AlertTitle>{t("alerts.createSuccess")}</AlertTitle>
          <AlertDescription>{successMsg}</AlertDescription>
        </Alert>
      )}
      {errorMsg && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>{t("alerts.error")}</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <DataGrid table={table} columns={columns}>
        <DataGridToolbar>
          <DataGridSearch columnId="code" placeholder={t("table.search")} />
          <DataGridFacetedFilter
            columnId="discount_type"
            title={t("form.typeLabel")}
            options={discountTypeOptions}
          />

          <DataGridFacetedFilter
            columnId="expiryStatus"
            title={t("table.expiry")}
            options={expiryStatusOptions}
          />

          <DataGridBulkActions
            label={t("buttons.bulkActions")}
            actions={[
              {
                label: t("buttons.delete"),
                icon: Trash,
                tone: "destructive",
                separator: true,
                onSelect: () => setBulkConfirmOpen(true)
              }
            ]}
          />
          <DataGridViewOptions className="md:ms-auto" label={t("column")} />
        </DataGridToolbar>
        <DataGridContent>
          {isLoading ? (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
            </div>
          ) : (
            <>
              <DataGridTable />
              <DataGridPagination
                pageSizeOptions={[10, 20, 50, 100]}
                rowsPerPageLabel={t("table.rowsPerPage")}
                selectedLabel={(selected, total) => `${selected} / ${total} ${t("selected")}`}
              />
            </>
          )}
        </DataGridContent>
      </DataGrid>

      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent
          side={isRtl ? "left" : "right"}
          className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-lg md:max-w-xl">
          <SheetHeader className="space-y-1.5 border-b p-6 text-start">
            <SheetTitle className="text-foreground text-xl font-bold">
              {selectedCoupon ? `${t("detail.title")} ${selectedCoupon.code}` : t("form.title")}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground text-sm">
              {selectedCoupon ? t("detail.desc") : t("form.desc")}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {!selectedCoupon ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="coupon-code">{t("form.codeLabel")}</Label>
                  <Input
                    id="coupon-code"
                    value={form.code}
                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                    placeholder={t("form.codePlaceholder")}
                    className="font-mono tracking-wider"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("form.typeLabel")}</Label>
                    <Select
                      value={form.discountType}
                      onValueChange={(v: any) => setForm((f) => ({ ...f, discountType: v }))}>
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">{t("form.percentage")}</SelectItem>
                        <SelectItem value="fixed_amount">{t("form.fixedAmount")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="discount-value">{t("form.valueLabel")}</Label>
                    <Input
                      id="discount-value"
                      type="number"
                      value={form.discountValue || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, discountValue: parseFloat(e.target.value) || 0 }))
                      }
                      placeholder={form.discountType === "percentage" ? "20" : "50000"}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="max-redemptions">{t("form.quotaLabel")}</Label>
                    <Input
                      id="max-redemptions"
                      type="number"
                      value={form.maxRedemptions}
                      onChange={(e) => setForm((f) => ({ ...f, maxRedemptions: e.target.value }))}
                      placeholder={t("form.quotaPlaceholder")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="valid-until">{t("form.expiryLabel")}</Label>
                    <DateTimePicker
                      date={form.validUntil ? new Date(form.validUntil) : undefined}
                      setDate={(date) =>
                        setForm((f) => ({
                          ...f,
                          validUntil: date ? date.toISOString() : ""
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-hidden">
                  <Button
                    type="button"
                    onClick={() => toggleSection("details")}
                    className="bg-dropdown/50 hover:bg-dropdown flex w-full items-center justify-between border text-left transition-colors">
                    <span className="text-foreground text-sm font-semibold">
                      {t("detail.detail-coupon")}
                    </span>
                    {openSections.details ? (
                      <ChevronUp className="text-muted-foreground h-4 w-4" />
                    ) : (
                      <ChevronDown className="text-muted-foreground h-4 w-4" />
                    )}
                  </Button>

                  {openSections.details && (
                    <div className="space-y-4 p-5">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-muted-foreground text-xs">
                            {t("detail.discount-type")}
                          </Label>
                          <p className="mt-0.5 text-sm font-semibold capitalize">
                            {selectedCoupon.discount_type === "percentage"
                              ? t("form.percentage")
                              : t("form.fixedAmount")}
                          </p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground text-xs">
                            {t("detail.discount-value")}
                          </Label>
                          <p className="mt-0.5 text-sm font-semibold">
                            {formatDiscount(selectedCoupon)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-muted-foreground text-xs">
                            {t("detail.expiry")}
                          </Label>
                          <p className="mt-0.5 text-sm font-semibold">
                            {selectedCoupon.valid_until
                              ? formatDateTime(selectedCoupon.valid_until, locale)
                              : t("table.noExpiry")}
                          </p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground text-xs">
                            {t("detail.coupon-status")}
                          </Label>
                          <div className="mt-0.5">
                            <Badge
                              variant={
                                getExpiryStatus(selectedCoupon) === "active"
                                  ? "default"
                                  : "secondary"
                              }>
                              {getExpiryStatus(selectedCoupon) === "active"
                                ? t("active")
                                : t("expired")}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="border-border/40 space-y-1.5 border-t pt-2">
                        <div className="text-muted-foreground flex justify-between text-xs font-semibold">
                          <span>{t("detail.usage")}</span>
                          <span>
                            {selectedCoupon.redeemed_count} /{" "}
                            {selectedCoupon.max_redemptions || t("detail.unlimited")}
                          </span>
                        </div>
                        {selectedCoupon.max_redemptions && (
                          <Progress
                            value={Math.min(
                              100,
                              (selectedCoupon.redeemed_count / selectedCoupon.max_redemptions) * 100
                            )}
                            className="bg-muted h-2 w-full"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="overflow-hidden">
                  <Button
                    type="button"
                    onClick={() => toggleSection("redemptionsList")}
                    className="bg-dropdown/50 hover:bg-dropdown flex w-full items-center justify-between border text-left transition-colors">
                    <span className="text-foreground text-sm font-semibold">
                      {t("detail.coupon-users")}
                    </span>
                    {openSections.redemptionsList ? (
                      <ChevronUp className="text-muted-foreground h-4 w-4" />
                    ) : (
                      <ChevronDown className="text-muted-foreground h-4 w-4" />
                    )}
                  </Button>

                  {openSections.redemptionsList && (
                    <div className="space-y-3 p-4">
                      {isLoadingRedemptions ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" />
                        </div>
                      ) : redemptions.length === 0 ? (
                        <p className="text-muted-foreground py-4 text-center text-xs">
                          {t("detail.nousage")}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <DataGrid
                            table={redemptionsTable}
                            columns={redemptionColumns}
                            noResultsText={t("table.noData")}
                          >
                            <DataGridContent>
                              <DataGridTable />
                              <DataGridPagination
                                pageSizeOptions={[5, 10, 25]}
                                rowsPerPageLabel={t("table.rowsPerPage")}
                                selectedLabel={(selected, total) =>
                                  `${selected} / ${total} ${t("selected")}`
                                }
                              />
                            </DataGridContent>
                          </DataGrid>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <SheetFooter className="border-border bg-muted/20 flex flex-row items-center justify-end gap-3 border-t p-6 sm:justify-end">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isSaving}>
              {t("buttons.cancel")}
            </Button>
            {!selectedCoupon && (
              <Button onClick={handleSaveCoupon} disabled={isSaving}>
                {isSaving && <Loader2 className="me-1.5 h-4 w-4 animate-spin" />}{" "}
                {t("buttons.save")}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("alerts.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("alerts.deleteDesc", { code: deleteTarget?.code ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("buttons.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("buttons.confirmDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkConfirmOpen}
        onOpenChange={(open) => !open && setBulkConfirmOpen(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("alerts.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("alerts.deleteDesc", { code: `${selectedRows.length} kupon terpilih` })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>{t("buttons.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleBulkDelete(rawSelectedCoupons, () => table.resetRowSelection())}
              disabled={isBulkDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isBulkDeleting && <Loader2 className="me-1.5 h-4 w-4 animate-spin" />}
              {t("buttons.confirmDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
