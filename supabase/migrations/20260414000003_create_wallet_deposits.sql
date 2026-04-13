-- Create wallet_deposits table for manual client deposits
CREATE TABLE IF NOT EXISTS public.wallet_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  original_amount NUMERIC NOT NULL,
  original_currency TEXT NOT NULL CHECK (original_currency IN ('USD', 'RMB', 'EUR', 'GBP')),
  exchange_rate NUMERIC DEFAULT 1,
  final_amount NUMERIC NOT NULL,
  final_currency TEXT NOT NULL CHECK (final_currency IN ('USD', 'RMB')),
  payment_method TEXT,
  reference TEXT,
  notes TEXT,
  attachment JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.wallet_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all access for wallet_deposits"
  ON public.wallet_deposits FOR ALL USING (true);

CREATE INDEX IF NOT EXISTS idx_wallet_deposits_customer_id
  ON public.wallet_deposits(customer_id);
