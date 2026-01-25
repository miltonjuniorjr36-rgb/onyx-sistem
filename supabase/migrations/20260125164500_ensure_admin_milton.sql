-- Migration to ensure Admin User Milton exists and has access
CREATE EXTENSION IF NOT EXISTS pgcrypto;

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
     
     -- Create Profile
     INSERT INTO public.profiles (id, email, full_name, role, status)
     VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active');
     
  ELSE
     -- User exists, update password and metadata to ensure access
     SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
     
     UPDATE auth.users 
     SET encrypted_password = crypt(v_password, gen_salt('bf')),
         raw_user_meta_data = jsonb_set(COALESCE(raw_user_meta_data, '{}'::jsonb), '{role}', '"Admin"') 
     WHERE id = v_user_id;

     -- Ensure profile has correct role
     INSERT INTO public.profiles (id, email, full_name, role, status)
     VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
     ON CONFLICT (id) DO UPDATE 
     SET role = 'Admin', status = 'active';
  END IF;
END $$;
