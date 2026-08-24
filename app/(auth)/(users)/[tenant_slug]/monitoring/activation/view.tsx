"use client";

import * as React from "react";
import { useState } from "react";
import { KeyRound, Check, Copy, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { generateJurnalActivationCode, deleteJurnalActivationCode } from "./actions";

interface ActivationViewProps {
  tenantSlug: string;
  initialCodes: string[];
  tenantName: string;
}

export function ActivationView({ tenantSlug, initialCodes, tenantName }: ActivationViewProps) {
  const t = useTranslations("metadata.users.activation");
  const [codes, setCodes] = useState<string[]>(initialCodes);
  const [loading, setLoading] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await generateJurnalActivationCode(tenantSlug);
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

      <Card>
        <CardHeader>
          <CardTitle>{t("cardTitle")}</CardTitle>
          <CardDescription>
            {t("cardDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Button onClick={handleGenerate} disabled={loading}>
            {loading ? t("buttonCreating") : t("buttonCreate")}
          </Button>

          {codes.length > 0 && (
            <div className="space-y-3 mt-6">
              <h3 className="text-sm font-medium">{t("yourCode")}</h3>
              <div className="grid gap-3">
                {codes.map((code) => (
                  <div key={code} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-full text-primary">
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-lg font-mono font-bold tracking-widest">{code}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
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
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
