-- Create orders table for POS transactions
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL,
  user_id UUID NOT NULL,
  items JSONB NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
  payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card')),
  customer_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for orders
CREATE POLICY "Users can create orders for their gym" ON public.orders
  FOR INSERT
  WITH CHECK (gym_id IN (
    SELECT users.gym_id FROM users WHERE users.id = auth.uid()
  ));

CREATE POLICY "Users can view orders for their gym" ON public.orders
  FOR SELECT
  USING (gym_id IN (
    SELECT users.gym_id FROM users WHERE users.id = auth.uid()
  ));

CREATE POLICY "Users can update orders for their gym" ON public.orders
  FOR UPDATE
  USING (gym_id IN (
    SELECT users.gym_id FROM users WHERE users.id = auth.uid()
  ));

CREATE POLICY "Users can delete orders for their gym" ON public.orders
  FOR DELETE
  USING (gym_id IN (
    SELECT users.gym_id FROM users WHERE users.id = auth.uid()
  ));

-- Add gym_id to inventory_items if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='inventory_items' AND column_name='gym_id') THEN
    ALTER TABLE public.inventory_items ADD COLUMN gym_id UUID;
  END IF;
END $$;

-- Update RLS policies for inventory_items to include gym-based access
DROP POLICY IF EXISTS "Authenticated users can modify items" ON public.inventory_items;
DROP POLICY IF EXISTS "Authenticated users can view items" ON public.inventory_items;

CREATE POLICY "Users can manage inventory items for their gym" ON public.inventory_items
  FOR ALL
  USING (gym_id IN (
    SELECT users.gym_id FROM users WHERE users.id = auth.uid()
  ) OR gym_id IS NULL);

-- Create trigger for updating timestamps
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION update_orders_updated_at();

-- Insert sample inventory items for testing
INSERT INTO public.inventory_items (name, price, quantity, threshold, category_id, gym_id)
VALUES 
  ('SparkMotion T-Shirt', 24.99, 45, 10, NULL, NULL),
  ('Water Bottle', 12.99, 32, 5, NULL, NULL),
  ('Resistance Bands', 19.99, 18, 5, NULL, NULL),
  ('Yoga Mat', 29.99, 8, 3, NULL, NULL),
  ('Protein Powder', 39.99, 12, 5, NULL, NULL),
  ('Gym Bag', 34.99, 7, 3, NULL, NULL),
  ('Jump Rope', 14.99, 22, 5, NULL, NULL),
  ('Workout Gloves', 19.99, 4, 2, NULL, NULL)
ON CONFLICT DO NOTHING;