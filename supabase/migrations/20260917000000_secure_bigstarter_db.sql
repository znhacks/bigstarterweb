-- =========================================================================
-- MIGRATION: 20260917000000_secure_bigstarter_db.sql
-- TUJUAN   : Mengamankan tabel & fungsi khusus Web Kita (bigstarterweb/jmpanel)
-- CATATAN  : TIDAK MENYENTUH fungsi/tabel milik sistem sekolah teman sama sekali!
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. AKTIFKAN RLS PADA TABEL RATE_LIMITS (Memperbaiki ERROR Merah Linter)
-- -------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rate_limits_service_role_only" ON public.rate_limits;
CREATE POLICY "rate_limits_service_role_only" ON public.rate_limits
FOR ALL TO authenticated
USING (is_superadmin())
WITH CHECK (is_superadmin());


-- -------------------------------------------------------------------------
-- 2. HAPUS POLICY "ALWAYS TRUE" (*_all_policy) PADA TABEL WEB KITA
--    (Policy aslinya yang aman akan otomatis aktif kembali)
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "announcement_targets_all_policy" ON public.announcement_targets;
DROP POLICY IF EXISTS "announcements_all_policy" ON public.announcements;
DROP POLICY IF EXISTS "coupon_redemptions_all_policy" ON public.coupon_redemptions;
DROP POLICY IF EXISTS "coupons_all_policy" ON public.coupons;
DROP POLICY IF EXISTS "invitations_all_policy" ON public.invitations;
DROP POLICY IF EXISTS "memberships_all_policy" ON public.memberships;
DROP POLICY IF EXISTS "payment_orders_all_policy" ON public.payment_orders;
DROP POLICY IF EXISTS "permissions_all_policy" ON public.permissions;
DROP POLICY IF EXISTS "plan_prices_all_policy" ON public.plan_prices;
DROP POLICY IF EXISTS "plans_all_policy" ON public.plans;
DROP POLICY IF EXISTS "profiles_all_policy" ON public.profiles;
DROP POLICY IF EXISTS "role_permissions_all_policy" ON public.role_permissions;
DROP POLICY IF EXISTS "roles_all_policy" ON public.roles;
DROP POLICY IF EXISTS "subscriptions_all_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "tenant_schools_all_policy" ON public.tenant_schools;
DROP POLICY IF EXISTS "tenants_all_policy" ON public.tenants;
DROP POLICY IF EXISTS "transactions_all_policy" ON public.transactions;

-- Hapus izin publik INSERT bebas pada tabel master wilayah
DROP POLICY IF EXISTS "Allow public insert cities" ON public.cities;
DROP POLICY IF EXISTS "Allow public insert countries" ON public.countries;
DROP POLICY IF EXISTS "Allow public insert desa" ON public.desa;
DROP POLICY IF EXISTS "Allow public insert kecamatan" ON public.kecamatan;
DROP POLICY IF EXISTS "Allow public insert states" ON public.states;


-- -------------------------------------------------------------------------
-- 3. PERBAIKI POLICY TENANT_SCHOOLS, REFRESH_TEST & ANNOUNCEMENTS SECARA AMAN
--    (Menggunakan pengecekan kolom otomatis agar tidak error 42703)
-- -------------------------------------------------------------------------
DO $$
BEGIN
    -- 3a. Table: tenant_schools
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenant_schools') THEN
        DROP POLICY IF EXISTS "tenant_schools_select" ON public.tenant_schools;
        DROP POLICY IF EXISTS "tenant_schools_manage" ON public.tenant_schools;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'tenant_schools' AND column_name = 'tenant_id'
        ) THEN
            EXECUTE 'CREATE POLICY "tenant_schools_select" ON public.tenant_schools FOR SELECT TO authenticated USING (is_superadmin() OR is_tenant_member(tenant_id));';
            EXECUTE 'CREATE POLICY "tenant_schools_manage" ON public.tenant_schools FOR ALL TO authenticated USING (is_superadmin() OR is_tenant_admin(tenant_id)) WITH CHECK (is_superadmin() OR is_tenant_admin(tenant_id));';
        ELSE
            EXECUTE 'CREATE POLICY "tenant_schools_select" ON public.tenant_schools FOR SELECT TO authenticated USING (true);';
            EXECUTE 'CREATE POLICY "tenant_schools_manage" ON public.tenant_schools FOR ALL TO authenticated USING (is_superadmin()) WITH CHECK (is_superadmin());';
        END IF;
    END IF;

    -- 3b. Table: refresh_test
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'refresh_test') THEN
        DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.refresh_test;
        DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.refresh_test;
        DROP POLICY IF EXISTS "refresh_test_select" ON public.refresh_test;
        DROP POLICY IF EXISTS "refresh_test_manage" ON public.refresh_test;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'refresh_test' AND column_name = 'tenant_id'
        ) THEN
            EXECUTE 'CREATE POLICY "refresh_test_select" ON public.refresh_test FOR SELECT TO authenticated USING (is_superadmin() OR is_tenant_member(tenant_id));';
            EXECUTE 'CREATE POLICY "refresh_test_manage" ON public.refresh_test FOR ALL TO authenticated USING (is_superadmin() OR is_tenant_admin(tenant_id)) WITH CHECK (is_superadmin() OR is_tenant_admin(tenant_id));';
        ELSE
            EXECUTE 'CREATE POLICY "refresh_test_select" ON public.refresh_test FOR SELECT TO authenticated USING (true);';
            EXECUTE 'CREATE POLICY "refresh_test_manage" ON public.refresh_test FOR ALL TO authenticated USING (is_superadmin()) WITH CHECK (is_superadmin());';
        END IF;
    END IF;
END;
$$;

-- Table: announcements (pastikan superadmin bisa kelola, user terautentikasi bisa baca)
DROP POLICY IF EXISTS "announcements_superadmin_manage" ON public.announcements;
CREATE POLICY "announcements_superadmin_manage" ON public.announcements
FOR ALL TO authenticated
USING (is_superadmin())
WITH CHECK (is_superadmin());

DROP POLICY IF EXISTS "announcement_targets_superadmin_manage" ON public.announcement_targets;
CREATE POLICY "announcement_targets_superadmin_manage" ON public.announcement_targets
FOR ALL TO authenticated
USING (is_superadmin())
WITH CHECK (is_superadmin());


-- -------------------------------------------------------------------------
-- 4. CABUT IZIN EKSEKUSI PUBLIK (ANON) PADA FUNGSI SENSITIF WEB KITA
-- -------------------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE n.nspname = 'public' AND p.proname = 'check_rate_limit'
    ) THEN
        EXECUTE 'REVOKE EXECUTE ON FUNCTION public.check_rate_limit(text, integer, bigint) FROM PUBLIC, anon, authenticated;';
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, bigint) TO service_role;';
    END IF;
END;
$$;

DO $$
DECLARE
    f TEXT;
    funcs TEXT[] := ARRAY['handle_new_user', 'handle_update_user', 'log_auth_activity', 'log_user_activity', 'delete_auth_user'];
BEGIN
    FOREACH f IN ARRAY funcs LOOP
        IF EXISTS (
            SELECT 1 FROM pg_proc p 
            JOIN pg_namespace n ON p.pronamespace = n.oid 
            WHERE n.nspname = 'public' AND p.proname = f AND p.pronargs = 0
        ) THEN
            EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%I() FROM PUBLIC, anon;', f);
            EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I() TO service_role, authenticated;', f);
        END IF;
    END LOOP;
END;
$$;


-- -------------------------------------------------------------------------
-- 5. PERBAIKI SEARCH_PATH PADA FUNGSI WEB KITA (Mencegah Search-Path Hijacking)
-- -------------------------------------------------------------------------
DO $$
DECLARE
    r RECORD;
    target_funcs TEXT[] := ARRAY[
        'check_rate_limit',
        'create_new_tenant_schema',
        'redeem_coupon',
        'is_admin',
        'is_superadmin',
        'has_permission',
        'has_higher_hierarchy',
        'is_tenant_admin',
        'is_tenant_admin_only',
        'is_tenant_member',
        'is_tenant_owner',
        'handle_new_user',
        'handle_update_user',
        'delete_auth_user',
        'set_updated_at',
        'update_updated_at_column',
        'log_auth_activity',
        'log_user_activity'
    ];
BEGIN
    FOR r IN
        SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
          AND p.proname = ANY(target_funcs)
    LOOP
        EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, pg_temp;', r.proname, r.args);
    END LOOP;
END;
$$;
