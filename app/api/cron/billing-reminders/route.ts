// app/api/cron/billing-reminders/route.ts
//
// Route cron untuk pengecekan masa aktif paket prabayar (Vercel cron / webhook luar).
// Dilindungi JOBS_SECRET (fallback CRON_SECRET).

import { NextRequest, NextResponse } from "next/server";
import "@/lib/jobs/handlers"; // side-effect: registrasi handler
import { runJob } from "@/lib/jobs/registry";
import { CHECK_BILLING_EXPIRATIONS } from "@/lib/jobs/handlers/billing-reminders";
import { vercelJobsConfig } from "@/config/jobs";

export async function GET(req: NextRequest) {
  const secret = vercelJobsConfig.secret;
  const auth = req.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const result = await runJob(CHECK_BILLING_EXPIRATIONS);
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 500 }
    );
  }
}
