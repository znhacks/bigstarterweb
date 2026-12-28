-- =========================================================================
-- MIGRATION: 20261228000001_security_hardening_2.sql
-- Tujuan: Menutup celah eskalasi privilege & IDOR pada level database (RLS,
-- trigger kolom sensitif, dan hak eksekusi fungsi) di atas service-role app.
-- Idempotent: aman dijalankan ulang.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 0. Helper: deteksi konteks service_role (bypass guard trigger)
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_privileged_db_context()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  -- Sengaja memakai session_user (bukan current_user) agar fungsi trigger
  -- SECURITY DEFINER tetap bisa membedakan request service_role vs authenticated.
  SELECT session_user IN (
           'service_role', 'postgres', 'supabase_admin',
           'supabase_auth_admin', 'dashboard_user'
         )
      OR COALESCE(
           NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
           ''
         ) = 'service_role';
$$;

-- Helper: apakah aktor (auth.uid()) di tenant tertentu boleh memberikan role target
-- (seluruh permission role target harus dimiliki aktor; superadmin selalu boleh).
CREATE OR REPLACE FUNCTION public.actor_can_assign_role(p_tenant_id uuid, p_role_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_is_super boolean := false;
  v_missing integer := 0;
BEGIN
  IF p_tenant_id IS NULL OR p_role_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT COALESCE(is_superadmin, false)
    INTO v_is_super
  FROM public.profiles
  WHERE id = auth.uid();

  IF v_is_super THEN
    RETURN true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE user_id = auth.uid() AND tenant_id = p_tenant_id
  ) THEN
    RETURN false;
  END IF;

  SELECT count(*)
    INTO v_missing
  FROM public.role_permissions rp
  JOIN public.permissions p ON p.id = rp.permission_id
  WHERE rp.role_id = p_role_id
    AND NOT EXISTS (
      SELECT 1
      FROM public.memberships m
      JOIN public.role_permissions arp ON arp.role_id = m.role_id
      JOIN public.permissions ap ON ap.id = arp.permission_id
      WHERE m.user_id = auth.uid()
        AND m.tenant_id = p_tenant_id
        AND ap.name = p.name
    );

  RETURN v_missing = 0;
END;
$$;

-- -------------------------------------------------------------------------
-- 1. PROFILES: cegah user mengubah is_superadmin/status/ban via REST API
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_privileged_db_context() THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_superadmin := false;
    NEW.status := 'active';
    NEW.banned_until := NULL;
    NEW.banned_reason := NULL;
    NEW.deleted_at := NULL;
    RETURN NEW;
  END IF;

  -- Izinkan lazy unban oleh middleware: banned -> active hanya jika masa ban
  -- sudah benar-benar lewat dan kolom sensitif lain tidak disentuh.
  IF OLD.status = 'banned'
     AND NEW.status = 'active'
     AND OLD.banned_until IS NOT NULL
     AND OLD.banned_until <= now()
     AND NEW.banned_until IS NULL
     AND NEW.is_superadmin IS NOT DISTINCT FROM OLD.is_superadmin
     AND NEW.deleted_at IS NOT DISTINCT FROM OLD.deleted_at THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.is_superadmin IS DISTINCT FROM OLD.is_superadmin
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.banned_until IS DISTINCT FROM OLD.banned_until
     OR NEW.banned_reason IS DISTINCT FROM OLD.banned_reason
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    RAISE EXCEPTION 'Perubahan kolom sensitif profil tidak diizinkan';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_privileged_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileged_columns
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.guard_profile_privileged_columns();

-- -------------------------------------------------------------------------
-- 2. TENANTS: lindungi school_code/status/slug/db_model dari update REST
--    dan batasi insert langsung oleh authenticated (tanpa school_code).
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_tenant_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_privileged_db_context() THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Tenant yang dibuat langsung dari client tidak boleh mengklaim kode sekolah
    -- atau mengubah model/status; pembuatan tenant resmi selalu via server (service role).
    NEW.school_code := NULL;
    NEW.db_model := 'SHARED';
    NEW.status := 'active';
    NEW.deleted_at := NULL;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.school_code IS DISTINCT FROM OLD.school_code
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
     OR NEW.db_model IS DISTINCT FROM OLD.db_model
     OR NEW.slug IS DISTINCT FROM OLD.slug THEN
    RAISE EXCEPTION 'Perubahan kolom sensitif tenant tidak diizinkan';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_tenant_privileged_columns ON public.tenants;
CREATE TRIGGER trg_guard_tenant_privileged_columns
BEFORE INSERT OR UPDATE ON public.tenants
FOR EACH ROW
EXECUTE FUNCTION public.guard_tenant_privileged_columns();

DROP POLICY IF EXISTS "User terautentikasi dapat membuat tenant baru" ON public.tenants;
DROP POLICY IF EXISTS "tenants_insert_restricted" ON public.tenants;
CREATE POLICY "tenants_insert_restricted"
ON public.tenants
FOR INSERT
TO authenticated
WITH CHECK (
    school_code IS NULL
    AND db_model = 'SHARED'
    AND status = 'active'
    AND deleted_at IS NULL
    AND (slug IS NULL OR slug ~ '^[a-z0-9-]{3,100}$')
);

-- -------------------------------------------------------------------------
-- 3. MEMBERSHIPS: cegah admin menaikkan role sendiri / memberi Owner
--    (role target harus assignable oleh aktor).
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_membership_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_h integer;
  v_target_h integer;
  v_new_h integer;
  v_target_role text;
  v_owner_count integer;
BEGIN
  IF public.is_privileged_db_context() THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT public.actor_can_assign_role(NEW.tenant_id, NEW.role_id) THEN
      RAISE EXCEPTION 'Tidak boleh menambahkan anggota dengan role yang melebihi otoritas Anda';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
      RAISE EXCEPTION 'Keanggotaan tidak dapat dipindahkan ke user/tenant lain';
    END IF;

    IF NEW.role_id IS DISTINCT FROM OLD.role_id THEN
      IF NEW.user_id = auth.uid() THEN
        RAISE EXCEPTION 'Anda tidak dapat mengubah role akun Anda sendiri';
      END IF;

      SELECT r.hierarchy_level
        INTO v_actor_h
      FROM public.memberships m
      JOIN public.roles r ON r.id = m.role_id
      WHERE m.user_id = auth.uid()
        AND m.tenant_id = OLD.tenant_id
      LIMIT 1;

      SELECT r.hierarchy_level, lower(r.name)
        INTO v_target_h, v_target_role
      FROM public.roles r
      WHERE r.id = OLD.role_id;

      IF v_actor_h IS NULL OR COALESCE(v_target_h, 0) >= v_actor_h THEN
        RAISE EXCEPTION 'Tidak boleh mengubah anggota dengan hierarki setara atau lebih tinggi';
      END IF;

      IF NOT public.actor_can_assign_role(OLD.tenant_id, NEW.role_id) THEN
        RAISE EXCEPTION 'Role target melebihi otoritas Anda';
      END IF;

      SELECT r.hierarchy_level
        INTO v_new_h
      FROM public.roles r
      WHERE r.id = NEW.role_id;

      IF COALESCE(v_new_h, 0) > COALESCE(v_actor_h, 0) THEN
        RAISE EXCEPTION 'Role target memiliki hierarki lebih tinggi dari Anda';
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  -- DELETE
  SELECT r.hierarchy_level, lower(r.name)
    INTO v_target_h, v_target_role
  FROM public.roles r
  WHERE r.id = OLD.role_id;

  -- Owner terakhir tidak boleh dihapus, termasuk saat keluar mandiri.
  IF v_target_role = 'owner' THEN
    SELECT count(*)
      INTO v_owner_count
    FROM public.memberships
    WHERE tenant_id = OLD.tenant_id AND role_id = OLD.role_id;
    IF v_owner_count <= 1 THEN
      RAISE EXCEPTION 'Owner terakhir tidak dapat dihapus';
    END IF;
  END IF;

  IF OLD.user_id = auth.uid() THEN
    RETURN OLD;
  END IF;

  SELECT r.hierarchy_level
    INTO v_actor_h
  FROM public.memberships m
  JOIN public.roles r ON r.id = m.role_id
  WHERE m.user_id = auth.uid()
    AND m.tenant_id = OLD.tenant_id
  LIMIT 1;

  IF v_actor_h IS NULL OR COALESCE(v_target_h, 0) >= v_actor_h THEN
    RAISE EXCEPTION 'Tidak boleh menghapus anggota dengan hierarki setara atau lebih tinggi';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_membership_changes ON public.memberships;
CREATE TRIGGER trg_guard_membership_changes
BEFORE INSERT OR UPDATE OR DELETE ON public.memberships
FOR EACH ROW
EXECUTE FUNCTION public.guard_membership_changes();

-- -------------------------------------------------------------------------
-- 4. INVITATIONS: cegah admin mengundang role Owner / melebihi otoritas
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_invitation_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_privileged_db_context() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT public.actor_can_assign_role(NEW.tenant_id, NEW.role_id) THEN
      RAISE EXCEPTION 'Tidak boleh mengundang dengan role yang melebihi otoritas Anda';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'Undangan tidak dapat dipindahkan ke tenant lain';
  END IF;

  IF NEW.role_id IS DISTINCT FROM OLD.role_id THEN
    IF NOT public.actor_can_assign_role(OLD.tenant_id, NEW.role_id) THEN
      RAISE EXCEPTION 'Role undangan melebihi otoritas Anda';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_invitation_role ON public.invitations;
CREATE TRIGGER trg_guard_invitation_role
BEFORE INSERT OR UPDATE ON public.invitations
FOR EACH ROW
EXECUTE FUNCTION public.guard_invitation_role();

-- -------------------------------------------------------------------------
-- 5. SUBSCRIPTIONS: cegah upgrade/plan manipulation via REST; insert hanya
--    superadmin (service role bypass).
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_subscription_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_privileged_db_context() THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.plan_id IS DISTINCT FROM OLD.plan_id
     OR NEW.provider IS DISTINCT FROM OLD.provider
     OR NEW.provider_subscription_id IS DISTINCT FROM OLD.provider_subscription_id
     OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
     OR NEW.cancel_at_period_end IS DISTINCT FROM OLD.cancel_at_period_end
     OR NEW.pending_plan_id IS DISTINCT FROM OLD.pending_plan_id
     OR NEW.interval IS DISTINCT FROM OLD.interval
     OR NEW.provider_customer_id IS DISTINCT FROM OLD.provider_customer_id THEN
    RAISE EXCEPTION 'Perubahan kolom sensitif langganan tidak diizinkan';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status <> 'refund_requested' OR OLD.status NOT IN ('active', 'trialing') THEN
      RAISE EXCEPTION 'Perubahan status langganan tidak diizinkan';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_subscription_privileged_columns ON public.subscriptions;
CREATE TRIGGER trg_guard_subscription_privileged_columns
BEFORE UPDATE ON public.subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.guard_subscription_privileged_columns();

DROP POLICY IF EXISTS "subscriptions_write_admin" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_write_superadmin" ON public.subscriptions;
CREATE POLICY "subscriptions_write_superadmin"
ON public.subscriptions
FOR INSERT
TO authenticated
WITH CHECK (is_superadmin());

-- -------------------------------------------------------------------------
-- 6. AUDIT LOGS: cegah pemalsuan log oleh user & batasi baca log mentah
-- -------------------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_insert"
ON public.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (is_superadmin());

DROP POLICY IF EXISTS "audit_logs_select" ON public.audit_logs;
CREATE POLICY "audit_logs_select"
ON public.audit_logs
FOR SELECT
TO authenticated
USING (
    is_superadmin()
    OR user_id = auth.uid()
    OR (
        tenant_id IS NOT NULL
        AND (
            is_tenant_admin(tenant_id)
            OR has_permission(tenant_id, 'monitoring.activity_logs')
        )
    )
);

-- -------------------------------------------------------------------------
-- 7. SCHOOL LOGS: ganti pencocokan LIKE substring dengan exact token match
-- -------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['school_activity_logs', 'school_users', 'school_journal_logs']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl || '_select', tbl);
      EXECUTE format($f$
        CREATE POLICY %I ON public.%I
        FOR SELECT TO authenticated
        USING (
          is_superadmin()
          OR EXISTS (
            SELECT 1
            FROM public.tenants t
            JOIN public.memberships m ON m.tenant_id = t.id
            WHERE m.user_id = auth.uid()
              AND EXISTS (
                SELECT 1
                FROM unnest(string_to_array(COALESCE(t.school_code, ''), ',')) AS sc(code)
                WHERE btrim(sc.code) = public.%I.school_code
              )
          )
        );
      $f$, tbl || '_select', tbl, tbl);
    END IF;
  END LOOP;
END;
$$;

-- -------------------------------------------------------------------------
-- 8. FUNCTIONS: perbaiki redeem_coupon (param p_tenant_id), cabut eksekusi
--    publik pada fungsi sensitif, dan cabut grant anon pada view tasks
-- -------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.redeem_coupon(text, uuid);

CREATE OR REPLACE FUNCTION public.redeem_coupon(p_code text, p_tenant_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_coupon RECORD;
  v_existing uuid;
BEGIN
  IF p_code IS NULL OR p_tenant_id IS NULL THEN
    RETURN 'invalid';
  END IF;

  SELECT id, valid_until, max_redemptions, redeemed_count
    INTO v_coupon
  FROM public.coupons
  WHERE lower(code) = lower(p_code)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 'invalid';
  END IF;

  IF v_coupon.valid_until IS NOT NULL AND now() > v_coupon.valid_until THEN
    RETURN 'expired';
  END IF;

  IF v_coupon.max_redemptions IS NOT NULL
     AND v_coupon.redeemed_count >= v_coupon.max_redemptions THEN
    RETURN 'quota_full';
  END IF;

  SELECT id INTO v_existing
  FROM public.coupon_redemptions
  WHERE coupon_id = v_coupon.id AND tenant_id = p_tenant_id
  LIMIT 1;

  IF v_existing IS NOT NULL THEN
    RETURN 'already_redeemed';
  END IF;

  BEGIN
    INSERT INTO public.coupon_redemptions (coupon_id, tenant_id)
    VALUES (v_coupon.id, p_tenant_id);
  EXCEPTION WHEN unique_violation THEN
    RETURN 'already_redeemed';
  END;

  UPDATE public.coupons
  SET redeemed_count = redeemed_count + 1
  WHERE id = v_coupon.id;

  RETURN 'redeemed';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_coupon(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_coupon(text, uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.actor_can_assign_role(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.actor_can_assign_role(uuid, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_privileged_db_context() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_privileged_db_context() TO service_role;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public' AND p.proname = 'create_new_tenant_schema'
  ) THEN
    REVOKE EXECUTE ON FUNCTION public.create_new_tenant_schema(text) FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.create_new_tenant_schema(text) TO service_role;
  END IF;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.views
    WHERE table_schema = 'public' AND table_name = 'tasks'
  ) THEN
    REVOKE ALL ON public.tasks FROM anon;
  END IF;
END;
$$;

ALTER FUNCTION public.is_privileged_db_context() SET search_path = public, pg_temp;
ALTER FUNCTION public.actor_can_assign_role(uuid, uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.guard_profile_privileged_columns() SET search_path = public, pg_temp;
ALTER FUNCTION public.guard_tenant_privileged_columns() SET search_path = public, pg_temp;
ALTER FUNCTION public.guard_membership_changes() SET search_path = public, pg_temp;
ALTER FUNCTION public.guard_invitation_role() SET search_path = public, pg_temp;
ALTER FUNCTION public.guard_subscription_privileged_columns() SET search_path = public, pg_temp;
