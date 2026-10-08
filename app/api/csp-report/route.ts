// app/csp-report/route.ts
import { type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    let payload: any = {};
    
    if (rawBody) {
      try {
        payload = JSON.parse(rawBody);
      } catch {
        payload = { raw: rawBody };
      }
    }

    const report = payload["csp-report"] || payload;

    // Log CSP violation in dev/monitoring
    console.warn("⚠️ [CSP Violation Report]:", {
      timestamp: new Date().toISOString(),
      documentUri: report["document-uri"] || report.documentUri,
      violatedDirective: report["violated-directive"] || report.violatedDirective,
      blockedUri: report["blocked-uri"] || report.blockedUri,
      effectiveDirective: report["effective-directive"] || report.effectiveDirective,
      originalPolicy: report["original-policy"] ? "(truncated)" : undefined
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("[CSP Report Error]:", error);
    return new Response(null, { status: 204 });
  }
}
