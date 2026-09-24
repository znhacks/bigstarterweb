"use client";

import React, { useState } from "react";
import { setupRegistrationTenant, createTenant } from "@/app/actions/tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle, Building2, UserPlus, LogOut, User } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useTranslations } from "next-intl";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/hooks/use-session";
import { MultiSelectSchools } from "@/components/ui/multi-select-schools";

export function CreateTenantForm({ hasExistingTenant = false }: { hasExistingTenant?: boolean }) {
  const { user } = useSession();
  const [regType, setRegType] = useState<"create" | "join">(hasExistingTenant ? "join" : "create");
  const [orgName, setOrgName] = useState("");
  const [selectedSchools, setSelectedSchools] = useState<string[]>([]);
  const [inviteCode, setInviteCode] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const t = useTranslations("guest.create-tenant");
  const tReg = useTranslations("guest.register");

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await supabase.auth.signOut();
      if (typeof window !== "undefined") {
        localStorage.clear();
      }
      document.cookie = "active_school_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "active_tenant_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      window.location.href = "/login";
    } catch (e) {
      console.error("Logout error:", e);
      setIsLoading(false);
    }
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (regType === "create") {
        if (!orgName || orgName.trim().length < 2) {
          setErrorMsg(tReg("orgNameRequired"));
          setIsLoading(false);
          return;
        }

        const formData = new FormData();
        formData.append("name", orgName.trim());
        if (selectedSchools.length > 0) {
          formData.append("school_code", selectedSchools.join(","));
          formData.append("school_ids", JSON.stringify(selectedSchools));
        }
        const result = await createTenant(formData);

        if (result?.error) {
          setErrorMsg(result.error);
          setIsLoading(false);
          return;
        }

        if (result?.redirect) {
          window.location.href = result.redirect;
          return;
        }

        if (result?.success && result?.slug) {
          window.location.href = `/${result.slug}/dashboard`;
        }
      } else {
        if (!inviteCode || !inviteCode.trim()) {
          setErrorMsg(tReg("inviteCodeRequired"));
          setIsLoading(false);
          return;
        }

        const result = await setupRegistrationTenant({
          regType: "join",
          inviteCode
        });

        if (result?.error) {
          setErrorMsg(result.error);
          setIsLoading(false);
          return;
        }

        if (result?.success && result?.tenantSlug) {
          window.location.href = `/${result.tenantSlug}/dashboard`;
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Terjadi kesalahan sistem. Silakan coba lagi.");
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {user && (
        <div className="flex items-center justify-between p-2.5 bg-muted/60 rounded-xl border border-border/60 text-xs">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold truncate text-foreground">
                {user.name || "Akun Terhubung"}
              </span>
              <span className="text-muted-foreground truncate text-[11px]">{user.email}</span>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            disabled={isLoading}
            className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 px-2 gap-1 font-medium shrink-0">
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </Button>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        {errorMsg && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t("error.title")}</AlertTitle>
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        {/* Switcher Tipe Pendaftaran Organisasi */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {tReg("registrationType")}
          </Label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-xl border border-border/60">
            <button
              type="button"
              disabled={hasExistingTenant}
              onClick={() => setRegType("create")}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg transition-all ${regType === "create"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                } ${hasExistingTenant ? "opacity-50 cursor-not-allowed" : ""}`}>
              <Building2 className="h-3.5 w-3.5" />
              <span>{tReg("optionCreateOrg")}</span>
            </button>
            <button
              type="button"
              onClick={() => setRegType("join")}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg transition-all ${regType === "join"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}>
              <UserPlus className="h-3.5 w-3.5" />
              <span>{tReg("optionJoinOrg")}</span>
            </button>
          </div>
        </div>

        {hasExistingTenant && regType === "join" && (
          <Alert className="rounded-xl border-amber-500/20 bg-amber-500/10 text-amber-600 mb-4 py-2">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-xs font-medium">
              Organisasi lebih dalam masa pengembangan
            </AlertDescription>
          </Alert>
        )}

        {regType === "create" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("org-name")}</Label>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="Contoh: SMKN 11 Jakarta"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
                disabled={isLoading}
                className="border-border/80 h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="school_code" className="text-xs text-muted-foreground font-medium">
                Sekolah Terhubung (Multi-Sekolah Monitoring)
              </Label>
              <MultiSelectSchools
                value={selectedSchools}
                onChange={setSelectedSchools}
                disabled={isLoading}
                placeholder="Pilih atau cari 2+ sekolah..."
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="invite_code">{tReg("inviteCode")}</Label>
            <Input
              id="invite_code"
              name="invite_code"
              type="text"
              placeholder={tReg("inviteCodePlaceholder")}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              required
              disabled={isLoading}
              className="border-border/80 h-10"
            />
          </div>
        )}

        <Button type="submit" className="mt-2 h-10 w-full font-medium" disabled={isLoading}>
          {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
          {regType === "create" ? t("create") : tReg("optionJoinOrg")}
        </Button>
      </form>
    </div>
  );
}
