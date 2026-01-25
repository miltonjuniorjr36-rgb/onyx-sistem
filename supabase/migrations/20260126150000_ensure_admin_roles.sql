-- Create roles if they don't exist
INSERT INTO public.roles (id, name, description)
VALUES 
  (gen_random_uuid(), 'Admin', 'Full System Access'),
  (gen_random_uuid(), 'Manager', 'Manage Orders and Customers'),
  (gen_random_uuid(), 'Finance', 'Manage Payments and Reports'),
  (gen_random_uuid(), 'Staff', 'View and Process Orders'),
  (gen_random_uuid(), 'Products Only', 'Manage Products Catalog'),
  (gen_random_uuid(), 'Viewer', 'Read Only Access')
ON CONFLICT (name) DO NOTHING;

-- Create permissions if they don't exist
INSERT INTO public.permissions (id, code, description, module)
VALUES
  (gen_random_uuid(), 'orders.view', 'View Orders', 'Orders'),
  (gen_random_uuid(), 'orders.create', 'Create Orders', 'Orders'),
  (gen_random_uuid(), 'orders.edit', 'Edit Orders', 'Orders'),
  (gen_random_uuid(), 'orders.delete', 'Delete Orders', 'Orders'),
  (gen_random_uuid(), 'orders.status', 'Update Order Status', 'Orders'),
  (gen_random_uuid(), 'orders.payments', 'Manage Order Payments', 'Orders'),
  (gen_random_uuid(), 'customers.view', 'View Customers', 'Customers'),
  (gen_random_uuid(), 'customers.create', 'Create Customers', 'Customers'),
  (gen_random_uuid(), 'customers.edit', 'Edit Customers', 'Customers'),
  (gen_random_uuid(), 'customers.delete', 'Delete Customers', 'Customers'),
  (gen_random_uuid(), 'reports.view', 'View Reports', 'Reports'),
  (gen_random_uuid(), 'reports.export', 'Export Data', 'Reports'),
  (gen_random_uuid(), 'products.view', 'View Products', 'Products'),
  (gen_random_uuid(), 'products.manage', 'Manage Products', 'Products'),
  (gen_random_uuid(), 'admin.users', 'Manage Users', 'Admin'),
  (gen_random_uuid(), 'admin.logs', 'View Audit Logs', 'Admin')
ON CONFLICT (code) DO NOTHING;

-- Ensure Admin User 'Milton@onyx-scm.com' exists and has Admin role
DO $$
DECLARE
    v_email TEXT := 'milton@onyx-scm.com';
    v_password TEXT := 'Onyx.export123';
    v_user_id UUID;
    v_role_id UUID;
BEGIN
    -- Get Admin Role ID
    SELECT id INTO v_role_id FROM public.roles WHERE name = 'Admin';

    -- Check if user exists in auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
        SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
        
        -- Update existing user
        UPDATE auth.users 
        SET encrypted_password = crypt(v_password, gen_salt('bf')),
            raw_user_meta_data = jsonb_build_object('full_name', 'Milton Admin', 'role', 'Admin')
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

    -- Upsert Profile
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (v_user_id, v_email, 'Milton Admin', 'Admin', 'active')
    ON CONFLICT (id) DO UPDATE 
    SET role = 'Admin', 
        status = 'active',
        full_name = 'Milton Admin';
END $$;
