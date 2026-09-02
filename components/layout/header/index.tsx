"use client";

import { PanelLeftClose, PanelLeftOpen, RefreshCw } from "lucide-react";
import Link from "next/link";
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

import { Separator } from "@/components/ui/separator";
import Notifications from "@/components/layout/header/notifications";
import Search from "@/components/layout/header/search";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import UserMenu from "@/components/layout/header/user-menu";
import { ThemeCustomizerPanel } from "@/components/theme-customizer";
import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/providers/session-provider";
import { supabase } from "@/lib/supabase";

function RefreshButton() {
  const router = useRouter();
  const { user } = useSession();
  const [isAutoRefresh, setIsAutoRefresh] = useState(false);
  const [testData, setTestData] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);

  const isSuperadmin = !!user?.isSuperadmin;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Interval for auto-refreshing the page (Applies to ALL users when turned on)
  useEffect(() => {
    if (!isAutoRefresh) return;
    
    const interval = setInterval(() => {
      router.refresh();
      window.dispatchEvent(new Event("app:refresh"));
    }, 5000); // 5 seconds interval

    return () => clearInterval(interval);
  }, [isAutoRefresh, router]);

  // Fetch and Realtime Logic for Superadmin Overlay ONLY
  useEffect(() => {
    if (!isAutoRefresh || !isSuperadmin) return;
    
    // Fetch initial data
    const fetchData = async () => {
      const { data, error } = await supabase.from("refresh_test").select("*").order("created_at", { ascending: false });
      if (error) console.error(error);
      setTestData(data || []);
    };
    fetchData();

    // Setup realtime subscription
    const channel = supabase
      .channel('header_refresh_test_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'refresh_test' }, (payload) => {
        console.log('Realtime update on refresh_test:', payload);
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAutoRefresh, isSuperadmin]);

  const handleRefresh = () => {
    const nextState = !isAutoRefresh;
    setIsAutoRefresh(nextState);
    if (nextState) {
      router.refresh();
      window.dispatchEvent(new Event("app:refresh"));
    }
  };

  const overlay = isAutoRefresh && isSuperadmin && mounted ? createPortal(
    <div className="fixed bottom-6 right-6 z-[9999] w-[400px] animate-in slide-in-from-bottom-5 fade-in duration-300">
      <Card className="border-dashed border-2 border-primary/40 bg-card shadow-2xl backdrop-blur-md">
        <CardHeader className="py-4 border-b border-border/40">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                Tes Auto Refresh
              </CardTitle>
              <CardDescription className="text-xs text-foreground/80 leading-relaxed">
                Data di bawah ini akan diperbarui secara otomatis jika ada perubahan di database (tabel <code className="bg-muted px-1 rounded">refresh_test</code>).
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6 -mt-1 -mr-1 rounded-full opacity-70 hover:opacity-100" onClick={() => setIsAutoRefresh(false)}>
              <span className="sr-only">Close</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 max-h-[50vh] overflow-y-auto bg-primary/5">
          {testData && testData.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {testData.map((item: any) => (
                <Badge key={item.id} variant="secondary" className="px-3 py-1.5 text-sm bg-background border-primary/20">
                  {item.text_content}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic text-center py-4">
              Tidak ada data. Silakan isi tabel refresh_test di Supabase.
            </p>
          )}
        </CardContent>
      </Card>
    </div>,
    document.body
  ) : null;

  return (
    <>
      <Button
        onClick={handleRefresh}
        variant={isAutoRefresh ? "secondary" : "ghost"}
        size="icon"
        className={`transition-all ${isAutoRefresh ? "bg-primary/20 text-primary hover:bg-primary/30" : ""}`}
        title="Toggle Auto Refresh">
        <RefreshCw className={`h-4 w-4 ${isAutoRefresh ? "animate-spin" : ""}`} />
      </Button>
      {overlay}
    </>
  );
}

export function SiteHeader() {
  const { toggleSidebar, open } = useSidebar();

  return (
    <header className="bg-background/40 sticky top-0 z-50 flex h-(--header-height) shrink-0 items-center gap-2 border-b backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:rounded-ss-xl md:rounded-se-xl">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2">
        <Button onClick={toggleSidebar} size="icon" variant="ghost">
          {open ? <PanelLeftClose /> : <PanelLeftOpen />}
        </Button>
        <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
        <Search />

        <div className="ms-auto flex items-center gap-2">
          <RefreshButton />
          <Notifications />
          <ThemeSwitch />
          {/* <ThemeCustomizerPanel /> */}
          <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
