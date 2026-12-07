"use client";

import { useEffect, useState } from "react";
import {
  type JournalLogItem,
  type UpdateJournalPayload,
  updateJournalAction,
  deleteJournalAction
} from "./actions";

export function useJournalLogsLogic(
  tenantSlug: string,
  initialData: JournalLogItem[],
  canManage: boolean = true
) {
  const [journals, setJournals] = useState<JournalLogItem[]>(initialData);
  const [editingJournal, setEditingJournal] = useState<JournalLogItem | null>(null);
  const [deletingJournal, setDeletingJournal] = useState<JournalLogItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyingIds, setVerifyingIds] = useState<Record<string, boolean>>({});
  const [isBulkVerifying, setIsBulkVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setJournals(initialData);
  }, [initialData]);

  const buildPayloadFromJournal = (
    j: JournalLogItem,
    status: JournalLogItem["status"]
  ): UpdateJournalPayload => ({
    date: j.teaching_date,
    teachingHour: j.teaching_hour || 1,
    material: j.topic,
    classId: j.class_id,
    subjectId: j.subject_id,
    teacherId: j.teacher_id,
    status,
    sickCount: j.sick_count || 0,
    permissionCount: j.permission_count || 0,
    alphaCount: j.alpha_count || 0,
    note: j.note || "",
    teacherAttendanceStatus: j.teacher_attendance_status || "hadir"
  });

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

  const handleQuickStatusChange = async (
    journal: JournalLogItem,
    newStatus: JournalLogItem["status"]
  ): Promise<{ success: boolean; error?: string }> => {
    if (!canManage) return { success: false, error: "Akses ditolak." };
    setVerifyingIds((prev) => ({ ...prev, [journal.id]: true }));

    try {
      const res = await updateJournalAction(
        tenantSlug,
        journal.id,
        buildPayloadFromJournal(journal, newStatus)
      );

      if (res.error) {
        return { success: false, error: res.error };
      }

      setJournals((prev) =>
        prev.map((j) => (j.id === journal.id ? { ...j, status: newStatus } : j))
      );
      return { success: true };
    } finally {
      setVerifyingIds((prev) => {
        const next = { ...prev };
        delete next[journal.id];
        return next;
      });
    }
  };

  const handleBulkVerify = async (
    targetJournals: JournalLogItem[]
  ): Promise<{ verifiedCount: number; failedCount: number }> => {
    if (!canManage || targetJournals.length === 0) {
      return { verifiedCount: 0, failedCount: 0 };
    }

    setIsBulkVerifying(true);
    try {
      const results = await Promise.all(
        targetJournals.map(async (journal) => {
          const res = await updateJournalAction(
            tenantSlug,
            journal.id,
            buildPayloadFromJournal(journal, "terverifikasi")
          );
          return { id: journal.id, ok: !res.error };
        })
      );

      const succeededIds = new Set(results.filter((r) => r.ok).map((r) => r.id));
      if (succeededIds.size > 0) {
        setJournals((prev) =>
          prev.map((j) => (succeededIds.has(j.id) ? { ...j, status: "terverifikasi" } : j))
        );
      }

      return {
        verifiedCount: succeededIds.size,
        failedCount: results.length - succeededIds.size
      };
    } finally {
      setIsBulkVerifying(false);
    }
  };

  const handleDeleteJournal = async (): Promise<boolean> => {
    if (!deletingJournal) return false;
    setIsSubmitting(true);
    setErrorMsg(null);

    const res = await deleteJournalAction(tenantSlug, deletingJournal.id);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }

    setJournals((prev) => prev.filter((j) => j.id !== deletingJournal.id));
    setDeletingJournal(null);
    return true;
  };

  return {
    journals,
    editingJournal,
    setEditingJournal,
    deletingJournal,
    setDeletingJournal,
    isSubmitting,
    verifyingIds,
    isBulkVerifying,
    errorMsg,
    setErrorMsg,
    handleUpdateJournal,
    handleQuickStatusChange,
    handleBulkVerify,
    handleDeleteJournal
  };
}
