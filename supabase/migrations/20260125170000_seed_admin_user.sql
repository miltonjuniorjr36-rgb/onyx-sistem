-- Migration to seed Admin User with specified credentials
-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_user_id UUID := gen_random_uuid();
  v_email TEXT := 'Milton@onyx-scm.com';
  v_password TEXT := 'Onyx.export123';
  v_encrypted_pw TEXT;
BEGIN
  -- Generate hash
  v_encrypted_pw := crypt(v_password, gen_salt('bf'));

  -- Check if user exists in auth.users
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
    -- Insert new user
    INSERT INTO auth.users (
      instance_id,
      id,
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
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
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

    -- Ensure profile exists (manual insert if trigger didn't catch it or for safety)
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (
      v_user_id,
      v_email,
      'Milton Admin',
      'Admin',
      'active'
    )
    ON CONFLICT (id) DO UPDATE SET
      role = 'Admin',
      status = 'active';

  ELSE
    -- If user exists, update password and ensure role is Admin
    UPDATE auth.users
    SET encrypted_password = v_encrypted_pw,
        raw_user_meta_data = jsonb_set(
            COALESCE(raw_user_meta_data, '{}'::jsonb),
            '{role}',
            '"Admin"'
        ),
        updated_at = now()
    WHERE email = v_email;

    -- Update existing profile to ensure access
    UPDATE public.profiles
    SET role = 'Admin',
        status = 'active',
        full_name = COALESCE(full_name, 'Milton Admin')
    WHERE email = v_email;
  END IF;
END $$;
