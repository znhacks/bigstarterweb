// app/(auth)/(users)/[tenant_slug]/organization/billing/history/view.tsx
"use client";

import * as React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { AlertCircle, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

import { formatDateTime } from "@/lib/i18n/format";
import { formatTransactionAmount } from "@/lib/i18n/currency";
import { getLocalizedValue } from "@/lib/i18n/localize";
import { printInvoiceDocument } from "@/lib/print-invoice";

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

import { useBillingHistory, Transaction } from "./logic";

export function BillingHistory() {
  const {
    locale,
    t,
    tBilling,
    activeOrgId,
    transactions,
    isLoading,
    loadError,
    selectedInvoice,
    setSelectedInvoice,
    isInvoiceOpen,
    setIsInvoiceOpen
  } = useBillingHistory();

  // Konfigurasi kolom tabel riwayat transaksi
  const columns: ColumnDef<Transaction, unknown>[] = [
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title={t("history.table.date")} />
      ),
      cell: ({ row }) => (
        <span className="font-medium whitespace-nowrap">
          {formatDateTime(row.getValue("created_at"), locale, { dateStyle: "long" })}
        </span>
      )
    },
    {
      accessorKey: "plan_name",
      header: t("history.table.planName"),
      cell: ({ row }) => (
        <Badge variant="outline" className="border-slate-200 font-semibold capitalize">
          {getLocalizedValue(row.getValue("plan_name"), locale) || row.getValue("plan_name")}
        </Badge>
      )
    },
    {
      accessorKey: "amount",
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title={t("history.table.amount")} />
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
      header: t("history.table.status"),
      cell: ({ row }) => {
        const rawStatus = String(row.getValue("status")).toLowerCase();
        const isPaid = ["paid", "completed", "success", "settlement"].includes(rawStatus);
        const isPending = rawStatus === "pending";
        return (
          <Badge
            className={`rounded-full font-medium ${
              isPaid
                ? "border-emerald-500/20 bg-emerald-50 text-emerald-600 hover:bg-emerald-100/50"
                : isPending
                  ? "border-amber-500/30 bg-amber-50 text-amber-600 hover:bg-amber-100/50"
                  : "border-red-500/20 bg-red-50 text-red-600 hover:bg-red-100/50"
            }`}>
            {isPaid ? "LUNAS" : isPending ? "BELUM DIBAYAR" : rawStatus.toUpperCase()}
          </Badge>
        );
      }
    },
    {
      id: "actions",
      header: () => <span className="block text-end">{t("history.table.action")}</span>,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="text-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedInvoice(row.original);
              setIsInvoiceOpen(true);
            }}
            className="h-8 border-slate-200 text-xs font-semibold hover:bg-slate-50">
            {t("history.table.viewInvoice")}
          </Button>
        </div>
      )
    }
  ];

  const table = useDataGrid({ columns, data: transactions });

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!activeOrgId) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <Alert variant="destructive" className="rounded-2xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("alert.title")}</AlertTitle>
          <AlertDescription>{t("alert.desc")}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4">
      {loadError && (
        <Alert variant="destructive" className="rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("alert.title")}</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      {/* Toolbar dan tabel riwayat transaksi */}
      <DataGrid table={table} columns={columns} noResultsText={t("history.table.empty")}>
        <DataGridToolbar>
          <DataGridSearch columnId="plan_name" placeholder={t("history.table.search") || "Cari nama paket..."} />
        </DataGridToolbar>
        <DataGridContent>
          <DataGridTable />
          <DataGridPagination />
        </DataGridContent>
      </DataGrid>

      {/* DIALOG MODAL DETAIL INVOICE */}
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
                            Paket {getLocalizedValue(selectedInvoice.plan_name, locale) || selectedInvoice.plan_name}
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

              <DialogFooter className="gap-2 border-t border-border pt-4 sm:gap-2 print:hidden">
                <Button
                  variant="outline"
                  onClick={() => setIsInvoiceOpen(false)}
                  className="rounded-xl">
                  Tutup
                </Button>
                <Button
                  onClick={() => {
                    const rawPlan = getLocalizedValue(selectedInvoice.plan_name, locale) || selectedInvoice.plan_name;
                    printInvoiceDocument({
                      invoice: selectedInvoice,
                      locale,
                      planDisplayName: `Paket ${rawPlan.charAt(0).toUpperCase() + rawPlan.slice(1)}`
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
