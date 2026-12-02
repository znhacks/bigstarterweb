"use client";

import { PanelLeftClose, PanelLeftOpen, Home } from "lucide-react";
import React from "react";
import Link from "next/link";

import { Separator } from "@/components/ui/separator";
import Notifications from "@/components/layout/header/notifications";
import Search from "@/components/layout/header/search";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const { toggleSidebar, open } = useSidebar();

  return (
    <header className="bg-background/40 sticky top-0 z-50 flex h-(--header-height) shrink-0 items-center gap-2 border-b backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:rounded-ss-xl md:rounded-se-xl">
      <div className="flex w-full items-center gap-1.5 px-3 sm:px-4 lg:gap-2">
        <Button onClick={toggleSidebar} size="icon" variant="ghost" className="h-8 w-8 sm:h-9 sm:w-9">
          {open ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          <span className="sr-only">Toggle Sidebar</span>
        </Button>
        <Separator orientation="vertical" className="mx-1 sm:mx-2 data-[orientation=vertical]:h-4" />
        <Search />

        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <Button asChild size="icon-sm" variant="ghost" title="Beranda">
            <Link href="/" aria-label="Beranda">
              <Home className="h-4 w-4" />
              <span className="sr-only">Beranda</span>
            </Link>
          </Button>
          <Notifications />
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
