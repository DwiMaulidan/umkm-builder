-- Migration: business settings
-- Tujuan: menyimpan preferensi notifikasi dan workflow per bisnis.
-- Akses baca: anggota bisnis.
-- Akses tulis: owner dan admin.

BEGIN;

CREATE TABLE IF NOT EXISTS public.business_settings (
    business_id BIGINT PRIMARY KEY
        REFERENCES public.businesses(id) ON DELETE CASCADE,

    notifications JSONB NOT NULL DEFAULT '{
        "orders": true,
        "stock": true,
        "payments": true,
        "whatsapp": true,
        "email": false
    }'::jsonb,

    workflow_preferences JSONB NOT NULL DEFAULT '{
        "autoStock": true,
        "autoReport": false,
        "autoInvoice": true
    }'::jsonb,

    updated_by BIGINT
        REFERENCES public.users(id) ON DELETE SET NULL,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT business_settings_notifications_object
        CHECK (jsonb_typeof(notifications) = 'object'),

    CONSTRAINT business_settings_workflow_object
        CHECK (jsonb_typeof(workflow_preferences) = 'object')
);

ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS business_settings_select_member
ON public.business_settings;

CREATE POLICY business_settings_select_member
ON public.business_settings
FOR SELECT
TO authenticated
USING (
    private.is_business_member(business_id)
);

DROP POLICY IF EXISTS business_settings_insert_admin
ON public.business_settings;

CREATE POLICY business_settings_insert_admin
ON public.business_settings
FOR INSERT
TO authenticated
WITH CHECK (
    private.has_business_role(
        business_id,
        ARRAY['owner', 'admin']
    )
);

DROP POLICY IF EXISTS business_settings_update_admin
ON public.business_settings;

CREATE POLICY business_settings_update_admin
ON public.business_settings
FOR UPDATE
TO authenticated
USING (
    private.has_business_role(
        business_id,
        ARRAY['owner', 'admin']
    )
)
WITH CHECK (
    private.has_business_role(
        business_id,
        ARRAY['owner', 'admin']
    )
);

GRANT SELECT, INSERT, UPDATE
ON public.business_settings
TO authenticated;

COMMIT;
