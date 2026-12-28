// app/api/notifications/push/subscribe/route.ts
//
// Endpoint pendaftaran/penghapusan Web Push subscription per user.
// Memakai RLS server client (createClient) sehingga policy push_subscriptions
// (CRUD milik sendiri) men-validasi user_id = auth.uid().

import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pushSubscriptionRepository } from "@/supabase/repositories/push-subscriptions";

// Batasi endpoint push ke penyedia web-push resmi agar server tidak bisa
// diarahkan melakukan request ke URL internal (SSRF) saat mengirim notifikasi.
const ALLOWED_PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
  "wns.windows.com"
];

function isAllowedPushEndpoint(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "443") return false;
  const host = url.hostname.toLowerCase();
  return ALLOWED_PUSH_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
  const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh.trim() : "";
  const auth = typeof body?.keys?.auth === "string" ? body.keys.auth.trim() : "";
  const userAgent = typeof body?.userAgent === "string" ? body.userAgent.slice(0, 500) : null;

  let endpointUrl: URL | null = null;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    endpointUrl = null;
  }

  if (
    !endpoint ||
    endpoint.length > 2048 ||
    !endpointUrl ||
    !isAllowedPushEndpoint(endpointUrl) ||
    !p256dh ||
    p256dh.length > 512 ||
    !/^[A-Za-z0-9_+/=-]+$/.test(p256dh) ||
    !auth ||
    auth.length > 256 ||
    !/^[A-Za-z0-9_+/=-]+$/.test(auth)
  ) {
    return NextResponse.json({ error: "invalid subscription" }, { status: 400 });
  }

  const supabase = await createClient();
  const repo = await pushSubscriptionRepository(supabase);
  const { error } = await repo.upsert({
    user_id: user.id,
    endpoint,
    keys: { p256dh, auth },
    user_agent: userAgent
  });
  if (error) {
    console.error("[push/subscribe] push subscription error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
  if (!endpoint || endpoint.length > 2048) {
    return NextResponse.json({ error: "endpoint required" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint)
    .eq("user_id", user.id);
  if (error) {
    console.error("[push/subscribe] push subscription error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
