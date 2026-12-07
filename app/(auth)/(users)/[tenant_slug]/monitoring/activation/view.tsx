"use client";

import * as React from "react";
import { useState } from "react";
import {
  KeyRound,
  Check,
  Copy,
  Trash2,
  ChevronDown,
  Sparkles,
  Eye,
  EyeOff,
  MoreHorizontal,
  Plus,
  Loader2
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import {
  generateJurnalActivationCode,
  deleteJurnalActivationCode,
  getSchoolDataAction,
  updateSchoolDataAction,
  getJurnalActivationCodeData,
  updateCodeTierAction
} from "./actions";

interface CodeItem {
  code: string;
  status: boolean;
  isPro?: boolean;
  tier?: "free" | "pro" | "ultra";
  isUsed: boolean;
  schoolName: string | null;
}

interface ActivationViewProps {
  tenantSlug: string;
  initialCodes: CodeItem[];
  tenantName: string;
  tenantId: string;
  rawSchoolCode: string;
  hasPro: boolean;
  tenantTier?: "free" | "pro" | "ultra" | "enterprise";
}

type FilterTab = "all" | "connected" | "unconnected";

function formatMaskedCode(code: string): string {
  const dashIdx = code.indexOf("-");
  if (dashIdx > 0) {
    const prefix = code.slice(0, dashIdx);
    return `${prefix} - ••••`;
  }
  return "••••••••";
}

function SchoolDataForm({ code, t }: { code: string; t: (key: string) => string }) {
  const [data, setData] = useState({ name: "", address: "", phone: "", max_teachers: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  React.useEffect(() => {
    async function loadData() {
      setLoading(true);
      const res = await getSchoolDataAction(code);
      if (res.success && res.data) {
        setData({
          name: res.data.name || "",
          address: res.data.address || "",
          phone: res.data.phone || "",
          max_teachers: res.data.max_teachers || 0
        });
      }
      setLoading(false);
    }
    loadData();
  }, [code]);

  const handleSave = async () => {
    setSaving(true);
    const res = await updateSchoolDataAction(code, data);
    if (res.success) {
      toast.success(t("successUpdateData"));
    } else {
      toast.error(res.error || t("errorUpdateData"));
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="mt-3 border-t border-border pt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Memuat data sekolah...</span>
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-border pt-3">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className="flex w-full items-center gap-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md py-1"
      >
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
        />
        <span>{t("previewTitle")}</span>
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`school-name-${code}`} className="text-xs">
                {t("fieldSchoolName")}
              </Label>
              <Input
                id={`school-name-${code}`}
                value={data.name}
                onChange={(e) => setData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder={t("fieldSchoolName")}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`school-phone-${code}`} className="text-xs">
                {t("fieldPhone")}
              </Label>
              <Input
                id={`school-phone-${code}`}
                value={data.phone}
                onChange={(e) => setData((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder={t("fieldPhone")}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`school-address-${code}`} className="text-xs">
                {t("fieldAddress")}
              </Label>
              <Input
                id={`school-address-${code}`}
                value={data.address}
                onChange={(e) => setData((prev) => ({ ...prev, address: e.target.value }))}
                placeholder={t("fieldAddress")}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`school-max-${code}`} className="text-xs">
                {t("fieldMaxTeacher")}
              </Label>
              <Input
                id={`school-max-${code}`}
                type="number"
                value={data.max_teachers}
                onChange={(e) =>
                  setData((prev) => ({ ...prev, max_teachers: parseInt(e.target.value, 10) || 0 }))
                }
                placeholder={t("fieldMaxTeacher")}
                className="h-9 text-sm"
              />
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving} size="sm" className="w-full sm:w-auto">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("buttonSaveData")}
          </Button>
        </div>
      )}
    </div>
  );
}

export function ActivationView({
  tenantSlug,
  initialCodes,
  tenantName,
  tenantId,
  hasPro,
  tenantTier = "free"
}: ActivationViewProps) {
  const router = useRouter();
  const t = useTranslations("metadata.users.activation");
  const [codes, setCodes] = useState<CodeItem[]>(initialCodes);
  const [currentHasPro, setCurrentHasPro] = useState(hasPro);
  const [currentTenantTier, setCurrentTenantTier] = useState<
    "free" | "pro" | "ultra" | "enterprise"
  >(tenantTier);
  const [currentTenantName, setCurrentTenantName] = useState(tenantName);
  const [loading, setLoading] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);
  const [updatingTierCode, setUpdatingTierCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [revealedCodes, setRevealedCodes] = useState<Record<string, boolean>>({});
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");

  const toggleReveal = (code: string) => {
    setRevealedCodes((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const refreshData = React.useCallback(async () => {
    try {
      const data = await getJurnalActivationCodeData(tenantSlug);
      if (data) {
        if (data.codes) setCodes(data.codes);
        if (data.hasPro !== undefined) setCurrentHasPro(data.hasPro);
        if (data.tenantTier) setCurrentTenantTier(data.tenantTier);
        if (data.tenantName) setCurrentTenantName(data.tenantName);
      }
    } catch (error) {
      console.error("Failed to refresh activation codes:", error);
    }
  }, [tenantSlug]);

  React.useEffect(() => {
    setCodes(initialCodes);
  }, [initialCodes]);

  React.useEffect(() => {
    setCurrentHasPro(hasPro);
  }, [hasPro]);

  React.useEffect(() => {
    if (tenantTier) setCurrentTenantTier(tenantTier);
  }, [tenantTier]);

  React.useEffect(() => {
    setCurrentTenantName(tenantName);
  }, [tenantName]);

  React.useEffect(() => {
    const handleAppRefresh = () => {
      refreshData();
    };
    window.addEventListener("app:refresh", handleAppRefresh);
    return () => {
      window.removeEventListener("app:refresh", handleAppRefresh);
    };
  }, [refreshData]);

  React.useEffect(() => {
    const channel = supabase
      .channel(`activation_refresh_test_${tenantId || tenantSlug}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "refresh_test"
        },
        () => {
          refreshData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId, tenantSlug, refreshData]);

  React.useEffect(() => {
    const channel = supabase
      .channel(`activation_realtime_${tenantSlug}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "schools"
        },
        () => {
          refreshData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tenants",
          filter: tenantId ? `id=eq.${tenantId}` : undefined
        },
        () => {
          refreshData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantSlug, tenantId, refreshData]);

  const handleGenerate = async (planType: "free" | "pro" | "ultra") => {
    setLoading(true);
    try {
      const res = await generateJurnalActivationCode(tenantSlug, planType);
      if (res.success && res.code) {
        setCodes((prev) => [
          ...prev,
          {
            code: res.code!,
            status: true,
            isPro: planType === "pro" || planType === "ultra",
            tier: planType,
            isUsed: false,
            schoolName: null
          }
        ]);
        toast.success(t("successCreate"));
        router.refresh();
      } else {
        toast.error(res.error || t("errorCreate"));
      }
    } catch {
      toast.error(t("errorSystem"));
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (codeObj: { code: string; status: boolean }) => {
    setTogglingCode(codeObj.code);
    const newStatus = !codeObj.status;

    setCodes((prev) =>
      prev.map((c) => (c.code === codeObj.code ? { ...c, status: newStatus } : c))
    );

    try {
      const { toggleJurnalActivationCode } = await import("./actions");
      const res = await toggleJurnalActivationCode(tenantSlug, codeObj.code, newStatus);
      if (res.success) {
        toast.success(newStatus ? "Kode berhasil diaktifkan" : "Kode berhasil dinonaktifkan");
        window.dispatchEvent(new Event("activation-code-changed"));
        router.refresh();
      } else {
        toast.error(res.error || "Gagal mengubah status kode");
        setCodes((prev) =>
          prev.map((c) => (c.code === codeObj.code ? { ...c, status: !newStatus } : c))
        );
      }
    } catch {
      toast.error(t("errorSystem"));
      setCodes((prev) =>
        prev.map((c) => (c.code === codeObj.code ? { ...c, status: !newStatus } : c))
      );
    } finally {
      setTogglingCode(null);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
      toast.success(t("successCopy"));
    } catch {
      toast.error("Gagal menyalin kode");
    }
  };

  const handleUpdateTier = async (code: string, targetPlan: "free" | "pro" | "ultra" = "pro") => {
    setUpdatingTierCode(code);
    try {
      const res = await updateCodeTierAction(tenantSlug, code, targetPlan);
      if (res.success) {
        toast.success(
          `Tier kode berhasil diperbarui ke ${targetPlan.toUpperCase()} dan diaktifkan kembali!`
        );
        setCodes((prev) =>
          prev.map((c) =>
            c.code === code
              ? { ...c, isPro: targetPlan !== "free", tier: targetPlan, status: true }
              : c
          )
        );
        window.dispatchEvent(new Event("activation-code-changed"));
        router.refresh();
      } else {
        toast.error(res.error || "Gagal memperbarui tier kode.");
      }
    } catch {
      toast.error(t("errorSystem"));
    } finally {
      setUpdatingTierCode(null);
    }
  };

  const handleDelete = async (code: string) => {
    setDeletingCode(code);
    try {
      const res = await deleteJurnalActivationCode(tenantSlug, code);
      if (res.success) {
        setCodes((prev) => prev.filter((c) => c.code !== code));
        toast.success(t("successDelete"));
        window.dispatchEvent(new Event("activation-code-changed"));
        router.refresh();
      } else {
        toast.error(res.error || t("errorDelete"));
      }
    } catch {
      toast.error(t("errorSystem"));
    } finally {
      setDeletingCode(null);
    }
  };

  const canCreatePro =
    currentHasPro ||
    currentTenantTier === "pro" ||
    currentTenantTier === "ultra" ||
    currentTenantTier === "enterprise";
  const canCreateUltra =
    currentTenantTier === "ultra" || currentTenantTier === "enterprise";

  const connectedCount = codes.filter((c) => c.isUsed).length;
  const unconnectedCount = codes.length - connectedCount;

  const filteredCodes = React.useMemo(() => {
    if (activeFilter === "connected") return codes.filter((c) => c.isUsed);
    if (activeFilter === "unconnected") return codes.filter((c) => !c.isUsed);
    return codes;
  }, [codes, activeFilter]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h1 className="text-lg font-medium tracking-tight text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("description", { tenantName: currentTenantName || "organisasi ini" })}
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button disabled={loading} className="min-h-10 w-fit gap-2 text-sm font-medium">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>{loading ? t("buttonCreating") : "Buat kode"}</span>
              <ChevronDown className="h-4 w-4 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 p-1.5">
            <DropdownMenuItem
              className="cursor-pointer rounded-md px-2.5 py-2"
              onClick={() => handleGenerate("free")}
            >
              <div className="flex w-full flex-col gap-0.5">
                <span className="text-xs font-semibold text-foreground">Paket Free</span>
                <span className="text-[11px] text-muted-foreground">Maks 30 guru</span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer rounded-md px-2.5 py-2"
              onClick={() => {
                if (canCreatePro) {
                  handleGenerate("pro");
                } else {
                  router.push(`/${tenantSlug}/pricing`);
                }
              }}
            >
              <div className="flex w-full flex-col gap-0.5">
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">Paket Pro</span>
                  {!canCreatePro && (
                    <Badge
                      variant="outline"
                      className="h-4 shrink-0 border-primary/40 px-1.5 py-0 text-[10px] font-medium text-primary"
                    >
                      Upgrade
                    </Badge>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground">Maks 50 guru</span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer rounded-md px-2.5 py-2"
              onClick={() => {
                if (canCreateUltra) {
                  handleGenerate("ultra");
                } else {
                  router.push(`/${tenantSlug}/pricing`);
                }
              }}
            >
              <div className="flex w-full flex-col gap-0.5">
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">Paket Ultra</span>
                  {!canCreateUltra && (
                    <Badge
                      variant="outline"
                      className="h-4 shrink-0 border-purple-500/40 px-1.5 py-0 text-[10px] font-medium text-purple-600 dark:text-purple-400"
                    >
                      Upgrade
                    </Badge>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground">Maks 150 guru</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter kode aktivasi">
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "all"}
          onClick={() => setActiveFilter("all")}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeFilter === "all"
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <span>Semua</span>
          <span className="tabular-nums opacity-85">{codes.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "connected"}
          onClick={() => setActiveFilter("connected")}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeFilter === "connected"
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <span>Terhubung</span>
          <span className="tabular-nums opacity-85">{connectedCount}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "unconnected"}
          onClick={() => setActiveFilter("unconnected")}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeFilter === "unconnected"
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <span>Belum terhubung</span>
          <span className="tabular-nums opacity-85">{unconnectedCount}</span>
        </button>
      </div>

      {/* List Kode Aktivasi */}
      {filteredCodes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
            <KeyRound className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-foreground">
            {codes.length === 0 ? "Belum ada kode aktivasi" : "Tidak ada kode pada filter ini"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {codes.length === 0
              ? "Buat kode aktivasi pertama Anda menggunakan tombol Buat kode di atas."
              : "Pilih filter lain untuk melihat daftar kode aktivasi."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCodes.map((codeObj) => {
            const codeTier = codeObj.tier || (codeObj.isPro ? "pro" : "free");
            const isRevealed = !!revealedCodes[codeObj.code];
            const isBusy = updatingTierCode === codeObj.code || togglingCode === codeObj.code;

            return (
              <div
                key={codeObj.code}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <KeyRound className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {codeTier === "ultra" ? (
                          <Badge
                            variant="outline"
                            className="border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-400"
                          >
                            Ultra
                          </Badge>
                        ) : codeTier === "pro" ? (
                          <Badge
                            variant="outline"
                            className="border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"
                          >
                            Pro
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                          >
                            Free
                          </Badge>
                        )}

                        {codeObj.isUsed ? (
                          <Badge
                            variant="outline"
                            className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Terhubung ke {codeObj.schoolName || "Sekolah"}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="gap-1.5 border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70" />
                            Belum terhubung
                          </Badge>
                        )}

                        {!codeObj.status && (
                          <Badge
                            variant="outline"
                            className="border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"
                          >
                            Nonaktif
                          </Badge>
                        )}
                      </div>

                      <p className="font-mono text-sm font-medium tracking-wider text-foreground select-all">
                        {isRevealed ? codeObj.code : formatMaskedCode(codeObj.code)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-1.5">
                    {codeTier === "free" && !canCreatePro && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push(`/${tenantSlug}/pricing`)}
                        className="h-9 px-3 text-xs font-medium"
                      >
                        Upgrade ke Pro
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => toggleReveal(codeObj.code)}
                      aria-label={isRevealed ? "Sembunyikan kode" : "Tampilkan kode"}
                      className="h-9 w-9 text-muted-foreground hover:text-foreground"
                    >
                      {isRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => handleCopy(codeObj.code)}
                      aria-label="Salin kode"
                      className="h-9 w-9 text-muted-foreground hover:text-foreground"
                    >
                      {copiedCode === codeObj.code ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="Kelola kode"
                          className="h-9 w-9 text-muted-foreground hover:text-foreground"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          ) : (
                            <MoreHorizontal className="h-4 w-4" />
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 p-1.5">
                        <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          Kelola Kode
                        </DropdownMenuLabel>

                        <DropdownMenuItem
                          onSelect={(e) => {
                            e.preventDefault();
                            handleToggle(codeObj);
                          }}
                          disabled={togglingCode === codeObj.code}
                          className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2"
                        >
                          <span className="text-xs font-medium">
                            {codeObj.status ? "Status Aktif" : "Status Nonaktif"}
                          </span>
                          <Switch
                            checked={codeObj.status}
                            onCheckedChange={() => handleToggle(codeObj)}
                            disabled={togglingCode === codeObj.code}
                            className="pointer-events-none origin-right scale-75"
                          />
                        </DropdownMenuItem>

                        {canCreatePro && (
                          <>
                            <DropdownMenuSeparator className="my-1" />
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-xs font-medium">
                                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                                <span>Perbarui Tier</span>
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent className="w-52 p-1.5">
                                {canCreateUltra && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-md px-2.5 py-2"
                                    onClick={() => handleUpdateTier(codeObj.code, "ultra")}
                                    disabled={codeTier === "ultra" && codeObj.status}
                                  >
                                    <div className="flex w-full flex-col gap-0.5">
                                      <div className="flex w-full items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-foreground">
                                          Paket Ultra
                                        </span>
                                        {codeTier === "ultra" && codeObj.status && (
                                          <Badge
                                            variant="outline"
                                            className="h-4 shrink-0 border-purple-500/40 px-1.5 py-0 text-[10px] font-medium text-purple-600 dark:text-purple-400"
                                          >
                                            Aktif
                                          </Badge>
                                        )}
                                      </div>
                                      <span className="text-[11px] text-muted-foreground">
                                        Maks 150 guru
                                      </span>
                                    </div>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  className="cursor-pointer rounded-md px-2.5 py-2"
                                  onClick={() => handleUpdateTier(codeObj.code, "pro")}
                                  disabled={codeTier === "pro" && codeObj.status}
                                >
                                  <div className="flex w-full flex-col gap-0.5">
                                    <div className="flex w-full items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-foreground">
                                        Paket Pro
                                      </span>
                                      {codeTier === "pro" && codeObj.status && (
                                        <Badge
                                          variant="outline"
                                          className="h-4 shrink-0 border-amber-500/40 px-1.5 py-0 text-[10px] font-medium text-amber-600"
                                        >
                                          Aktif
                                        </Badge>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-muted-foreground">
                                      Maks 50 guru
                                    </span>
                                  </div>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="cursor-pointer rounded-md px-2.5 py-2"
                                  onClick={() => handleUpdateTier(codeObj.code, "free")}
                                  disabled={codeTier === "free" && codeObj.status}
                                >
                                  <div className="flex w-full flex-col gap-0.5">
                                    <div className="flex w-full items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-foreground">
                                        Paket Free
                                      </span>
                                      {codeTier === "free" && codeObj.status && (
                                        <Badge
                                          variant="outline"
                                          className="h-4 shrink-0 px-1.5 py-0 text-[10px] font-medium"
                                        >
                                          Aktif
                                        </Badge>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-muted-foreground">
                                      Maks 30 guru
                                    </span>
                                  </div>
                                </DropdownMenuItem>
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                          </>
                        )}

                        <DropdownMenuSeparator className="my-1" />

                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                          onClick={() => handleDelete(codeObj.code)}
                          disabled={deletingCode === codeObj.code}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus Kode</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {codeObj.isUsed && <SchoolDataForm code={codeObj.code} t={t} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
