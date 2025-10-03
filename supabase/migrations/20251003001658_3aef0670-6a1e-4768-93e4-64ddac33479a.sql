-- Fix security issue: Add search_path to security definer function
CREATE OR REPLACE FUNCTION process_all_due_recurring_charges()
RETURNS TABLE(
  recurring_charge_id UUID,
  charge_name TEXT,
  batch_id UUID,
  success BOOLEAN,
  error_message TEXT
) 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
  v_charge RECORD;
  v_batch_id UUID;
BEGIN
  FOR v_charge IN 
    SELECT id, charge_name
    FROM recurring_charges
    WHERE is_active = true 
      AND next_charge_date <= CURRENT_DATE
  LOOP
    BEGIN
      v_batch_id := process_recurring_charge(v_charge.id);
      
      RETURN QUERY SELECT 
        v_charge.id,
        v_charge.charge_name,
        v_batch_id,
        true,
        NULL::TEXT;
    EXCEPTION WHEN OTHERS THEN
      RETURN QUERY SELECT 
        v_charge.id,
        v_charge.charge_name,
        NULL::UUID,
        false,
        SQLERRM;
    END;
  END LOOP;
END;
$$;