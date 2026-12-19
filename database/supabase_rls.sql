-- ============================================================
-- UMKM BUILDER
-- SUPABASE ROW LEVEL SECURITY MIGRATION
-- Version: 1.0
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 0. RESET EXISTING PRIVILEGES
-- ------------------------------------------------------------

REVOKE ALL PRIVILEGES
ON ALL TABLES IN SCHEMA public
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES
ON ALL SEQUENCES IN SCHEMA public
FROM PUBLIC, anon, authenticated;

REVOKE USAGE ON SCHEMA public
FROM PUBLIC, anon;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA private
TO authenticated;
-- ------------------------------------------------------------
-- 1. HELPER FUNCTIONS
-- ------------------------------------------------------------

-- Mendapatkan ID user aplikasi berdasarkan Supabase Auth UUID.
CREATE OR REPLACE FUNCTION private.current_app_user_id()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT u.id
    FROM public.users AS u
    WHERE u.auth_user_id = auth.uid()
    LIMIT 1;
$$;


-- Memeriksa apakah user merupakan anggota suatu bisnis.
CREATE OR REPLACE FUNCTION private.is_business_member(
    p_business_id BIGINT
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members AS bm
        JOIN public.users AS u
            ON u.id = bm.user_id
        WHERE bm.business_id = p_business_id
          AND u.auth_user_id = auth.uid()
    );
$$;


-- Memeriksa role user dalam suatu bisnis.
CREATE OR REPLACE FUNCTION private.has_business_role(
    p_business_id BIGINT,
    p_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members AS bm
        JOIN public.users AS u
            ON u.id = bm.user_id
        WHERE bm.business_id = p_business_id
          AND u.auth_user_id = auth.uid()
          AND bm.role = ANY(p_roles)
    );
$$;


-- Batasi eksekusi helper functions.
REVOKE ALL ON FUNCTION private.current_app_user_id()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION private.is_business_member(BIGINT)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION private.has_business_role(BIGINT, TEXT[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION private.current_app_user_id()
TO authenticated;

GRANT EXECUTE ON FUNCTION private.is_business_member(BIGINT)
TO authenticated;

GRANT EXECUTE ON FUNCTION private.has_business_role(BIGINT, TEXT[])
TO authenticated;


-- ------------------------------------------------------------
-- 2. SCHEMA ACCESS
-- ------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO authenticated;


-- ------------------------------------------------------------
-- 3. USERS
-- User hanya boleh membaca profilnya sendiri.
-- Tidak ada akses langsung ke password_hash/auth_user_id.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS users_select_own
ON public.users;

CREATE POLICY users_select_own
ON public.users
FOR SELECT
TO authenticated
USING (
    auth_user_id = auth.uid()
);

GRANT SELECT (id, name, email, created_at)
ON public.users
TO authenticated;


-- ------------------------------------------------------------
-- 4. BUSINESSES
-- Anggota dapat membaca bisnisnya.
-- Owner/admin dapat memperbarui informasi bisnis.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS businesses_select_member
ON public.businesses;

CREATE POLICY businesses_select_member
ON public.businesses
FOR SELECT
TO authenticated
USING (
    private.is_business_member(id)
);

DROP POLICY IF EXISTS businesses_update_admin
ON public.businesses;

CREATE POLICY businesses_update_admin
ON public.businesses
FOR UPDATE
TO authenticated
USING (
    private.has_business_role(id, ARRAY['owner', 'admin'])
)
WITH CHECK (
    private.has_business_role(id, ARRAY['owner', 'admin'])
);

GRANT SELECT ON public.businesses TO authenticated;

GRANT UPDATE (name, address, phone)
ON public.businesses
TO authenticated;


-- ------------------------------------------------------------
-- 5. BUSINESS MEMBERS
-- Anggota dapat melihat daftar anggota bisnisnya.
-- Perubahan keanggotaan tetap melalui backend.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS business_members_select_member
ON public.business_members;

CREATE POLICY business_members_select_member
ON public.business_members
FOR SELECT
TO authenticated
USING (
    user_id = private.current_app_user_id()
    OR private.is_business_member(business_id)
);

GRANT SELECT ON public.business_members TO authenticated;


-- ------------------------------------------------------------
-- 6. BUSINESS-SCOPED TABLES
-- Seluruh operasi dibatasi berdasarkan membership bisnis.
-- ------------------------------------------------------------

DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY[
        'categories',
        'customers',
        'products',
        'purchase_items',
        'purchases',
        'stock_movements',
        'suppliers',
        'transaction_items',
        'transactions',
        'workflow_execution_logs',
        'workflow_executions',
        'workflow_steps',
        'workflows'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables
    LOOP

        EXECUTE format(
            'ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',
            tbl
        );

        EXECUTE format(
            'DROP POLICY IF EXISTS business_member_access ON public.%I',
            tbl
        );

        EXECUTE format(
            'CREATE POLICY business_member_access
             ON public.%I
             FOR ALL
             TO authenticated
             USING (private.is_business_member(business_id))
             WITH CHECK (private.is_business_member(business_id))',
            tbl
        );

        EXECUTE format(
            'GRANT SELECT, INSERT, UPDATE, DELETE
             ON TABLE public.%I TO authenticated',
            tbl
        );

    END LOOP;
END;
$$;


-- ------------------------------------------------------------
-- 7. INTEGRATIONS
-- Frontend hanya boleh membaca kolom non-sensitif.
-- Pengelolaan credential melalui Express backend.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS integrations_select_member
ON public.integrations;

CREATE POLICY integrations_select_member
ON public.integrations
FOR SELECT
TO authenticated
USING (
    private.is_business_member(business_id)
);

GRANT SELECT (
    id,
    business_id,
    provider,
    status,
    created_at,
    updated_at
)
ON public.integrations
TO authenticated;


-- ------------------------------------------------------------
-- 8. SEQUENCE PERMISSIONS
-- Hanya untuk 13 tabel operasional.
-- ------------------------------------------------------------

DO $$
DECLARE
    tbl TEXT;
    seq_name TEXT;

    tables TEXT[] := ARRAY[
        'categories',
        'customers',
        'products',
        'purchase_items',
        'purchases',
        'stock_movements',
        'suppliers',
        'transaction_items',
        'transactions',
        'workflow_execution_logs',
        'workflow_executions',
        'workflow_steps',
        'workflows'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables
    LOOP
        seq_name := pg_get_serial_sequence(
            format('public.%I', tbl),
            'id'
        );

        IF seq_name IS NOT NULL THEN
            EXECUTE format(
                'GRANT USAGE, SELECT ON SEQUENCE %s TO authenticated',
                seq_name
            );
        END IF;
    END LOOP;
END;
$$;

-- ------------------------------------------------------------
-- 9. ENSURE RLS ON ALL CORE TABLES
-- ------------------------------------------------------------

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;

COMMIT;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
