"use client";

import { useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { useDataGrid, textCol, dateCol } from "@/components/data-table";
import { type ActivityLogItem } from "./actions";

export function useActivityLogsLogic(
  data: ActivityLogItem[],
  activeTab: "keamanan" | "aktivitas" = "keamanan"
) {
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
              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[9px] font-semibold gap-1">
                Mobile
              </Badge>
            ) : (
              <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[9px] font-semibold gap-1">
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
            if (op === "CREATE") color = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
            if (op === "UPDATE") color = "bg-blue-500/10 text-blue-600 border-blue-500/20";
            if (op === "DELETE") color = "bg-red-500/10 text-red-600 border-red-500/20";

            return (
              <Badge className={`font-bold text-[9px] uppercase ${color}`}>
                {op}
              </Badge>
            );
          }
        }),
        textCol<ActivityLogItem>({
          key: "activity_type",
          header: "Aksi / Modul",
          cell: (row) => (
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-foreground block">
                {row.activity_type}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">
                {row.school_code}
              </span>
            </div>
          )
        }),
        textCol<ActivityLogItem>({
          key: "payload_changes",
          header: "Rincian Data",
          cell: (row) => {
            const payload = row.payload_changes;
            if (!payload || Object.keys(payload).length === 0) {
              return <span className="text-muted-foreground text-[11px]">-</span>;
            }
            const preview = JSON.stringify(payload).slice(0, 70);
            return (
              <span
                className="font-mono text-[10px] text-muted-foreground max-w-[220px] truncate block"
                title={JSON.stringify(payload, null, 2)}
              >
                {preview}...
              </span>
            );
          }
        }),
        textCol<ActivityLogItem>({
          key: "device_info",
          header: "Perangkat & IP",
          cell: (row) => (
            <div className="space-y-0.5">
              <span className="text-xs text-foreground font-mono">{row.ip_address}</span>
              <span className="text-[10px] text-muted-foreground truncate block max-w-[150px]" title={row.device_info}>
                {row.device_info}
              </span>
            </div>
          )
        }),
        dateCol<ActivityLogItem>({
          key: "created_at",
          header: "Waktu Aksi",
          includeTime: true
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
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[9px] font-semibold gap-1">
              Mobile
            </Badge>
          ) : (
            <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[9px] font-semibold gap-1">
              Web
            </Badge>
          )
        )
      }),
      textCol<ActivityLogItem>({
        key: "activity_type",
        header: "Tipe Event",
        cell: (row) => (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium">{row.activity_type}</span>
            <Badge
              className={`w-fit font-bold text-[9px] uppercase ${row.event_type === "LOGIN"
                  ? "bg-blue-500/10 text-blue-600 border-blue-500/20"
                  : row.event_type === "REGISTER"
                    ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                    : row.event_type === "LOGOUT"
                      ? "bg-gray-500/10 text-gray-600 border-gray-500/20"
                      : row.event_type === "SUSPICIOUS_ATTEMPT"
                        ? "bg-red-500/20 text-red-600 border-red-500/30"
                        : "bg-secondary text-secondary-foreground"
                }`}
            >
              {row.event_type}
            </Badge>
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "device_info",
        header: "Perangkat & Hardware ID",
        cell: (row) => (
          <div className="space-y-1 max-w-[220px]">
            <span className="text-foreground text-xs font-medium truncate block" title={row.device_info}>
              {row.device_info || "-"}
            </span>
            {row.device_id && row.device_id !== "UNKNOWN" && (
              <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0 bg-muted/50 text-muted-foreground">
                ID: {row.device_id.length > 12 ? `${row.device_id.slice(0, 10)}...` : row.device_id}
              </Badge>
            )}
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "ip_address",
        header: "IP & Lokasi Fisik",
        cell: (row) => (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-semibold">{row.ip_address}</span>
              {row.is_vpn && (
                <Badge variant="destructive" className="text-[9px] px-1.5 py-0 font-bold uppercase">
                  VPN / Proxy
                </Badge>
              )}
            </div>
            <div>
              {row.location_type === "GPS_PRECISE" ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  📍 {row.location}
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground">
                  🌐 {row.location || "Indonesia"}
                </span>
              )}
            </div>
          </div>
        )
      }),
      textCol<ActivityLogItem>({
        key: "status",
        header: "Status Keamanan",
        cell: (row) => (
          row.is_suspicious ? (
            <div className="flex flex-col">
              <Badge variant="destructive" className="w-fit text-[10px] font-bold gap-1">
                ⚠️ PERHATIAN
              </Badge>
              {row.suspicious_reason && (
                <span className="text-[9px] text-destructive mt-0.5 max-w-[150px] leading-tight">
                  {row.suspicious_reason}
                </span>
              )}
            </div>
          ) : (
            <Badge
              className="rounded-full px-2 py-0.5 text-[10px] uppercase font-bold bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
            >
              ✓ AMAN
            </Badge>
          )
        )
      }),
      dateCol<ActivityLogItem>({
        key: "created_at",
        header: "Waktu Sesi",
        includeTime: true
      })
    ];
  }, [activeTab]);

  const table = useDataGrid({ columns, data });

  return { table, columns };
}
