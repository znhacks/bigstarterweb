"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ColumnDef } from "@tanstack/react-table";
import { formatDateTime } from "@/lib/i18n/format";
import { formatTransactionAmount } from "@/lib/i18n/currency";
import { printInvoiceDocument } from "@/lib/print-invoice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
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

export function ManageBillingView() {
  const t = useTranslations("billing");
  const tBilling = useTranslations("organization.organization-billing");

  const {
    locale,
    activeOrgId,
    transactions,
    isLoading,
    selectedInvoice,
    setSelectedInvoice,
    isInvoiceOpen,
    setIsInvoiceOpen
  } = useOrganizationBilling();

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
      accessorKey: "order_id",
      header: tBilling("history.table.txId") || "ID Transaksi",
      cell: ({ row }) => (
        <span
          className="font-mono text-xs whitespace-nowrap text-slate-500 cursor-pointer hover:text-foreground hover:underline transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(row.getValue("order_id"));
            toast.success("ID Transaksi berhasil disalin!");
          }}
        >
          {row.getValue("order_id")}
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
      cell: ({ row }) => (
        <Badge className="rounded-full border-emerald-500/20 bg-emerald-500/10 font-medium text-emerald-600 dark:text-emerald-500 hover:bg-emerald-500/20">
          {String(row.getValue("status")).toUpperCase()}
        </Badge>
      )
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Kelola Langganan</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tBilling("history.title") || "Riwayat Pembayaran"}</CardTitle>
          <CardDescription>
            {tBilling("history.desc") || ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex min-h-[400px] items-center justify-center">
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
              <DataGrid table={table} columns={columns} noResultsText={tBilling("history.table.empty") || "Belum ada riwayat"}>
                <DataGridToolbar>
                  <DataGridSearch columnId="order_id" placeholder={tBilling("history.table.txId") || "Cari ID Transaksi..."} />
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
