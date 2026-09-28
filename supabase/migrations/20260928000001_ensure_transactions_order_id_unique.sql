-- =========================================================================
-- MIGRATION: 20260928000001_ensure_transactions_order_id_unique.sql
-- TUJUAN   : Mencegah race-condition & double-charge/double-grant pada webhook
--            dengan memastikan order_id bersifat unik secara persisten di Postgres.
-- =========================================================================

DO $$
BEGIN
    -- 1. Index Unik pada tabel transactions (order_id)
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'transactions'
    ) THEN
        CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_order_id_unique 
        ON public.transactions (order_id) 
        WHERE order_id IS NOT NULL;
    END IF;

    -- 2. Index Unik pada tabel payment_orders (order_id)
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'payment_orders'
    ) THEN
        CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_order_id_unique 
        ON public.payment_orders (order_id) 
        WHERE order_id IS NOT NULL;
    END IF;
END $$;
