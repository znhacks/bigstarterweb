-- Migration: Deterministic Security Architecture & Audit Logging
-- Date: 2026-10-08

-- 1. Tambahkan kolom standar industri pada public.audit_logs jika belum ada
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'resource') THEN
        ALTER TABLE public.audit_logs ADD COLUMN resource VARCHAR(100);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'resource_id') THEN
        ALTER TABLE public.audit_logs ADD COLUMN resource_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'payload_diff') THEN
        ALTER TABLE public.audit_logs ADD COLUMN payload_diff JSONB;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'status') THEN
        ALTER TABLE public.audit_logs ADD COLUMN status VARCHAR(50) DEFAULT 'SUCCESS' NOT NULL;
    END IF;
END $$;

-- Pastikan data lama terisi untuk backward compatibility
UPDATE public.audit_logs 
SET resource = COALESCE(resource, entity),
    resource_id = COALESCE(resource_id, entity_id),
    payload_diff = COALESCE(payload_diff, payload_changes),
    status = COALESCE(status, 'SUCCESS')
WHERE resource IS NULL OR status IS NULL;

-- Indeks performa untuk audit logs deterministik
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON public.audit_logs(resource, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_status ON public.audit_logs(status, created_at DESC);

-- 2. Tabel security_alerts untuk hasil analisis asynchronous audit-analyzer
CREATE TABLE IF NOT EXISTS public.security_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL DEFAULT 'MEDIUM', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    description TEXT NOT NULL,
    source_ip VARCHAR(100),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    resolved BOOLEAN DEFAULT false NOT NULL,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_security_alerts_severity ON public.security_alerts(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_alerts_resolved ON public.security_alerts(resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_alerts_created_at ON public.security_alerts(created_at DESC);

-- 3. RLS untuk security_alerts
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "security_alerts_superadmin_all" ON public.security_alerts;
CREATE POLICY "security_alerts_superadmin_all" ON public.security_alerts
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.is_superadmin = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.is_superadmin = true
        )
    );
