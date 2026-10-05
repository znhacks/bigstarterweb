"use client";

import { useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDataGrid, textCol, dateCol } from "@/components/data-table";
import {
  MapPin,
  Globe,
  ShieldCheck,
  ShieldAlert,
  Shield,
  AlertTriangle,
  Smartphone,
  Laptop,
  Eye
} from "lucide-react";
import { type ActivityLogItem } from "./actions";

interface LogicOptions {
  activeTab?: "keamanan" | "aktivitas";
  onSelectLog?: (log: ActivityLogItem) => void;
}

export function useActivityLogsLogic(
  data: ActivityLogItem[],
  options: LogicOptions = {}
) {
  const activeTab = options.activeTab || "keamanan";
  const onSelectLog = options.onSelectLog;

  const columns = useMemo<ColumnDef<ActivityLogItem>[]>(() => {
    if (activeTab === "aktivitas") {
      return [
        textCol<ActivityLogItem>({
          key: "user_name",
          header: "Pengguna / Pelaku",
          cell: (row) => (
            <div>
              <p className="text-foreground font-semibold text-xs">{row.user_name}</p>
              <p className="text-muted-foreground text-[11px]">{row.user_role}</p>
            </div>
          )
        }),
        textCol<ActivityLogItem>({
          key: "platform",
          header: "Platform",
          cell: (row) => (
            row.platform === "MOBILE" ? (
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 text-[10px] font-medium gap-1">
                <Smartphone className="h-3 w-3" />
                Mobile
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20 text-[10px] font-medium gap-1">
                <Laptop className="h-3 w-3" />
                Web
              </Badge>
            )
          )
        }),
        textCol<ActivityLogItem>({
          key: "crud_operation",
          header: "Operasi Data",
          cell: (row) => {
            const op = row.crud_operation || "UPDATE";
            let color = "bg-secondary text-secondary-foreground";
            if (op === "CREATE") color = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20";
            if (op === "UPDATE") color = "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20";
            if (op === "DELETE") color = "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20";

            return (
              <Badge variant="outline" className={`font-semibold text-[10px] uppercase ${color}`}>
                {op}
              </Badge>
            );
          }
        }),
        textCol<ActivityLogItem>({
          key: "activity_type",
          header: "Aktivitas & Modul",
          cell: (row) => (
            <div className="space-y-1 max-w-[280px]">
              <span className="text-xs font-semibold text-foreground block">
                {row.activity_type}
              </span>
              <p className="text-[11px] text-muted-foreground line-clamp-1" title={row.human_description}>
                {row.human_description}
              </p>
            </div>
          )
        }),
        textCol<ActivityLogItem>({
          key: "risk_level",
          header: "Risiko",
          cell: (row) => {
            const level = row.risk_level;
            if (level === "KRITIS") {
              return (
                <Badge variant="destructive" className="text-[10px] font-semibold gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Kritis
                </Badge>
              );
            }
            if (level === "TINGGI") {
              return (
                <Badge variant="outline" className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20 text-[10px] font-semibold gap-1">
                  <ShieldAlert className="h-3 w-3" />
                  Tinggi
                </Badge>
              );
            }
            if (level === "SEDANG") {
              return (
                <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 text-[10px] font-semibold gap-1">
                  <Shield className="h-3 w-3" />
                  Sedang
                </Badge>
              );
            }
            return (
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 text-[10px] font-semibold gap-1">
                <ShieldCheck className="h-3 w-3" />
                Rendah
              </Badge>
            );
          }
        }),
        textCol<ActivityLogItem>({
          key: "device_info",
          header: "Perangkat & IP",
          cell: (row) => (
            <div className="space-y-0.5">
              <span className="text-xs text-foreground font-mono">{row.ip_address}</span>
              <span className="text-[11px] text-muted-foreground truncate block max-w-[150px]" title={row.device_info}>
                {row.device_info}
              </span>
            </div>
          )
        }),
        dateCol<ActivityLogItem>({
          key: "created_at",
          header: "Waktu Aksi",
          includeTime: true
        }),
        textCol<ActivityLogItem>({
          key: "id",
          header: "Rincian",
          cell: (row) => (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectLog?.(row)}
              className="h-7 px-2 text-xs font-medium gap-1 text-muted-foreground hover:text-foreground"
            >
              <Eye className="h-3.5 w-3.5" />
              Detail
            </Button>
          )
        })
      ];
    }

    // Default: Tab Keamanan
    return [
      textCol<ActivityLogItem>({
        key: "user_name",
        header: "Pengguna / Guru",
        cell: (row) => (
          <div>
            <p className="text-foreground font-semibold text-xs">{row.user_name}</p>
            <p className="text-muted-foreground text-[11px]">{row.user_role}</p>
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "platform",
        header: "Platform",
        cell: (row) => (
          row.platform === "MOBILE" ? (
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 text-[10px] font-medium gap-1">
              <Smartphone className="h-3 w-3" />
              Mobile
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20 text-[10px] font-medium gap-1">
              <Laptop className="h-3 w-3" />
              Web
            </Badge>
          )
        )
      }),
      textCol<ActivityLogItem>({
        key: "activity_type",
        header: "Aktivitas Keamanan",
        cell: (row) => (
          <div className="space-y-1 max-w-[260px]">
            <span className="text-xs font-semibold text-foreground block">
              {row.activity_type}
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1" title={row.human_description}>
              {row.human_description}
            </p>
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "ip_address",
        header: "Jaringan & Lokasi",
        cell: (row) => (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-medium">{row.ip_address}</span>
              {row.is_vpn && (
                <Badge variant="destructive" className="text-[9px] px-1 py-0 font-semibold uppercase">
                  VPN
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1">
              {row.location_type === "GPS_PRECISE" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {row.location}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Globe className="h-3 w-3 shrink-0" />
                  {row.location || "Indonesia"}
                </span>
              )}
            </div>
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "risk_level",
        header: "Tingkat Risiko",
        cell: (row) => {
          const level = row.risk_level;
          if (level === "KRITIS") {
            return (
              <div className="flex flex-col gap-0.5">
                <Badge variant="destructive" className="w-fit text-[10px] font-semibold gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Kritis
                </Badge>
                {row.suspicious_reason && (
                  <span className="text-[10px] text-destructive max-w-[140px] truncate" title={row.suspicious_reason}>
                    {row.suspicious_reason}
                  </span>
                )}
              </div>
            );
          }
          if (level === "TINGGI") {
            return (
              <div className="flex flex-col gap-0.5">
                <Badge variant="outline" className="w-fit bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20 text-[10px] font-semibold gap-1">
                  <ShieldAlert className="h-3 w-3" />
                  Tinggi
                </Badge>
                {row.suspicious_reason && (
                  <span className="text-[10px] text-rose-600 dark:text-rose-400 max-w-[140px] truncate" title={row.suspicious_reason}>
                    {row.suspicious_reason}
                  </span>
                )}
              </div>
            );
          }
          if (level === "SEDANG") {
            return (
              <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 text-[10px] font-semibold gap-1">
                <Shield className="h-3 w-3" />
                Sedang
              </Badge>
            );
          }
          return (
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 text-[10px] font-semibold gap-1">
              <ShieldCheck className="h-3 w-3" />
              Rendah
            </Badge>
          );
        }
      }),
      dateCol<ActivityLogItem>({
        key: "created_at",
        header: "Waktu Sesi",
        includeTime: true
      }),
      textCol<ActivityLogItem>({
        key: "id",
        header: "Rincian",
        cell: (row) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectLog?.(row)}
            className="h-7 px-2 text-xs font-medium gap-1 text-muted-foreground hover:text-foreground"
          >
            <Eye className="h-3.5 w-3.5" />
            Detail
          </Button>
        )
      })
    ];
  }, [activeTab, onSelectLog]);

  const table = useDataGrid({ columns, data });

  return { table, columns };
}
