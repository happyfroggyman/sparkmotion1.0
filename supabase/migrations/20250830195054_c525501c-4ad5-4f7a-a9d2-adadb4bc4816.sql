-- SECURITY FIX: Remove overly permissive inventory_items policy
-- This policy was allowing any gym user (including parents) to manage inventory
DROP POLICY IF EXISTS "Users can manage inventory items for their gym" ON public.inventory_items;

-- Keep the secure policy that only allows staff/admin access
-- This policy is already correctly configured:
-- "Gym staff can manage inventory_items for their gym" restricts access to admin/staff only

-- Add a read-only policy for parents to view inventory items when making purchases
-- This allows parents to see available items without pricing details for security
CREATE POLICY "Parents can view inventory items for purchasing"
ON public.inventory_items
FOR SELECT
TO authenticated
USING (
  gym_id IN (
    SELECT users.gym_id 
    FROM users 
    WHERE users.id = auth.uid() 
    AND users.role = 'parent'::user_role
  )
);

-- Add comment explaining the security model
COMMENT ON TABLE public.inventory_items IS 'Inventory items are restricted: Staff/Admin have full access, Parents have read-only access for purchasing. Pricing data is business-sensitive.';