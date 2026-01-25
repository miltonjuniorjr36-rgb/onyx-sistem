CREATE TABLE IF NOT EXISTS public.customer_credits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL, -- FK constraint would be added if customers table exists in sql migration context, assuming it does or will be handled by app logic for now if strictly following existing mock structure, but best practice is to add it.
    amount DECIMAL(12, 2) NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'RMB')),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT,
    notes TEXT,
    attachment_name TEXT,
    attachment_url TEXT,
    attachment_type TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add Foreign Key if customers table is standard
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'customers') THEN
        ALTER TABLE public.customer_credits 
        ADD CONSTRAINT fk_customer_credits_customer 
        FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_customer_credits_customer_id ON public.customer_credits(customer_id);

-- Enable RLS
ALTER TABLE public.customer_credits ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow read access for authenticated users" ON public.customer_credits
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow all access for authenticated users" ON public.customer_credits
    FOR ALL TO authenticated USING (true);
