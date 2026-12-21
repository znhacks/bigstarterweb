"use client";

import * as React from "react";
import {
  Search,
  Crown,
  MoreHorizontal,
  UserPlus,
  Key,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  Mail,
  UserCog,
  Trash2,
  Send,
  X
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "@/components/ui/sheet";

import { useOrganizationMembers, type Member, type Role } from "./logic";

const INVITE_VALIDITY_DAYS = 7;

function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0][0].toUpperCase();
}

function formatInviteDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function getRemainingValidityLabel(dateStr: string): string {
  const created = new Date(dateStr);
  if (Number.isNaN(created.getTime())) return `Berlaku ${INVITE_VALIDITY_DAYS} hari`;
  const expiresAt = new Date(created.getTime() + INVITE_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
  const diffMs = expiresAt.getTime() - Date.now();
  if (diffMs <= 0) return "Kedaluwarsa";
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return `Sisa ${daysLeft} hari`;
}

interface InvitePanelProps {
  idPrefix: string;
  inviteEmail: string;
  onInviteEmailChange: (value: string) => void;
  emailError: string | null;
  inviteRoleId: string;
  onInviteRoleChange: (value: string) => void;
  assignableRoles: Role[];
  isInviting: boolean;
  isLimitReached: boolean;
  onSubmit: (e: React.FormEvent) => void;
  orgSlug: string;
  isCodeRevealed: boolean;
  onToggleRevealCode: () => void;
  copiedCode: boolean;
  onCopyCode: () => void;
  isRegeneratingCode: boolean;
  onOpenRegenerateDialog: () => void;
  emailInputRef?: React.RefObject<HTMLInputElement | null>;
}

function InvitePanelContent({
  idPrefix,
  inviteEmail,
  onInviteEmailChange,
  emailError,
  inviteRoleId,
  onInviteRoleChange,
  assignableRoles,
  isInviting,
  isLimitReached,
  onSubmit,
  orgSlug,
  isCodeRevealed,
  onToggleRevealCode,
  copiedCode,
  onCopyCode,
  isRegeneratingCode,
  onOpenRegenerateDialog,
  emailInputRef
}: InvitePanelProps) {
  const emailInputId = `${idPrefix}-invite-email`;
  const roleSelectId = `${idPrefix}-invite-role`;

  return (
    <div className="space-y-5">
      {isLimitReached && (
        <div
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300"
        >
          Slot admin penuh. Hapus admin atau tingkatkan paket untuk mengundang lagi.
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor={emailInputId} className="text-xs font-medium text-foreground">
            Email
          </Label>
          <Input
            ref={emailInputRef}
            id={emailInputId}
            type="email"
            placeholder="nama@jurnal.com"
            value={inviteEmail}
            onChange={(e) => onInviteEmailChange(e.target.value)}
            disabled={isInviting || isLimitReached}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? `${emailInputId}-error` : undefined}
            className="h-10 bg-background text-sm"
          />
          {emailError && (
            <p id={`${emailInputId}-error`} className="text-xs text-destructive">
              {emailError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={roleSelectId} className="text-xs font-medium text-foreground">
            Peran
          </Label>
          <Select
            value={inviteRoleId}
            onValueChange={onInviteRoleChange}
            disabled={isInviting || isLimitReached}
          >
            <SelectTrigger id={roleSelectId} className="h-10 w-full bg-background text-sm">
              <SelectValue placeholder="Pilih peran" />
            </SelectTrigger>
            <SelectContent>
              {assignableRoles.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="submit"
          disabled={isInviting || isLimitReached}
          className="min-h-10 w-full text-sm font-medium"
        >
          {isInviting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isInviting ? "Mengirim..." : "Kirim undangan"}
        </Button>
      </form>

      {orgSlug && (
        <>
          <div className="relative flex items-center py-0.5">
            <Separator className="flex-1" />
            <span className="px-3 text-xs text-muted-foreground">atau</span>
            <Separator className="flex-1" />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Kode undangan</h3>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex h-10 min-w-0 flex-1 items-center rounded-lg border border-border bg-muted/40 px-3 font-mono text-xs font-medium text-foreground">
                <span className="truncate tracking-widest select-all">
                  {isCodeRevealed ? orgSlug : "••••••••"}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isLimitReached}
                onClick={onToggleRevealCode}
                aria-label={isCodeRevealed ? "Sembunyikan kode undangan" : "Tampilkan kode undangan"}
                className="h-10 w-10 shrink-0"
              >
                {isCodeRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isLimitReached}
                onClick={onCopyCode}
                aria-label="Salin kode undangan"
                className="h-10 w-10 shrink-0"
              >
                {copiedCode ? (
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isLimitReached || isRegeneratingCode}
                onClick={onOpenRegenerateDialog}
                aria-label="Buat ulang kode undangan"
                className="h-10 w-10 shrink-0"
              >
                <RefreshCw className={`h-4 w-4 ${isRegeneratingCode ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MembersSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-4 w-48" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <div className="flex gap-4 border-b border-border pb-2.5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
          <div className="space-y-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-border p-3.5"
              >
                <div className="flex items-center gap-3.5">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-52" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20 rounded-md" />
              </div>
            ))}
          </div>
        </div>

        <div className="hidden rounded-xl border border-border p-5 lg:block">
          <Skeleton className="mb-4 h-5 w-28" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrganizationMembers() {
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [memberToChangeRole, setMemberToChangeRole] = React.useState<Member | null>(null);
  const [selectedNewRoleId, setSelectedNewRoleId] = React.useState<string>("");
  const [isUpdatingRole, setIsUpdatingRole] = React.useState(false);
  const [resendingInviteId, setResendingInviteId] = React.useState<string | null>(null);

  const desktopEmailInputRef = React.useRef<HTMLInputElement | null>(null);
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);

  const {
    activeOrgId,
    currentUserId,
    orgName,
    orgSlug,
    members,
    pendingInvites,
    maxUsers,
    inviteEmail,
    setInviteEmail,
    inviteRoleId,
    setInviteRoleId,
    isLoading,
    isInviting,
    alertMessage,
    setAlertMessage,
    memberToDelete,
    setMemberToDelete,
    handleRoleChange,
    handleConfirmRemoveMember,
    handleCancelInvitation,
    handleInviteSubmit,
    isLimitReached,
    canInvite,
    canRemoveMember,
    assignableRoles,
    canManageMember,
    searchQuery,
    setSearchQuery,
    handleLoadMore,
    hasMore,
    isFetchingMore,
    isCodeRevealed,
    setIsCodeRevealed,
    isRegeneratingCode,
    showRegenerateDialog,
    setShowRegenerateDialog,
    handleRegenerateCode
  } = useOrganizationMembers();

  // Debounce pencarian 300ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sinkronkan feedback dari logic hook menjadi toast Sonner
  React.useEffect(() => {
    if (!alertMessage) return;
    if (alertMessage.variant === "destructive") {
      toast.error(alertMessage.title, {
        description: alertMessage.description
      });
    } else if (
      alertMessage.title === "Undangan Berhasil" ||
      alertMessage.title === "Invitation Ready"
    ) {
      toast.success("Undangan terkirim", {
        description: alertMessage.description
      });
      setMobileSheetOpen(false);
    } else {
      toast.success(alertMessage.title, {
        description: alertMessage.description
      });
    }
    setAlertMessage(null);
  }, [alertMessage, setAlertMessage]);

  React.useEffect(() => {
    if (!loadMoreRef.current || !hasMore || isFetchingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [loadMoreRef, hasMore, isFetchingMore, handleLoadMore]);

  const filteredMembers = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [members, debouncedSearch]);

  const usedSlots = members.length;
  const remainingSlots = Math.max(0, maxUsers - usedSlots);

  const handleCopyCode = async () => {
    if (!orgSlug) return;
    try {
      await navigator.clipboard.writeText(orgSlug);
      setCopiedCode(true);
      toast.success("Kode disalin");
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error("Gagal menyalin kode");
    }
  };

  const handleValidatedInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inviteEmail.trim();
    if (!trimmed) {
      setEmailError("Email wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Masukkan alamat email yang valid.");
      return;
    }
    setEmailError(null);
    handleInviteSubmit(e);
  };

  const handleResendInvite = async (inviteId: string, email: string, roleId: string | null) => {
    if (!activeOrgId) return;
    const fallbackRoleId = roleId || inviteRoleId || assignableRoles[0]?.id;
    if (!fallbackRoleId) return;

    setResendingInviteId(inviteId);
    try {
      const response = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          roleId: fallbackRoleId,
          orgName,
          tenantId: activeOrgId,
          tenantSlug: orgSlug
        })
      });
      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || resData.message || "Gagal mengirim ulang undangan.");
      }
      toast.success("Undangan terkirim", {
        description: `Undangan dikirim ulang ke ${email}.`
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Gagal mengirim ulang undangan.";
      toast.error("Gagal mengirim ulang", { description: msg });
    } finally {
      setResendingInviteId(null);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!memberToChangeRole || !selectedNewRoleId) return;
    setIsUpdatingRole(true);
    try {
      await handleRoleChange(memberToChangeRole.id, selectedNewRoleId);
      setMemberToChangeRole(null);
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const focusInviteForm = () => {
    if (window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    } else {
      desktopEmailInputRef.current?.focus();
    }
  };

  if (isLoading) {
    return <MembersSkeleton />;
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* A. Header Halaman */}
      <header className="space-y-0.5">
        <h1 className="text-lg font-medium tracking-tight text-foreground">Kelola Anggota</h1>
        <p className="text-sm text-muted-foreground">{orgName}</p>
      </header>

      {/* Responsif < lg: Tombol Undang membuka Sheet */}
      {canInvite && (
        <div className="lg:hidden">
          <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
            <SheetTrigger asChild>
              <Button type="button" className="min-h-10 w-full gap-2 text-sm font-medium">
                <UserPlus className="h-4 w-4" />
                Undang
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-xl px-5 pb-6">
              <SheetHeader className="px-0 text-left">
                <SheetTitle className="text-lg font-medium">Undang</SheetTitle>
                <SheetDescription className="text-xs">
                  Kirim undangan melalui email atau bagikan kode undangan sekolah.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-2">
                <InvitePanelContent
                  idPrefix="mobile"
                  inviteEmail={inviteEmail}
                  onInviteEmailChange={(val) => {
                    setInviteEmail(val);
                    if (emailError) setEmailError(null);
                  }}
                  emailError={emailError}
                  inviteRoleId={inviteRoleId}
                  onInviteRoleChange={setInviteRoleId}
                  assignableRoles={assignableRoles}
                  isInviting={isInviting}
                  isLimitReached={isLimitReached}
                  onSubmit={handleValidatedInviteSubmit}
                  orgSlug={orgSlug}
                  isCodeRevealed={isCodeRevealed}
                  onToggleRevealCode={() => setIsCodeRevealed(!isCodeRevealed)}
                  copiedCode={copiedCode}
                  onCopyCode={handleCopyCode}
                  isRegeneratingCode={isRegeneratingCode}
                  onOpenRegenerateDialog={() => setShowRegenerateDialog(true)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      )}

      {/* B. Grid Dua Kolom */}
      <div
        className={`grid grid-cols-1 items-start gap-6 ${canInvite ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""
          }`}
      >
        {/* KOLOM KIRI: Daftar Admin & Undangan */}
        <div className="min-w-0 space-y-4">
          <Tabs defaultValue="active" className="w-full space-y-4">
            <TabsList className="h-auto w-full justify-start gap-6 rounded-none border-b border-border bg-transparent p-0">
              <TabsTrigger
                value="active"
                className="min-h-10 rounded-none border-b-2 border-transparent bg-transparent px-1 pb-2.5 text-sm font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground"
              >
                Anggota
              </TabsTrigger>
              <TabsTrigger
                value="pending"
                className="min-h-10 rounded-none border-b-2 border-transparent bg-transparent px-1 pb-2.5 text-sm font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground"
              >
                Undangan tertunda
              </TabsTrigger>
            </TabsList>

            {/* Tab Anggota */}
            <TabsContent value="active" className="mt-0 space-y-3 focus-visible:outline-none">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Cari nama atau email"
                  aria-label="Cari nama atau email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 bg-background pr-9 pl-9 text-sm [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {filteredMembers.length === 0 ? (
                  <div className="rounded-xl border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                    {debouncedSearch.trim()
                      ? "Tidak ada admin yang cocok dengan pencarian Anda."
                      : "Belum ada Anggota."}
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isOwner = member.roleName.toLowerCase() === "owner";
                    const isCurrentUser = !!currentUserId && member.userId === currentUserId;
                    const showActions = !isOwner && (canManageMember(member) || canRemoveMember(member));

                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <Avatar className="h-9 w-9 shrink-0 rounded-full border border-border">
                            {member.avatarUrl && (
                              <AvatarImage
                                src={member.avatarUrl}
                                alt={member.name}
                                className="object-cover"
                              />
                            )}
                            <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-foreground">
                                {member.name}
                              </span>
                              {isCurrentUser && (
                                <Badge
                                  variant="secondary"
                                  className="h-5 shrink-0 px-1.5 text-[11px] font-medium"
                                >
                                  Anda
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isOwner ? (
                            <Badge
                              variant="secondary"
                              className="gap-1.5 border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary select-none"
                            >
                              <Crown className="h-3.5 w-3.5" />
                              {member.roleName}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="px-2.5 py-1 text-xs font-medium">
                              {member.roleName}
                            </Badge>
                          )}

                          {showActions && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Aksi untuk ${member.name}`}
                                  className="h-10 w-10 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                {canManageMember(member) && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setMemberToChangeRole(member);
                                      setSelectedNewRoleId(member.roleId || "");
                                    }}
                                    className="min-h-10 cursor-pointer gap-2"
                                  >
                                    <UserCog className="h-4 w-4" />
                                    Ubah peran
                                  </DropdownMenuItem>
                                )}
                                {canRemoveMember(member) && (
                                  <DropdownMenuItem
                                    onClick={() => setMemberToDelete(member)}
                                    className="min-h-10 cursor-pointer gap-2 text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Hapus dari tim
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {remainingSlots > 0 && !debouncedSearch.trim() && (
                  <div className="flex items-center gap-3.5 rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                      <UserPlus className="h-4 w-4" />
                    </div>
                    <span>{remainingSlots} slot anggota tersedia</span>
                  </div>
                )}

                {hasMore && (
                  <div ref={loadMoreRef} className="flex justify-center py-3">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Tab Undangan Tertunda */}
            <TabsContent value="pending" className="mt-0 space-y-2.5 focus-visible:outline-none">
              {pendingInvites.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
                    <Mail className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-foreground">Kosong</p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                    Undangan dikirim akan tampil di sini sampai diterima atau kedaluwarsa
                  </p>
                  {canInvite && !isLimitReached && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={focusInviteForm}
                      className="mt-4 min-h-10 gap-2 text-sm"
                    >
                      <UserPlus className="h-4 w-4" />
                      Undang
                    </Button>
                  )}
                </div>
              ) : (
                pendingInvites.map((invite) => {
                  const isResending = resendingInviteId === invite.id;
                  return (
                    <div
                      key={invite.id}
                      className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
                          <Mail className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-foreground">
                              {invite.email}
                            </span>
                            <Badge variant="secondary" className="h-5 px-2 text-[11px] font-medium">
                              {invite.roleName}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Dikirim {formatInviteDate(invite.created_at)} ·{" "}
                            {getRemainingValidityLabel(invite.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isResending}
                          onClick={() =>
                            handleResendInvite(invite.id, invite.email, invite.roleId)
                          }
                          className="min-h-10 flex-1 gap-1.5 px-3 text-xs sm:min-h-9 sm:flex-initial"
                        >
                          {isResending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          Kirim ulang
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => handleCancelInvitation(invite.id, invite.email)}
                          className="min-h-10 flex-1 px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-h-9 sm:flex-initial"
                        >
                          Batalkan
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* KOLOM KANAN: Kartu Undang (Desktop >= lg, sticky) */}
        {canInvite && (
          <aside className="hidden rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6 lg:block">
            <h2 className="mb-4 text-base font-medium text-foreground">Undang</h2>
            <InvitePanelContent
              idPrefix="desktop"
              inviteEmail={inviteEmail}
              onInviteEmailChange={(val) => {
                setInviteEmail(val);
                if (emailError) setEmailError(null);
              }}
              emailError={emailError}
              inviteRoleId={inviteRoleId}
              onInviteRoleChange={setInviteRoleId}
              assignableRoles={assignableRoles}
              isInviting={isInviting}
              isLimitReached={isLimitReached}
              onSubmit={handleValidatedInviteSubmit}
              orgSlug={orgSlug}
              isCodeRevealed={isCodeRevealed}
              onToggleRevealCode={() => setIsCodeRevealed(!isCodeRevealed)}
              copiedCode={copiedCode}
              onCopyCode={handleCopyCode}
              isRegeneratingCode={isRegeneratingCode}
              onOpenRegenerateDialog={() => setShowRegenerateDialog(true)}
              emailInputRef={desktopEmailInputRef}
            />
          </aside>
        )}
      </div>

      {/* Dialog Ubah Peran */}
      <Dialog
        open={!!memberToChangeRole}
        onOpenChange={(open) => !open && setMemberToChangeRole(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium">Ubah peran admin</DialogTitle>
            <DialogDescription className="text-sm">
              Pilih peran baru untuk {memberToChangeRole?.name} ({memberToChangeRole?.email}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="change-role-select" className="text-xs font-medium">
              Peran
            </Label>
            <Select
              value={selectedNewRoleId}
              onValueChange={setSelectedNewRoleId}
              disabled={isUpdatingRole}
            >
              <SelectTrigger id="change-role-select" className="h-10 w-full">
                <SelectValue placeholder="Pilih peran" />
              </SelectTrigger>
              <SelectContent>
                {assignableRoles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMemberToChangeRole(null)}
              disabled={isUpdatingRole}
              className="min-h-10"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirmRoleChange}
              disabled={
                isUpdatingRole ||
                !selectedNewRoleId ||
                selectedNewRoleId === memberToChangeRole?.roleId
              }
              className="min-h-10"
            >
              {isUpdatingRole && <Loader2 className="h-4 w-4 animate-spin" />}
              {isUpdatingRole ? "Menyimpan..." : "Simpan peran"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Konfirmasi Hapus Admin */}
      <AlertDialog
        open={!!memberToDelete}
        onOpenChange={(open) => !open && setMemberToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus admin dari tim?</AlertDialogTitle>
            <AlertDialogDescription>
              {memberToDelete?.name} ({memberToDelete?.email}) tidak akan lagi memiliki akses ke
              dashboard sekolah ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-10">Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRemoveMember}
              className="min-h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus dari tim
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog Konfirmasi Buat Ulang Kode Undangan */}
      <AlertDialog open={showRegenerateDialog} onOpenChange={setShowRegenerateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Buat ulang kode undangan?</AlertDialogTitle>
            <AlertDialogDescription>
              Kode lama akan langsung tidak berlaku. Calon admin baru harus menggunakan kode terbaru
              untuk bergabung ke sekolah Anda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRegeneratingCode} className="min-h-10">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleRegenerateCode();
              }}
              disabled={isRegeneratingCode}
              className="min-h-10"
            >
              {isRegeneratingCode && <Loader2 className="h-4 w-4 animate-spin" />}
              {isRegeneratingCode ? "Membuat..." : "Buat kode baru"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
