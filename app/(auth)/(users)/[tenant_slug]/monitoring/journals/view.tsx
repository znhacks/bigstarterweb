"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  AlertCircle,
  Link as LinkIcon,
  Loader2,
  Calendar,
  Clock,
  User,
  School,
  FileText,
  Download,
  ArrowUpRight,
  ChevronDown,
  FileSpreadsheet
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from "@/components/ui/dropdown-menu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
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
  canExport?: boolean;
  canManage?: boolean;
}

export function JournalLogsView({
  schoolCode,
  tenantName,
  connectedSchools = [],
  journals,
  stats,
  canExport = false,
  canManage = true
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

  const {
    table,
    columns,
    editingJournal,
    setEditingJournal,
    deletingJournal,
    setDeletingJournal,
    isSubmitting,
    errorMsg,
    handleUpdateJournal,
    handleDeleteJournal
  } = useJournalLogsLogic(tenantSlug, filteredJournals, canManage);

  // Form states untuk modal Edit Jurnal
  const [editDate, setEditDate] = React.useState("");
  const [editHour, setEditHour] = React.useState(1);
  const [editTopic, setEditTopic] = React.useState("");
  const [editStatus, setEditStatus] = React.useState<"terverifikasi" | "pending" | "draf" | "rejected">("terverifikasi");
  const [editSick, setEditSick] = React.useState(0);
  const [editPerm, setEditPerm] = React.useState(0);
  const [editAlpha, setEditAlpha] = React.useState(0);
  const [editNote, setEditNote] = React.useState("");
  const [editTeacherAttendance, setEditTeacherAttendance] = React.useState("hadir");

  React.useEffect(() => {
    if (editingJournal) {
      setEditDate(editingJournal.teaching_date || new Date().toISOString().split("T")[0]);
      setEditHour(editingJournal.teaching_hour || 1);
      setEditTopic(editingJournal.topic || "");
      setEditStatus(editingJournal.status || "terverifikasi");
      setEditSick(editingJournal.sick_count || 0);
      setEditPerm(editingJournal.permission_count || 0);
      setEditAlpha(editingJournal.alpha_count || 0);
      setEditNote(editingJournal.note || "");
      setEditTeacherAttendance(editingJournal.teacher_attendance_status || "hadir");
    }
  }, [editingJournal]);

  const [isExportUpgradeModalOpen, setIsExportUpgradeModalOpen] = React.useState(false);

  // Bersihkan UUID kotor dari nama sekolah (contoh: "SMKN 11 Malang (e547da27-eb55-4cd1-ab7d-36d04c5685da)" -> "SMKN 11 Malang")
  const cleanSchoolName = (schoolStr: string) => {
    if (!schoolStr) return "-";
    return schoolStr
      .replace(/\s*\([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\)/g, "")
      .replace(/\s*\{[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\}/g, "")
      .trim() || "-";
  };

  const formatStatusText = (st: string) => {
    const s = (st || "").toLowerCase();
    if (s === "terverifikasi" || s === "verified") return "Terverifikasi";
    if (s === "pending") return "Menunggu Verifikasi";
    if (s === "draf" || s === "draft") return "Draf";
    if (s === "rejected" || s === "ditolak") return "Ditolak";
    return st || "-";
  };

  const formatTeacherAttendanceText = (st: string) => {
    const s = (st || "").toUpperCase();
    if (s === "HADIR") return "Hadir";
    if (s === "IZIN") return "Izin";
    if (s === "SAKIT") return "Sakit";
    if (s === "TIDAK_HADIR" || s === "ALPA") return "Tidak Hadir";
    return st ? st.charAt(0).toUpperCase() + st.slice(1).toLowerCase() : "Hadir";
  };

  const formatDateText = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return dateStr;
    }
  };

  const sanitizeText = (val: any) => {
    if (val === null || val === undefined) return "-";
    return String(val)
      .replace(/[\r\n]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "-";
  };

  // Ekspor ke format Microsoft Excel (.xls) berpenampilan tabel profesional, warna header, dan auto-lebar kolom
  const exportToExcel = () => {
    if (!canExport) {
      setIsExportUpgradeModalOpen(true);
      return;
    }

    if (filteredJournals.length === 0) {
      alert("Tidak ada data jurnal untuk diekspor.");
      return;
    }

    const dateStr = new Date().toISOString().split("T")[0];
    const fileName = `rekap-jurnal-${tenantSlug}-${dateStr}.xls`;

    const rowsHtml = filteredJournals.map((j, idx) => {
      const sick = Number(j.sick_count) || 0;
      const perm = Number(j.permission_count) || 0;
      const alpha = Number(j.alpha_count) || 0;
      const totalAbsent = sick + perm + alpha;
      const statusText = formatStatusText(j.status);

      let badgeStyle = "background-color: #F1F5F9; color: #475569;";
      if (statusText === "Terverifikasi") {
        badgeStyle = "background-color: #DCFCE7; color: #166534; font-weight: bold;";
      } else if (statusText === "Menunggu Verifikasi") {
        badgeStyle = "background-color: #FEF3C7; color: #92400E; font-weight: bold;";
      } else if (statusText === "Ditolak") {
        badgeStyle = "background-color: #FEE2E2; color: #991B1B; font-weight: bold;";
      }

      const noteText = sanitizeText(j.note);
      const schoolText = cleanSchoolName(j.school_code);

      return `
        <tr>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; mso-number-format: '0';">${idx + 1}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; mso-number-format: '\\@';">${formatDateText(j.teaching_date)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center;">Jam Ke-${j.teaching_hour || 1}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${sanitizeText(j.teacher_name)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center;">${sanitizeText(j.class_name)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${sanitizeText(j.subject)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${sanitizeText(j.topic)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center;">${formatTeacherAttendanceText(j.teacher_attendance_status)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; mso-number-format: '0';">${sick}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; mso-number-format: '0';">${perm}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; mso-number-format: '0';">${alpha}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; font-weight: bold; mso-number-format: '0';">${totalAbsent}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${noteText}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; ${badgeStyle}">${statusText}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${schoolText}</td>
        </tr>
      `;
    }).join("");

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Rekap Jurnal</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <style>
          body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #1E293B; }
          table { border-collapse: collapse; width: 100%; }
          th { background-color: #1E3A8A; color: #FFFFFF; font-weight: bold; border: 1px solid #64748B; padding: 10px 8px; text-align: center; vertical-align: middle; }
          td { border: 1px solid #CBD5E1; padding: 7px 8px; vertical-align: middle; }
        </style>
      </head>
      <body>
        <div style="margin-bottom: 16px;">
          <h2 style="margin: 0; color: #1E3A8A;">REKAPITULASI JURNAL PEMBELAJARAN GURU</h2>
          <p style="margin: 4px 0 0 0; color: #64748B; font-size: 10pt;">
            Sekolah: <strong>${tenantName || "-"}</strong> &nbsp;|&nbsp; Tanggal Unduh: <strong>${dateStr}</strong> &nbsp;|&nbsp; Total Entri: <strong>${filteredJournals.length} Jurnal</strong>
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 45px;">No</th>
              <th style="width: 110px;">Tanggal</th>
              <th style="width: 90px;">Jam Ke</th>
              <th style="width: 170px;">Guru Pengajar</th>
              <th style="width: 110px;">Kelas</th>
              <th style="width: 160px;">Mata Pelajaran</th>
              <th style="width: 240px;">Materi / Topik</th>
              <th style="width: 110px;">Kehadiran Guru</th>
              <th style="width: 70px;">Siswa Sakit</th>
              <th style="width: 70px;">Siswa Izin</th>
              <th style="width: 70px;">Siswa Alpa</th>
              <th style="width: 85px;">Total Absen</th>
              <th style="width: 220px;">Catatan</th>
              <th style="width: 130px;">Status Verifikasi</th>
              <th style="width: 180px;">Nama Sekolah</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF" + excelHtml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Ekspor ke format CSV (.csv) bersih dan tidak berantakan
  const exportToCsv = () => {
    if (!canExport) {
      setIsExportUpgradeModalOpen(true);
      return;
    }

    if (filteredJournals.length === 0) {
      alert("Tidak ada data jurnal untuk diekspor.");
      return;
    }

    const headers = [
      "No",
      "Tanggal",
      "Jam Ke",
      "Guru Pengajar",
      "Kelas",
      "Mata Pelajaran",
      "Materi / Topik",
      "Status Kehadiran Guru",
      "Siswa Sakit",
      "Siswa Izin",
      "Siswa Alpa",
      "Total Absen",
      "Catatan",
      "Status Verifikasi",
      "Nama Sekolah"
    ];

    const escapeCsv = (val: any) => {
      const clean = sanitizeText(val);
      return `"${clean.replace(/"/g, '""')}"`;
    };

    const delimiter = ";";
    const headerRow = headers.map((h) => `"${h}"`).join(delimiter);

    const rows = filteredJournals.map((j, idx) => {
      const sick = Number(j.sick_count) || 0;
      const perm = Number(j.permission_count) || 0;
      const alpha = Number(j.alpha_count) || 0;
      const totalAbsent = sick + perm + alpha;

      // Agar tanggal tidak menjadi '########' saat dibuka di Excel, diformat sebagai formula teks
      const dateCell = `="${formatDateText(j.teaching_date)}"`;

      return [
        `"${idx + 1}"`,
        dateCell,
        escapeCsv(`Jam Ke-${j.teaching_hour || 1}`),
        escapeCsv(j.teacher_name),
        escapeCsv(j.class_name),
        escapeCsv(j.subject),
        escapeCsv(j.topic),
        escapeCsv(formatTeacherAttendanceText(j.teacher_attendance_status)),
        `"${sick}"`,
        `"${perm}"`,
        `"${alpha}"`,
        `"${totalAbsent}"`,
        escapeCsv(j.note),
        escapeCsv(formatStatusText(j.status)),
        escapeCsv(cleanSchoolName(j.school_code))
      ].join(delimiter);
    });

    const csvContent = "\uFEFFsep=;\r\n" + [headerRow, ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0];
    link.href = url;
    link.setAttribute("download", `rekap-jurnal-${tenantSlug}-${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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

  const onSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleUpdateJournal({
      date: editDate,
      teachingHour: Number(editHour),
      material: editTopic,
      status: editStatus,
      sickCount: Number(editSick),
      permissionCount: Number(editPerm),
      alphaCount: Number(editAlpha),
      note: editNote,
      teacherAttendanceStatus: editTeacherAttendance
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jurnal</h1>
          <p className="text-muted-foreground text-xs mt-1">
            Pemantauan entri jurnal mengajar harian, materi pembelajaran, dan rekapitulasi kehadiran siswa di {tenantName || ""}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 font-medium border-border/80 hover:bg-accent"
              >
                <Download className="h-4 w-4 text-primary" />
                <span>Ekspor Data</span>
                {!canExport && (
                  <Badge variant="secondary" className="ms-1 py-0 px-1 text-[10px] font-semibold bg-primary/10 text-primary">
                    PRO
                  </Badge>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem
                onClick={exportToExcel}
                className="cursor-pointer gap-2.5 py-2.5"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                <div className="flex flex-col">
                  <span className="font-medium text-xs">Microsoft Excel (.xls)</span>
                  <span className="text-[10px] text-muted-foreground">Tampilan tabel rapi, berwarna & auto-lebar</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={exportToCsv}
                className="cursor-pointer gap-2.5 py-2.5"
              >
                <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                <div className="flex flex-col">
                  <span className="font-medium text-xs">File CSV (.csv)</span>
                  <span className="text-[10px] text-muted-foreground">Format data standar delimiter titik koma</span>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <SchoolMultiFilter
            schools={connectedSchools}
            selectedIds={selectedSchoolIds}
            onChange={setSelectedSchoolIds}
          />
        </div>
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
        <DataGridPagination />
      </DataGrid>

      {/* MODAL EDIT JURNAL */}
      <Dialog open={!!editingJournal} onOpenChange={(open) => !open && setEditingJournal(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <form onSubmit={onSubmitEdit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                <FileText className="h-5 w-5 text-primary" /> {canManage ? "Edit Jurnal Mengajar" : "Rincian Jurnal Mengajar"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {canManage
                  ? "Perbarui rincian topik materi, jam mengajar, status verifikasi, dan rekapitulasi kehadiran siswa."
                  : "Rincian informasi jurnal pembelajaran guru dan absensi siswa."}
              </DialogDescription>
            </DialogHeader>

            {errorMsg && (
              <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-md my-2">
                {errorMsg}
              </div>
            )}

            {editingJournal && (
              <div className="my-3 p-3 bg-muted/40 rounded-lg border border-border/60 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <User className="h-3.5 w-3.5 text-muted-foreground" /> {editingJournal.teacher_name}
                  </span>
                  <Badge variant="outline" className="font-semibold text-[11px]">
                    {editingJournal.class_name} • {editingJournal.subject}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <School className="h-3 w-3 shrink-0" />
                  <span className="truncate">{editingJournal.school_code}</span>
                </div>
              </div>
            )}

            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="journal-date" className="text-xs flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" /> Tanggal Mengajar
                  </Label>
                  <Input
                    id="journal-date"
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="journal-hour" className="text-xs flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Jam Mengajar Ke-
                  </Label>
                  <Select
                    value={editHour.toString()}
                    onValueChange={(val) => setEditHour(parseInt(val, 10))}>
                    <SelectTrigger id="journal-hour" className="h-9 text-xs">
                      <SelectValue placeholder="Pilih jam" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((hour) => (
                        <SelectItem key={hour} value={hour.toString()} className="text-xs">
                          Jam Ke-{hour} (s/d Jam Ke-{hour + 1})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="journal-topic" className="text-xs">
                  Topik / Materi Pembelajaran *
                </Label>
                <Input
                  id="journal-topic"
                  required
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  placeholder="Contoh: Pembahasan Soal UTS Bab 2"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="journal-status" className="text-xs">
                    Status Jurnal
                  </Label>
                  <Select
                    value={editStatus}
                    onValueChange={(val) => setEditStatus(val as any)}>
                    <SelectTrigger id="journal-status" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="terverifikasi" className="text-xs text-emerald-600">
                        Terverifikasi (Verified)
                      </SelectItem>
                      <SelectItem value="pending" className="text-xs text-amber-600">
                        Pending (Menunggu)
                      </SelectItem>
                      <SelectItem value="draf" className="text-xs text-muted-foreground">
                        Draf
                      </SelectItem>
                      <SelectItem value="rejected" className="text-xs text-rose-600">
                        Ditolak (Rejected)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="journal-teacher-att" className="text-xs">
                    Kehadiran Guru
                  </Label>
                  <Select
                    value={editTeacherAttendance}
                    onValueChange={setEditTeacherAttendance}>
                    <SelectTrigger id="journal-teacher-att" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hadir" className="text-xs">Hadir</SelectItem>
                      <SelectItem value="izin" className="text-xs">Izin</SelectItem>
                      <SelectItem value="sakit" className="text-xs">Sakit</SelectItem>
                      <SelectItem value="tugas_luar" className="text-xs">Tugas Luar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Rekapitulasi Absensi Siswa */}
              <div className="space-y-1.5 pt-1">
                <Label className="text-xs font-semibold text-foreground">
                  Rekapitulasi Kehadiran Siswa
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Sakit</span>
                    <Input
                      type="number"
                      min={0}
                      value={editSick}
                      onChange={(e) => setEditSick(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Izin</span>
                    <Input
                      type="number"
                      min={0}
                      value={editPerm}
                      onChange={(e) => setEditPerm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Alfa</span>
                    <Input
                      type="number"
                      min={0}
                      value={editAlpha}
                      onChange={(e) => setEditAlpha(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="journal-note" className="text-xs">
                  Catatan / Keterangan Absensi Siswa
                </Label>
                <Textarea
                  id="journal-note"
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Keterangan siswa izin / nama siswa yang berhalangan..."
                  className="text-xs resize-none"
                />
              </div>
            </div>

            <DialogFooter className="mt-4 pt-2 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingJournal(null)}>
                {canManage ? "Batal" : "Tutup"}
              </Button>
              {canManage && (
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />} Simpan Perubahan
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG HAPUS JURNAL */}
      <Dialog open={!!deletingJournal} onOpenChange={(open) => !open && setDeletingJournal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Jurnal Mengajar</DialogTitle>
            <DialogDescription className="text-xs">
              Apakah Anda yakin ingin menghapus data jurnal untuk materi <strong className="text-foreground">{deletingJournal?.topic}</strong>? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {errorMsg && (
            <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-md my-2">
              {errorMsg}
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" size="sm" onClick={() => setDeletingJournal(null)}>
              Batal
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteJournal} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />} Hapus Jurnal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL UPGRADE EKSPOR DATA (UNTUK PAKET GRATIS) */}
      <Dialog open={isExportUpgradeModalOpen} onOpenChange={setIsExportUpgradeModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-lg font-bold">
              Tingkatkan ke Pro untuk Ekspor Data
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-muted-foreground mt-1">
              Fitur unduh rekapitulasi data jurnal mengajar ke format <strong>CSV</strong> tersedia mulai dari paket <strong>Pro</strong> dan <strong>Ultra</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="p-3 my-2 rounded-lg bg-muted/50 border text-xs space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Ekspor entri jurnal lengkap: materi, jam mengajar, dan absensi</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Buka langsung di Microsoft Excel, Google Sheets, atau Calc</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Kapasitas hingga 50 guru dan kontrol 2 sekolah</span>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => setIsExportUpgradeModalOpen(false)}
            >
              Nanti Saja
            </Button>
            <Button asChild size="sm" className="w-full sm:w-auto">
              <Link href={`/${tenantSlug}/pricing`}>
                <ArrowUpRight className="me-1.5 h-3.5 w-3.5" />
                Lihat Paket Langganan
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
