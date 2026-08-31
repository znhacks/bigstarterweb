"use client";

import * as React from "react";
import { useState } from "react";
import { KeyRound, Check, Copy, Trash2, Eye, EyeOff, ExternalLink, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  generateJurnalActivationCode,
  deleteJurnalActivationCode,
  getSchoolDataAction,
  updateSchoolDataAction
} from "./actions";
import { updateSchoolCodeAction } from "../../organization/general/actions";

interface ActivationViewProps {
  tenantSlug: string;
  initialCodes: string[];
  tenantName: string;
  tenantId: string;
  rawSchoolCode: string;
  hasPro: boolean;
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

export function ActivationView({ tenantSlug, initialCodes, tenantName, tenantId, rawSchoolCode, hasPro }: ActivationViewProps) {
  const router = useRouter();
  const t = useTranslations("metadata.users.activation");
  const tCommon = useTranslations("common");
  const [codes, setCodes] = useState<string[]>(initialCodes);
  const [loading, setLoading] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [holdingCode, setHoldingCode] = useState<string | null>(null);
  const [isManualCodeVisible, setIsManualCodeVisible] = useState(false);

  const startHold = (code: string) => setHoldingCode(code);
  const endHold = () => setHoldingCode(null);

  const [manualCode, setManualCode] = useState(rawSchoolCode.split(",")[0]?.trim() || "");
  const [isSavingManualCode, setIsSavingManualCode] = useState(false);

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

  const handleGenerate = async (planType: "free" | "pro") => {
    setLoading(true);
    try {
      const res = await generateJurnalActivationCode(tenantSlug, planType);
      if (res.success && res.code) {
        setCodes((prev) => [...prev, res.code!]);
        toast.success(t("successCreate"));
      } else {
        toast.error(res.error || t("errorCreate"));
      }
    } catch (error) {
      toast.error(t("errorSystem"));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    toast.success(t("successCopy"));
  };

  const handleDelete = async (code: string) => {
    setDeletingCode(code);
    try {
      const res = await deleteJurnalActivationCode(tenantSlug, code);
      if (res.success) {
        setCodes((prev) => prev.filter((c) => c !== code));
        toast.success(t("successDelete"));
      } else {
        toast.error(res.error || t("errorDelete"));
      }
    } catch (error) {
      toast.error(t("errorSystem"));
    } finally {
      setDeletingCode(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground text-xs mt-1">
          {t("description", { tenantName: tenantName || "organisasi ini" })}
        </p>
      </div>

      {/* Section: Koneksi Jurnal Mengajar (Kode Sekolah Manual) */}
      <Card>
        <CardHeader>
          <CardTitle>{t("manualTitle")}</CardTitle>
          <CardDescription>
            {t("manualDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="mb-6 pb-4 border-b">
            <Button asChild>
              <a href="https://jurnalmengajarku.web.app" target="_blank" rel="noopener noreferrer">
                Jurnal Mengajarku <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>

          </div>
          <div className="flex flex-col space-y-1.5 md:max-w-xl">
            <div className="flex items-center gap-2">
              <Label htmlFor={`school-code-input-manual`} className="text-xs font-semibold text-foreground">
                {t("manualInputLabel")}
              </Label>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Input
                  id={`school-code-input-manual`}
                  type={isManualCodeVisible ? "text" : "password"}
                  disabled={isSavingManualCode}
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={t("manualInputPlaceholder")}
                  className="border-border/80 h-10 w-full focus-visible:ring-1 pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors select-none"
                  onMouseDown={() => setIsManualCodeVisible(true)}
                  onMouseUp={() => setIsManualCodeVisible(false)}
                  onMouseLeave={() => setIsManualCodeVisible(false)}
                  onTouchStart={() => setIsManualCodeVisible(true)}
                  onTouchEnd={() => setIsManualCodeVisible(false)}
                  title="Tahan untuk melihat kode"
                >
                  {isManualCodeVisible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <Button
                onClick={handleSaveManualCode}
                disabled={isSavingManualCode}
                className="h-10"
              >
                {isSavingManualCode && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {tCommon("save")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("cardTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-start">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button disabled={loading}>
                  {loading ? t("buttonCreating") : t("buttonCreate")} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleGenerate("free")}>
                  Free
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  if (hasPro) {
                    handleGenerate("pro");
                  } else {
                    router.push(`/${tenantSlug}/pricing`);
                  }
                }}>
                  Pro
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {codes.length > 0 && (
            <div className="space-y-3 mt-6">
              <h3 className="text-sm font-medium">{t("yourCode")}</h3>
              <div className="grid gap-3">
                {codes.map((code) => (
                  <div key={code} className="flex flex-col p-4 border rounded-lg bg-card space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-full text-primary">
                          <KeyRound className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-lg font-mono font-bold tracking-widest select-none">
                              {holdingCode === code
                                ? code
                                : "•".repeat(code.length)}
                            </p>
                            {code.startsWith("PRO-") && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold uppercase tracking-wider border border-amber-500/20">
                                Pro Plan
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onMouseDown={() => startHold(code)}
                          onMouseUp={endHold}
                          onMouseLeave={endHold}
                          onTouchStart={() => startHold(code)}
                          onTouchEnd={endHold}
                          title="Tahan untuk melihat kode"
                        >
                          {holdingCode === code ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleCopy(code)}
                        >
                          {copiedCode === code ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(code)}
                          disabled={deletingCode === code}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <SchoolDataForm code={code} t={t} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
