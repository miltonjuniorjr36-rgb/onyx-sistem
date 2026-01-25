-- Ensure Roles exist
INSERT INTO public.roles (id, name, description)
VALUES 
  (gen_random_uuid(), 'Admin', 'Full System Access'),
  (gen_random_uuid(), 'Manager', 'Manage Orders and Customers'),
  (gen_random_uuid(), 'Finance', 'Manage Payments and Reports'),
  (gen_random_uuid(), 'Staff', 'View and Process Orders'),
  (gen_random_uuid(), 'Products Only', 'Manage Products Catalog'),
  (gen_random_uuid(), 'Viewer', 'Read Only Access')
ON CONFLICT (name) DO NOTHING;

-- Ensure Permissions exist
INSERT INTO public.permissions (code, description, module)
VALUES
  ('orders.view', 'View Orders', 'Orders'),
  ('orders.create', 'Create Orders', 'Orders'),
  ('orders.edit', 'Edit Orders', 'Orders'),
  ('orders.delete', 'Delete Orders', 'Orders'),
  ('orders.status', 'Update Order Status', 'Orders'),
  ('orders.payments', 'Manage Order Payments', 'Orders'),
  ('customers.view', 'View Customers', 'Customers'),
  ('customers.create', 'Create Customers', 'Customers'),
  ('customers.edit', 'Edit Customers', 'Customers'),
  ('customers.delete', 'Delete Customers', 'Customers'),
  ('reports.view', 'View Reports', 'Reports'),
  ('reports.export', 'Export Data', 'Reports'),
  ('products.view', 'View Products', 'Products'),
  ('products.manage', 'Manage Products', 'Products'),
  ('admin.users', 'Manage Users', 'Admin'),
  ('admin.logs', 'View Audit Logs', 'Admin')
ON CONFLICT (code) DO NOTHING;

-- Grant ALL permissions to Admin role
DO $$
DECLARE
  v_admin_role_id UUID;
  v_perm RECORD;
BEGIN
  SELECT id INTO v_admin_role_id FROM public.roles WHERE name = 'Admin';
  
  IF v_admin_role_id IS NOT NULL THEN
    FOR v_perm IN SELECT id FROM public.permissions LOOP
      INSERT INTO public.role_permissions (role_id, permission_id)
      VALUES (v_admin_role_id, v_perm.id)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END $$;

-- Ensure specific admin user
DO $$
DECLARE
    v_email TEXT := 'Milton@onyx-scm.com';
    v_password TEXT := 'Onyx.export123';
    v_user_id UUID;
    v_admin_role_id UUID;
BEGIN
    -- Check for user
    SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;

    IF v_user_id IS NULL THEN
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
    ELSE
        -- Update existing user password and metadata
        UPDATE auth.users 
        SET encrypted_password = crypt(v_password, gen_salt('bf')),
            raw_user_meta_data = jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin')
        WHERE id = v_user_id;
    END IF;

    -- Ensure Profile
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
    ON CONFLICT (id) DO UPDATE 
    SET role = 'Admin', 
        status = 'active',
        full_name = 'Milton Admin';
END $$;
