-- Add permissions for new modules
INSERT INTO public.permissions (code, description, module) VALUES
  ('invoices.view',       'View invoices',              'Invoices'),
  ('invoices.create',     'Create invoices',            'Invoices'),
  ('invoices.edit',       'Edit invoices',              'Invoices'),
  ('invoices.delete',     'Delete invoices',            'Invoices'),
  ('wallet.view',         'View client wallet',         'Wallet'),
  ('wallet.manage',       'Manage wallet deposits',     'Wallet'),
  ('reports.financial',   'View financial P&L report',  'Reports')
ON CONFLICT (code) DO NOTHING;

-- Grant to Admin, Manager, Finance
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name IN ('Admin', 'Manager', 'Finance')
  AND p.code IN (
    'invoices.view', 'invoices.create', 'invoices.edit', 'invoices.delete',
    'wallet.view', 'wallet.manage', 'reports.financial'
  )
ON CONFLICT DO NOTHING;

-- Viewer and Staff get read-only
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name IN ('Viewer', 'Staff')
  AND p.code IN ('invoices.view', 'wallet.view')
ON CONFLICT DO NOTHING;
