"use client";

import { useMemo, useState } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDataGrid, textCol, dateCol, actionCol } from "@/components/data-table";
import { Pencil, Trash2, Eye } from "lucide-react";
import {
  type JournalLogItem,
  type UpdateJournalPayload,
  updateJournalAction,
  deleteJournalAction
} from "./actions";

export function useJournalLogsLogic(tenantSlug: string, initialData: JournalLogItem[], canManage: boolean = true) {
  const [journals, setJournals] = useState<JournalLogItem[]>(initialData);
  const [editingJournal, setEditingJournal] = useState<JournalLogItem | null>(null);
  const [deletingJournal, setDeletingJournal] = useState<JournalLogItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync state if initialData changes
  useMemo(() => {
    setJournals(initialData);
  }, [initialData]);

  const columns = useMemo<ColumnDef<JournalLogItem>[]>(
    () => [
      textCol<JournalLogItem>({
        key: "class_name",
        header: "Kelas & Waktu",
        cell: (row) => (
          <div>
            <Badge variant="outline" className="font-bold text-xs bg-primary/5 text-primary border-primary/20">
              {row.class_name}
            </Badge>
            <p className="text-muted-foreground text-[11px] mt-0.5">
              {row.start_time} - {row.end_time}
            </p>
          </div>
        )
      }),
      textCol<JournalLogItem>({
        key: "teacher_name",
        header: "Guru & Mapel",
        cell: (row) => (
          <div>
            <p className="text-foreground font-semibold text-xs">{row.teacher_name}</p>
            <p className="text-muted-foreground text-[11px]">{row.subject}</p>
          </div>
        )
      }),
      textCol<JournalLogItem>({
        key: "topic",
        header: "Topik Pembelajaran",
        cell: (row) => (
          <p className="text-foreground text-xs font-medium max-w-sm line-clamp-2" title={row.topic}>
            {row.topic}
          </p>
        )
      }),
      textCol<JournalLogItem>({
        key: "attendance_summary",
        header: "Ringkasan Kehadiran",
        cell: (row) => (
          <span className="font-mono text-xs text-muted-foreground">{row.attendance_summary}</span>
        )
      }),
      textCol<JournalLogItem>({
        key: "status",
        header: "Status Jurnal",
        cell: (row) => {
          const isVerif = row.status === "terverifikasi";
          const isPending = row.status === "pending";
          const isRejected = row.status === "rejected";

          return (
            <Badge
              className={`rounded-full px-2.5 py-0.5 text-[10px] uppercase font-bold ${
                isVerif
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                  : isPending
                  ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  : isRejected
                  ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                  : "bg-muted text-muted-foreground border-border"
              }`}>
              {row.status}
            </Badge>
          );
        }
      }),
      dateCol<JournalLogItem>({
        key: "created_at",
        header: "Waktu Jurnal",
        includeTime: true
      }),
      actionCol<JournalLogItem>({
        header: "Aksi",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title={canManage ? "Edit Jurnal" : "Lihat Rincian"}
              onClick={(e) => {
                e.stopPropagation();
                setEditingJournal(row);
              }}>
              {canManage ? <Pencil className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            {canManage && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                title="Hapus Jurnal"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingJournal(row);
                }}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )
      })
    ],
    [canManage]
  );

  const table = useDataGrid({ columns, data: journals });

  const handleUpdateJournal = async (payload: UpdateJournalPayload) => {
    if (!editingJournal) return false;
    setIsSubmitting(true);
    setErrorMsg(null);

    const res = await updateJournalAction(tenantSlug, editingJournal.id, payload);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }

    // Optimistically update local journals
    setJournals((prev) =>
      prev.map((j) => {
        if (j.id === editingJournal.id) {
          const sick = payload.sickCount || 0;
          const perm = payload.permissionCount || 0;
          const alpha = payload.alphaCount || 0;
          const attendanceSummary = `Sakit: ${sick}, Izin: ${perm}, Alfa: ${alpha}`;

          return {
            ...j,
            teaching_date: payload.date,
            teaching_hour: payload.teachingHour,
            start_time: `Jam Ke-${payload.teachingHour}`,
            end_time: `Jam Ke-${payload.teachingHour + 1}`,
            topic: payload.material,
            status: payload.status,
            sick_count: sick,
            permission_count: perm,
            alpha_count: alpha,
            attendance_summary: attendanceSummary,
            note: payload.note || "",
            teacher_attendance_status: payload.teacherAttendanceStatus || j.teacher_attendance_status
          };
        }
        return j;
      })
    );

    setEditingJournal(null);
    return true;
  };

  const handleDeleteJournal = async () => {
    if (!deletingJournal) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    const res = await deleteJournalAction(tenantSlug, deletingJournal.id);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    setJournals((prev) => prev.filter((j) => j.id !== deletingJournal.id));
    setDeletingJournal(null);
  };

  return {
    table,
    columns,
    journals,
    editingJournal,
    setEditingJournal,
    deletingJournal,
    setDeletingJournal,
    isSubmitting,
    errorMsg,
    setErrorMsg,
    handleUpdateJournal,
    handleDeleteJournal
  };
}
