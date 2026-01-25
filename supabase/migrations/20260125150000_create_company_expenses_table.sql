CREATE TABLE IF NOT EXISTS public.company_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount NUMERIC NOT NULL DEFAULT 0,
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'RMB')),
    exchange_rate NUMERIC DEFAULT 7.2,
    attachment_url TEXT,
    attachment_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.company_expenses ENABLE ROW LEVEL SECURITY;

-- Create Permissive Policy (assuming Auth is not strictly enforced yet for MVP or users are trusted)
CREATE POLICY "Enable all access for company_expenses" ON public.company_expenses FOR ALL USING (true);
