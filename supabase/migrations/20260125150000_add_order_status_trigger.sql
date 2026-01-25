-- Function to calculate order status based on payments and total value
CREATE OR REPLACE FUNCTION public.calculate_order_status()
RETURNS TRIGGER AS $$
DECLARE
    total_paid_converted NUMERIC := 0;
    payment RECORD;
    p_amount NUMERIC;
    p_currency TEXT;
    p_rate NUMERIC;
    p_applied NUMERIC;
    order_val NUMERIC;
BEGIN
    -- If the new status is a Workflow status, we preserve it and skip calculation
    -- Workflow statuses: Cancelled, In Production, Shipped, Finished
    IF NEW.status IN ('Cancelled', 'In Production', 'Shipped', 'Finished') THEN
        RETURN NEW;
    END IF;

    -- Initialize total paid
    total_paid_converted := 0;
    order_val := COALESCE(NEW.total_value, 0);

    -- If total value is 0 or null, strictly it might be Paid Total if no work needed, 
    -- but usually 'Paid Total' implies settlement. Let's assume Paid Total if value is 0.
    IF order_val <= 0 THEN
        NEW.status := 'Paid Total';
        RETURN NEW;
    END IF;

    -- Iterate over customer_payments JSONB array
    -- Expected JSON structure: [{ "amount": 100, "currency": "USD", "exchange_rate": 7.2, "applied_amount": 100 }, ...]
    IF NEW.customer_payments IS NOT NULL AND jsonb_array_length(NEW.customer_payments) > 0 THEN
        FOR payment IN SELECT * FROM jsonb_to_recordset(NEW.customer_payments) AS x(amount numeric, currency text, exchange_rate numeric, applied_amount numeric)
        LOOP
            -- Use applied_amount if present (reconciled), otherwise fallback to amount
            p_amount := COALESCE(payment.applied_amount, payment.amount, 0);
            p_currency := payment.currency;
            p_rate := COALESCE(payment.exchange_rate, 7.2); -- Default rate if missing

            -- Convert payment amount to Order Currency
            IF p_currency = NEW.currency THEN
                total_paid_converted := total_paid_converted + p_amount;
            ELSIF NEW.currency = 'USD' AND p_currency = 'RMB' THEN
                -- Convert RMB to USD
                total_paid_converted := total_paid_converted + (p_amount / NULLIF(p_rate, 0));
            ELSIF NEW.currency = 'RMB' AND p_currency = 'USD' THEN
                -- Convert USD to RMB
                total_paid_converted := total_paid_converted + (p_amount * p_rate);
            ELSE
                -- Fallback for same currency or unknown, just add
                total_paid_converted := total_paid_converted + p_amount;
            END IF;
        END LOOP;
    END IF;

    -- Calculate Status based on converted total vs order total
    -- Tolerance for float math
    IF total_paid_converted >= (order_val - 0.01) THEN
        NEW.status := 'Paid Total';
    ELSIF total_paid_converted > 0.01 THEN
        NEW.status := 'Paid Partial';
    ELSE
        NEW.status := 'Awaiting Payment';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update order status before insert or update
DROP TRIGGER IF EXISTS update_order_status_trigger ON public.orders;

CREATE TRIGGER update_order_status_trigger
BEFORE INSERT OR UPDATE OF total_value, currency, customer_payments, status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.calculate_order_status();
