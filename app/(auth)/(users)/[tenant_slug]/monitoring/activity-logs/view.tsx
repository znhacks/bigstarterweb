"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Shield, Database, Link as LinkIcon, Smartphone, Globe } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  logs,
  stats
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

  const { table, columns } = useActivityLogsLogic(filteredLogs, mainTab);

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
            Log Aktivitas
          </h1>
          <p className="text-muted-foreground text-xs mt-1">
            Pemantauan keamanan serta riwayat aktivitas pengguna di {tenantName || "sekolah"} (Aplikasi Mobile & Web Portal).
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
                Keamanan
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
                  { key: "MOBILE", label: "📱 Mobile App" },
                  { key: "WEB", label: "💻 Web Portal" }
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
                    { key: "SUSPICIOUS", label: "Mencurigakan" }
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
                    { key: "CREATE", label: "Tambah (CREATE)" },
                    { key: "UPDATE", label: "Ubah (UPDATE)" },
                    { key: "DELETE", label: "Hapus (DELETE)" }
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
                ? "Belum ada log autentikasi / keamanan yang cocok dengan filter."
                : "Belum ada riwayat aktivitas perubahan data di sekolah ini."
            }
          />
          <DataGridPagination />
        </DataGrid>
      </div>
    </div>
  );
}
