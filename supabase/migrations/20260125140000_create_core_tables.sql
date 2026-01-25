-- Create Customers Table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    company_name TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Orders Table (using JSONB for complex nested structures to maintain compatibility with existing frontend logic)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    internal_id TEXT NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT,
    invoice_no TEXT NOT NULL,
    order_date DATE,
    total_value NUMERIC DEFAULT 0,
    currency TEXT CHECK (currency IN ('USD', 'RMB')),
    status TEXT,
    fob_cost NUMERIC DEFAULT 0,
    fob_currency TEXT CHECK (fob_currency IN ('USD', 'RMB')),
    customer_payments JSONB DEFAULT '[]'::jsonb,
    suppliers JSONB DEFAULT '[]'::jsonb,
    invoice_attachment JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    user_name TEXT,
    user_role TEXT,
    action TEXT,
    module TEXT,
    target_id TEXT,
    target_name TEXT,
    summary TEXT,
    changes JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create Permissive Policies (assuming Auth is not strictly enforced yet for MVP)
CREATE POLICY "Enable all access for customers" ON public.customers FOR ALL USING (true);
CREATE POLICY "Enable all access for orders" ON public.orders FOR ALL USING (true);
CREATE POLICY "Enable all access for audit_logs" ON public.audit_logs FOR ALL USING (true);

-- Setup Storage Bucket for Attachments
INSERT INTO storage.buckets (id, name, public) 
VALUES ('attachments', 'attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
CREATE POLICY "Public Access Bucket" ON storage.objects FOR ALL USING (bucket_id = 'attachments');
