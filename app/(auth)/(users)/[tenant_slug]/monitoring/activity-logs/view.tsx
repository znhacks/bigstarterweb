"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Database,
  Link as LinkIcon,
  Smartphone,
  Laptop,
  Globe,
  MapPin,
  User,
  HardDrive,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import { DataGrid, DataGridTable, DataGridPagination } from "@/components/data-table";
import { type ActivityLogItem } from "./actions";
import { useActivityLogsLogic } from "./logic";
import { SchoolMultiFilter, type SchoolFilterOption } from "@/components/monitoring/school-multi-filter";
import { useParams } from "next/navigation";

interface ViewProps {
  schoolCode: string | null;
  tenantName: string | null;
  connectedSchools?: SchoolFilterOption[];
  logs: ActivityLogItem[];
  stats: {
    totalToday: number;
    activeDevices: number;
    suspiciousCount: number;
    successRate: number;
  };
}

export function ActivityLogsView({
  schoolCode,
  tenantName,
  connectedSchools = [],
  logs
}: ViewProps) {
  const params = useParams();
  const tenantSlug = (params?.tenant_slug as string) || "";
  const [selectedSchoolIds, setSelectedSchoolIds] = React.useState<string[]>([]);

  // Tab Kategori Utama: Keamanan vs Aktivitas Pengguna
  const [mainTab, setMainTab] = React.useState<"keamanan" | "aktivitas">("keamanan");

  // Filter Platform (Semua, Mobile, Web)
  const [platformFilter, setPlatformFilter] = React.useState<"ALL" | "MOBILE" | "WEB">("ALL");

  // Sub-filter per tab
  const [securityFilter, setSecurityFilter] = React.useState<string>("ALL");
  const [crudFilter, setCrudFilter] = React.useState<string>("ALL");

  // Modal Detail Aktivitas
  const [selectedLog, setSelectedLog] = React.useState<ActivityLogItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(false);

  const handleSelectLog = React.useCallback((log: ActivityLogItem) => {
    setSelectedLog(log);
    setIsDetailOpen(true);
  }, []);

  const filteredLogs = React.useMemo(() => {
    return logs.filter((l) => {
      // 1. Filter Sekolah
      const matchesSchool =
        selectedSchoolIds.length === 0 ||
        selectedSchoolIds.some(
          (id) =>
            l.school_code.toLowerCase().includes(id.toLowerCase()) ||
            connectedSchools.some(
              (s) =>
                s.id === id &&
                (l.school_code.toLowerCase().includes(s.name.toLowerCase()) ||
                  l.school_code.toLowerCase().includes(s.code.toLowerCase()))
            )
        );

      if (!matchesSchool) return false;

      // 2. Filter Platform (Mobile vs Web)
      if (platformFilter !== "ALL" && l.platform !== platformFilter) {
        return false;
      }

      // 3. Filter Kategori Tab
      if (mainTab === "keamanan") {
        if (l.category !== "KEAMANAN") return false;

        if (securityFilter === "ALL") return true;
        if (securityFilter === "SUSPICIOUS") return l.is_suspicious;
        return l.event_type === securityFilter;
      } else {
        // Tab Aktivitas Pengguna (CRUD)
        if (l.category !== "AKTIVITAS_PENGGUNA") return false;

        if (crudFilter === "ALL") return true;
        return l.crud_operation === crudFilter;
      }
    });
  }, [logs, selectedSchoolIds, connectedSchools, mainTab, securityFilter, crudFilter, platformFilter]);

  const { table, columns } = useActivityLogsLogic(filteredLogs, {
    activeTab: mainTab,
    onSelectLog: handleSelectLog
  });

  if (!schoolCode) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed rounded-xl bg-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">Kode Sekolah Belum Dihubungkan</h2>
        <p className="text-muted-foreground text-sm max-w-md mt-2 mb-6">
          Hubungkan Kode Sekolah dari basis data Jurnal Mengajar pada Pengaturan Organisasi untuk mengaktifkan pemantauan aktivitas aplikasi mobile dan web.
        </p>
        <Button asChild>
          <Link href={`/${tenantSlug}/organization/general`}>
            <LinkIcon className="me-2 h-4 w-4" /> Hubungkan Kode Sekolah Sekarang
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Log Aktivitas & Audit Keamanan
          </h1>
          <p className="text-muted-foreground text-xs mt-1">
            Audit aktivitas real-time dan forensik keamanan pengguna pada platform {tenantName || "sekolah"}.
          </p>
        </div>
        <SchoolMultiFilter
          schools={connectedSchools}
          selectedIds={selectedSchoolIds}
          onChange={setSelectedSchoolIds}
        />
      </div>

      {/* 2 Kategori Utama: Keamanan dan Aktivitas Pengguna */}
      <div className="space-y-4">
        <Tabs
          value={mainTab}
          onValueChange={(val) => setMainTab(val as "keamanan" | "aktivitas")}
          className="w-full"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-3">
            <TabsList className="grid grid-cols-2 max-w-sm w-full">
              <TabsTrigger value="keamanan" className="gap-2 font-semibold text-xs">
                <Shield className="h-3.5 w-3.5" />
                Keamanan & Akses
              </TabsTrigger>
              <TabsTrigger value="aktivitas" className="gap-2 font-semibold text-xs">
                <Database className="h-3.5 w-3.5" />
                Aktivitas Pengguna
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Platform: Mobile / Web */}
              <div className="inline-flex rounded-lg border bg-muted/40 p-1 gap-1">
                {[
                  { key: "ALL", label: "Semua Platform" },
                  { key: "MOBILE", label: "Mobile App" },
                  { key: "WEB", label: "Web Portal" }
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setPlatformFilter(item.key as any)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                      platformFilter === item.key
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Sub-filter per tab */}
              {mainTab === "keamanan" ? (
                <div className="inline-flex rounded-lg border bg-muted/40 p-1 gap-1">
                  {[
                    { key: "ALL", label: "Semua" },
                    { key: "LOGIN", label: "Login" },
                    { key: "REGISTER", label: "Register" },
                    { key: "LOGOUT", label: "Logout" },
                    { key: "SUSPICIOUS", label: "Anomali Keamanan" }
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() => setSecurityFilter(item.key)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                        securityFilter === item.key
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="inline-flex rounded-lg border bg-muted/40 p-1 gap-1">
                  {[
                    { key: "ALL", label: "Semua Aksi" },
                    { key: "CREATE", label: "Tambah" },
                    { key: "UPDATE", label: "Ubah" },
                    { key: "DELETE", label: "Hapus" }
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() => setCrudFilter(item.key)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                        crudFilter === item.key
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Tabs>

        <DataGrid table={table} columns={columns}>
          <DataGridTable
            noResultsText={
              mainTab === "keamanan"
                ? "Belum ada log autentikasi atau keamanan yang cocok dengan filter."
                : "Belum ada riwayat aktivitas perubahan data di sekolah ini."
            }
          />
          <DataGridPagination />
        </DataGrid>
      </div>

      {/* Modal Detail Forensik Keamanan & Rincian Log */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedLog && (
            <div className="space-y-5">
              <DialogHeader className="text-left space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedLog.risk_level === "KRITIS" ? (
                    <Badge variant="destructive" className="gap-1 font-semibold text-xs">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Risiko Kritis
                    </Badge>
                  ) : selectedLog.risk_level === "TINGGI" ? (
                    <Badge variant="outline" className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20 gap-1 font-semibold text-xs">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Risiko Tinggi
                    </Badge>
                  ) : selectedLog.risk_level === "SEDANG" ? (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 gap-1 font-semibold text-xs">
                      <Shield className="h-3.5 w-3.5" />
                      Risiko Sedang
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 gap-1 font-semibold text-xs">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Aman
                    </Badge>
                  )}

                  <Badge variant="outline" className="text-xs">
                    {selectedLog.platform === "MOBILE" ? (
                      <span className="inline-flex items-center gap-1">
                        <Smartphone className="h-3 w-3" /> Mobile App
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Laptop className="h-3 w-3" /> Web Portal
                      </span>
                    )}
                  </Badge>

                  {selectedLog.technical_action && (
                    <span className="font-mono text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {selectedLog.technical_action}
                    </span>
                  )}
                </div>

                <DialogTitle className="text-lg font-bold">
                  {selectedLog.activity_type}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Tercatat pada {new Date(selectedLog.created_at).toLocaleString("id-ID", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                  })}
                </DialogDescription>
              </DialogHeader>

              {/* Ringkasan Naratif */}
              <div className="rounded-lg border bg-muted/30 p-3.5 space-y-2">
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Ringkasan Aktivitas
                </h4>
                <p className="text-sm text-foreground leading-relaxed">
                  {selectedLog.human_description}
                </p>
                {selectedLog.risk_explanation && (
                  <div className="mt-2 rounded-md bg-rose-500/10 border border-rose-500/20 p-2.5 text-xs text-rose-800 dark:text-rose-200">
                    <p className="font-semibold mb-0.5">Analisis Keamanan Sistem:</p>
                    <p>{selectedLog.risk_explanation}</p>
                  </div>
                )}
              </div>

              {/* Dua Kolom: Identitas Pelaku & Forensik Jaringan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Kolom 1: Pelaku */}
                <div className="rounded-lg border p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <span>Identitas Pelaku</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Nama Lengkap</span>
                      <span className="font-medium text-foreground">{selectedLog.user_name}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Peran Otorisasi</span>
                      <span className="font-medium text-foreground">{selectedLog.user_role}</span>
                    </div>
                    {selectedLog.user_email && (
                      <div>
                        <span className="text-muted-foreground block text-[10px]">Alamat Email</span>
                        <span className="font-mono text-foreground">{selectedLog.user_email}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Sekolah Terkait</span>
                      <span className="text-foreground">{selectedLog.school_code}</span>
                    </div>
                  </div>
                </div>

                {/* Kolom 2: Jaringan & Perangkat */}
                <div className="rounded-lg border p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Globe className="h-3.5 w-3.5 text-primary" />
                    <span>Forensik Jaringan & Lokasi</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Alamat IP</span>
                      <span className="font-mono font-medium text-foreground">{selectedLog.ip_address}</span>
                      {selectedLog.is_vpn && (
                        <Badge variant="destructive" className="ms-1.5 text-[9px] px-1 py-0">
                          VPN Terdeteksi
                        </Badge>
                      )}
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Lokasi Terdeteksi</span>
                      <span className="inline-flex items-center gap-1 text-foreground">
                        {selectedLog.location_type === "GPS_PRECISE" ? (
                          <MapPin className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Globe className="h-3 w-3 text-muted-foreground" />
                        )}
                        {selectedLog.location}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Perangkat & Klien</span>
                      <span className="text-foreground truncate block max-w-full" title={selectedLog.device_info}>
                        {selectedLog.device_info}
                      </span>
                    </div>
                    {selectedLog.device_id && selectedLog.device_id !== "UNKNOWN" && (
                      <div>
                        <span className="text-muted-foreground block text-[10px]">Hardware Fingerprint ID</span>
                        <span className="font-mono text-[10px] text-muted-foreground break-all">
                          {selectedLog.device_id}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Rincian Perubahan Data (Changeset) */}
              <div className="rounded-lg border p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span>Rincian Perubahan Data</span>
                </div>

                {selectedLog.formatted_changes && selectedLog.formatted_changes.length > 0 ? (
                  <div className="divide-y rounded-md border text-xs">
                    {selectedLog.formatted_changes.map((change, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 gap-1">
                        <span className="font-medium text-foreground text-xs sm:w-1/3">
                          {change.label}
                        </span>
                        <span className="text-muted-foreground text-xs sm:w-2/3 break-all font-mono">
                          {change.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    Tidak ada atribut data yang dimodifikasi pada rekaman aktivitas ini.
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button variant="outline" size="sm" onClick={() => setIsDetailOpen(false)}>
                  Tutup Rincian
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
