-- Create Profiles Table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  role TEXT DEFAULT 'Viewer',
  status TEXT DEFAULT 'active', -- 'active', 'disabled'
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Create Roles Table
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Roles
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Roles are viewable by everyone" ON public.roles FOR SELECT USING (true);

-- Create Permissions Table
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  module TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Permissions
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Permissions are viewable by everyone" ON public.permissions FOR SELECT USING (true);

-- Create Role Permissions Table (Many-to-Many)
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- Enable RLS on Role Permissions
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Role Permissions are viewable by everyone" ON public.role_permissions FOR SELECT USING (true);

-- Sync User Creation to Profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, status)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'full_name', 'New User'), 
    COALESCE(new.raw_user_meta_data->>'role', 'Viewer'),
    'active'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Seed Roles
INSERT INTO public.roles (name, description) VALUES
('Admin', 'Full access to the system'),
('Manager', 'Manage operations, cannot manage users'),
('Finance', 'Manage orders, payments and reports'),
('Products Only', 'Limited access to products module'),
('Viewer', 'Read-only access')
ON CONFLICT (name) DO NOTHING;

-- Seed Permissions
INSERT INTO public.permissions (code, description, module) VALUES
-- Customers
('customers.view', 'View customers list and details', 'Customers'),
('customers.create', 'Create new customers', 'Customers'),
('customers.edit', 'Edit customer details', 'Customers'),
('customers.delete', 'Delete customers', 'Customers'),
('customers.add_credits', 'Add credits/payments to customers', 'Customers'),
('customers.convert', 'Convert currency balance', 'Customers'),
-- Orders
('orders.view', 'View orders', 'Orders'),
('orders.create', 'Create new orders', 'Orders'),
('orders.edit', 'Edit orders', 'Orders'),
('orders.delete', 'Delete orders', 'Orders'),
('orders.payments', 'Manage customer/supplier payments', 'Orders'),
('orders.status', 'Update order status', 'Orders'),
-- Reports
('reports.view', 'View financial reports', 'Reports'),
('reports.export', 'Export data', 'Reports'),
-- Products
('products.view', 'View products and catalogs', 'Products'),
('products.manage', 'Manage products and files', 'Products'),
-- Admin
('admin.users', 'Manage users', 'Admin'),
('admin.logs', 'View audit logs', 'Admin')
ON CONFLICT (code) DO NOTHING;

-- Seed Role Permissions (Helper function to link)
DO $$
DECLARE
  r_admin UUID;
  r_manager UUID;
  r_finance UUID;
  r_prod UUID;
  r_viewer UUID;
BEGIN
  SELECT id INTO r_admin FROM public.roles WHERE name = 'Admin';
  SELECT id INTO r_manager FROM public.roles WHERE name = 'Manager';
  SELECT id INTO r_finance FROM public.roles WHERE name = 'Finance';
  SELECT id INTO r_prod FROM public.roles WHERE name = 'Products Only';
  SELECT id INTO r_viewer FROM public.roles WHERE name = 'Viewer';

  -- Admin: All Permissions
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT r_admin, id FROM public.permissions
  ON CONFLICT DO NOTHING;

  -- Manager: Everything except Admin
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT r_manager, id FROM public.permissions WHERE module != 'Admin'
  ON CONFLICT DO NOTHING;

  -- Finance: Orders, Customers, Reports
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT r_finance, id FROM public.permissions WHERE module IN ('Orders', 'Customers', 'Reports')
  ON CONFLICT DO NOTHING;

  -- Products: Products Only
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT r_prod, id FROM public.permissions WHERE module = 'Products'
  ON CONFLICT DO NOTHING;

  -- Viewer: View Only
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT r_viewer, id FROM public.permissions WHERE code LIKE '%.view'
  ON CONFLICT DO NOTHING;
END $$;

-- Automated Audit Logging Trigger
CREATE OR REPLACE FUNCTION public.trigger_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  current_user_id UUID;
  user_name_val TEXT;
  user_role_val TEXT;
  changes_json JSONB;
  target_id_val TEXT;
  target_name_val TEXT;
  summary_val TEXT;
BEGIN
  current_user_id := auth.uid();
  
  -- Attempt to get user info if authenticated
  IF current_user_id IS NOT NULL THEN
    SELECT full_name, role INTO user_name_val, user_role_val FROM public.profiles WHERE id = current_user_id;
  ELSE
    user_name_val := 'System/Unknown';
    user_role_val := 'System';
  END IF;

  -- Determine Target Info
  IF TG_TABLE_NAME = 'customers' THEN
    target_id_val := COALESCE(NEW.id, OLD.id)::TEXT;
    target_name_val := COALESCE(NEW.name, OLD.name);
  ELSIF TG_TABLE_NAME = 'orders' THEN
    target_id_val := COALESCE(NEW.id, OLD.id)::TEXT;
    target_name_val := COALESCE(NEW.internal_id, OLD.internal_id);
  ELSIF TG_TABLE_NAME = 'company_expenses' THEN
    target_id_val := COALESCE(NEW.id, OLD.id)::TEXT;
    target_name_val := COALESCE(NEW.category, OLD.category);
  ELSE
    target_id_val := COALESCE(NEW.id, OLD.id)::TEXT;
    target_name_val := TG_TABLE_NAME;
  END IF;

  -- Changes & Summary
  IF TG_OP = 'INSERT' THEN
    changes_json := to_jsonb(NEW);
    summary_val := 'Created ' || TG_TABLE_NAME;
  ELSIF TG_OP = 'DELETE' THEN
    changes_json := to_jsonb(OLD);
    summary_val := 'Deleted ' || TG_TABLE_NAME;
  ELSIF TG_OP = 'UPDATE' THEN
    changes_json := jsonb_build_object('old', OLD, 'new', NEW);
    summary_val := 'Updated ' || TG_TABLE_NAME;
  END IF;

  INSERT INTO public.audit_logs (
    user_id, user_name, user_role, action, module, target_id, target_name, summary, changes
  ) VALUES (
    current_user_id::TEXT,
    COALESCE(user_name_val, 'Unknown'),
    COALESCE(user_role_val, 'Unknown'),
    TG_OP,
    TG_TABLE_NAME,
    target_id_val,
    target_name_val,
    summary_val,
    changes_json
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply Audit Triggers
DROP TRIGGER IF EXISTS audit_customers ON public.customers;
CREATE TRIGGER audit_customers AFTER INSERT OR UPDATE OR DELETE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_log();

DROP TRIGGER IF EXISTS audit_orders ON public.orders;
CREATE TRIGGER audit_orders AFTER INSERT OR UPDATE OR DELETE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_log();

DROP TRIGGER IF EXISTS audit_expenses ON public.company_expenses;
CREATE TRIGGER audit_expenses AFTER INSERT OR UPDATE OR DELETE ON public.company_expenses FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_log();
