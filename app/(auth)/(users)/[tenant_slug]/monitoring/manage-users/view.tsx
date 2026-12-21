"use client";

import * as React from "react";
import Link from "next/link";
import {
  UserPlus,
  Users,
  ShieldCheck,
  GraduationCap,
  AlertCircle,
  Link as LinkIcon,
  Loader2,
  Search,
  X,
  RotateCcw,
  Pencil,
  MoreHorizontal,
  Eye,
  Trash2,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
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
import { type ManageUserItem, type ConnectedSchoolOption } from "./actions";
import { useManageUsersLogic } from "./logic";
import { SchoolMultiFilter } from "@/components/monitoring/school-multi-filter";

interface ViewProps {
  tenantSlug: string;
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools: ConnectedSchoolOption[];
  users: ManageUserItem[];
  stats: {
    totalUsers: number;
    totalTeachers: number;
    totalAdmins: number;
  };
}

type RoleFilter = "all" | "teacher" | "admin";
type SortDir = "asc" | "desc";

const AVATAR_PALETTES = [
  "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
];

function getAvatarClassFromName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0][0].toUpperCase();
}

function isValidIndonesianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-().]/g, "");
  return /^(08\d{7,12}|\+62\d{8,13})$/.test(cleaned);
}

function formatReadablePhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-().]/g, "");
  if (/^08\d{8,11}$/.test(cleaned)) {
    return cleaned.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
  }
  return phone;
}

function formatCreatedDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(d);
}

function RoleBadge({ role }: { role: string }) {
  const r = (role || "").toLowerCase();
  if (r === "admin") {
    return (
      <Badge
        variant="outline"
        className="border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-400"
      >
        Admin sekolah
      </Badge>
    );
  }
  if (r === "pending_guru") {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"
      >
        Pending guru
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
    >
      Guru pengajar
    </Badge>
  );
}

function PhoneCell({
  phone,
  onAddPhone
}: {
  phone: string | null;
  onAddPhone: () => void;
}) {
  if (!phone || !phone.trim()) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onAddPhone();
        }}
        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
      >
        <Plus className="h-3 w-3" />
        Tambah nomor
      </button>
    );
  }

  const valid = isValidIndonesianPhone(phone);
  const formatted = formatReadablePhone(phone);

  if (!valid) {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400"
        title="Format nomor HP tidak valid"
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{formatted}</span>
      </span>
    );
  }

  return <span className="text-xs text-foreground">{formatted}</span>;
}

export function ManageUsersView({
  tenantSlug,
  schoolCode,
  connectedSchools,
  users: initialUsers
}: ViewProps) {
  const [selectedSchoolIds, setSelectedSchoolIds] = React.useState<string[]>([]);
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all");
  const [positionFilter, setPositionFilter] = React.useState<string>("all");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [detailUser, setDetailUser] = React.useState<ManageUserItem | null>(null);

  const schoolScopedInitial = React.useMemo(() => {
    if (selectedSchoolIds.length === 0) return initialUsers;
    return initialUsers.filter((u) =>
      selectedSchoolIds.some(
        (id) =>
          u.school_id === id ||
          u.school_code.toLowerCase().includes(id.toLowerCase()) ||
          u.school_name.toLowerCase().includes(id.toLowerCase())
      )
    );
  }, [initialUsers, selectedSchoolIds]);

  const {
    users,
    isAddOpen,
    setIsAddOpen,
    editingUser,
    setEditingUser,
    deletingUser,
    setDeletingUser,
    isSubmitting,
    errorMsg,
    handleCreateUser,
    handleUpdateUser,
    handleDeleteUser
  } = useManageUsersLogic(tenantSlug, schoolScopedInitial, connectedSchools);

  // Debounce pencarian 300ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    setPage(1);
  }, [roleFilter, positionFilter, selectedSchoolIds, pageSize]);

  // Sinkronkan detailUser saat users diperbarui
  React.useEffect(() => {
    if (!detailUser) return;
    const updated = users.find((u) => u.id === detailUser.id);
    if (updated) setDetailUser(updated);
    else setDetailUser(null);
  }, [users, detailUser]);

  // Form local states untuk Create Modal
  const [addFullName, setAddFullName] = React.useState("");
  const [addEmail, setAddEmail] = React.useState("");
  const [addPhone, setAddPhone] = React.useState("");
  const [addRole, setAddRole] = React.useState("guru");
  const [addPosition, setAddPosition] = React.useState("");
  const [addSchoolId, setAddSchoolId] = React.useState(connectedSchools[0]?.id || "");

  // Form local states untuk Edit Modal
  const [editFullName, setEditFullName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editRole, setEditRole] = React.useState("guru");
  const [editPosition, setEditPosition] = React.useState("");
  const [editSchoolId, setEditSchoolId] = React.useState("");

  React.useEffect(() => {
    if (!addSchoolId && connectedSchools.length > 0) {
      setAddSchoolId(connectedSchools[0].id);
    }
  }, [connectedSchools, addSchoolId]);

  React.useEffect(() => {
    if (editingUser) {
      setEditFullName(editingUser.full_name || "");
      setEditEmail(editingUser.email || "");
      setEditPhone(editingUser.phone || "");
      setEditRole(editingUser.role || "guru");
      setEditPosition(editingUser.position || "");
      setEditSchoolId(editingUser.school_id || connectedSchools[0]?.id || "");
    }
  }, [editingUser, connectedSchools]);

  const computedStats = React.useMemo(() => {
    const total = users.length;
    const teachers = users.filter((u) => {
      const r = u.role?.toLowerCase();
      return r === "guru" || r === "pending_guru";
    }).length;
    const admins = users.filter((u) => u.role?.toLowerCase() === "admin").length;
    return { total, teachers, admins };
  }, [users]);

  const uniquePositions = React.useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      if (u.role?.toLowerCase() !== "admin" && u.position && u.position.trim()) {
        set.add(u.position.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [users]);

  const preRoleFiltered = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (positionFilter !== "all") {
        if ((u.position || "").trim() !== positionFilter) return false;
      }
      if (q) {
        const hay = `${u.full_name} ${u.email || ""} ${u.phone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, positionFilter, debouncedSearch]);

  const roleCounts = React.useMemo(() => {
    const all = preRoleFiltered.length;
    const teacher = preRoleFiltered.filter((u) => {
      const r = u.role?.toLowerCase();
      return r === "guru" || r === "pending_guru";
    }).length;
    const admin = preRoleFiltered.filter((u) => u.role?.toLowerCase() === "admin").length;
    return { all, teacher, admin };
  }, [preRoleFiltered]);

  const displayedUsers = React.useMemo(() => {
    const byRole = preRoleFiltered.filter((u) => {
      const r = u.role?.toLowerCase();
      if (roleFilter === "teacher") return r === "guru" || r === "pending_guru";
      if (roleFilter === "admin") return r === "admin";
      return true;
    });

    return [...byRole].sort((a, b) => {
      const cmp = a.full_name.localeCompare(b.full_name, "id");
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [preRoleFiltered, roleFilter, sortDir]);

  const totalItems = displayedUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalItems);
  const paginatedUsers = displayedUsers.slice(startIdx, endIdx);

  const hideSchoolColumn =
    selectedSchoolIds.length === 1 || connectedSchools.length <= 1;

  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) || roleFilter !== "all" || positionFilter !== "all";

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRoleFilter("all");
    setPositionFilter("all");
    setPage(1);
  };

  if (!schoolCode) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-medium tracking-tight">Kode Sekolah Belum Dihubungkan</h2>
        <p className="mt-2 mb-6 max-w-md text-sm text-muted-foreground">
          Hubungkan Kode Sekolah dari basis data Jurnal Mengajar pada Pengaturan Sekolah untuk
          mengaktifkan fitur manajemen role dan pengguna.
        </p>
        <Button asChild>
          <Link href={`/${tenantSlug}/organization/general`}>
            <LinkIcon className="me-2 h-4 w-4" /> Hubungkan Kode Sekolah Sekarang
          </Link>
        </Button>
      </div>
    );
  }

  const onSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await handleCreateUser({
      fullName: addFullName,
      email: addEmail,
      phone: addPhone,
      role: addRole,
      position: addPosition,
      schoolId: addSchoolId || connectedSchools[0]?.id || ""
    });
    if (ok) {
      setAddFullName("");
      setAddEmail("");
      setAddPhone("");
      setAddRole("guru");
      setAddPosition("");
      toast.success("Guru ditambahkan");
    }
  };

  const onSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await handleUpdateUser({
      fullName: editFullName,
      email: editEmail,
      phone: editPhone,
      role: editRole,
      position: editPosition,
      schoolId: editSchoolId
    });
    if (ok) {
      toast.success("Data guru disimpan");
    }
  };

  const onConfirmDelete = async () => {
    const ok = await handleDeleteUser();
    if (ok) {
      toast.success("Guru dihapus");
    }
  };

  return (
    <div className="space-y-5">
      {/* A. Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h1 className="text-lg font-medium tracking-tight text-foreground">Kelola guru</h1>
          <p className="text-sm text-muted-foreground">
            Atur peran, kompetensi, dan kontak pengguna
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SchoolMultiFilter
            schools={connectedSchools}
            selectedIds={selectedSchoolIds}
            onChange={setSelectedSchoolIds}
          />
          <Button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="min-h-10 gap-2 text-sm font-medium sm:min-h-9"
          >
            <UserPlus className="h-4 w-4" />
            Tambah guru
          </Button>
        </div>
      </header>

      {/* B. Kartu Statistik (3 kartu horizontal) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setRoleFilter("all")}
          aria-pressed={roleFilter === "all"}
          className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            roleFilter === "all"
              ? "border-primary/50 ring-1 ring-primary/20"
              : "border-border hover:bg-muted/40"
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Total pengguna</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.total}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter((prev) => (prev === "teacher" ? "all" : "teacher"))}
          aria-pressed={roleFilter === "teacher"}
          className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            roleFilter === "teacher"
              ? "border-emerald-500/60 ring-1 ring-emerald-500/30"
              : "border-border hover:bg-muted/40"
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Guru pengajar</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.teachers}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter((prev) => (prev === "admin" ? "all" : "admin"))}
          aria-pressed={roleFilter === "admin"}
          className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            roleFilter === "admin"
              ? "border-purple-500/60 ring-1 ring-purple-500/30"
              : "border-border hover:bg-muted/40"
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Admin sekolah</p>
            <p className="text-lg font-medium tabular-nums text-foreground">
              {computedStats.admins}
            </p>
          </div>
        </button>
      </div>

      {/* C. Tabel dalam satu Card dengan Toolbar */}
      <Card className="overflow-hidden border-border bg-card py-0 shadow-none">
        {/* Toolbar */}
        <div className="flex flex-col gap-2.5 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, email, atau nomor HP"
              aria-label="Cari nama, email, atau nomor HP"
              className="h-10 bg-background pr-9 pl-9 text-sm sm:h-9 [&::-webkit-search-cancel-button]:appearance-none"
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
            {/* Role Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter peran pengguna">
              {(
                [
                  { key: "all", label: "Semua", count: roleCounts.all },
                  { key: "teacher", label: "Guru pengajar", count: roleCounts.teacher },
                  { key: "admin", label: "Admin sekolah", count: roleCounts.admin }
                ] as const
              ).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  role="tab"
                  aria-selected={roleFilter === chip.key}
                  onClick={() => setRoleFilter(chip.key)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    roleFilter === chip.key
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className="tabular-nums opacity-85">{chip.count}</span>
                </button>
              ))}
            </div>

            {uniquePositions.length > 0 && (
              <Select value={positionFilter} onValueChange={setPositionFilter}>
                <SelectTrigger
                  aria-label="Filter kompetensi"
                  className="h-9 w-full bg-background text-xs sm:w-[175px]"
                >
                  <SelectValue placeholder="Semua kompetensi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">
                    Semua kompetensi
                  </SelectItem>
                  {uniquePositions.map((pos) => (
                    <SelectItem key={pos} value={pos} className="text-xs">
                      {pos}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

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

        {/* Konten Daftar / Tabel */}
        {paginatedUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
              <Users className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">Belum ada guru pada filter ini</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {users.length === 0
                ? "Tambahkan guru atau admin sekolah pertama Anda."
                : "Coba ubah kata kunci pencarian atau filter peran."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetFilters}
                  className="min-h-10 gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset filter
                </Button>
              )}
              <Button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="min-h-10 gap-1.5 text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Tambah guru
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table (>= md) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                        className="inline-flex items-center gap-1 font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <span>Pengguna</span>
                        {sortDir === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : sortDir === "desc" ? (
                          <ArrowDown className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="px-3 py-3">Peran dan kompetensi</th>
                    {!hideSchoolColumn && <th className="px-3 py-3">Sekolah</th>}
                    <th className="px-3 py-3">Nomor HP</th>
                    <th className="sticky right-0 bg-muted/40 px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedUsers.map((row) => {
                    const isAdmin = row.role?.toLowerCase() === "admin";
                    const subRoleText = isAdmin
                      ? "Pengelola sekolah"
                      : row.position?.trim() || "Umum";

                    return (
                      <tr
                        key={row.id}
                        onClick={() => setDetailUser(row)}
                        className="cursor-pointer transition-colors hover:bg-muted/35"
                      >
                        <td className="max-w-[260px] px-4 py-3 align-middle">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8 shrink-0 rounded-full border border-border">
                              <AvatarFallback
                                className={`text-xs font-medium ${getAvatarClassFromName(
                                  row.full_name
                                )}`}
                              >
                                {getInitials(row.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p
                                className="truncate text-[13px] font-medium text-foreground"
                                title={row.full_name}
                              >
                                {row.full_name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {row.email || "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="max-w-[240px] px-3 py-3 align-middle">
                          <div className="space-y-1">
                            <RoleBadge role={row.role} />
                            <p className="truncate text-xs text-muted-foreground" title={subRoleText}>
                              {subRoleText}
                            </p>
                          </div>
                        </td>

                        {!hideSchoolColumn && (
                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <Badge
                              variant="outline"
                              className="border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                            >
                              {row.school_name}
                            </Badge>
                          </td>
                        )}

                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <PhoneCell
                            phone={row.phone}
                            onAddPhone={() => setEditingUser(row)}
                          />
                        </td>

                        <td
                          className="sticky right-0 bg-card px-4 py-3 text-right align-middle whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label={`Edit ${row.full_name}`}
                              onClick={() => setEditingUser(row)}
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Menu aksi untuk ${row.full_name}`}
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                  onClick={() => setDetailUser(row)}
                                  className="cursor-pointer gap-2 text-xs"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Lihat detail
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setEditingUser(row)}
                                  className="cursor-pointer gap-2 text-xs"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setDeletingUser(row)}
                                  className="cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus
                                </DropdownMenuItem>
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
              {paginatedUsers.map((row) => {
                const isAdmin = row.role?.toLowerCase() === "admin";
                const subRoleText = isAdmin
                  ? "Pengelola sekolah"
                  : row.position?.trim() || "Umum";

                return (
                  <div
                    key={row.id}
                    onClick={() => setDetailUser(row)}
                    className="space-y-3 p-4 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0 rounded-full border border-border">
                          <AvatarFallback
                            className={`text-xs font-medium ${getAvatarClassFromName(
                              row.full_name
                            )}`}
                          >
                            {getInitials(row.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {row.full_name}
                          </p>
                          <RoleBadge role={row.role} />
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label={`Menu aksi untuk ${row.full_name}`}
                              className="h-10 w-10"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => setDetailUser(row)}
                              className="min-h-10 cursor-pointer gap-2 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat detail
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setEditingUser(row)}
                              className="min-h-10 cursor-pointer gap-2 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingUser(row)}
                              className="min-h-10 cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <p className="truncate text-muted-foreground">{row.email || "-"}</p>
                      <p className="text-muted-foreground">{subRoleText}</p>
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!hideSchoolColumn && (
                          <Badge
                            variant="outline"
                            className="border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {row.school_name}
                          </Badge>
                        )}
                        <PhoneCell
                          phone={row.phone}
                          onAddPhone={() => setEditingUser(row)}
                        />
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

      {/* Sheet Detail Pengguna (Drawer Kanan) */}
      <Sheet open={!!detailUser} onOpenChange={(open) => !open && setDetailUser(null)}>
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          {detailUser && (
            <>
              <SheetHeader className="border-b border-border pb-4 text-left">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 shrink-0 rounded-full border border-border">
                    <AvatarFallback
                      className={`text-sm font-medium ${getAvatarClassFromName(
                        detailUser.full_name
                      )}`}
                    >
                      {getInitials(detailUser.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 space-y-1">
                    <SheetTitle className="truncate text-lg font-medium">
                      {detailUser.full_name}
                    </SheetTitle>
                    <RoleBadge role={detailUser.role} />
                  </div>
                </div>
                <SheetDescription className="mt-2 text-xs">
                  Dibuat pada {formatCreatedDate(detailUser.created_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-2 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Email</p>
                  <p className="text-sm text-foreground">{detailUser.email || "-"}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Nomor HP</p>
                  <div>
                    <PhoneCell
                      phone={detailUser.phone}
                      onAddPhone={() => {
                        const target = detailUser;
                        setDetailUser(null);
                        setEditingUser(target);
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {detailUser.role?.toLowerCase() === "admin"
                      ? "Tugas"
                      : "Kompetensi keahlian"}
                  </p>
                  <p className="text-sm text-foreground">
                    {detailUser.role?.toLowerCase() === "admin"
                      ? "Pengelola sekolah"
                      : detailUser.position?.trim() || "Umum"}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Sekolah</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                    >
                      {detailUser.school_name}
                    </Badge>
                    {detailUser.school_code && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {detailUser.school_code}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <SheetFooter className="border-t border-border pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const target = detailUser;
                    setDetailUser(null);
                    setDeletingUser(target);
                  }}
                  className="min-h-10 text-destructive hover:text-destructive"
                >
                  Hapus
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const target = detailUser;
                    setDetailUser(null);
                    setEditingUser(target);
                  }}
                  className="min-h-10"
                >
                  Edit
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* MODAL TAMBAH USER BARU */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={onSubmitAdd}>
            <DialogHeader>
              <DialogTitle className="text-lg font-medium">Tambah guru baru</DialogTitle>
              <DialogDescription className="text-xs">
                Daftarkan pengguna baru ke database Jurnal Mengajar untuk sekolah ini.
              </DialogDescription>
            </DialogHeader>

            {errorMsg && (
              <div className="my-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                {errorMsg}
              </div>
            )}

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="add-name" className="text-xs">
                  Nama lengkap
                </Label>
                <Input
                  id="add-name"
                  required
                  value={addFullName}
                  onChange={(e) => setAddFullName(e.target.value)}
                  placeholder="Contoh: Ahmad Subagja, S.Pd."
                  className="h-9 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="add-email" className="text-xs">
                    Email
                  </Label>
                  <Input
                    id="add-email"
                    type="email"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="email@sekolah.sch.id"
                    className="h-9 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-phone" className="text-xs">
                    Nomor HP
                  </Label>
                  <Input
                    id="add-phone"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    placeholder="0812..."
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="add-role" className="text-xs">
                    Peran
                  </Label>
                  <Select value={addRole} onValueChange={setAddRole}>
                    <SelectTrigger id="add-role" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="guru" className="text-xs">
                        Guru pengajar
                      </SelectItem>
                      <SelectItem value="admin" className="text-xs">
                        Admin sekolah
                      </SelectItem>
                      <SelectItem value="pending_guru" className="text-xs">
                        Pending guru
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-position" className="text-xs">
                    Kompetensi keahlian
                  </Label>
                  <Input
                    id="add-position"
                    value={addPosition}
                    onChange={(e) => setAddPosition(e.target.value)}
                    placeholder="Contoh: Matematika"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {connectedSchools.length > 0 && (
                <div className="space-y-1.5">
                  <Label htmlFor="add-school" className="text-xs">
                    Pilih sekolah penempatan *
                  </Label>
                  <Select value={addSchoolId} onValueChange={setAddSchoolId}>
                    <SelectTrigger id="add-school" className="h-9 w-full truncate text-left text-xs">
                      <SelectValue placeholder="Pilih sekolah terhubung" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[260px] max-w-[380px]">
                      {connectedSchools.map((s) => (
                        <SelectItem
                          key={s.id}
                          value={s.id}
                          textValue={s.name}
                          className="cursor-pointer py-2"
                        >
                          <div className="flex max-w-[320px] min-w-0 flex-col text-left">
                            <span className="truncate text-xs font-medium text-foreground">
                              {s.name}
                            </span>
                            <span className="truncate font-mono text-[10px] text-muted-foreground">
                              Kode: {s.code.length > 20 ? `${s.code.slice(0, 8)}...${s.code.slice(-6)}` : s.code}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="min-h-10 sm:min-h-9"
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-h-10 sm:min-h-9">
                {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT USER */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={onSubmitEdit}>
            <DialogHeader>
              <DialogTitle className="text-lg font-medium">Edit pengguna &amp; peran</DialogTitle>
              <DialogDescription className="text-xs">
                Perbarui data dan peran pengguna ini di Jurnal Mengajar.
              </DialogDescription>
            </DialogHeader>

            {errorMsg && (
              <div className="my-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                {errorMsg}
              </div>
            )}

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name" className="text-xs">
                  Nama lengkap
                </Label>
                <Input
                  id="edit-name"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-email" className="text-xs">
                    Email
                  </Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-phone" className="text-xs">
                    Nomor HP
                  </Label>
                  <Input
                    id="edit-phone"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-role" className="text-xs">
                    Peran
                  </Label>
                  <Select value={editRole} onValueChange={setEditRole}>
                    <SelectTrigger id="edit-role" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="guru" className="text-xs">
                        Guru pengajar
                      </SelectItem>
                      <SelectItem value="admin" className="text-xs">
                        Admin sekolah
                      </SelectItem>
                      <SelectItem value="pending_guru" className="text-xs">
                        Pending guru
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-position" className="text-xs">
                    Kompetensi keahlian
                  </Label>
                  <Input
                    id="edit-position"
                    value={editPosition}
                    onChange={(e) => setEditPosition(e.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {connectedSchools.length > 0 && (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-school" className="text-xs">
                    Pilih sekolah penempatan
                  </Label>
                  <Select value={editSchoolId} onValueChange={setEditSchoolId}>
                    <SelectTrigger id="edit-school" className="h-9 w-full truncate text-left text-xs">
                      <SelectValue placeholder="Pilih sekolah terhubung" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[260px] max-w-[380px]">
                      {connectedSchools.map((s) => (
                        <SelectItem
                          key={s.id}
                          value={s.id}
                          textValue={s.name}
                          className="cursor-pointer py-2"
                        >
                          <div className="flex max-w-[320px] min-w-0 flex-col text-left">
                            <span className="truncate text-xs font-medium text-foreground">
                              {s.name}
                            </span>
                            <span className="truncate font-mono text-[10px] text-muted-foreground">
                              Kode: {s.code.length > 20 ? `${s.code.slice(0, 8)}...${s.code.slice(-6)}` : s.code}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
                className="min-h-10 sm:min-h-9"
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-h-10 sm:min-h-9">
                {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                Simpan perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG KONFIRMASI HAPUS */}
      <AlertDialog open={!!deletingUser} onOpenChange={(open) => !open && setDeletingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengguna?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus{" "}
              <strong className="text-foreground">{deletingUser?.full_name}</strong> dari database
              Jurnal Mengajar? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} className="min-h-10">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                onConfirmDelete();
              }}
              disabled={isSubmitting}
              className="min-h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
