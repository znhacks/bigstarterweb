"use client";

import * as React from "react";
import { Users, Upload, CheckCircle2, AlertCircle, X, Loader2, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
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
import { ImageCropperDialog } from "@/components/ui/image-cropper-dialog";
import { AddressForm, AddressData } from "@/components/ui/address-form";

// 1. IMPOR KONFIGURASI DAN KOMPONEN BARU
import { tenantConfig } from "@/config/tenant"; // Sesuaikan path-nya
import { RegionalSettingsForm } from "./components/regionalsettings"; // Sesuaikan path-nya

import { useOrganizationGeneral } from "./logic"; // Sesuaikan path-nya

export function OrganizationGeneralSettings() {
  const {
    t,
    tCommon,
    locale: uiLocale,
    activeOrgId,
    orgName,
    setOrgName,
    logoPreview,
    cropperOpen,
    setCropperOpen,
    isLoading,
    isUploadingLogo,
    isSaving,
    isDeleting,
    isLeaving,
    isLeaveConfirmOpen,
    setIsLeaveConfirmOpen,
    alertMessage,
    setAlertMessage,
    isConfirmOpen,
    setIsConfirmOpen,
    handleCropComplete,
    handleSaveName,
    handleDeleteOrganization,
    handleLeaveOrganization,
    isReadOnly,
    canDeleteOrg,
    description,
    setDescription,
    website,
    setWebsite,
    businessEmail,
    setBusinessEmail,
    phoneNumber,
    setPhoneNumber,
    taxId,
    setTaxId,
    addressLine1,
    setAddressLine1,
    addressLine2,
    setAddressLine2,
    city,
    setCity,
    stateProvince,
    setStateProvince,
    postalCode,
    setPostalCode,
    countryCode,
    setCountryCode,
    kecamatan,
    setKecamatan,
    desa,
    setDesa,
    defaultLocale,
    setDefaultLocale,
    timezone,
    setTimezone,
    currency,
    setCurrency,
    isPaidPlan,
    handleSaveAdditionalDetails
  } = useOrganizationGeneral();

  // Mapping antara AddressData (shared AddressForm) ↔ kolom tenant (penamaan tak berprefix)
  const tenantAddress: AddressData = {
    line1: addressLine1,
    line2: addressLine2,
    city,
    region: stateProvince,
    postalCode,
    country: countryCode,
    kecamatan,
    desa
  };
  const handleTenantAddressChange = (field: keyof AddressData, value: string) => {
    switch (field) {
      case "line1":
        setAddressLine1(value);
        break;
      case "line2":
        setAddressLine2(value);
        break;
      case "city":
        setCity(value);
        break;
      case "region":
        setStateProvince(value);
        break;
      case "postalCode":
        setPostalCode(value);
        break;
      case "country":
        setCountryCode(value);
        break;
      case "kecamatan":
        setKecamatan(value);
        break;
      case "desa":
        setDesa(value);
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    );
  }



  return (
    <div className="space-y-6">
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

      {/* TAMPILAN BANNER INFO READ-ONLY JIKA USER ADALAH MEMBER */}
      {isReadOnly && (
        <Alert className="rounded-2xl border-amber-500/20 bg-amber-500/10 text-amber-600">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <AlertTitle>{t("readOnlyTitle")}</AlertTitle>
          <AlertDescription>{t("readOnlyDesc")}</AlertDescription>
        </Alert>
      )}

      {/* SATU CARD UNTUK SELURUH PENGATURAN ORGANISASI */}
      <Card className="overflow-hidden">
        <CardContent className="divide-border/60 divide-y p-0">
          {/* Section 1: Organization Logo */}
          <div className="flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center">
            <div className="space-y-1 md:max-w-md">
              <h2 className="text-foreground text-base font-semibold">{t("logo.title")}</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">{t("logo.desc")}</p>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <div
                onClick={isReadOnly || isUploadingLogo ? undefined : () => setCropperOpen(true)}
                className={`group bg-muted border-border/60 relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border object-cover transition-all ${isReadOnly ? "cursor-default" : "hover:bg-muted/80 cursor-pointer"
                  }`}>
                {isUploadingLogo ? (
                  <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
                ) : logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Organization Logo"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <Users className="text-muted-foreground h-6 w-6 transition-transform group-hover:scale-105" />
                )}
                {!isReadOnly && !isUploadingLogo && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                    <Upload className="h-5 w-5 text-white" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Organization Name */}
          <div className="p-8">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
              <div className="md:max-w-md">
                <h2 className="text-foreground text-base font-semibold">{t("name.title")}</h2>
              </div>
              <div className="flex w-full gap-2 md:max-w-xl">
                <Input
                  type="text"
                  required
                  disabled={isSaving || isReadOnly}
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="border-border/80 h-10 w-full focus-visible:ring-1"
                />
                {!isReadOnly && (
                  <Button
                    onClick={handleSaveName}
                    disabled={isSaving || !orgName.trim()}
                    variant="secondary"
                    size="sm"
                    className="bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 shrink-0 inline-flex items-center gap-2 rounded-lg px-5 text-xs">
                    {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                    {tCommon("save")}
                  </Button>
                )}
              </div>
            </div>
          </div>



          {/* Section 3: Regional & Localization (Pemasangan Komponen Baru 1 - Kondisional) */}
          {tenantConfig.features.enableRegionalSettings && (
            <RegionalSettingsForm
              isReadOnly={isReadOnly}
              isSaving={isSaving}
              defaultLocale={defaultLocale}
              setDefaultLocale={setDefaultLocale}
              timezone={timezone}
              setTimezone={setTimezone}
              currency={currency}
              setCurrency={setCurrency}
              onSave={handleSaveAdditionalDetails}
              tCommon={tCommon}
            />
          )}

          {/* Section 4: Description & Website */}
          <div className="space-y-4 p-8">
            <div className="space-y-1 md:max-w-md">
              <h2 className="text-foreground text-base font-semibold">{t("description")}</h2>
            </div>
            <div className="w-full space-y-4">
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("descriptionDesc")}
                disabled={isReadOnly || isSaving}
                className="border-border/80 focus-visible:ring-1"
              />
              <div className="space-y-1">
                <Label className="text-sm font-medium">{t("website")}</Label>
                <Input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder={t("websiteDesc")}
                  disabled={isReadOnly || isSaving}
                  className="border-border/80 h-10 w-full focus-visible:ring-1"
                />
              </div>
            </div>
            {!isReadOnly && (
              <div className="flex justify-end">
                <Button
                  onClick={handleSaveAdditionalDetails}
                  disabled={isSaving}
                  variant="secondary"
                  size="sm"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/80 inline-flex items-center gap-1.5 rounded-lg px-5 text-xs">
                  {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                  {tCommon("save")}
                </Button>
              </div>
            )}
          </div>

          {/* Section 5: Address & Contact (shared AddressForm + contact) */}
          {(tenantConfig.features.enableAddress ||
            tenantConfig.features.enableTaxId ||
            tenantConfig.features.enableBusinessContact) && (
              <div className="space-y-6 p-8">
                <div className="space-y-1">
                  <h2 className="text-foreground text-base font-semibold">{t("contactTitle")}</h2>
                  <p className="text-muted-foreground text-sm leading-relaxed">{t("contactDesc")}</p>
                </div>

                {/* Kontak bisnis */}
                {tenantConfig.features.enableBusinessContact && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium">{t("businessEmail")}</Label>
                      <Input
                        type="email"
                        value={businessEmail}
                        onChange={(e) => setBusinessEmail(e.target.value)}
                        disabled={isReadOnly || isSaving}
                        className="border-border/80 h-10 focus-visible:ring-1"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium">{t("phoneNumber")}</Label>
                      <Input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        disabled={isReadOnly || isSaving}
                        className="border-border/80 h-10 focus-visible:ring-1"
                      />
                    </div>
                  </div>
                )}

                {tenantConfig.features.enableTaxId && (
                  <div className="space-y-1 md:max-w-md">
                    <Label className="text-sm font-medium">{t("taxId")}</Label>
                    <Input
                      type="text"
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      disabled={isReadOnly || isSaving}
                      className="border-border/80 h-10 focus-visible:ring-1"
                    />
                  </div>
                )}

                {/* Alamat via shared AddressForm (ikut bahasa SISTEM) */}
                {tenantConfig.features.enableAddress && (
                  <AddressForm
                    locale={uiLocale}
                    data={tenantAddress}
                    errors={{}}
                    onChange={handleTenantAddressChange}
                    disabled={isReadOnly || isSaving}
                  />
                )}

                {!isReadOnly && (
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSaveAdditionalDetails}
                      disabled={isSaving}
                      variant="secondary"
                      size="sm"
                      className="bg-secondary text-secondary-foreground hover:bg-secondary/80 inline-flex items-center gap-1.5 rounded-lg px-5 text-xs">
                      {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                      {tCommon("save")}
                    </Button>
                  </div>
                )}
              </div>
            )}

          {/* Section 5: Delete Organization (Danger Zone) */}
          {canDeleteOrg && (
            <div className="flex flex-col items-start justify-between gap-6 bg-red-50/10 p-8 md:flex-row md:items-center">
              <div className="space-y-1.5 md:max-w-xl">
                <h2 className="text-destructive text-base font-semibold">{t("delete.title")}</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">{t("delete.desc")}</p>
              </div>

              <div className="flex shrink-0">
                <Button
                  onClick={() => setIsConfirmOpen(true)}
                  variant="destructive"
                  className="h-auto rounded-full bg-red-700 px-6 py-2 text-sm font-medium text-white hover:bg-red-800">
                  {t("delete.btn")}
                </Button>
              </div>
            </div>
          )}

          {/* Section 6: Leave Organization */}
          <div className="flex flex-col items-start justify-between gap-6 border-t border-border/60 bg-muted/20 p-8 md:flex-row md:items-center">
            <div className="space-y-1.5 md:max-w-xl">
              <h2 className="text-foreground text-base font-semibold">Keluar dari Sekolah</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Tinggalkan organisasi ini jika Anda sudah tidak bertugas di sini. Akses ke pemantauan sekolah, entri jurnal, dan dashboard organisasi ini akan dilepaskan dari akun Anda.
              </p>
            </div>

            <div className="flex shrink-0">
              <Button
                onClick={() => setIsLeaveConfirmOpen(true)}
                variant="outline"
                className="h-auto rounded-full border-destructive/50 text-destructive hover:bg-destructive hover:text-white px-6 py-2 text-sm font-medium transition-colors">
                Keluar Organisasi
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* DIALOG KONFIRMASI TYPE-TO-CONFIRM HAPUS ORGANISASI */}
      <ConfirmDeleteDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        confirmName={orgName || "organization"}
        title={t("delete.dialogTitle")}
        description={t("delete.dialogDesc", { orgName })}
        actionLabel={tCommon("delete")}
        loading={isDeleting}
        onConfirm={handleDeleteOrganization}
      />

      {/* DIALOG KONFIRMASI KELUAR ORGANISASI */}
      <AlertDialog open={isLeaveConfirmOpen} onOpenChange={setIsLeaveConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari Sekolah</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin Keluar dari Sekolah <strong>{orgName}</strong>? Tindakan ini akan melepaskan keanggotaan Anda di organisasi ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLeaving}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleLeaveOrganization();
              }}
              disabled={isLeaving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLeaving ? <Loader2 className="h-4 w-4 animate-spin me-2" /> : null}
              Ya, Keluar Organisasi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* REUSABLE IMAGE CROPPER DIALOG */}
      <ImageCropperDialog
        open={cropperOpen}
        onOpenChange={setCropperOpen}
        onCropComplete={handleCropComplete}
      />
    </div>
  );
}
