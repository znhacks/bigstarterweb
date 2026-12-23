import { NextResponse, type NextRequest } from "next/server";
import { runAuditAnalyzer } from "@/scripts/audit-analyzer";
import { timingSafeEqualString, extractBearerToken } from "@/lib/security/secret";

/**
 * Scheduled Cron Endpoint untuk Audit Analyzer
 * Menjalankan analisis batch asinkron dari audit logs.
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    const token = extractBearerToken(authHeader);

    // Fail-closed: secret wajib diset dan harus cocok.
    if (!cronSecret || !timingSafeEqualString(token, cronSecret)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized cron execution" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawWindow = parseInt(searchParams.get("window") || "60", 10);
    const windowMinutes = Number.isFinite(rawWindow) ? Math.min(Math.max(rawWindow, 1), 24 * 60) : 60;

    const result = await runAuditAnalyzer({ windowMinutes });

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      ...result
    });
  } catch (error: any) {
    console.error("[Cron AuditAnalyzer] Failed:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
