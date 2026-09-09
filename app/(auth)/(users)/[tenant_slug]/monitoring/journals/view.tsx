"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, GraduationCap, AlertCircle, Link as LinkIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataGrid, DataGridTable, DataGridPagination } from "@/components/data-table";
import { type JournalLogItem } from "./actions";
import { useJournalLogsLogic } from "./logic";

import { SchoolMultiFilter, type SchoolFilterOption } from "@/components/monitoring/school-multi-filter";

import { useParams } from "next/navigation";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";

interface ViewProps {
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools?: SchoolFilterOption[];
  journals: JournalLogItem[];
  stats: {
    totalJournals: number;
    verifiedJournals: number;
    totalClasses: number;
  };
}

export function JournalLogsView({
  schoolCode,
  tenantName,
  connectedSchools = [],
  journals,
  stats
}: ViewProps) {
  const params = useParams();
  const tenantSlug = (params?.tenant_slug as string) || "";
  const [selectedSchoolIds, setSelectedSchoolIds] = React.useState<string[]>([]);

  const filteredJournals = React.useMemo(() => {
    if (selectedSchoolIds.length === 0) return journals;
    return journals.filter((j) =>
      selectedSchoolIds.some(
        (id) =>
          j.school_code.toLowerCase().includes(id.toLowerCase()) ||
          connectedSchools.some(
            (s) =>
              s.id === id &&
              (j.school_code.toLowerCase().includes(s.name.toLowerCase()) ||
                j.school_code.toLowerCase().includes(s.code.toLowerCase()))
          )
      )
    );
  }, [journals, selectedSchoolIds, connectedSchools]);

  const { table, columns, editingJournal, setEditingJournal, deletingJournal, setDeletingJournal } = useJournalLogsLogic(filteredJournals);

  if (!schoolCode) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed rounded-xl bg-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">Kode Sekolah Belum Dihubungkan</h2>
        <p className="text-muted-foreground text-sm max-w-md mt-2 mb-6">
          Hubungkan Kode Sekolah dari basis data Jurnal Mengajar pada Pengaturan Organisasi untuk mengaktifkan pemantauan entri jurnal dan laporan mengajar.
        </p>
        <Button asChild>
          <Link href={`/${tenantSlug}/organization/general`}>
            <LinkIcon className="me-2 h-4 w-4" /> Hubungkan Kode Sekolah Sekarang
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jurnal</h1>
          <p className="text-muted-foreground text-xs mt-1">
            Pemantauan entri jurnal mengajar harian, materi pembelajaran, dan rekapitulasi kehadiran siswa di {tenantName || ""}.
          </p>
        </div>
        <SchoolMultiFilter
          schools={connectedSchools}
          selectedIds={selectedSchoolIds}
          onChange={setSelectedSchoolIds}
        />
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 flex flex-col items-center justify-center text-center gap-2">
          <div className="p-3 bg-primary/10 rounded-xl text-primary">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Entri Jurnal</p>
            <p className="text-2xl font-bold">{stats.totalJournals}</p>
          </div>
        </Card>

        <Card className="p-4 flex flex-col items-center justify-center text-center gap-2">
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Jurnal Terverifikasi</p>
            <p className="text-2xl font-bold">{stats.verifiedJournals}</p>
          </div>
        </Card>

        <Card className="p-4 flex flex-col items-center justify-center text-center gap-2">
          <div className="p-3 bg-blue-500/10 rounded-xl text-blue-600">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Kelas Dipantau</p>
            <p className="text-2xl font-bold">{stats.totalClasses}</p>
          </div>
        </Card>
      </div>

      <DataGrid table={table} columns={columns}>
        <DataGridTable
          noResultsText="Belum ada entri jurnal mengajar yang tersimpan untuk Kode Sekolah ini."
          onRowClick={(row) => setEditingJournal(row.original)}
        />
        <DataGridPagination table={table} />
      </DataGrid>

      {/* DIALOG EDIT (DUMMY) */}
      <Dialog open={!!editingJournal} onOpenChange={(open) => !open && setEditingJournal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Jurnal Mengajar</DialogTitle>
            <DialogDescription>
              Fitur edit jurnal sedang dalam pengembangan. Saat ini Anda sedang melihat data untuk topik <strong className="text-foreground">{editingJournal?.topic}</strong>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setEditingJournal(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG HAPUS (DUMMY) */}
      <Dialog open={!!deletingJournal} onOpenChange={(open) => !open && setDeletingJournal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Jurnal</DialogTitle>
            <DialogDescription>
              Fitur hapus jurnal sedang dalam pengembangan. Apakah Anda yakin ingin menghapus data jurnal ini?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setDeletingJournal(null)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={() => setDeletingJournal(null)}>
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
