"use client";

import * as React from "react";
import { useState } from "react";
import { KeyRound, Check, Copy, Trash2, ExternalLink, ChevronDown, Pencil, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Loader2 } from "lucide-react";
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
import { updateSchoolCodeAction } from "../../organization/general/actions";

interface ActivationViewProps {
  tenantSlug: string;
  initialCodes: { code: string; status: boolean; isPro?: boolean; tier?: "free" | "pro" | "ultra"; isUsed: boolean; schoolName: string | null }[];
  tenantName: string;
  tenantId: string;
  rawSchoolCode: string;
  hasPro: boolean;
  tenantTier?: "free" | "pro" | "ultra" | "enterprise";
}

function SchoolDataForm({ code, t }: { code: string; t: any }) {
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
    return <div className="flex justify-center p-4"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  return (
    <div className="mt-4 pt-4 border-t space-y-4">
      <div
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h4 className="text-sm font-semibold hover:text-primary transition-colors">{t("previewTitle")}</h4>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">{t("fieldSchoolName")}</Label>
              <Input
                value={data.name}
                onChange={e => setData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t("fieldSchoolName")}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("fieldPhone")}</Label>
              <Input
                value={data.phone}
                onChange={e => setData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder={t("fieldPhone")}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">{t("fieldAddress")}</Label>
              <Input
                value={data.address}
                onChange={e => setData(prev => ({ ...prev, address: e.target.value }))}
                placeholder={t("fieldAddress")}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("fieldMaxTeacher")}</Label>
              <Input
                type="number"
                value={data.max_teachers}
                onChange={e => setData(prev => ({ ...prev, max_teachers: parseInt(e.target.value) || 0 }))}
                placeholder={t("fieldMaxTeacher")}
              />
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving} size="sm" className="w-full sm:w-auto mt-2">
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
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
  rawSchoolCode,
  hasPro,
  tenantTier = "free"
}: ActivationViewProps) {
  const router = useRouter();
  const t = useTranslations("metadata.users.activation");
  const tCommon = useTranslations("common");
  const [codes, setCodes] = useState<{ code: string; status: boolean; isPro?: boolean; tier?: "free" | "pro" | "ultra"; isUsed: boolean; schoolName: string | null }[]>(initialCodes);
  const [currentHasPro, setCurrentHasPro] = useState(hasPro);
  const [currentTenantTier, setCurrentTenantTier] = useState<"free" | "pro" | "ultra" | "enterprise">(tenantTier);
  const [currentTenantName, setCurrentTenantName] = useState(tenantName);
  const [loading, setLoading] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [revealedCodes, setRevealedCodes] = useState<Record<string, boolean>>({});
  const [isManualCodeVisible, setIsManualCodeVisible] = useState(false);

  const toggleReveal = (code: string) => {
    setRevealedCodes((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const [manualCode, setManualCode] = useState(rawSchoolCode.split(",")[0]?.trim() || "");
  const [isSavingManualCode, setIsSavingManualCode] = useState(false);

  const refreshData = React.useCallback(async () => {
    try {
      const data = await getJurnalActivationCodeData(tenantSlug);
      if (data) {
        if (data.codes) setCodes(data.codes);
        if (data.hasPro !== undefined) setCurrentHasPro(data.hasPro);
        if (data.tenantTier) setCurrentTenantTier(data.tenantTier);
        if (data.tenantName) setCurrentTenantName(data.tenantName);
        if (data.rawSchoolCode !== undefined) {
          setManualCode(data.rawSchoolCode.split(",")[0]?.trim() || "");
        }
      }
    } catch (error) {
      console.error("Failed to refresh activation codes:", error);
    }
  }, [tenantSlug]);

  // Sync state if props change (e.g. from server component re-render / router.refresh())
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
    setManualCode(rawSchoolCode.split(",")[0]?.trim() || "");
  }, [rawSchoolCode]);

  // Listen for global app:refresh event (fired periodically by SiteHeader auto-refresh)
  React.useEffect(() => {
    const handleAppRefresh = () => {
      refreshData();
    };

    window.addEventListener("app:refresh", handleAppRefresh);
    return () => {
      window.removeEventListener("app:refresh", handleAppRefresh);
    };
  }, [refreshData]);

  // Realtime subscription for refresh_test (auto-refresh testing table)
  React.useEffect(() => {
    const channel = supabase
      .channel(`activation_refresh_test_${tenantId || tenantSlug}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "refresh_test",
        },
        (payload) => {
          console.log("Realtime update on refresh_test (activation):", payload);
          refreshData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId, tenantSlug, refreshData]);

  // Realtime subscription for schools and tenants tables
  React.useEffect(() => {
    const channel = supabase
      .channel(`activation_realtime_${tenantSlug}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "schools",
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
          filter: tenantId ? `id=eq.${tenantId}` : undefined,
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

  const handleSaveManualCode = async () => {
    setIsSavingManualCode(true);
    try {
      const res = await updateSchoolCodeAction(tenantId, manualCode.trim());
      if (res.error) throw new Error(res.error);
      toast.success(t("manualSuccessSave"));
    } catch (error: any) {
      toast.error(error.message || t("manualErrorSave"));
    } finally {
      setIsSavingManualCode(false);
    }
  };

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
    } catch (error) {
      toast.error(t("errorSystem"));
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (codeObj: { code: string, status: boolean }) => {
    setTogglingCode(codeObj.code);
    const newStatus = !codeObj.status;

    // Optimistic UI update
    setCodes((prev) => prev.map(c => c.code === codeObj.code ? { ...c, status: newStatus } : c));

    try {
      const { toggleJurnalActivationCode } = await import("./actions");
      const res = await toggleJurnalActivationCode(tenantSlug, codeObj.code, newStatus);
      if (res.success) {
        toast.success(newStatus ? "Kode berhasil diaktifkan" : "Kode berhasil dinonaktifkan");
        window.dispatchEvent(new Event("activation-code-changed"));
        router.refresh();
      } else {
        toast.error(res.error || "Gagal mengubah status kode");
        // Revert on error
        setCodes((prev) => prev.map(c => c.code === codeObj.code ? { ...c, status: !newStatus } : c));
      }
    } catch (error) {
      toast.error(t("errorSystem"));
      // Revert on error
      setCodes((prev) => prev.map(c => c.code === codeObj.code ? { ...c, status: !newStatus } : c));
    } finally {
      setTogglingCode(null);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    toast.success(t("successCopy"));
  };

  const [updatingTierCode, setUpdatingTierCode] = useState<string | null>(null);

  const handleUpdateTier = async (code: string, targetPlan: "free" | "pro" | "ultra" = "pro") => {
    setUpdatingTierCode(code);
    try {
      const res = await updateCodeTierAction(tenantSlug, code, targetPlan);
      if (res.success) {
        toast.success(`Tier kode berhasil diperbarui ke ${targetPlan.toUpperCase()} dan diaktifkan kembali!`);
        // Optimistic update
        setCodes((prev) =>
          prev.map((c) =>
            c.code === code ? { ...c, isPro: targetPlan !== "free", tier: targetPlan, status: true } : c
          )
        );
        window.dispatchEvent(new Event("activation-code-changed"));
        router.refresh();
      } else {
        toast.error(res.error || "Gagal memperbarui tier kode.");
      }
    } catch (error) {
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
    } catch (error) {
      toast.error(t("errorSystem"));
    } finally {
      setDeletingCode(null);
    }
  };

  const canCreatePro = currentTenantTier === "pro" || currentTenantTier === "ultra" || currentTenantTier === "enterprise";
  const canCreateUltra = currentTenantTier === "ultra" || currentTenantTier === "enterprise";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground text-xs mt-1">
          {t("description", { tenantName: currentTenantName || "organisasi ini" })}
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-3 pb-4">
          <div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button disabled={loading} size="sm" className="w-fit">
                  {loading ? t("buttonCreating") : t("buttonCreate")} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-1.5 shadow-md">
                <DropdownMenuItem
                  className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                  onClick={() => handleGenerate("free")}
                >
                  <div className="flex flex-col w-full gap-0.5">
                    <span className="font-semibold text-xs text-foreground">Paket Free</span>
                    <span className="text-[11px] text-muted-foreground">Maks 30 guru</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                  onClick={() => {
                    if (canCreatePro) {
                      handleGenerate("pro");
                    } else {
                      router.push(`/${tenantSlug}/pricing`);
                    }
                  }}
                >
                  <div className="flex flex-col w-full gap-0.5">
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="font-semibold text-xs text-foreground">Paket Pro</span>
                      {!canCreatePro && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-primary/40 text-primary font-medium shrink-0">
                          Upgrade
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">Maks 50 guru</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                  onClick={() => {
                    if (canCreateUltra) {
                      handleGenerate("ultra");
                    } else {
                      router.push(`/${tenantSlug}/pricing`);
                    }
                  }}
                >
                  <div className="flex flex-col w-full gap-0.5">
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="font-semibold text-xs text-foreground">Paket Ultra</span>
                      {!canCreateUltra && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-purple-500/40 text-purple-600 dark:text-purple-400 font-medium shrink-0">
                          Upgrade
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">Maks 150 guru</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <CardDescription className="text-xs leading-relaxed text-muted-foreground">
            Kode pengaktifan ini digunakan pada aplikasi{" "}
            <a
              href="https://jurnal-mengajar-ebcc6.web.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-medium hover:underline inline-flex items-center gap-0.5"
            >
              jurnal-mengajar-ebcc6.web.app
              <ExternalLink className="h-3 w-3 inline" />
            </a>{" "}
            untuk menghubungkan sekolah dan menyinkronkan data presensi serta jurnal pembelajaran guru secara otomatis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {codes.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">{t("yourCode")}</h3>
              <div className="grid gap-3">
                {codes.map((codeObj) => {
                  const codeTier = codeObj.tier || (codeObj.isPro ? "pro" : "free");

                  return (
                    <div key={codeObj.code} className="flex flex-col p-4 border rounded-lg bg-card space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-full text-primary">
                            <KeyRound className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                onClick={() => toggleReveal(codeObj.code)}
                                title="Klik atau arahkan kursor untuk melihat kode"
                                className={`font-mono font-semibold select-all text-sm tracking-wide cursor-pointer transition-all duration-200 ${revealedCodes[codeObj.code] ? "blur-none" : "blur-sm hover:blur-none"
                                  }`}
                              >
                                {codeObj.code}
                              </span>
                              {codeTier === "ultra" ? (
                                <Badge variant="outline" className="border-purple-500/30 text-purple-600 dark:text-purple-400 bg-purple-500/10 text-[10px] px-1.5 py-0 h-5 font-semibold">
                                  ULTRA PLAN
                                </Badge>
                              ) : codeTier === "pro" ? (
                                <Badge variant="outline" className="border-orange-500/30 text-orange-500 bg-orange-500/10 text-[10px] px-1.5 py-0 h-5 font-semibold">
                                  PRO PLAN
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="border-muted text-muted-foreground bg-muted/40 text-[10px] px-1.5 py-0 h-5">
                                  FREE PLAN
                                </Badge>
                              )}
                              {codeObj.isUsed && (
                                <Badge variant="outline" className="border-emerald-500/30 text-emerald-500 bg-emerald-500/10 text-[10px] px-1.5 py-0 h-5">
                                  Terhubung: {codeObj.schoolName || "Sekolah"}
                                </Badge>
                              )}
                              {!codeObj.status && (
                                <Badge variant="outline" className="border-destructive/30 text-destructive bg-destructive/10 text-[10px] px-1.5 py-0 h-5">
                                  INACTIVE
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {/* Tombol Copy (tetap di luar) */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => handleCopy(codeObj.code)}
                            title="Salin kode"
                          >
                            {copiedCode === codeObj.code ? (
                              <Check className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>

                          {/* Tombol Pensil (menyatukan toggle aktif/nonaktif, perbarui tier, dan delete) */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                title="Kelola kode"
                              >
                                {updatingTierCode === codeObj.code || togglingCode === codeObj.code ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                ) : (
                                  <Pencil className="h-4 w-4" />
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-md">
                              <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1">
                                Kelola Kode
                              </DropdownMenuLabel>

                              {/* 1. Toggle Aktif/Nonaktif */}
                              <DropdownMenuItem
                                onSelect={(e) => {
                                  e.preventDefault();
                                  handleToggle(codeObj);
                                }}
                                disabled={togglingCode === codeObj.code}
                                className="cursor-pointer flex items-center justify-between py-2 px-2.5 rounded-md"
                              >
                                <span className="text-xs font-medium">
                                  {codeObj.status ? "Status Aktif" : "Status Nonaktif"}
                                </span>
                                <Switch
                                  checked={codeObj.status}
                                  onCheckedChange={() => handleToggle(codeObj)}
                                  disabled={togglingCode === codeObj.code}
                                  className="scale-75 origin-right pointer-events-none"
                                />
                              </DropdownMenuItem>

                              <DropdownMenuSeparator className="my-1" />

                              {/* 2. Perbarui Tier */}
                              {canCreatePro && (
                                <DropdownMenuSub>
                                  <DropdownMenuSubTrigger className="cursor-pointer py-2 px-2.5 rounded-md text-xs font-medium gap-2">
                                    <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                                    <span>Perbarui Tier</span>
                                  </DropdownMenuSubTrigger>
                                  <DropdownMenuSubContent className="w-52 p-1.5 shadow-md">
                                    {canCreateUltra && (
                                      <DropdownMenuItem
                                        className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                                        onClick={() => handleUpdateTier(codeObj.code, "ultra")}
                                        disabled={codeTier === "ultra" && codeObj.status}
                                      >
                                        <div className="flex flex-col w-full gap-0.5">
                                          <div className="flex items-center justify-between w-full gap-2">
                                            <span className="font-semibold text-xs text-foreground">Paket Ultra</span>
                                            {codeTier === "ultra" && codeObj.status && (
                                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-purple-500/40 text-purple-600 dark:text-purple-400 font-medium shrink-0">Aktif</Badge>
                                            )}
                                          </div>
                                          <span className="text-[11px] text-muted-foreground">Maks 150 guru</span>
                                        </div>
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                      className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                                      onClick={() => handleUpdateTier(codeObj.code, "pro")}
                                      disabled={codeTier === "pro" && codeObj.status}
                                    >
                                      <div className="flex flex-col w-full gap-0.5">
                                        <div className="flex items-center justify-between w-full gap-2">
                                          <span className="font-semibold text-xs text-foreground">Paket Pro</span>
                                          {codeTier === "pro" && codeObj.status && (
                                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-orange-500/40 text-orange-600 font-medium shrink-0">Aktif</Badge>
                                          )}
                                        </div>
                                        <span className="text-[11px] text-muted-foreground">Maks 50 guru</span>
                                      </div>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="cursor-pointer py-2 px-2.5 focus:bg-accent rounded-md"
                                      onClick={() => handleUpdateTier(codeObj.code, "free")}
                                      disabled={codeTier === "free" && codeObj.status}
                                    >
                                      <div className="flex flex-col w-full gap-0.5">
                                        <div className="flex items-center justify-between w-full gap-2">
                                          <span className="font-semibold text-xs text-foreground">Paket Free</span>
                                          {codeTier === "free" && codeObj.status && (
                                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-medium shrink-0">Aktif</Badge>
                                          )}
                                        </div>
                                        <span className="text-[11px] text-muted-foreground">Maks 30 guru</span>
                                      </div>
                                    </DropdownMenuItem>
                                  </DropdownMenuSubContent>
                                </DropdownMenuSub>
                              )}

                              <DropdownMenuSeparator className="my-1" />

                              {/* 3. Delete */}
                              <DropdownMenuItem
                                variant="destructive"
                                className="cursor-pointer py-2 px-2.5 rounded-md text-xs font-medium gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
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
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
