import "server-only";
import { jurnalMengajarSupabaseAdmin } from "@/lib/jurnalmengajar-supabase";

export async function getTenantSchoolCodes(dbClient: any, tenant: any): Promise<string[]> {
  const set = new Set<string>();

  if (typeof tenant?.school_code === "string") {
    tenant.school_code
      .split(",")
      .map((c: string) => c.trim())
      .filter(Boolean)
      .forEach((c: string) => set.add(c));
  }

  try {
    const { data: tSchools } = await dbClient
      .from("tenant_schools")
      .select("school_id, school_code")
      .eq("tenant_id", tenant.id);

    (tSchools || []).forEach((ts: any) => {
      if (ts.school_id) set.add(String(ts.school_id));
      if (ts.school_code) set.add(String(ts.school_code));
    });
  } catch {
    // tenant_schools may not be reachable with the given client; fall back to school_code
  }

  return Array.from(set);
}

export function matchTenantSchools(schools: any[], _tenantName: string, schoolCodes: string[]) {
  // Hanya cocokkan kode/ID/NPSN secara persis. Jangan pernah mencocokkan nama
  // sekolah (bisa diubah pengguna) atau substring, karena dapat membocorkan
  // data sekolah tenant lain.
  const normalizedTokens = new Set<string>();
  for (const code of schoolCodes || []) {
    if (typeof code !== "string") continue;
    for (const token of code.split(",")) {
      const t = token.trim().toLowerCase();
      if (t) normalizedTokens.add(t);
    }
  }

  if (normalizedTokens.size === 0) return [];

  const matchedSchoolsRaw = (schools || []).filter((s: any) => {
    const sCodes = String(s.code || "")
      .split(",")
      .map((c: string) => c.trim().toLowerCase())
      .filter(Boolean);
    const sId = String(s.id ?? "").trim().toLowerCase();
    const sNpsn = String(s.npsn ?? "").trim().toLowerCase();

    return (
      sCodes.some((c: string) => normalizedTokens.has(c)) ||
      (sId !== "" && normalizedTokens.has(sId)) ||
      (sNpsn !== "" && normalizedTokens.has(sNpsn))
    );
  });

  const namedSchools = matchedSchoolsRaw.filter((s: any) => s.name && s.name.trim() !== "");
  return namedSchools.length > 0 ? namedSchools : matchedSchoolsRaw;
}

export async function resolveTenantMonitoredSchools(tenantName: string, schoolCodes: string[]) {
  const { data: schools } = await jurnalMengajarSupabaseAdmin
    .from("schools")
    .select("id, name, code, npsn");
  return matchTenantSchools(schools || [], tenantName, schoolCodes);
}
