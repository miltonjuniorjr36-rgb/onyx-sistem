-- Add shipping party fields to customers
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS consignee TEXT,
  ADD COLUMN IF NOT EXISTS notify_party TEXT;
