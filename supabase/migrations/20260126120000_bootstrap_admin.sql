-- Create extension for password hashing if not exists
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Ensure Audit Logs Table Exists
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

-- Enable RLS on Audit Logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for Audit Logs (Idempotent creation)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'audit_logs' AND policyname = 'Enable read access for authenticated users'
    ) THEN
        CREATE POLICY "Enable read access for authenticated users" ON public.audit_logs FOR SELECT TO authenticated USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'audit_logs' AND policyname = 'Enable insert for authenticated users'
    ) THEN
        CREATE POLICY "Enable insert for authenticated users" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);
    END IF;
END $$;

-- 2. Create/Update Secure Log Function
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
    -- Try to identify user
    v_user_id := auth.uid()::TEXT;
    
    IF v_user_id IS NOT NULL THEN
        SELECT full_name, role INTO v_user_name, v_user_role
        FROM public.profiles
        WHERE id::TEXT = v_user_id;
    ELSE
        -- Fallback to finding by email (for failed login attempts)
        IF p_user_email IS NOT NULL THEN
            SELECT id::TEXT, full_name, role INTO v_user_id, v_user_name, v_user_role
            FROM public.profiles
            WHERE email = p_user_email
            LIMIT 1;
        END IF;
    END IF;

    -- Defaults
    IF v_user_name IS NULL THEN
        v_user_name := COALESCE(p_user_email, 'Anonymous');
        v_user_role := 'System';
    END IF;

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

GRANT EXECUTE ON FUNCTION public.log_auth_event TO anon, authenticated;

-- 3. Admin Account Bootstrap
DO $$
DECLARE
  v_email TEXT := 'Milton@onyx-scm.com';
  v_password TEXT := 'Onyx.export123';
  v_user_id UUID;
  v_exists BOOLEAN;
BEGIN
  -- Check if user exists in auth.users
  SELECT EXISTS(SELECT 1 FROM auth.users WHERE email = v_email) INTO v_exists;
  
  IF NOT v_exists THEN
     v_user_id := gen_random_uuid();
     
     -- Insert new admin user
     INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password, 
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data, 
        created_at, updated_at
     ) VALUES (
        v_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 
        v_email, crypt(v_password, gen_salt('bf')), now(), 
        '{"provider": "email", "providers": ["email"]}', 
        jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin'), 
        now(), now()
     );
     
     -- Ensure profile exists
     INSERT INTO public.profiles (id, email, full_name, role, status)
     VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active');
     
  ELSE
     -- Get existing user ID
     SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
     
     -- Update auth metadata
     UPDATE auth.users 
     SET raw_user_meta_data = jsonb_set(COALESCE(raw_user_meta_data, '{}'::jsonb), '{role}', '"Admin"') 
     WHERE email = v_email;

     -- Upsert profile to ensure correct Role and Status
     INSERT INTO public.profiles (id, email, full_name, role, status)
     VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
     ON CONFLICT (id) DO UPDATE 
     SET role = 'Admin', status = 'active';
  END IF;
END $$;
