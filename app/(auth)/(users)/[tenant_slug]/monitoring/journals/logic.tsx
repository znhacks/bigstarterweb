"use client";

import { useMemo, useState } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDataGrid, textCol, dateCol, actionCol } from "@/components/data-table";
import { Pencil, Trash2 } from "lucide-react";
import { type JournalLogItem } from "./actions";

export function useJournalLogsLogic(data: JournalLogItem[]) {
  const [editingJournal, setEditingJournal] = useState<JournalLogItem | null>(null);
  const [deletingJournal, setDeletingJournal] = useState<JournalLogItem | null>(null);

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
        cell: (row) => (
          <Badge
            className={`rounded-full px-2.5 py-0.5 text-[10px] uppercase font-bold ${
              row.status === "terverifikasi"
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                : row.status === "pending"
                ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                : "bg-muted text-muted-foreground border-border"
            }`}>
            {row.status}
          </Badge>
        )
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
              onClick={(e) => {
                e.stopPropagation();
                setEditingJournal(row);
              }}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
              onClick={(e) => {
                e.stopPropagation();
                setDeletingJournal(row);
              }}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      })
    ],
    []
  );

  const table = useDataGrid({ columns, data });

  return { table, columns, editingJournal, setEditingJournal, deletingJournal, setDeletingJournal };
}
