-- Migration to fix Admin Access for Milton@onyx-scm.com
-- Ensures the user exists in auth.users with correct credentials and in public.profiles with Admin role

-- Enable pgcrypto for password hashing if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    v_email TEXT := 'milton@onyx-scm.com'; -- Lowercase for consistency
    v_password TEXT := 'Onyx.export123';
    v_user_id UUID;
    v_exists BOOLEAN;
BEGIN
    -- 1. Ensure User Exists in auth.users
    SELECT EXISTS(SELECT 1 FROM auth.users WHERE email = v_email) INTO v_exists;

    IF v_exists THEN
        -- Get existing ID
        SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
        
        -- Update existing user credentials and metadata
        UPDATE auth.users 
        SET encrypted_password = crypt(v_password, gen_salt('bf')),
            email_confirmed_at = now(), -- Ensure email is confirmed
            raw_app_meta_data = '{"provider": "email", "providers": ["email"]}',
            raw_user_meta_data = jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin'),
            updated_at = now()
        WHERE id = v_user_id;
    ELSE
        -- Create new user
        v_user_id := gen_random_uuid();
        
        INSERT INTO auth.users (
            id, instance_id, aud, role, email, encrypted_password, 
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, 
            created_at, updated_at
        ) VALUES (
            v_user_id, 
            '00000000-0000-0000-0000-000000000000', 
            'authenticated', 
            'authenticated', 
            v_email, 
            crypt(v_password, gen_salt('bf')), 
            now(), 
            '{"provider": "email", "providers": ["email"]}', 
            jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin'), 
            now(), 
            now()
        );
    END IF;

    -- 2. Ensure Profile Exists in public.profiles with Admin Role
    -- We use ON CONFLICT to upsert
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
    ON CONFLICT (id) DO UPDATE 
    SET role = 'Admin', 
        status = 'active',
        full_name = 'Milton Admin', -- Ensure name matches
        email = v_email;

END $$;
