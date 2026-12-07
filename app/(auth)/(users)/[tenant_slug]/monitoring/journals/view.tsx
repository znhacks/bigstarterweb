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
  FileSpreadsheet,
  Search,
  X,
  Check,
  Eye,
  MoreHorizontal,
  Pencil,
  Trash2,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from "@/components/ui/sheet";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { type JournalLogItem } from "./actions";
import { useJournalLogsLogic } from "./logic";
import { SchoolMultiFilter, type SchoolFilterOption } from "@/components/monitoring/school-multi-filter";
import { useParams } from "next/navigation";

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

type StatusFilter = "all" | "pending" | "terverifikasi";
type DateRangeFilter = "7d" | "30d" | "90d" | "all";
type SortField = "time" | "status";
type SortDir = "asc" | "desc";

function cleanSchoolName(schoolStr: string): string {
  if (!schoolStr) return "-";
  return (
    schoolStr
      .replace(/\s*\([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\)/g, "")
      .replace(/\s*\{[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\}/g, "")
      .trim() || "-"
  );
}

function parseTopicTag(topic: string): { tag: string | null; text: string } {
  const match = topic.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!match) return { tag: null, text: topic };
  const rawTag = match[1].trim();
  const formattedTag = rawTag.charAt(0).toUpperCase() + rawTag.slice(1).toLowerCase();
  return { tag: formattedTag, text: match[2].trim() || topic };
}

function formatShortDateTime(dateStr: string, createdAt: string, teachingHour: number): string {
  let dateLabel = dateStr || "-";
  const parsedDate = new Date(dateStr || createdAt);
  if (!Number.isNaN(parsedDate.getTime())) {
    dateLabel = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short"
    }).format(parsedDate);
  }

  let timePart = "";
  const createdDate = new Date(createdAt);
  if (!Number.isNaN(createdDate.getTime())) {
    const hh = String(createdDate.getHours()).padStart(2, "0");
    const mm = String(createdDate.getMinutes()).padStart(2, "0");
    timePart = `, ${hh}.${mm}`;
  }

  const startH = teachingHour || 1;
  return `${dateLabel}${timePart} · Jam ${startH}-${startH + 1}`;
}

function formatStatusLabel(status: JournalLogItem["status"]): string {
  if (status === "terverifikasi") return "Terverifikasi";
  if (status === "pending") return "Menunggu";
  if (status === "rejected") return "Ditolak";
  return "Draf";
}

function StatusBadge({ status }: { status: JournalLogItem["status"] }) {
  if (status === "terverifikasi") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Terverifikasi
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Menunggu
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-medium text-destructive"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
        Ditolak
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1.5 border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70" />
      Draf
    </Badge>
  );
}

function AttendanceSummaryCell({
  sick,
  perm,
  alpha
}: {
  sick: number;
  perm: number;
  alpha: number;
}) {
  if (sick === 0 && perm === 0 && alpha === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <Check className="h-3.5 w-3.5 shrink-0" />
        Hadir penuh
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {sick > 0 && (
        <Badge
          variant="outline"
          className="border-amber-500/30 bg-amber-500/10 px-2 py-0 text-[11px] font-medium text-amber-700 dark:text-amber-400"
        >
          S {sick}
        </Badge>
      )}
      {perm > 0 && (
        <Badge
          variant="outline"
          className="border-blue-500/30 bg-blue-500/10 px-2 py-0 text-[11px] font-medium text-blue-700 dark:text-blue-400"
        >
          Izin {perm}
        </Badge>
      )}
      {alpha > 0 && (
        <Badge
          variant="outline"
          className="border-destructive/30 bg-destructive/10 px-2 py-0 text-[11px] font-medium text-destructive"
        >
          A {alpha}
        </Badge>
      )}
    </div>
  );
}

export function JournalLogsView({
  schoolCode,
  tenantName,
  connectedSchools = [],
  journals: initialJournals,
  canExport = false,
  canManage = true
}: ViewProps) {
  const params = useParams();
  const tenantSlug = (params?.tenant_slug as string) || "";

  const [selectedSchoolIds, setSelectedSchoolIds] = React.useState<string[]>([]);
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [classFilter, setClassFilter] = React.useState<string>("all");
  const [dateRange, setDateRange] = React.useState<DateRangeFilter>("30d");
  const [sortField, setSortField] = React.useState<SortField>("time");
  const [sortDir, setSortDir] = React.useState<SortDir>("desc");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [showBulkConfirm, setShowBulkConfirm] = React.useState(false);
  const [detailJournal, setDetailJournal] = React.useState<JournalLogItem | null>(null);
  const [isExportUpgradeModalOpen, setIsExportUpgradeModalOpen] = React.useState(false);

  // Filter berdasarkan sekolah yang dipilih terlebih dahulu
  const schoolScopedInitial = React.useMemo(() => {
    if (selectedSchoolIds.length === 0) return initialJournals;
    return initialJournals.filter((j) =>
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
  }, [initialJournals, selectedSchoolIds, connectedSchools]);

  const {
    journals,
    editingJournal,
    setEditingJournal,
    deletingJournal,
    setDeletingJournal,
    isSubmitting,
    verifyingIds,
    isBulkVerifying,
    errorMsg,
    handleUpdateJournal,
    handleQuickStatusChange,
    handleBulkVerify,
    handleDeleteJournal
  } = useJournalLogsLogic(tenantSlug, schoolScopedInitial, canManage);

  // Debounce pencarian 300ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset halaman ketika filter berubah
  React.useEffect(() => {
    setPage(1);
  }, [statusFilter, classFilter, dateRange, selectedSchoolIds, pageSize]);

  // Sinkronkan detailJournal bila status berubah di state journals
  React.useEffect(() => {
    if (!detailJournal) return;
    const updated = journals.find((j) => j.id === detailJournal.id);
    if (updated) {
      setDetailJournal(updated);
    } else {
      setDetailJournal(null);
    }
  }, [journals, detailJournal]);

  // Statistik dari data sekolah terpilih
  const computedStats = React.useMemo(() => {
    const total = journals.length;
    const verified = journals.filter((j) => j.status === "terverifikasi").length;
    const pending = journals.filter((j) => j.status === "pending").length;
    const classesCount = new Set(journals.map((j) => j.class_name).filter(Boolean)).size;
    const verifiedPct = total > 0 ? Math.round((verified / total) * 100) : 0;
    return { total, verified, pending, classesCount, verifiedPct };
  }, [journals]);

  const uniqueClasses = React.useMemo(() => {
    const set = new Set(journals.map((j) => j.class_name).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [journals]);

  // Filter tanggal, kelas, dan pencarian (sebelum status filter agar jumlah chip akurat)
  const preStatusFiltered = React.useMemo(() => {
    const now = Date.now();
    const daysMap: Record<Exclude<DateRangeFilter, "all">, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90
    };
    const cutoff =
      dateRange === "all" ? null : now - daysMap[dateRange] * 24 * 60 * 60 * 1000;
    const q = debouncedSearch.trim().toLowerCase();

    return journals.filter((j) => {
      if (cutoff !== null) {
        const d = new Date(j.teaching_date || j.created_at).getTime();
        if (!Number.isNaN(d) && d < cutoff) return false;
      }
      if (classFilter !== "all" && j.class_name !== classFilter) {
        return false;
      }
      if (q) {
        const hay = `${j.teacher_name} ${j.class_name} ${j.topic} ${j.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [journals, dateRange, classFilter, debouncedSearch]);

  const statusCounts = React.useMemo(() => {
    const all = preStatusFiltered.length;
    const pending = preStatusFiltered.filter((j) => j.status === "pending").length;
    const terverifikasi = preStatusFiltered.filter((j) => j.status === "terverifikasi").length;
    return { all, pending, terverifikasi };
  }, [preStatusFiltered]);

  // Filter status + sorting
  const displayedJournals = React.useMemo(() => {
    const byStatus =
      statusFilter === "all"
        ? preStatusFiltered
        : preStatusFiltered.filter((j) => j.status === statusFilter);

    const sorted = [...byStatus].sort((a, b) => {
      if (sortField === "time") {
        const ta = new Date(a.teaching_date || a.created_at).getTime();
        const tb = new Date(b.teaching_date || b.created_at).getTime();
        if (ta !== tb) return sortDir === "asc" ? ta - tb : tb - ta;
        return sortDir === "asc"
          ? (a.teaching_hour || 0) - (b.teaching_hour || 0)
          : (b.teaching_hour || 0) - (a.teaching_hour || 0);
      }
      const sa = formatStatusLabel(a.status);
      const sb = formatStatusLabel(b.status);
      return sortDir === "asc" ? sa.localeCompare(sb, "id") : sb.localeCompare(sa, "id");
    });

    return sorted;
  }, [preStatusFiltered, statusFilter, sortField, sortDir]);

  const totalItems = displayedJournals.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalItems);
  const paginatedJournals = displayedJournals.slice(startIdx, endIdx);

  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) ||
    statusFilter !== "all" ||
    classFilter !== "all" ||
    dateRange !== "30d";

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setClassFilter("all");
    setDateRange("30d");
    setPage(1);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "time" ? "desc" : "asc");
    }
  };

  const allPageSelected =
    paginatedJournals.length > 0 && paginatedJournals.every((j) => selectedIds.has(j.id));

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        paginatedJournals.forEach((j) => next.delete(j.id));
      } else {
        paginatedJournals.forEach((j) => next.add(j.id));
      }
      return next;
    });
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedPendingJournals = React.useMemo(
    () => journals.filter((j) => selectedIds.has(j.id) && j.status === "pending"),
    [journals, selectedIds]
  );

  const onVerifySingle = async (journal: JournalLogItem) => {
    const res = await handleQuickStatusChange(journal, "terverifikasi");
    if (res.success) {
      toast.success("Jurnal diverifikasi");
    } else {
      toast.error(res.error || "Gagal memverifikasi jurnal");
    }
  };

  const onRevertVerify = async (journal: JournalLogItem) => {
    const res = await handleQuickStatusChange(journal, "pending");
    if (res.success) {
      toast.success("Verifikasi jurnal dibatalkan");
    } else {
      toast.error(res.error || "Gagal membatalkan verifikasi");
    }
  };

  const onConfirmBulkVerify = async () => {
    const targets = selectedPendingJournals;
    if (targets.length === 0) {
      setShowBulkConfirm(false);
      setSelectedIds(new Set());
      return;
    }
    const { verifiedCount, failedCount } = await handleBulkVerify(targets);
    setShowBulkConfirm(false);
    setSelectedIds(new Set());
    if (verifiedCount > 0) {
      toast.success("Jurnal diverifikasi", {
        description: `${verifiedCount} jurnal berhasil diverifikasi.`
      });
    }
    if (failedCount > 0) {
      toast.error(`${failedCount} jurnal gagal diverifikasi.`);
    }
  };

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
    if (s === "TUGAS_LUAR") return "Tugas Luar";
    if (s === "TIDAK_HADIR" || s === "ALPA") return "Tidak Hadir";
    return st ? st.charAt(0).toUpperCase() + st.slice(1).toLowerCase() : "Hadir";
  };

  const formatDateText = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return dateStr;
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return dateStr;
    }
  };

  const sanitizeText = (val: unknown) => {
    if (val === null || val === undefined) return "-";
    return (
      String(val)
        .replace(/[\r\n]+/g, " ")
        .replace(/\s+/g, " ")
        .trim() || "-"
    );
  };

  // Ekspor ke format Microsoft Excel (.xls)
  const exportToExcel = () => {
    if (!canExport) {
      setIsExportUpgradeModalOpen(true);
      return;
    }

    if (journals.length === 0) {
      toast.error("Tidak ada data jurnal untuk diekspor.");
      return;
    }

    const dateStr = new Date().toISOString().split("T")[0];
    const fileName = `rekap-jurnal-${tenantSlug}-${dateStr}.xls`;

    const rowsHtml = journals
      .map((j, idx) => {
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
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${sanitizeText(j.note)}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px; text-align: center; ${badgeStyle}">${statusText}</td>
          <td style="border: 1px solid #CBD5E1; padding: 7px;">${cleanSchoolName(j.school_code)}</td>
        </tr>
      `;
      })
      .join("");

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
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
            Sekolah: <strong>${tenantName || "-"}</strong> &nbsp;|&nbsp; Tanggal Unduh: <strong>${dateStr}</strong> &nbsp;|&nbsp; Total Entri: <strong>${journals.length} Jurnal</strong>
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th>No</th><th>Tanggal</th><th>Jam Ke</th><th>Guru Pengajar</th><th>Kelas</th><th>Mata Pelajaran</th>
              <th>Materi / Topik</th><th>Kehadiran Guru</th><th>Siswa Sakit</th><th>Siswa Izin</th><th>Siswa Alpa</th>
              <th>Total Absen</th><th>Catatan</th><th>Status Verifikasi</th><th>Nama Sekolah</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF" + excelHtml], {
      type: "application/vnd.ms-excel;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportToCsv = () => {
    if (!canExport) {
      setIsExportUpgradeModalOpen(true);
      return;
    }

    if (journals.length === 0) {
      toast.error("Tidak ada data jurnal untuk diekspor.");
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

    const escapeCsv = (val: unknown) => {
      const clean = sanitizeText(val);
      return `"${clean.replace(/"/g, '""')}"`;
    };

    const delimiter = ";";
    const headerRow = headers.map((h) => `"${h}"`).join(delimiter);

    const rows = journals.map((j, idx) => {
      const sick = Number(j.sick_count) || 0;
      const perm = Number(j.permission_count) || 0;
      const alpha = Number(j.alpha_count) || 0;
      const totalAbsent = sick + perm + alpha;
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
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-medium tracking-tight">Kode Sekolah Belum Dihubungkan</h2>
        <p className="mt-2 mb-6 max-w-md text-sm text-muted-foreground">
          Hubungkan Kode Sekolah dari basis data Jurnal Mengajar pada Pengaturan Organisasi untuk
          mengaktifkan pemantauan entri jurnal dan laporan mengajar.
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
    const ok = await handleUpdateJournal({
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
    if (ok) {
      toast.success("Perubahan jurnal disimpan");
    }
  };

  const onConfirmDelete = async () => {
    const ok = await handleDeleteJournal();
    if (ok) {
      toast.success("Jurnal dihapus");
    }
  };

  const showSchoolInRow = selectedSchoolIds.length === 0 && connectedSchools.length > 1;

  return (
    <div className="space-y-5">
      {/* A. Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h1 className="text-lg font-medium tracking-tight text-foreground">Jurnal</h1>
          <p className="text-sm text-muted-foreground">
            Entri jurnal mengajar dan rekap kehadiran siswa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SchoolMultiFilter
            schools={connectedSchools}
            selectedIds={selectedSchoolIds}
            onChange={setSelectedSchoolIds}
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="min-h-10 gap-1.5 border-border bg-card text-sm font-medium sm:min-h-9"
              >
                <Download className="h-4 w-4 text-primary" />
                <span>Ekspor</span>
                {!canExport && (
                  <Badge
                    variant="outline"
                    className="ms-0.5 border-primary/30 bg-primary/10 px-1.5 py-0 text-[10px] font-semibold text-primary"
                  >
                    PRO
                  </Badge>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem onClick={exportToExcel} className="cursor-pointer gap-2.5 py-2.5">
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium">Microsoft Excel (.xls)</span>
                  <span className="text-[11px] text-muted-foreground">
                    Tampilan tabel rapi &amp; auto-lebar
                  </span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportToCsv} className="cursor-pointer gap-2.5 py-2.5">
                <FileText className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium">File CSV (.csv)</span>
                  <span className="text-[11px] text-muted-foreground">
                    Format data standar delimiter titik koma
                  </span>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* B. Kartu Statistik (4 kartu horizontal) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Total entri</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.total}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "terverifikasi" ? "all" : "terverifikasi"))
          }
          aria-pressed={statusFilter === "terverifikasi"}
          className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            statusFilter === "terverifikasi"
              ? "border-emerald-500/60 ring-1 ring-emerald-500/30"
              : "border-border hover:bg-muted/40"
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Terverifikasi</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-medium tabular-nums text-foreground">
                {computedStats.verified}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {computedStats.verifiedPct}%
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === "pending" ? "all" : "pending"))}
          aria-pressed={statusFilter === "pending"}
          className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            statusFilter === "pending"
              ? "border-amber-500/70 ring-1 ring-amber-500/30"
              : "border-amber-500/35 hover:bg-amber-500/5"
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Menunggu</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.pending}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Kelas dipantau</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.classesCount}
            </p>
          </div>
        </div>
      </div>

      {/* C. Tabel dalam satu Card dengan Toolbar */}
      <Card className="overflow-hidden border-border bg-card py-0 shadow-none">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari guru, kelas, atau topik"
                aria-label="Cari guru, kelas, atau topik"
                className="h-10 bg-background pr-9 pl-9 text-sm sm:h-9"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter status jurnal">
                {(
                  [
                    { key: "all", label: "Semua", count: statusCounts.all },
                    { key: "pending", label: "Menunggu", count: statusCounts.pending },
                    {
                      key: "terverifikasi",
                      label: "Terverifikasi",
                      count: statusCounts.terverifikasi
                    }
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === chip.key}
                    onClick={() => setStatusFilter(chip.key)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      statusFilter === chip.key
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    <span>{chip.label}</span>
                    <span className="tabular-nums opacity-85">{chip.count}</span>
                  </button>
                ))}
              </div>

              {/* Filter Kelas */}
              {uniqueClasses.length > 0 && (
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger
                    aria-label="Filter kelas"
                    className="h-9 w-full bg-background text-xs sm:w-[150px]"
                  >
                    <SelectValue placeholder="Semua kelas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      Semua kelas
                    </SelectItem>
                    {uniqueClasses.map((cls) => (
                      <SelectItem key={cls} value={cls} className="text-xs">
                        {cls}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Rentang Tanggal */}
              <Select
                value={dateRange}
                onValueChange={(v) => setDateRange(v as DateRangeFilter)}
              >
                <SelectTrigger
                  aria-label="Rentang tanggal"
                  className="h-9 w-full bg-background text-xs sm:w-[165px]"
                >
                  <Calendar className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d" className="text-xs">
                    7 hari terakhir
                  </SelectItem>
                  <SelectItem value="30d" className="text-xs">
                    30 hari terakhir
                  </SelectItem>
                  <SelectItem value="90d" className="text-xs">
                    90 hari terakhir
                  </SelectItem>
                  <SelectItem value="all" className="text-xs">
                    Semua tanggal
                  </SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-9 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset filter
                </Button>
              )}
            </div>
          </div>

          {/* Bar Aksi Massal */}
          {selectedIds.size > 0 && canManage && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
              <span className="font-medium text-foreground">
                {selectedIds.size} dipilih
                {selectedPendingJournals.length < selectedIds.size &&
                  ` (${selectedPendingJournals.length} menunggu verifikasi)`}
              </span>
              <div className="flex items-center gap-2">
                {selectedPendingJournals.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowBulkConfirm(true)}
                    disabled={isBulkVerifying}
                    className="h-8 text-xs"
                  >
                    {isBulkVerifying && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    Verifikasi terpilih
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                  className="h-8 text-xs text-muted-foreground"
                >
                  Batal pilih
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Konten Daftar / Tabel */}
        {paginatedJournals.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
              <BookOpen className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Belum ada jurnal pada filter ini</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Coba ubah kata kunci pencarian, status, atau rentang tanggal.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="mt-4 min-h-10 gap-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filter
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table (>= md) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <Checkbox
                        checked={allPageSelected}
                        onCheckedChange={toggleSelectAllOnPage}
                        aria-label="Pilih semua jurnal di halaman ini"
                      />
                    </th>
                    <th className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("time")}
                        className="inline-flex items-center gap-1 font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <span>Kelas dan waktu</span>
                        {sortField === "time" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="px-3 py-3">Topik dan guru</th>
                    <th className="px-3 py-3">Kehadiran</th>
                    <th className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("status")}
                        className="inline-flex items-center gap-1 font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <span>Status</span>
                        {sortField === "status" ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="sticky right-0 bg-muted/40 px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedJournals.map((row) => {
                    const { tag, text: topicText } = parseTopicTag(row.topic);
                    const isVerifying = !!verifyingIds[row.id];
                    const isSelected = selectedIds.has(row.id);

                    return (
                      <tr
                        key={row.id}
                        onClick={() => setDetailJournal(row)}
                        className="cursor-pointer transition-colors hover:bg-muted/35"
                      >
                        <td
                          className="px-4 py-3 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelectRow(row.id)}
                            aria-label={`Pilih jurnal ${row.class_name} oleh ${row.teacher_name}`}
                          />
                        </td>

                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <div className="space-y-1">
                            <Badge
                              variant="outline"
                              className="border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                            >
                              {row.class_name}
                            </Badge>
                            <p className="text-xs text-muted-foreground">
                              {formatShortDateTime(
                                row.teaching_date,
                                row.created_at,
                                row.teaching_hour
                              )}
                            </p>
                          </div>
                        </td>

                        <td className="max-w-[340px] px-3 py-3 align-middle">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              {tag && (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 border-amber-500/30 bg-amber-500/10 px-2 py-0 text-[11px] font-medium text-amber-700 dark:text-amber-400"
                                >
                                  {tag}
                                </Badge>
                              )}
                              <span
                                className="truncate text-[13px] font-medium text-foreground"
                                title={row.topic}
                              >
                                {topicText}
                              </span>
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {row.teacher_name} · {row.subject}
                              {showSchoolInRow ? ` · ${cleanSchoolName(row.school_code)}` : ""}
                            </p>
                          </div>
                        </td>

                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <AttendanceSummaryCell
                            sick={row.sick_count}
                            perm={row.permission_count}
                            alpha={row.alpha_count}
                          />
                        </td>

                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <StatusBadge status={row.status} />
                        </td>

                        <td
                          className="sticky right-0 bg-card px-4 py-3 text-right align-middle whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {row.status === "pending" && canManage ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isVerifying}
                                onClick={() => onVerifySingle(row)}
                                className="h-8 gap-1.5 px-2.5 text-xs font-medium"
                              >
                                {isVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                Verifikasi
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label="Lihat detail jurnal"
                                onClick={() => setDetailJournal(row)}
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            )}

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Menu aksi untuk jurnal ${row.class_name}`}
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuItem
                                  onClick={() => setDetailJournal(row)}
                                  className="cursor-pointer gap-2 text-xs"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Lihat detail
                                </DropdownMenuItem>
                                {canManage && (
                                  <DropdownMenuItem
                                    onClick={() => setEditingJournal(row)}
                                    className="cursor-pointer gap-2 text-xs"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit
                                  </DropdownMenuItem>
                                )}
                                {row.status === "terverifikasi" && canManage && (
                                  <DropdownMenuItem
                                    onClick={() => onRevertVerify(row)}
                                    className="cursor-pointer gap-2 text-xs"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Batalkan verifikasi
                                  </DropdownMenuItem>
                                )}
                                {canManage && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => setDeletingJournal(row)}
                                      className="cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Hapus
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-border md:hidden">
              {paginatedJournals.map((row) => {
                const { tag, text: topicText } = parseTopicTag(row.topic);
                const isVerifying = !!verifyingIds[row.id];

                return (
                  <div
                    key={row.id}
                    onClick={() => setDetailJournal(row)}
                    className="space-y-3 p-4 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedIds.has(row.id)}
                            onCheckedChange={() => toggleSelectRow(row.id)}
                            aria-label={`Pilih jurnal ${row.class_name}`}
                          />
                        </div>
                        <Badge
                          variant="outline"
                          className="border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                        >
                          {row.class_name}
                        </Badge>
                      </div>
                      <StatusBadge status={row.status} />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tag && (
                          <Badge
                            variant="outline"
                            className="border-amber-500/30 bg-amber-500/10 px-2 py-0 text-[11px] font-medium text-amber-700 dark:text-amber-400"
                          >
                            {tag}
                          </Badge>
                        )}
                        <p className="text-sm font-medium text-foreground">{topicText}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {row.teacher_name} · {row.subject}
                        {showSchoolInRow ? ` · ${cleanSchoolName(row.school_code)}` : ""}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatShortDateTime(row.teaching_date, row.created_at, row.teaching_hour)}
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <AttendanceSummaryCell
                        sick={row.sick_count}
                        perm={row.permission_count}
                        alpha={row.alpha_count}
                      />

                      <div className="flex items-center gap-1.5">
                        {row.status === "pending" && canManage ? (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isVerifying}
                            onClick={() => onVerifySingle(row)}
                            className="min-h-10 gap-1.5 px-3 text-xs font-medium"
                          >
                            {isVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Verifikasi
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Lihat detail jurnal"
                            onClick={() => setDetailJournal(row)}
                            className="h-10 w-10"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label="Menu aksi jurnal"
                              className="h-10 w-10"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => setDetailJournal(row)}
                              className="min-h-10 cursor-pointer gap-2 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat detail
                            </DropdownMenuItem>
                            {canManage && (
                              <DropdownMenuItem
                                onClick={() => setEditingJournal(row)}
                                className="min-h-10 cursor-pointer gap-2 text-xs"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </DropdownMenuItem>
                            )}
                            {row.status === "terverifikasi" && canManage && (
                              <DropdownMenuItem
                                onClick={() => onRevertVerify(row)}
                                className="min-h-10 cursor-pointer gap-2 text-xs"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Batalkan verifikasi
                              </DropdownMenuItem>
                            )}
                            {canManage && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setDeletingJournal(row)}
                                  className="min-h-10 cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Pagination */}
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="tabular-nums">
                  Menampilkan {startIdx + 1}-{endIdx} dari {totalItems}
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => setPageSize(Number(v))}
                >
                  <SelectTrigger aria-label="Jumlah baris per halaman" className="h-8 w-[84px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">
                      10 baris
                    </SelectItem>
                    <SelectItem value="25" className="text-xs">
                      25 baris
                    </SelectItem>
                    <SelectItem value="50" className="text-xs">
                      50 baris
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-9 px-3 text-xs"
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="min-h-9 px-3 text-xs"
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Sheet Detail Jurnal (Drawer Kanan) */}
      <Sheet open={!!detailJournal} onOpenChange={(open) => !open && setDetailJournal(null)}>
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          {detailJournal && (
            <>
              <SheetHeader className="border-b border-border pb-4 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className="border-primary/25 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                  >
                    {detailJournal.class_name}
                  </Badge>
                  <StatusBadge status={detailJournal.status} />
                </div>
                <SheetTitle className="mt-2 text-lg font-medium">
                  {detailJournal.subject}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {formatShortDateTime(
                    detailJournal.teaching_date,
                    detailJournal.created_at,
                    detailJournal.teaching_hour
                  )}{" "}
                  · {cleanSchoolName(detailJournal.school_code)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-2">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Guru pengajar</p>
                  <p className="text-sm font-medium text-foreground">
                    {detailJournal.teacher_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Kehadiran guru: {formatTeacherAttendanceText(detailJournal.teacher_attendance_status)}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Topik pembelajaran</p>
                  <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
                    {(() => {
                      const { tag, text } = parseTopicTag(detailJournal.topic);
                      return (
                        <div className="space-y-1.5">
                          {tag && (
                            <Badge
                              variant="outline"
                              className="border-amber-500/30 bg-amber-500/10 px-2 py-0 text-[11px] font-medium text-amber-700 dark:text-amber-400"
                            >
                              {tag}
                            </Badge>
                          )}
                          <p>{text}</p>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Rekap kehadiran siswa</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-border bg-card p-2.5 text-center">
                      <p className="text-[11px] text-muted-foreground">Sakit</p>
                      <p className="text-base font-medium tabular-nums text-foreground">
                        {detailJournal.sick_count}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-2.5 text-center">
                      <p className="text-[11px] text-muted-foreground">Izin</p>
                      <p className="text-base font-medium tabular-nums text-foreground">
                        {detailJournal.permission_count}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-2.5 text-center">
                      <p className="text-[11px] text-muted-foreground">Alfa</p>
                      <p className="text-base font-medium tabular-nums text-foreground">
                        {detailJournal.alpha_count}
                      </p>
                    </div>
                  </div>
                </div>

                {detailJournal.note && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Catatan</p>
                    <p className="rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-foreground">
                      {detailJournal.note}
                    </p>
                  </div>
                )}
              </div>

              <SheetFooter className="border-t border-border pt-4 sm:flex-row sm:justify-end">
                {canManage && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const target = detailJournal;
                      setDetailJournal(null);
                      setEditingJournal(target);
                    }}
                    className="min-h-10"
                  >
                    Edit
                  </Button>
                )}
                {detailJournal.status === "pending" && canManage && (
                  <Button
                    type="button"
                    disabled={!!verifyingIds[detailJournal.id]}
                    onClick={() => onVerifySingle(detailJournal)}
                    className="min-h-10"
                  >
                    {verifyingIds[detailJournal.id] && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Verifikasi
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* AlertDialog Verifikasi Massal */}
      <AlertDialog open={showBulkConfirm} onOpenChange={setShowBulkConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Verifikasi {selectedPendingJournals.length} jurnal?</AlertDialogTitle>
            <AlertDialogDescription>
              Semua jurnal terpilih yang berstatus Menunggu akan ditandai sebagai Terverifikasi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkVerifying} className="min-h-10">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                onConfirmBulkVerify();
              }}
              disabled={isBulkVerifying}
              className="min-h-10"
            >
              {isBulkVerifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Verifikasi terpilih
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* MODAL EDIT JURNAL */}
      <Dialog open={!!editingJournal} onOpenChange={(open) => !open && setEditingJournal(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <form onSubmit={onSubmitEdit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-medium">
                <FileText className="h-5 w-5 text-primary" />
                {canManage ? "Edit Jurnal Mengajar" : "Rincian Jurnal Mengajar"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {canManage
                  ? "Perbarui rincian topik materi, jam mengajar, status verifikasi, dan rekapitulasi kehadiran siswa."
                  : "Rincian informasi jurnal pembelajaran guru dan absensi siswa."}
              </DialogDescription>
            </DialogHeader>

            {errorMsg && (
              <div className="my-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                {errorMsg}
              </div>
            )}

            {editingJournal && (
              <div className="my-3 space-y-1.5 rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    {editingJournal.teacher_name}
                  </span>
                  <Badge variant="outline" className="text-[11px] font-medium">
                    {editingJournal.class_name} · {editingJournal.subject}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <School className="h-3 w-3 shrink-0" />
                  <span className="truncate">{cleanSchoolName(editingJournal.school_code)}</span>
                </div>
              </div>
            )}

            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="journal-date" className="flex items-center gap-1 text-xs">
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
                  <Label htmlFor="journal-hour" className="flex items-center gap-1 text-xs">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Jam Mengajar Ke-
                  </Label>
                  <Select
                    value={editHour.toString()}
                    onValueChange={(val) => setEditHour(parseInt(val, 10))}
                  >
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
                    onValueChange={(val) =>
                      setEditStatus(val as "terverifikasi" | "pending" | "draf" | "rejected")
                    }
                  >
                    <SelectTrigger id="journal-status" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="terverifikasi" className="text-xs text-emerald-600">
                        Terverifikasi
                      </SelectItem>
                      <SelectItem value="pending" className="text-xs text-amber-600">
                        Menunggu
                      </SelectItem>
                      <SelectItem value="draf" className="text-xs text-muted-foreground">
                        Draf
                      </SelectItem>
                      <SelectItem value="rejected" className="text-xs text-rose-600">
                        Ditolak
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
                    onValueChange={setEditTeacherAttendance}
                  >
                    <SelectTrigger id="journal-teacher-att" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hadir" className="text-xs">
                        Hadir
                      </SelectItem>
                      <SelectItem value="izin" className="text-xs">
                        Izin
                      </SelectItem>
                      <SelectItem value="sakit" className="text-xs">
                        Sakit
                      </SelectItem>
                      <SelectItem value="tugas_luar" className="text-xs">
                        Tugas Luar
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <Label className="text-xs font-medium text-foreground">
                  Rekapitulasi Kehadiran Siswa
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Sakit</span>
                    <Input
                      type="number"
                      min={0}
                      value={editSick}
                      onChange={(e) =>
                        setEditSick(Math.max(0, parseInt(e.target.value, 10) || 0))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Izin</span>
                    <Input
                      type="number"
                      min={0}
                      value={editPerm}
                      onChange={(e) =>
                        setEditPerm(Math.max(0, parseInt(e.target.value, 10) || 0))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Alfa</span>
                    <Input
                      type="number"
                      min={0}
                      value={editAlpha}
                      onChange={(e) =>
                        setEditAlpha(Math.max(0, parseInt(e.target.value, 10) || 0))
                      }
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
                  className="resize-none text-xs"
                />
              </div>
            </div>

            <DialogFooter className="mt-4 border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingJournal(null)}
              >
                {canManage ? "Batal" : "Tutup"}
              </Button>
              {canManage && (
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                  Simpan Perubahan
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
              Apakah Anda yakin ingin menghapus data jurnal untuk materi{" "}
              <strong className="text-foreground">{deletingJournal?.topic}</strong>? Tindakan ini
              tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {errorMsg && (
            <div className="my-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
              {errorMsg}
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" size="sm" onClick={() => setDeletingJournal(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onConfirmDelete}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              Hapus Jurnal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL UPGRADE EKSPOR DATA */}
      <Dialog open={isExportUpgradeModalOpen} onOpenChange={setIsExportUpgradeModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-lg font-medium">
              Tingkatkan ke Pro untuk Ekspor Data
            </DialogTitle>
            <DialogDescription className="mt-1 text-center text-xs text-muted-foreground">
              Fitur unduh rekapitulasi data jurnal mengajar ke format <strong>CSV</strong> tersedia
              mulai dari paket <strong>Pro</strong> dan <strong>Ultra</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="my-2 space-y-2 rounded-lg border border-border bg-muted/50 p-3 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Ekspor entri jurnal lengkap: materi, jam mengajar, dan absensi</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Buka langsung di Microsoft Excel, Google Sheets, atau Calc</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Kapasitas hingga 50 guru dan kontrol 2 sekolah</span>
            </div>
          </div>

          <DialogFooter className="mt-2 flex flex-col gap-2 sm:flex-row">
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
