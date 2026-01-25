CREATE OR REPLACE FUNCTION public.calculate_order_status()
RETURNS TRIGGER AS $$
DECLARE
    -- Customer variables
    c_total_val NUMERIC;
    c_paid_val NUMERIC := 0;
    c_outstanding NUMERIC;
    
    -- Supplier variables
    s_total_payable NUMERIC := 0;
    s_total_paid NUMERIC := 0;
    s_outstanding NUMERIC;
    
    -- Loop variables
    payment RECORD;
    supplier RECORD;
    supp_payment RECORD;
    
    -- Helpers
    p_amount NUMERIC;
    p_currency TEXT;
    p_rate NUMERIC;
    
    -- Constants
    DEFAULT_RATE NUMERIC := 7.2;
BEGIN
    -- Skip calculation if Cancelled
    IF NEW.status = 'Cancelled' THEN
        RETURN NEW;
    END IF;

    -- 1. Calculate Customer Totals (in Order Currency)
    c_total_val := COALESCE(NEW.total_value, 0);
    
    IF NEW.customer_payments IS NOT NULL AND jsonb_array_length(NEW.customer_payments) > 0 THEN
        FOR payment IN SELECT * FROM jsonb_to_recordset(NEW.customer_payments) AS x(amount numeric, currency text, exchange_rate numeric, applied_amount numeric)
        LOOP
            -- Use applied_amount if available (reconciled), else amount (legacy)
            p_amount := COALESCE(payment.applied_amount, payment.amount, 0);
            p_currency := payment.currency;
            p_rate := COALESCE(payment.exchange_rate, DEFAULT_RATE);
            
            IF p_currency = NEW.currency THEN
                c_paid_val := c_paid_val + p_amount;
            ELSIF NEW.currency = 'USD' AND p_currency = 'RMB' THEN
                c_paid_val := c_paid_val + (p_amount / NULLIF(p_rate, 0));
            ELSIF NEW.currency = 'RMB' AND p_currency = 'USD' THEN
                c_paid_val := c_paid_val + (p_amount * p_rate);
            ELSE
                 c_paid_val := c_paid_val + p_amount; -- Fallback
            END IF;
        END LOOP;
    END IF;
    
    c_outstanding := c_total_val - c_paid_val;
    
    -- 2. Calculate Supplier Totals (Converted to Order Currency for consistent comparison)
    
    IF NEW.suppliers IS NOT NULL AND jsonb_array_length(NEW.suppliers) > 0 THEN
        -- Iterate Suppliers
        FOR supplier IN SELECT * FROM jsonb_to_recordset(NEW.suppliers) AS x(total_payable numeric, currency text, payments jsonb)
        LOOP
            -- Add Payable
            p_amount := COALESCE(supplier.total_payable, 0);
            p_currency := supplier.currency;
            
            IF p_currency = NEW.currency THEN
                s_total_payable := s_total_payable + p_amount;
            ELSIF NEW.currency = 'USD' AND p_currency = 'RMB' THEN
                s_total_payable := s_total_payable + (p_amount / DEFAULT_RATE);
            ELSIF NEW.currency = 'RMB' AND p_currency = 'USD' THEN
                s_total_payable := s_total_payable + (p_amount * DEFAULT_RATE);
            ELSE
                s_total_payable := s_total_payable + p_amount;
            END IF;
            
            -- Add Supplier Payments
            IF supplier.payments IS NOT NULL AND jsonb_array_length(supplier.payments) > 0 THEN
                FOR supp_payment IN SELECT * FROM jsonb_to_recordset(supplier.payments) AS y(amount numeric, currency text, exchange_rate numeric)
                LOOP
                    p_amount := COALESCE(supp_payment.amount, 0);
                    p_currency := supp_payment.currency;
                    p_rate := COALESCE(supp_payment.exchange_rate, DEFAULT_RATE);
                    
                    -- Convert to Order Currency
                    IF p_currency = NEW.currency THEN
                        s_total_paid := s_total_paid + p_amount;
                    ELSIF NEW.currency = 'USD' AND p_currency = 'RMB' THEN
                        s_total_paid := s_total_paid + (p_amount / NULLIF(p_rate, 0));
                    ELSIF NEW.currency = 'RMB' AND p_currency = 'USD' THEN
                        s_total_paid := s_total_paid + (p_amount * p_rate);
                    ELSE
                        s_total_paid := s_total_paid + p_amount;
                    END IF;
                END LOOP;
            END IF;
        END LOOP;
    END IF;
    
    s_outstanding := s_total_payable - s_total_paid;
    
    -- 3. Determine Status
    
    -- Pending Customer Payment: Customer Paid is ~0
    IF c_paid_val < 0.01 THEN
        NEW.status := 'Pending Customer Payment';
        
    -- Partially Paid by Customer: Customer Paid > 0 but Outstanding > 0
    ELSIF c_outstanding > 0.01 THEN
        NEW.status := 'Partially Paid by Customer';
        
    -- Customer Paid Full (Outstanding <= 0)
    ELSE
        -- Check Supplier Outstanding
        IF s_outstanding > 0.01 THEN
            NEW.status := 'Customer Paid / Waiting Supplier Payment';
        ELSE
            NEW.status := 'Completed / Fully Settled';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_order_status_trigger ON public.orders;

CREATE TRIGGER update_order_status_trigger
BEFORE INSERT OR UPDATE OF total_value, currency, customer_payments, suppliers, status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.calculate_order_status();
