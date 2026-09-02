-- Migration for refresh_test table and show_refresh_test profile preference

-- 1. Create refresh_test table
CREATE TABLE IF NOT EXISTS public.refresh_test (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    text_content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.refresh_test ENABLE ROW LEVEL SECURITY;

-- Policy for refresh_test (similar to tenant_schools or generic tenant access)
CREATE POLICY "Enable read access for all authenticated users"
ON public.refresh_test FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Enable all access for authenticated users"
ON public.refresh_test FOR ALL
TO authenticated
USING (true);

-- 2. Add show_refresh_test boolean to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_refresh_test BOOLEAN DEFAULT false;
