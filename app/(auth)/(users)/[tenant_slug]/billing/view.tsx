"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function ManageBillingView() {
  const t = useTranslations("billing"); // Or any other appropriate translation scope

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Kelola Langganan</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Atur dan kelola paket langganan serta riwayat pembayaran Anda.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Pembayaran</CardTitle>
          <CardDescription>
            Lihat semua transaksi dan faktur untuk organisasi Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            Fitur pengelolaan langganan sedang dalam pengembangan.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
