"use client";

import { useEffect, useState } from "react";
import {
  type ManageUserItem,
  type ConnectedSchoolOption,
  createJurnalUserAction,
  updateJurnalUserAction,
  deleteJurnalUserAction
} from "./actions";

export function useManageUsersLogic(
  tenantSlug: string,
  initialUsers: ManageUserItem[],
  connectedSchools: ConnectedSchoolOption[]
) {
  const [users, setUsers] = useState<ManageUserItem[]>(initialUsers);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManageUserItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<ManageUserItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const handleCreateUser = async (formData: {
    fullName: string;
    email?: string;
    phone?: string;
    role: string;
    position?: string;
    schoolId: string;
  }) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createJurnalUserAction(tenantSlug, formData);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }

    const schoolObj = connectedSchools.find((s) => s.id === formData.schoolId);
    const newUserItem: ManageUserItem = {
      id: "temp-" + Date.now(),
      school_id: formData.schoolId,
      school_name: schoolObj?.name || "Sekolah",
      school_code: schoolObj?.code || "",
      full_name: formData.fullName,
      email: formData.email || null,
      phone: formData.phone || null,
      role: formData.role,
      position: formData.position || null,
      created_at: new Date().toISOString()
    };

    setUsers((prev) => [newUserItem, ...prev]);
    setIsAddOpen(false);
    return true;
  };

  const handleUpdateUser = async (formData: {
    fullName: string;
    email?: string;
    phone?: string;
    role: string;
    position?: string;
    schoolId?: string;
  }) => {
    if (!editingUser) return false;
    setIsSubmitting(true);
    setErrorMsg(null);

    const res = await updateJurnalUserAction(tenantSlug, editingUser.id, formData);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === editingUser.id) {
          const sObj = connectedSchools.find((s) => s.id === (formData.schoolId || u.school_id));
          return {
            ...u,
            full_name: formData.fullName,
            email: formData.email || null,
            phone: formData.phone || null,
            role: formData.role,
            position: formData.position || null,
            school_id: formData.schoolId || u.school_id,
            school_name: sObj?.name || u.school_name
          };
        }
        return u;
      })
    );

    setEditingUser(null);
    return true;
  };

  const handleDeleteUser = async (): Promise<boolean> => {
    if (!deletingUser) return false;
    setIsSubmitting(true);
    setErrorMsg(null);

    const res = await deleteJurnalUserAction(tenantSlug, deletingUser.id);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }

    setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
    setDeletingUser(null);
    return true;
  };

  return {
    users,
    isAddOpen,
    setIsAddOpen,
    editingUser,
    setEditingUser,
    deletingUser,
    setDeletingUser,
    isSubmitting,
    errorMsg,
    setErrorMsg,
    handleCreateUser,
    handleUpdateUser,
    handleDeleteUser
  };
}
