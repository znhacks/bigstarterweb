// middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { profileRepository } from "@/supabase/repositories/profiles";

function isPublicApiPath(path: string): boolean {
  return (
    path.startsWith("/api/public") ||
    path.startsWith("/api/webhooks") ||
    path.startsWith("/api/cron") ||
    path.startsWith("/api/billing/webhook") ||
    path.startsWith("/api/monitoring/webhook") ||
    path.startsWith("/api/welcome-mail") ||
    path.startsWith("/api/csp-report") ||
    path.startsWith("/api/contact") ||
    path.startsWith("/api/otp") ||
    path.startsWith("/api/theme") ||
    path.startsWith("/api/v1") ||
    path.startsWith("/api/rpc")
  );
}

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const path = request.nextUrl.pathname;

  // Forward client metadata jika ada (tanpa memblokir alur request)
  const deviceId = request.cookies.get("jm_device_id")?.value;
  if (deviceId) {
    requestHeaders.set("x-device-id", deviceId);
  }

  requestHeaders.set("x-current-path", path);

  let response = NextResponse.next({
    request: {
      headers: requestHeaders
    }
  });

  const urlStr = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!urlStr || !anonKey) {
    return response;
  }

  const supabase = createServerClient(
    urlStr,
    anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options: any;
          }[]
        ) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request: {
              headers: requestHeaders
            }
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        }
      }
    }
  );

  try {
    const {
      data: { user }
    } = await supabase.auth.getUser();

    const url = request.nextUrl.clone();

    // Rute API Publik & Webhooks
    const isPublicApi = isPublicApiPath(path);

    // Endpoint API dilindungi
    const isProtectedApi = path.startsWith("/api/") && !isPublicApi;

    const isAuthPage =
      path.startsWith("/login") ||
      path.startsWith("/register") ||
      path.startsWith("/forgot-password");
    const isRestorePage = path.startsWith("/restore");
    const isJoinPage = path.startsWith("/join");
    const isAuthCallback = path.startsWith("/auth/callback");

    // Rute default tujuan setelah login
    const DEFAULT_REDIRECT_ROUTE = "/";

    const isPublicPage =
      path === "/" ||
      path.startsWith("/privacy-policy") ||
      path.startsWith("/terms-of-service") ||
      path.startsWith("/about") ||
      path.startsWith("/daftarsekolah") ||
      path.startsWith("/contact") ||
      path.startsWith("/pricing") ||
      path === "/sitemap.xml" ||
      path === "/robots.txt";

    // ALUR 1: JIKA USER BELUM LOGIN
    if (!user) {
      // Tolak akses API terlindungi dengan 401 Unauthorized secara kaku
      if (isProtectedApi) {
        return NextResponse.json(
          {
            success: false,
            error: "Unauthorized: Token atau sesi autentikasi tidak valid"
          },
          { status: 401 }
        );
      }

      if (isJoinPage) {
        const nextTarget = encodeURIComponent(`${url.pathname}${url.search}`);
        url.pathname = "/register";
        url.search = `?next=${nextTarget}`;
        return NextResponse.redirect(url);
      }

      if (!isAuthPage && !isAuthCallback && !isPublicPage) {
        const nextTarget = encodeURIComponent(`${url.pathname}${url.search}`);
        url.pathname = "/login";
        url.search = `?next=${nextTarget}`;
        return NextResponse.redirect(url);
      }

      return response;
    }

    // ALUR 2: USER SUDAH LOGIN - cek status akun deterministik (active/deleted/banned)
    const profileRepo = await profileRepository(supabase);
    const { data: profile } = await profileRepo
      .query()
      .select("status, banned_until, banned_reason, is_superadmin")
      .eq("id", user.id)
      .maybeSingle();

    const status = (profile as any)?.status ?? "active";
    const bannedUntil = (profile as any)?.banned_until ?? null;
    const isSuperadmin =
      (profile as any)?.is_superadmin === true ||
      user.app_metadata?.role === "superadmin";

    // (a) SOFT-DELETED
    if (status === "deleted") {
      if (isProtectedApi) {
        return NextResponse.json(
          { success: false, error: "Akun telah dinonaktifkan." },
          { status: 403 }
        );
      }
      const allowed = isRestorePage || isAuthPage || isAuthCallback;
      if (!allowed) {
        url.pathname = "/restore";
        url.search = "";
        return NextResponse.redirect(url);
      }
      return response;
    }

    // (b) BANNED → blok akses app
    if (status === "banned") {
      const expired = bannedUntil ? new Date(bannedUntil).getTime() <= Date.now() : false;
      if (expired) {
        // Lazy unban jika masa ban sudah lewat
        await profileRepo
          .query()
          .update({ status: "active", banned_until: null, banned_reason: null })
          .eq("id", user.id);
      } else {
        if (isProtectedApi) {
          return NextResponse.json(
            { success: false, error: "Akun Anda sedang ditangguhkan (banned)." },
            { status: 403 }
          );
        }
        const allowed = isAuthPage || isAuthCallback;
        if (!allowed) {
          url.pathname = "/login";
          url.search = "?reason=banned";
          return NextResponse.redirect(url);
        }
        return response;
      }
    }

    // (c) RBAC: Protect /superadmin & /api-docs routes dari non-superadmin
    if (
      path.startsWith("/superadmin") ||
      path.startsWith("/api/superadmin") ||
      path.startsWith("/api-docs")
    ) {
      if (!isSuperadmin) {
        if (isProtectedApi) {
          return NextResponse.json(
            { success: false, error: "Forbidden: Hak akses superadmin diperlukan" },
            { status: 403 }
          );
        }
        url.pathname = "/";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }

    // Redirect Superadmin accessing root / or /dashboard to /superadmin/dashboard
    if (isSuperadmin && (path === "/" || path === "" || path === "/dashboard")) {
      url.pathname = "/superadmin/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Redirect user yang sudah login bila mengakses halaman auth
    if (isAuthPage) {
      url.pathname = isSuperadmin ? "/superadmin/dashboard" : DEFAULT_REDIRECT_ROUTE;
      url.search = "";
      return NextResponse.redirect(url);
    }

    return response;
  } catch (error) {
    console.error("[Middleware] Security error caught safely:", error);
    const isPublic =
      path === "/" ||
      path.startsWith("/login") ||
      path.startsWith("/register") ||
      path.startsWith("/forgot-password") ||
      path.startsWith("/privacy-policy") ||
      path.startsWith("/terms-of-service") ||
      path.startsWith("/about") ||
      path.startsWith("/daftarsekolah") ||
      path.startsWith("/pricing");

    if (!isPublic) {
      if (path.startsWith("/api/") && !isPublicApiPath(path)) {
        return NextResponse.json(
          { success: false, error: "Terjadi kesalahan verifikasi autentikasi." },
          { status: 401 }
        );
      }
      if (isPublicApiPath(path)) {
        return response;
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|css|js|map)$).*)"
  ]
};
