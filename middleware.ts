// middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { profileRepository } from "@/supabase/repositories/profiles";

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);

  // Forward cookie device ID & GPS geolokasi ke Request Headers
  const deviceId = request.cookies.get("jm_device_id")?.value;
  if (deviceId) {
    requestHeaders.set("x-device-id", deviceId);
  }

  const geoLat = request.cookies.get("jm_geo_lat")?.value;
  const geoLng = request.cookies.get("jm_geo_lng")?.value;
  if (geoLat && geoLng) {
    requestHeaders.set("x-geo-lat", geoLat);
    requestHeaders.set("x-geo-lng", geoLng);
  }

  const geoCity = request.cookies.get("jm_geo_city")?.value;
  const geoRegion = request.cookies.get("jm_geo_region")?.value;
  if (geoCity) requestHeaders.set("x-geo-city", geoCity);
  if (geoRegion) requestHeaders.set("x-geo-region", geoRegion);

  requestHeaders.set("x-current-path", request.nextUrl.pathname);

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
    const path = url.pathname;

    const isAuthPage =
      path.startsWith("/login") ||
      path.startsWith("/register") ||
      path.startsWith("/forgot-password");
    const isRestorePage = path.startsWith("/restore");
    const isJoinPage = path.startsWith("/join");
    const isAuthCallback = path.startsWith("/auth/callback");
    const isVerifySecurityPage = path.startsWith("/verify-security");

    // Rute default tujuan setelah login
    const DEFAULT_REDIRECT_ROUTE = "/";

    const isPublicPage =
      path === "/" ||
      path.startsWith("/privacy-policy") ||
      path.startsWith("/terms-of-service") ||
      path.startsWith("/about") ||
      path.startsWith("/contact");

    // ALUR 1: JIKA USER BELUM LOGIN
    if (!user) {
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

    // ALUR 2: USER SUDAH LOGIN  -  cek status akun (active/deleted/banned).
    // Profile SENDIRI selalu bisa dibaca (policy profiles mengizinkan id=auth.uid()
    // meski deleted/banned).
    const profileRepo = await profileRepository(supabase);
    const { data: profile } = await profileRepo
      .query()
      .select("status, banned_until, banned_reason, address_country, is_superadmin")
      .eq("id", user.id)
      .maybeSingle();

    const status = (profile as any)?.status ?? "active";
    const bannedUntil = (profile as any)?.banned_until ?? null;
    const hasCountry = !!(profile as any)?.address_country;
    const isSuperadmin =
      (profile as any)?.is_superadmin === true ||
      user.app_metadata?.role === "superadmin";

    // (a) SOFT-DELETED → arahkan ke /restore (kecuali route publik/restore/login).
    if (status === "deleted") {
      const allowed = isRestorePage || isAuthPage || isAuthCallback;
      if (!allowed) {
        url.pathname = "/restore";
        url.search = "";
        return NextResponse.redirect(url);
      }
      return response;
    }

    // (b) BANNED → blok akses app.
    if (status === "banned") {
      const expired = bannedUntil ? new Date(bannedUntil).getTime() <= Date.now() : false;
      if (expired) {
        // Lazy unban: ban kedaluwarsa → aktifkan kembali (RLS mengizinkan update sendiri).
        await profileRepo
          .query()
          .update({ status: "active", banned_until: null, banned_reason: null })
          .eq("id", user.id);
        // lanjut sebagai active (di bawah)
      } else {
        const allowed = isAuthPage || isAuthCallback;
        if (!allowed) {
          url.pathname = "/login";
          url.search = "?reason=banned";
          return NextResponse.redirect(url);
        }
        return response;
      }
    }

    // Protect /superadmin routes from non-superadmins
    if (path.startsWith("/superadmin") && !isSuperadmin) {
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Redirect Superadmin accessing root / or /dashboard to /superadmin/dashboard
    if (isSuperadmin && (path === "/" || path === "" || path === "/dashboard")) {
      url.pathname = "/superadmin/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // (c) ACTIVE  -  alur normal.
    if (isAuthPage) {
      url.pathname = isSuperadmin ? "/superadmin/dashboard" : DEFAULT_REDIRECT_ROUTE;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // LOCATION & DEVICE VERIFICATION GATE (Validasi koordinat numerik)
    const geoLatCookie = request.cookies.get("jm_geo_lat")?.value;
    const latNum = geoLatCookie ? parseFloat(geoLatCookie) : NaN;
    const hasGeoVerification = !isNaN(latNum) && latNum >= -90 && latNum <= 90;
    const isProtectedDashboard =
      !isVerifySecurityPage &&
      !isRestorePage &&
      !isJoinPage &&
      !isAuthPage &&
      !isAuthCallback &&
      !isPublicPage;

    if (!hasGeoVerification && isProtectedDashboard) {
      const nextTarget = encodeURIComponent(`${url.pathname}${url.search}`);
      url.pathname = "/verify-security";
      url.search = `?next=${nextTarget}`;
      return NextResponse.redirect(url);
    }

    if (hasGeoVerification && isVerifySecurityPage) {
      const nextParam = url.searchParams.get("next");
      url.pathname = nextParam ? decodeURIComponent(nextParam) : (isSuperadmin ? "/superadmin/dashboard" : "/");
      url.search = "";
      return NextResponse.redirect(url);
    }

    // ONBOARDING GATE (Dilewati agar tidak terjebak loop pada rute yang tidak ada)

    // ORGANIZATION GATE (Dilewati agar penanganan organisasi dikelola otoritatif oleh getUserTenants)

    return response;
  } catch (error) {
    console.error("Middleware error caught safely:", error);
    const path = request.nextUrl.pathname;
    const isPublic =
      path === "/" ||
      path.startsWith("/login") ||
      path.startsWith("/register") ||
      path.startsWith("/forgot-password") ||
      path.startsWith("/privacy-policy") ||
      path.startsWith("/terms-of-service");

    if (!isPublic) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|api-docs|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|css|js|map)$).*)"
  ]
};
