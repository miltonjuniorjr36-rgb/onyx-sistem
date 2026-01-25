-- Ensure Audit Logs table exists (idempotent)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    user_id TEXT,
    user_name TEXT,
    user_role TEXT,
    action TEXT,
    module TEXT,
    target_id TEXT,
    target_name TEXT,
    summary TEXT,
    changes JSONB
);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view logs (Admin policy handles specific access usually, this is general)
CREATE POLICY "Enable read access for authenticated users" ON public.audit_logs FOR SELECT TO authenticated USING (true);

-- Create a secure function to log auth events (accessible by anon for login failures)
CREATE OR REPLACE FUNCTION public.log_auth_event(
    p_action TEXT,
    p_summary TEXT,
    p_target_id TEXT DEFAULT NULL,
    p_target_name TEXT DEFAULT NULL,
    p_user_email TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id TEXT;
    v_user_name TEXT;
    v_user_role TEXT;
BEGIN
    -- 1. Try to get current authenticated user
    v_user_id := auth.uid()::TEXT;
    
    -- 2. If authenticated, get profile info
    IF v_user_id IS NOT NULL THEN
        SELECT full_name, role INTO v_user_name, v_user_role
        FROM public.profiles
        WHERE id::TEXT = v_user_id;
    ELSE
        -- 3. If unauthenticated (e.g. login failed), try to find user by email
        IF p_user_email IS NOT NULL THEN
            SELECT id::TEXT, full_name, role INTO v_user_id, v_user_name, v_user_role
            FROM public.profiles
            WHERE email = p_user_email
            LIMIT 1;
        END IF;
    END IF;

    -- 4. Set defaults if user unknown
    IF v_user_name IS NULL THEN
        v_user_name := COALESCE(p_user_email, 'Anonymous');
        v_user_role := 'System';
    END IF;

    -- 5. Insert Log
    INSERT INTO public.audit_logs (
        user_id,
        user_name,
        user_role,
        action,
        module,
        target_id,
        target_name,
        summary
    ) VALUES (
        v_user_id,
        v_user_name,
        v_user_role,
        p_action,
        'Auth',
        p_target_id,
        p_target_name,
        p_summary
    );
END;
$$;

-- Grant execute permission to everyone (including anon for login logs)
GRANT EXECUTE ON FUNCTION public.log_auth_event TO anon, authenticated;

-- Seed or Ensure Admin User
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_email TEXT := 'Milton@onyx-scm.com';
  v_password TEXT := 'Onyx.export123';
  v_encrypted_pw TEXT;
  v_user_id UUID;
  v_exists BOOLEAN;
BEGIN
  -- Check if user exists
  SELECT EXISTS(SELECT 1 FROM auth.users WHERE email = v_email) INTO v_exists;
  
  IF NOT v_exists THEN
     v_encrypted_pw := crypt(v_password, gen_salt('bf'));
     v_user_id := gen_random_uuid();
     
     -- Insert into auth.users
     INSERT INTO auth.users (
        id,
        instance_id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
     ) VALUES (
        v_user_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        v_email,
        v_encrypted_pw,
        now(),
        '{"provider": "email", "providers": ["email"]}',
        jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin'),
        now(),
        now(),
        '',
        '',
        '',
        ''
     );
     
     -- Upsert Profile to ensure it exists with Admin role
     INSERT INTO public.profiles (id, email, full_name, role, status)
     VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
     ON CONFLICT (id) DO UPDATE SET role = 'Admin', status = 'active';
     
  ELSE
     -- Update existing user to ensure Admin role
     UPDATE public.profiles 
     SET role = 'Admin', status = 'active' 
     WHERE email = v_email;
     
     UPDATE auth.users 
     SET raw_user_meta_data = jsonb_set(COALESCE(raw_user_meta_data, '{}'::jsonb), '{role}', '"Admin"') 
     WHERE email = v_email;
  END IF;
END $$;
