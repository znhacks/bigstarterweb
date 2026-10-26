"use client";

import * as React from "react";
import {
  MoreVertical,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Mail,
  Ban,
  ShieldAlert,
  Search,
  Copy,
  Check,
  Key,
  Eye,
  EyeOff,
  RefreshCw
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
// Impor Shadcn Avatar jika tersedia di project Anda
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

import { useOrganizationMembers } from "./logic";

export function OrganizationMembers() {
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);

  const {
    t,
    activeOrgId,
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
    lastInviteLink,
    handleCopyPendingLink,
    handleRoleChange,
    handleConfirmRemoveMember,
    handleCancelInvitation,
    handleInviteSubmit,
    isLimitReached,
    canInvite,
    canRemove,
    canRemoveMember,
    assignableRoles,
    canManageMember,
    searchQuery,
    setSearchQuery,
    handleSearchSubmit,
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

  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);

  // Helper untuk membuat inisial nama (fallback avatar)
  const getInitials = (name: string) => {
    if (!name) return "?";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  };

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

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    );
  }



  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4">
      {/* SHADCN ALERT NOTIFICATION */}
      {alertMessage && (
        <Alert
          variant={alertMessage.variant === "destructive" ? "destructive" : "default"}
          className="border-border/80 relative flex items-start gap-3 rounded-xl border pe-10">
          {alertMessage.variant === "destructive" ? (
            <AlertCircle className="text-destructive mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <div className="space-y-1">
            <AlertTitle className="font-semibold">{alertMessage.title}</AlertTitle>
            <AlertDescription className="text-muted-foreground">
              {alertMessage.description}
            </AlertDescription>
          </div>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-muted-foreground hover:text-foreground absolute end-4 top-4 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </Alert>
      )}

      {/* KONSOLIDASI CARD */}
      <Card className="overflow-hidden py-0">
        <CardContent className="divide-border/60 divide-y p-0">
          {/* Section 1: Invite a Member */}
          {canInvite && (
            <div className="bg-muted/10 space-y-6 p-8">
              <div className="space-y-1">
                <h2 className="text-foreground text-xl font-semibold tracking-tight">
                  {t("inviteCard.title")}
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {t("inviteCard.desc")}
                </p>
              </div>

              {isLimitReached && (
                <Alert className="rounded-2xl border-amber-500/20 bg-amber-500/10 text-amber-600">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  <AlertTitle>{t("inviteCard.limitAlertTitle")}</AlertTitle>
                  <AlertDescription>
                    {t("inviteCard.limitAlertDesc", { max: maxUsers })}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleInviteSubmit} className={`space-y-4 ${isLimitReached ? "opacity-60 grayscale-[50%]" : ""}`}>
                <div className="flex w-full flex-col items-start gap-4 md:flex-row md:items-end">
                  <div className="w-full space-y-2 md:flex-1">
                    <label htmlFor="email" className="text-foreground text-sm font-semibold">
                      {t("inviteCard.email")}
                    </label>
                    <Input
                      id="email"
                      type="email"
                      required
                      placeholder="nama@jurnal.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      disabled={isInviting || isLimitReached}
                      className="border-border/80 bg-background h-10 focus-visible:ring-1"
                    />
                  </div>

                  <div className="w-full space-y-2 md:w-[160px]">
                    <label htmlFor="role" className="text-foreground text-sm font-semibold">
                      {t("inviteCard.role")}
                    </label>
                    <Select
                      value={inviteRoleId}
                      onValueChange={setInviteRoleId}
                      disabled={isInviting || isLimitReached}>
                      <SelectTrigger
                        id="role"
                        className="border-border/80 bg-background h-10 focus:ring-1">
                        <SelectValue placeholder={t("inviteCard.selectRole")} />
                      </SelectTrigger>
                      <SelectContent>
                        {assignableRoles.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={isInviting || isLimitReached || !inviteEmail.trim() || !inviteRoleId}
                    className="bg-foreground text-background hover:bg-foreground/90 inline-flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                    {isInviting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isInviting ? t("inviteCard.btnSending") : t("inviteCard.btnInvite")}
                  </Button>
                </div>
              </form>

              {lastInviteLink && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-primary/10 border border-primary/20 rounded-xl text-xs">
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-semibold text-primary">Tautan Undangan Siap Dibagikan</span>
                    <span className="text-muted-foreground truncate font-mono text-[11px]" title={lastInviteLink}>
                      {lastInviteLink}
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(lastInviteLink);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="shrink-0 h-8 gap-1.5 text-xs">
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLink ? "Tersalin!" : "Salin Tautan"}
                  </Button>
                </div>
              )}

              {/* Sub-section: Kode Undangan */}
              {orgSlug && (
                <div className="border-t border-border/60 bg-muted/20 p-4 rounded-xl space-y-2 mt-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Key className="h-4 w-4 text-emerald-600" /> Kode Undangan
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Bagikan kode ini ke anggota baru agar mereka dapat bergabung saat melakukan pendaftaran.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
                      <div className="flex h-9 items-center justify-between gap-2.5 rounded-lg border border-border/80 bg-background px-3 font-mono text-xs font-bold text-foreground">
                        <span className="tracking-wider select-all">
                          {isCodeRevealed ? orgSlug : "••••••••••••"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsCodeRevealed(!isCodeRevealed)}
                          className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
                          title={isCodeRevealed ? "Sembunyikan Kode" : "Tampilkan Kode"}>
                          {isCodeRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isLimitReached}
                        onClick={() => {
                          navigator.clipboard.writeText(orgSlug);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 2000);
                        }}
                        className="h-9 w-9 shrink-0"
                        title={copiedCode ? "Tersalin!" : "Salin Kode"}>
                        {copiedCode ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      {canInvite && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={isRegeneratingCode}
                          onClick={() => setShowRegenerateDialog(true)}
                          className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0"
                          title="Generate Kode Baru">
                          <RefreshCw className={`h-4 w-4 ${isRegeneratingCode ? "animate-spin" : ""}`} />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 2: Manage Members List */}
          <div className="space-y-6 p-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <h2 className="text-foreground text-xl font-semibold tracking-tight">
                  {t("title")} ({orgName})
                </h2>
                <p className="text-muted-foreground text-sm">{t("subTitle")}</p>
              </div>
              <div className="bg-muted text-foreground/80 h-fit shrink-0 rounded-xl border px-4 py-2 text-xs font-medium">
                {t("limit", { count: members.length, max: maxUsers })}
              </div>
            </div>

            {/* Pencarian */}
            <form onSubmit={handleSearchSubmit} className="flex max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="text-muted-foreground absolute top-2.5 left-3 h-4 w-4" />
                <Input
                  placeholder="Cari nama anggota..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-border/80 h-10 pl-9 focus-visible:ring-1"
                />
              </div>
              <Button type="submit" size="sm" className="h-10 px-4">
                Cari
              </Button>
            </form>

            <Tabs defaultValue="active" className="w-full space-y-6">
              <TabsList className="h-auto w-full justify-start rounded-none border-b bg-transparent p-0">
                <TabsTrigger
                  value="active"
                  className="data-[state=active]:border-b-foreground rounded-none border-b-2 border-transparent bg-transparent px-1 pb-3 text-sm font-medium shadow-none transition-all data-[state=active]:bg-transparent">
                  {t("tabs.active")}
                </TabsTrigger>
                <TabsTrigger
                  value="pending"
                  className="data-[state=active]:border-b-foreground text-muted-foreground rounded-none border-b-2 border-transparent bg-transparent px-1 pb-3 text-sm font-medium shadow-none transition-all data-[state=active]:bg-transparent">
                  {t("tabs.pending")} ({pendingInvites.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="mt-0 focus-visible:outline-none">
                <div className="max-h-[350px] space-y-3 overflow-y-auto pr-2">
                  {members.length === 0 ? (
                    <div className="text-muted-foreground py-6 text-center text-sm">
                      {t("placeholders.noActive")}
                    </div>
                  ) : (
                    members.map((member) => (
                      <div
                        key={member.id}
                        className="border-border/60 bg-card hover:bg-accent/5 flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors">
                        <div className="flex items-center gap-4">
                          {/* Rendering Avatar Pengguna */}
                          <Avatar className="border-border/60 h-10 w-10 shrink-0 rounded-lg border">
                            {member.avatarUrl && (
                              <AvatarImage
                                src={member.avatarUrl}
                                alt={member.name}
                                className="object-cover"
                              />
                            )}
                            <AvatarFallback className="bg-muted text-muted-foreground rounded-lg text-xs font-semibold">
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col">
                            <span className="text-foreground truncate text-sm font-semibold">
                              {member.name}
                            </span>
                            <span className="text-muted-foreground truncate text-xs">
                              {member.email}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {canManageMember(member) ? (
                            <>
                              <Select
                                value={member.roleId ?? undefined}
                                onValueChange={(val: string) => handleRoleChange(member.id, val)}>
                                <SelectTrigger className="border-border/80 h-9 w-[110px] text-sm focus:ring-1">
                                  <SelectValue placeholder="Select Role" />
                                </SelectTrigger>
                                <SelectContent>
                                  {assignableRoles.map((r) => (
                                    <SelectItem key={r.id} value={r.id}>
                                      {r.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              {canRemoveMember(member) && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-muted-foreground h-9 w-9">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-40">
                                    <DropdownMenuItem
                                      onClick={() => setMemberToDelete(member)}
                                      className="text-destructive focus:text-destructive flex cursor-pointer items-center gap-2">
                                      <Trash2 className="h-4 w-4" />
                                      Remove member
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </>
                          ) : (
                            <div className="border-border/40 bg-muted/30 text-muted-foreground flex h-9 w-[110px] items-center justify-between rounded-lg border px-3 py-1 text-sm select-none">
                              <span>{member.roleName}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}

                  {/* Elemen Trigger untuk Infinite Scroll */}
                  {hasMore && (
                    <div ref={loadMoreRef} className="flex justify-center py-4">
                      <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" />
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="pending" className="mt-0 focus-visible:outline-none">
                <div className="max-h-[350px] space-y-3 overflow-y-auto pr-2">
                  {pendingInvites.length === 0 ? (
                    <div className="text-muted-foreground py-10 text-center text-sm">
                      {t("placeholders.noPending")}
                    </div>
                  ) : (
                    pendingInvites.map((invite) => (
                      <div
                        key={invite.id}
                        className="border-border/60 bg-card flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="bg-muted border-border/60 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                            <Mail className="text-muted-foreground h-5 w-5" />
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <span className="text-foreground truncate text-sm font-semibold">
                              {invite.email}
                            </span>
                            <span className="text-muted-foreground truncate text-xs">
                              {t("placeholders.invitedTo")} {invite.roleName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={() => handleCopyPendingLink(invite.id)}
                            className="h-8 px-2.5 text-xs gap-1.5 border-border/80"
                            title="Salin tautan pendaftaran untuk anggota">
                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="hidden sm:inline">Salin Tautan</span>
                          </Button>
                          <div className="border-border/40 bg-muted/20 text-muted-foreground flex h-8 items-center justify-between rounded-lg border px-2.5 text-xs select-none">
                            {t("placeholders.statusPending")}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            type="button"
                            onClick={() => handleCancelInvitation(invite.id, invite.email)}
                            className="text-muted-foreground hover:text-destructive h-8 w-8"
                            title="Batalkan Undangan">
                            <Ban className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* SHADCN DIALOG KONFIRMASI HAPUS ANGGOTA */}
      <AlertDialog
        open={!!memberToDelete}
        onOpenChange={(open) => !open && setMemberToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("dialogDelete.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("dialogDelete.desc", {
                name: memberToDelete?.name || "",
                email: memberToDelete?.email || ""
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dialogDelete.btnCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRemoveMember}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {t("dialogDelete.btnRemove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* SHADCN DIALOG KONFIRMASI REGENERATE KODE UNDANGAN */}
      <AlertDialog
        open={showRegenerateDialog}
        onOpenChange={setShowRegenerateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Buat Kode Undangan Baru?</AlertDialogTitle>
            <AlertDialogDescription>
              Kode undangan lama akan dinonaktifkan dan tidak dapat digunakan lagi untuk bergabung. Anggota baru harus menggunakan kode baru ini untuk mendaftar atau bergabung ke sekolah Anda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRegeneratingCode}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleRegenerateCode();
              }}
              disabled={isRegeneratingCode}
              className="bg-primary text-primary-foreground">
              {isRegeneratingCode ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  Membuat...
                </>
              ) : (
                "Ya, Buat Kode Baru"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
