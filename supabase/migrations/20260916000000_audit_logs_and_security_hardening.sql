-- Migration file: Audit Logs table, Rate Limiting, and Multi-Tenant RLS Hardening
-- Tanggal: 2026-09-16

-- 1. Pastikan tabel public.audit_logs terdefinisi sesuai skema aplikasi
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    school_id VARCHAR(100),
    user_id UUID,
    user_role VARCHAR(100),
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    payload_changes JSONB,
    ip_address VARCHAR(100),
    user_agent TEXT,
    device_id VARCHAR(100),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    city VARCHAR(100),
    region VARCHAR(100),
    country VARCHAR(100),
    is_vpn BOOLEAN DEFAULT false,
    location_type VARCHAR(50) DEFAULT 'IP_ESTIMATE',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indeks performa untuk query audit log multi-tenant & analitik keamanan
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created ON public.audit_logs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_school_created ON public.audit_logs(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_device_id ON public.audit_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- 2. Tabel & Function Rate Limiting Persisten (Atomic Postgres Counter untuk Serverless)
CREATE TABLE IF NOT EXISTS public.rate_limits (
    key VARCHAR(255) PRIMARY KEY,
    count INT NOT NULL DEFAULT 1,
    reset_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits(reset_at);

-- Function atomic check_rate_limit: menangani race condition & instance terisolasi di serverless
CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_key TEXT,
    p_limit INT,
    p_window_ms BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_now TIMESTAMPTZ := clock_timestamp();
    v_reset_at TIMESTAMPTZ;
    v_count INT;
    v_remaining INT;
    v_allowed BOOLEAN;
BEGIN
    -- Pembersihan otomatis record kadaluarsa (> 1 jam)
    IF random() < 0.05 THEN
        DELETE FROM public.rate_limits WHERE reset_at < v_now - INTERVAL '1 hour';
    END IF;

    -- Lock row untuk atomic transaction
    SELECT reset_at, count INTO v_reset_at, v_count
    FROM public.rate_limits
    WHERE key = p_key
    FOR UPDATE;

    IF NOT FOUND OR v_reset_at <= v_now THEN
        -- Memulai sliding window baru
        v_reset_at := v_now + (p_window_ms || ' milliseconds')::INTERVAL;
        v_count := 1;
        v_allowed := true;
        v_remaining := p_limit - 1;

        INSERT INTO public.rate_limits (key, count, reset_at, updated_at)
        VALUES (p_key, v_count, v_reset_at, v_now)
        ON CONFLICT (key) DO UPDATE
        SET count = 1, reset_at = v_reset_at, updated_at = v_now;
    ELSE
        -- Window waktu masih berjalan
        IF v_count >= p_limit THEN
            v_allowed := false;
            v_remaining := 0;
        ELSE
            v_count := v_count + 1;
            v_allowed := true;
            v_remaining := p_limit - v_count;

            UPDATE public.rate_limits
            SET count = v_count, updated_at = v_now
            WHERE key = p_key;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', v_allowed,
        'limit', p_limit,
        'remaining', v_remaining,
        'reset_at', EXTRACT(EPOCH FROM v_reset_at) * 1000
    );
END;
$$;

-- Batasi hak eksekusi hanya untuk service_role (mencegah manipulasi rate limit dari publik via Supabase Anon RPC)
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INT, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INT, BIGINT) TO service_role;

-- 3. PERBAIKAN RLS: Mengunci kebocoran data multi-tenant
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_journal_logs ENABLE ROW LEVEL SECURITY;

-- Cabut seluruh policy lama yang terlalu longgar
DROP POLICY IF EXISTS "Allow select audit_logs for all" ON public.audit_logs;
DROP POLICY IF EXISTS "Allow insert audit_logs for all" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_logs_select" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_logs_insert" ON public.audit_logs;

DROP POLICY IF EXISTS "school_activity_logs_select" ON public.school_activity_logs;
DROP POLICY IF EXISTS "school_users_select" ON public.school_users;
DROP POLICY IF EXISTS "school_journal_logs_select" ON public.school_journal_logs;

-- Policy Baru: audit_logs
-- Hanya superadmin, anggota tenant bersangkutan, atau user pemilik log yang boleh membaca
CREATE POLICY "audit_logs_select" ON public.audit_logs
FOR SELECT TO authenticated
USING (
    is_superadmin()
    OR (tenant_id IS NOT NULL AND is_tenant_member(tenant_id))
    OR (user_id = auth.uid())
);

-- Hanya user terotentikasi untuk dirinya sendiri / anggota tenant yang boleh insert log langsung dari client
CREATE POLICY "audit_logs_insert" ON public.audit_logs
FOR INSERT TO authenticated
WITH CHECK (
    is_superadmin()
    OR (user_id = auth.uid())
    OR (tenant_id IS NOT NULL AND is_tenant_member(tenant_id))
);

-- Policy Baru: school_activity_logs
-- Hanya superadmin atau anggota tenant yang school_code-nya cocok yang boleh melihat
CREATE POLICY "school_activity_logs_select" ON public.school_activity_logs
FOR SELECT TO authenticated
USING (
    is_superadmin()
    OR EXISTS (
        SELECT 1 FROM public.tenants t
        JOIN public.memberships m ON m.tenant_id = t.id
        WHERE m.user_id = auth.uid()
          AND (
              t.school_code = school_activity_logs.school_code
              OR t.school_code LIKE '%' || school_activity_logs.school_code || '%'
          )
    )
);

-- Policy Baru: school_users
CREATE POLICY "school_users_select" ON public.school_users
FOR SELECT TO authenticated
USING (
    is_superadmin()
    OR EXISTS (
        SELECT 1 FROM public.tenants t
        JOIN public.memberships m ON m.tenant_id = t.id
        WHERE m.user_id = auth.uid()
          AND (
              t.school_code = school_users.school_code
              OR t.school_code LIKE '%' || school_users.school_code || '%'
          )
    )
);

-- Policy Baru: school_journal_logs
CREATE POLICY "school_journal_logs_select" ON public.school_journal_logs
FOR SELECT TO authenticated
USING (
    is_superadmin()
    OR EXISTS (
        SELECT 1 FROM public.tenants t
        JOIN public.memberships m ON m.tenant_id = t.id
        WHERE m.user_id = auth.uid()
          AND (
              t.school_code = school_journal_logs.school_code
              OR t.school_code LIKE '%' || school_journal_logs.school_code || '%'
          )
    )
);
