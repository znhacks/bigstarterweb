"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import {
  Shield,
  Search,
  Copy,
  Check,
  Globe,
  Smartphone,
  Clock,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  X
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from "@/components/ui/sheet";
import { toast } from "sonner";
import { type SuperadminSecurityLogItem } from "./actions";

interface ViewProps {
  logs: SuperadminSecurityLogItem[];
  stats: {
    totalLogs: number;
    safeCount: number;
    suspiciousCount: number;
    activeDevices: number;
  };
  locale: string;
}

function parseDeviceSummary(userAgent?: string) {
  if (!userAgent) return "Tidak Diketahui";
  if (userAgent.includes("Supabase Auth")) return "Supabase Auth Engine";
  if (userAgent.includes("Supabase Database")) return "Database Trigger";

  let os = "Desktop";
  if (/Windows/i.test(userAgent)) os = "Windows";
  else if (/Macintosh|Mac OS/i.test(userAgent)) os = "macOS";
  else if (/Android/i.test(userAgent)) os = "Android";
  else if (/iPhone|iPad/i.test(userAgent)) os = "iOS";
  else if (/Linux/i.test(userAgent)) os = "Linux";

  let browser = "";
  if (/Edg/i.test(userAgent)) browser = "Edge";
  else if (/Chrome/i.test(userAgent)) browser = "Chrome";
  else if (/Firefox/i.test(userAgent)) browser = "Firefox";
  else if (/Safari/i.test(userAgent)) browser = "Safari";

  return browser ? `${os} • ${browser}` : os;
}

export function SuperadminSecurityLogsView({ logs: initialLogs, stats: initialStats, locale }: ViewProps) {
  const isId = locale === "id";
  const [logs, setLogs] = useState<SuperadminSecurityLogItem[]>(initialLogs);
  const [stats, setStats] = useState(initialStats);
  const [eventFilter, setEventFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<SuperadminSecurityLogItem | null>(null);

  const handleCopy = (text: string, key: string, label?: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(label || (isId ? "Berhasil disalin ke clipboard" : "Copied to clipboard"));
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const filteredLogs = React.useMemo(() => {
    return logs.filter((log) => {
      const matchesEvent =
        eventFilter === "ALL" ||
        log.event === eventFilter;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        log.email.toLowerCase().includes(q) ||
        log.ip.includes(q) ||
        log.device.toLowerCase().includes(q) ||
        log.location.toLowerCase().includes(q);

      return matchesEvent && matchesSearch;
    });
  }, [logs, eventFilter, searchQuery]);

  const pageSizeOptions = [5, 10, 20, 50];
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [eventFilter, searchQuery, pageSize]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

  const filterOptions = [
    { id: "ALL", label: "Aktivitas" },
    { id: "LOGIN", label: "Login" },
    { id: "REGISTER", label: "Register" },
    { id: "LOGOUT", label: "Logout" },
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {isId ? "Log Keamanan & Audit Sesi" : "Security Logs & Session Audit"}
          </h1>
        </div>
        <p className="text-xs text-muted-foreground">
          {isId
            ? "Aktivitas autentikasi, integritas perangkat sesi, dan pemantauan risiko jaringan."
            : "Authentication events, session device integrity, and network risk monitoring."}
        </p>
      </div>

      {/* Search & Filter Dropdown Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" />
          <Input
            placeholder={isId ? "Cari email, IP, perangkat, atau lokasi..." : "Search email, IP, device, location..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs h-9 bg-card border-border/60"
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Select value={eventFilter} onValueChange={setEventFilter}>
            <SelectTrigger className="w-[130px] h-9 text-xs bg-card border-border/60">
              <SelectValue placeholder="Aktivitas" />
            </SelectTrigger>
            <SelectContent align="end">
              {filterOptions.map((opt) => (
                <SelectItem key={opt.id} value={opt.id} className="text-xs cursor-pointer">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(eventFilter !== "ALL" || searchQuery) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEventFilter("ALL");
                setSearchQuery("");
              }}
              className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              title={isId ? "Reset filter" : "Reset filter"}
            >
              <X className="h-3.5 w-3.5 mr-1" />
              {isId ? "Reset" : "Reset"}
            </Button>
          )}
        </div>
      </div>

      {/* Main Table */}
      <Card className="border-border/60 overflow-hidden shadow-none bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-muted-foreground/80 border-b border-border/50 text-[11px] font-mono tracking-wider uppercase">
              <tr>
                <th className="p-3.5 font-medium">{isId ? "WAKTU" : "TIME"}</th>
                <th className="p-3.5 font-medium">{isId ? "PENGGUNA" : "USER"}</th>
                <th className="p-3.5 font-medium">{isId ? "EVENT" : "EVENT"}</th>
                <th className="p-3.5 font-medium">{isId ? "IP & LOKASI" : "IP & LOCATION"}</th>
                <th className="p-3.5 font-medium">{isId ? "PERANGKAT" : "DEVICE"}</th>
                <th className="p-3.5 font-medium text-right">{isId ? "STATUS" : "STATUS"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {totalItems === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-muted-foreground">
                    {isId ? "Tidak ada riwayat log yang sesuai kriteria pencarian." : "No security logs match the current filter."}
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const deviceSummary = parseDeviceSummary(log.device);
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedLog(log);
                        }
                      }}
                      className="hover:bg-muted/30 active:bg-muted/50 cursor-pointer transition-colors group select-none"
                    >
                      {/* Timestamp */}
                      <td className="p-3.5 text-muted-foreground font-mono whitespace-nowrap text-[11px]">
                        {log.timestamp}
                      </td>

                      {/* User */}
                      <td className="p-3.5">
                        <div className="font-medium text-foreground">{log.email}</div>
                      </td>

                      {/* Event */}
                      <td className="p-3.5 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                            log.event === "LOGIN"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                              : log.event === "REGISTER"
                                ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                                : log.event === "LOGOUT"
                                  ? "bg-muted text-muted-foreground border-border/40"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                          }`}
                        >
                          {log.event}
                        </Badge>
                      </td>

                      {/* IP & Location */}
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-medium text-foreground text-[11px]">{log.ip}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(log.ip, `ip-${log.id}`, isId ? "IP berhasil disalin" : "IP copied");
                            }}
                            className="text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors opacity-0 group-hover:opacity-100"
                            title={isId ? "Salin IP" : "Copy IP"}
                          >
                            {copiedKey === `ip-${log.id}` ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          {log.isVpn && (
                            <span className="px-1 py-0.2 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[9px] font-mono border border-amber-500/20">
                              VPN
                            </span>
                          )}
                          <span>{log.location}</span>
                        </div>
                      </td>

                      {/* Device */}
                      <td className="p-3.5 text-muted-foreground max-w-[200px] truncate" title={log.device}>
                        <div className="text-foreground/90 font-medium text-[11px] truncate">
                          {deviceSummary}
                        </div>
                        {log.deviceId && (
                          <div className="font-mono text-[9px] text-muted-foreground truncate">
                            {log.deviceId.startsWith("srv_") ? "ID Server" : "ID Klien"}: {log.deviceId.slice(0, 10)}...
                          </div>
                        )}
                      </td>

                      {/* Security Status */}
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {log.isSuspicious ? (
                            <div className="inline-flex items-center gap-1.5 text-xs text-rose-500 font-medium">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              <span>{isId ? "Anomali" : "Risk"}</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                              <span>{isId ? "Normal" : "Normal"}</span>
                            </div>
                          )}
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Row Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border/50 text-xs text-muted-foreground bg-muted/10">
          <div className="flex items-center gap-2">
            <span>{isId ? "Tampilkan per" : "Rows per page"}</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[72px] text-xs bg-card border-border/60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)} className="text-xs cursor-pointer">
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-[11px] ml-1">
              {totalItems > 0
                ? `${startIndex + 1}-${endIndex} ${isId ? "dari" : "of"} ${totalItems}`
                : `0 ${isId ? "dari" : "of"} 0`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] mr-2">
              {isId ? `Hal ${currentPage} dari ${totalPages}` : `Page ${currentPage} of ${totalPages}`}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-8 px-2 text-xs gap-1 border-border/60"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isId ? "Sebelumnya" : "Prev"}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-8 px-2 text-xs gap-1 border-border/60"
            >
              <span className="hidden sm:inline">{isId ? "Berikutnya" : "Next"}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Forensic Detail Slide-over Sheet */}
      <Sheet open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <SheetContent
          side={locale === "ar" ? "left" : "right"}
          className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-md md:max-w-lg bg-card border-border/60"
        >
          {selectedLog && (
            <>
              {/* Sheet Header */}
              <SheetHeader className="border-b border-border/50 p-5 text-start">
                <div className="flex items-center gap-2 mb-2">
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-medium uppercase px-2 py-0.5 ${
                      selectedLog.event === "LOGIN"
                        ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                        : selectedLog.event === "REGISTER"
                          ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                          : selectedLog.event === "LOGOUT"
                            ? "bg-muted text-muted-foreground border-border/40"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                    }`}
                  >
                    {selectedLog.event}
                  </Badge>

                  {selectedLog.isSuspicious ? (
                    <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-500 border-rose-500/20">
                      {isId ? "Perlu Perhatian" : "Suspicious"}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                      {isId ? "Aktivitas Normal" : "Standard"}
                    </Badge>
                  )}

                  {selectedLog.isVpn && (
                    <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-mono">
                      VPN / Proxy
                    </Badge>
                  )}
                </div>

                <SheetTitle className="text-base font-semibold text-foreground tracking-tight">
                  {selectedLog.email}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                  <Clock className="h-3 w-3 inline" /> {selectedLog.timestamp}
                </SheetDescription>
              </SheetHeader>

              {/* Sheet Body */}
              <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs text-foreground/90">
                {/* Section: Evaluasi Risiko */}
                {selectedLog.isSuspicious && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-1">
                    <div className="font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" />
                      <span>{isId ? "Catatan Anomali Keamanan" : "Security Anomaly Note"}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {selectedLog.suspiciousReason || (isId ? "Terdeteksi pola akses tidak biasa." : "Unusual access pattern detected.")}
                    </p>
                  </div>
                )}

                {/* Section: Jaringan & Lokasi */}
                <div className="space-y-2">
                  <div className="text-[11px] font-mono tracking-wider text-muted-foreground uppercase flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    <span>{isId ? "Identitas Jaringan" : "Network Identity"}</span>
                  </div>

                  <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{isId ? "Alamat IP" : "IP Address"}</span>
                      <div className="flex items-center gap-1.5 font-mono font-medium">
                        <span>{selectedLog.ip}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedLog.ip, "drawer-ip", isId ? "IP disalin" : "IP copied")}
                          className="text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors"
                          title={isId ? "Salin IP" : "Copy IP"}
                        >
                          {copiedKey === "drawer-ip" ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{isId ? "Estimasi Wilayah" : "Region / Location"}</span>
                      <span className="font-medium">{selectedLog.location}</span>
                    </div>

                    {selectedLog.latitude && selectedLog.longitude && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{isId ? "Koordinat GPS" : "GPS Coordinates"}</span>
                        <span className="font-mono text-[11px]">
                          {selectedLog.latitude.toFixed(4)}, {selectedLog.longitude.toFixed(4)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{isId ? "Tipe Geolokasi" : "Location Precision"}</span>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {selectedLog.locationType || (selectedLog.location.includes("GPS") ? "GPS_PRECISE" : "IP_ESTIMATE")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section: Perangkat & Sidik Jari */}
                <div className="space-y-2">
                  <div className="text-[11px] font-mono tracking-wider text-muted-foreground uppercase flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>{isId ? "Identitas Perangkat" : "Device Identity"}</span>
                  </div>

                  <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{isId ? "Ringkasan Klien" : "Client Summary"}</span>
                      <span className="font-medium">{parseDeviceSummary(selectedLog.device)}</span>
                    </div>

                    {selectedLog.deviceId && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">{isId ? "Device Fingerprint ID" : "Device ID"}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(selectedLog.deviceId!, "drawer-devid", isId ? "Device ID disalin" : "Device ID copied")}
                            className="text-muted-foreground hover:text-foreground text-[10px] flex items-center gap-1"
                          >
                            {copiedKey === "drawer-devid" ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{isId ? "Salin ID" : "Copy ID"}</span>
                          </button>
                        </div>
                        <div className="font-mono text-[10px] text-muted-foreground p-1.5 rounded bg-muted/40 break-all select-all">
                          {selectedLog.deviceId}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <span className="text-muted-foreground text-[11px]">User-Agent String</span>
                      <div className="font-mono text-[10px] text-muted-foreground/80 p-2 rounded bg-muted/40 max-h-24 overflow-y-auto break-all select-all leading-relaxed">
                        {selectedLog.device}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section: Rekaman Audit Teknis */}
                <div className="rounded-lg border border-border/40 p-3 bg-muted/10 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Audit Log ID</span>
                    <span className="font-mono text-[10px]">{selectedLog.id}</span>
                  </div>
                  {selectedLog.action && (
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Action Signature</span>
                      <span className="font-mono text-[10px]">{selectedLog.action}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Sheet Footer */}
              <div className="border-t border-border/50 p-4 flex items-center justify-between bg-card">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const rawJson = JSON.stringify(selectedLog, null, 2);
                    handleCopy(rawJson, "copy-all-json", isId ? "Seluruh data log disalin (JSON)" : "Full JSON copied");
                  }}
                  className="text-xs h-8 gap-1.5"
                >
                  {copiedKey === "copy-all-json" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {isId ? "Salin Forensik JSON" : "Copy Raw JSON"}
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedLog(null)}
                  className="text-xs h-8"
                >
                  {isId ? "Tutup" : "Close"}
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
