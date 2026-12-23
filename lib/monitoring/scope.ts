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

export function matchTenantSchools(schools: any[], tenantName: string, schoolCodes: string[]) {
  const tenantNameLower = (tenantName || "").trim().toLowerCase();

  const matchedSchoolsRaw = (schools || []).filter((s: any) => {
    const sCode = (s.code || "").trim().toLowerCase();
    const sId = (s.id || "").toString().trim().toLowerCase();
    const sNpsn = (s.npsn || "").toString().trim().toLowerCase();
    const sName = (s.name || "").trim().toLowerCase();
    const sCodes = sCode.split(",").map((c: string) => c.trim()).filter(Boolean);

    const codeMatch = schoolCodes.some((code: string) => {
      const cLower = code.trim().toLowerCase();
      if (!cLower) return false;
      const cTokens = cLower.split(",").map((t: string) => t.trim()).filter(Boolean);
      return cTokens.some(
        (token) =>
          token === sCode ||
          sCodes.includes(token) ||
          token === sId ||
          Boolean(sNpsn && token === sNpsn) ||
          Boolean(sName && (sName === token || sName.includes(token)))
      );
    });

    const nameMatch = Boolean(
      tenantNameLower &&
        sName &&
        (sName === tenantNameLower || sName.includes(tenantNameLower) || tenantNameLower.includes(sName))
    );

    return codeMatch || nameMatch;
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
