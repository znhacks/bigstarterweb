"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { id, enUS } from "date-fns/locale";
import { profileRepository } from "@/supabase/repositories/profiles";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { subscriptionRepository } from "@/supabase/repositories/subscriptions";
import { transactionRepository } from "@/supabase/repositories/transactions";
import { useSchoolContext } from "@/hooks/use-school-context";

// Helper client-side untuk Cookie (Diselaraskan dengan AppSidebar)
const getCookie = (name: string) => {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
};

export function useUserWorkspaceDashboard() {
  const locale = useLocale();
  const params = useParams();
  const tenantSlug = params?.tenant_slug as string | undefined;

  let schoolContext: any = null;
  try {
    schoolContext = useSchoolContext();
  } catch (e) {
    // Fallback
  }

  const activeSchool = schoolContext?.activeSchool;
  const activeSchoolCode = activeSchool?.school_code || activeSchool?.school_id || schoolContext?.activeSchoolId;

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<any | null>(null);

  // State Multi-Tenant
  const [memberships, setMemberships] = useState<any[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);

  // State data terikat dengan Tenant Aktif
  const [activeTenant, setActiveTenant] = useState<any | null>(null);
  const [tenantMembers, setTenantMembers] = useState<any[]>([]);
  const [tenantSubscription, setTenantSubscription] = useState<any | null>(null);
  const [tenantTransactions, setTenantTransactions] = useState<any[]>([]);
  const [tenantSchools, setTenantSchools] = useState<any[]>([]);

  // 1. Memuat data profil pengguna & daftar keanggotaan organisasi
  const loadUserAndMemberships = useCallback(async () => {
    setIsLoading(true);
    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await (await profileRepository(supabase)).query().select("*").eq("id", user.id).single();
      setProfile(prof);

      const { data: memberList, error } = await (await membershipRepository(supabase))
        .query()
        .select(
          `
          id,
          created_at,
          tenant_id,
          role_id,
          tenants (
            id,
            name,
            slug,
            logo,
            status,
            created_at,
            default_locale,
            timezone,
            currency,
            business_email
          ),
          roles (
            id,
            name
          )
        `
        )
        .eq("user_id", user.id);

      let list: any[] = (memberList as any[]) || [];

      if (list.length === 0) {
        const { getUserOrganizationsAction } = await import("@/app/actions/tenant");
        const serverOrgs = await getUserOrganizationsAction();
        if (serverOrgs.length > 0) {
          list = serverOrgs.map((o) => ({
            id: o.id,
            tenant_id: o.id,
            role_id: "member",
            tenants: o,
            roles: { id: "member", name: "Member" }
          }));
        }
      }

      // Ensure tenant matching URL slug is fetched if not present in memberships list
      if (tenantSlug) {
        const hasSlug = list.some(
          (m) => m.tenants?.slug?.toLowerCase() === tenantSlug.toLowerCase()
        );
        if (!hasSlug) {
          const { data: directTenant } = await supabase
            .from("tenants")
            .select("id, name, slug, logo, status, created_at, default_locale, timezone, currency, business_email")
            .ilike("slug", tenantSlug)
            .maybeSingle();

          if (directTenant) {
            list.unshift({
              id: "direct-" + directTenant.id,
              tenant_id: directTenant.id,
              role_id: "member",
              tenants: directTenant,
              roles: { id: "member", name: "Member" }
            });
          }
        }
      }

      setMemberships(list);
    } catch (e) {
      console.error("Gagal memuat parameter keanggotaan pengguna:", e);
    } finally {
      setIsLoading(false);
    }
  }, [tenantSlug]);

  useEffect(() => {
    loadUserAndMemberships();
  }, [loadUserAndMemberships]);

  // 2. Sinkronisasi aktifasi tenant berdasarkan URL (slug) atau Cookie/LocalStorage
  useEffect(() => {
    if (memberships.length === 0) return;

    let targetTenant: any = null;

    if (tenantSlug) {
      // Prioritas 1: Sesuai dengan parameter slug URL saat ini
      const matched = memberships.find(
        (m) => m.tenants?.slug?.toLowerCase() === tenantSlug.toLowerCase()
      );
      if (matched) targetTenant = matched.tenants;
    }

    if (!targetTenant) {
      // Prioritas 2: Membaca fallback cookie/localStorage
      const savedTenantId = getCookie("active_tenant_id") || (typeof localStorage !== "undefined" ? localStorage.getItem("active_org_id") : null);
      const matched = memberships.find((m) => m.tenant_id === savedTenantId);
      if (matched) targetTenant = matched.tenants;
    }

    // Default: Jika tidak ditemukan kecocokan, gunakan workspace pertama yang tersedia
    const finalTenant = targetTenant || memberships[0]?.tenants;
    if (finalTenant) {
      setActiveTenantId(finalTenant.id);
      setActiveTenant(finalTenant);
    }
  }, [tenantSlug, memberships]);

  // State Sekolah Aktif untuk Filtering Otomatis
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(null);

  useEffect(() => {
    const initialCode =
      activeSchoolCode ||
      (typeof window !== "undefined"
        ? localStorage.getItem("activeSchoolId") || getCookie("active_school_id")
        : null);
    if (initialCode && !activeSchoolId) {
      setActiveSchoolId(initialCode);
    }
  }, [activeSchoolCode, activeSchoolId]);

  // 3. Mengambil data transaksi, langganan, dan anggota tim untuk Tenant & Sekolah yang aktif
  const loadActiveTenantData = useCallback(async (tenantId: string, schoolId?: string | null) => {
    try {
      const selectedSchool = schoolId !== undefined ? schoolId : activeSchoolId;
      const { getTenantDashboardDataAction } = await import("@/app/actions/tenant");
      const serverData = await getTenantDashboardDataAction(tenantId, tenantSlug, selectedSchool);

      let membersList: any[] = serverData.members || [];

      // Unshift profile only if no specific school code filter or profile is part of tenant
      if (profile && !membersList.some((m) => m.user_id === profile.id)) {
        const userMem = memberships.find((m) => m.tenant_id === tenantId);
        membersList.unshift({
          id: userMem?.id || "self-" + profile.id,
          user_id: profile.id,
          created_at: userMem?.created_at || new Date().toISOString(),
          role_id: userMem?.role_id || "member",
          profiles: profile,
          roles: userMem?.roles || { id: "member", name: "Member" }
        });
      }

      setTenantMembers(membersList);
      setTenantSubscription(serverData.subscription || null);
      setTenantTransactions(serverData.transactions || []);
      
      if (tenantId) {
        const { data: testData } = await supabase.from("refresh_test").select("*").eq("tenant_id", tenantId);
        setTenantSchools(testData || []);
      }
    } catch (e) {
      console.error("Gagal memuat relasi data workspace aktif:", e);
    }
  }, [profile, memberships, tenantSlug, activeSchoolId]);

  useEffect(() => {
    if (activeTenantId) {
      loadActiveTenantData(activeTenantId, activeSchoolId);
    } else {
      loadActiveTenantData(tenantSlug || "", activeSchoolId);
    }
  }, [activeTenantId, activeSchoolId, tenantSlug, loadActiveTenantData]);

  // 4. Integrasi Event Listener "activeSchoolChange" & "active-org-changed"
  useEffect(() => {
    const handleSchoolChangeEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      const newSchoolId = customEvent.detail?.schoolId;
      if (newSchoolId) {
        setActiveSchoolId(newSchoolId);
        const tId = activeTenantId || "";
        loadActiveTenantData(tId, newSchoolId);
      }
    };

    const handleOrgChangedEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      const newTenantId = customEvent.detail?.tenantId;
      if (newTenantId && memberships.length > 0) {
        const matched = memberships.find((m) => m.tenant_id === newTenantId);
        if (matched) {
          setActiveTenantId(matched.tenant_id);
          setActiveTenant(matched.tenants);
        }
      }
    };

    const handleRefresh = () => {
      const tId = activeTenantId || "";
      loadActiveTenantData(tId, activeSchoolId);
    };

    window.addEventListener("activeSchoolChange", handleSchoolChangeEvent);
    window.addEventListener("active-org-changed", handleOrgChangedEvent);
    window.addEventListener("app:refresh", handleRefresh);
    return () => {
      window.removeEventListener("activeSchoolChange", handleSchoolChangeEvent);
      window.removeEventListener("active-org-changed", handleOrgChangedEvent);
      window.removeEventListener("app:refresh", handleRefresh);
    };
  }, [activeTenantId, memberships, loadActiveTenantData, activeSchoolId]);

  // Realtime subscription for refresh_test auto-refresh test
  useEffect(() => {
    if (!activeTenantId) return;
    const channel = supabase
      .channel('refresh_test_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'refresh_test',
          filter: `tenant_id=eq.${activeTenantId}`,
        },
        (payload) => {
          console.log('Realtime update on refresh_test:', payload);
          // Auto refresh data
          loadActiveTenantData(activeTenantId, activeSchoolId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTenantId, activeSchoolId, loadActiveTenantData]);

  const getRelativeTime = useCallback(
    (dateStr: string) => {
      try {
        return formatDistanceToNow(new Date(dateStr), {
          addSuffix: true,
          locale: locale === "id" ? id : enUS
        });
      } catch (e) {
        return dateStr;
      }
    },
    [locale]
  );

  const metrics = useMemo(() => {
    const totalOrganizations = memberships.length;
    const totalTeamMembers = tenantMembers.length;
    const isId = locale === "id";

    let activePlanName = isId ? "Tidak Ada" : "Nothing Here";
    if (tenantSubscription && tenantSubscription.status === "active") {
      activePlanName = tenantSubscription.plan_id
        ? `${tenantSubscription.plan_id.toUpperCase()} PLAN`
        : isId ? "PAKET GRATIS" : "FREE PLAN";
    }

    let billingStatus = isId ? "Tidak Ada Tagihan" : "No Upcoming Billing";
    if (tenantSubscription && tenantSubscription.ends_at) {
      const expirationDate = new Date(tenantSubscription.ends_at);
      const formattedDate = expirationDate.toLocaleDateString(isId ? "id-ID" : "en-US", {
        day: "numeric",
        month: "long"
      });
      billingStatus =
        tenantSubscription.status === "active"
          ? isId ? `Perpanjang ${formattedDate}` : `Renew ${formattedDate}`
          : isId ? `Kedaluwarsa ${formattedDate}` : `Expires ${formattedDate}`;
    }

    return {
      totalOrganizations,
      totalTeamMembers,
      activePlanName,
      billingStatus
    };
  }, [memberships, tenantMembers, tenantSubscription, locale]);

  const recentActivities = useMemo(() => {
    const list: { event: string; time: string; timestamp: number }[] = [];

    if (tenantSubscription?.created_at) {
      list.push({
        event: locale === "id"
          ? `Status langganan: ${tenantSubscription.plan_id ? tenantSubscription.plan_id.toUpperCase() : "Aktif"}`
          : `Subscription status: ${tenantSubscription.plan_id ? tenantSubscription.plan_id.toUpperCase() : "Active"}`,
        time: getRelativeTime(tenantSubscription.created_at),
        timestamp: new Date(tenantSubscription.created_at).getTime()
      });
    }

    (tenantTransactions || []).slice(0, 3).forEach((tx) => {
      const isPaid = ["paid", "completed", "success", "settlement"].includes(tx.status?.toLowerCase());
      list.push({
        event: locale === "id"
          ? `Transaksi ${tx.plan_name || "paket"} (${isPaid ? "Lunas" : tx.status})`
          : `Transaction ${tx.plan_name || "plan"} (${isPaid ? "Paid" : tx.status})`,
        time: getRelativeTime(tx.created_at),
        timestamp: new Date(tx.created_at).getTime()
      });
    });

    (tenantMembers || []).slice(0, 3).forEach((m) => {
      if (m.created_at) {
        const name = m.profiles?.full_name || m.profiles?.email || (locale === "id" ? "Anggota" : "Member");
        list.push({
          event: locale === "id"
            ? `${name} bergabung sebagai ${m.roles?.name || "Anggota"}`
            : `${name} joined as ${m.roles?.name || "Member"}`,
          time: getRelativeTime(m.created_at),
          timestamp: new Date(m.created_at).getTime()
        });
      }
    });

    return list
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5)
      .map(({ event, time }) => ({ event, time }));
  }, [tenantSubscription, tenantTransactions, tenantMembers, getRelativeTime, locale]);


  return {
    locale,
    isLoading,
    profile,
    memberships,
    activeTenant,
    tenantMembers,
    tenantSubscription,
    tenantTransactions,
    tenantSchools,
    metrics,
    recentActivities,
    getRelativeTime,
    reloadWorkspaceData: () => activeTenantId && loadActiveTenantData(activeTenantId)
  };
}
