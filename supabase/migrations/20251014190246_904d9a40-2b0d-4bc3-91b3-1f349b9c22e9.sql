-- Phase 1: Inventory Transaction History & Audit Trail

-- Create inventory_transactions table for audit trail
CREATE TABLE public.inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('sale', 'purchase', 'adjustment', 'count', 'transfer_in', 'transfer_out', 'damage', 'theft')),
  quantity_change INTEGER NOT NULL,
  previous_quantity INTEGER NOT NULL,
  new_quantity INTEGER NOT NULL,
  transaction_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reference_id UUID,
  reference_type TEXT CHECK (reference_type IN ('order', 'purchase_order', 'inventory_count', 'manual_adjustment', 'sale')),
  performed_by UUID REFERENCES auth.users(id),
  reason TEXT,
  notes TEXT,
  cost_per_unit NUMERIC(10, 2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create inventory_counts table for nightly verification
CREATE TABLE public.inventory_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  count_date DATE NOT NULL,
  count_time TIME,
  count_type TEXT NOT NULL DEFAULT 'scheduled_nightly' CHECK (count_type IN ('scheduled_nightly', 'spot_check', 'monthly_audit', 'cycle_count')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'approved')),
  total_items_counted INTEGER DEFAULT 0,
  variances_found INTEGER DEFAULT 0,
  performed_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create inventory_count_items table for individual count records
CREATE TABLE public.inventory_count_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  count_id UUID NOT NULL REFERENCES public.inventory_counts(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  system_quantity INTEGER NOT NULL,
  counted_quantity INTEGER NOT NULL,
  variance INTEGER GENERATED ALWAYS AS (counted_quantity - system_quantity) STORED,
  variance_reason TEXT CHECK (variance_reason IN ('shrinkage', 'damage', 'theft', 'miscounted', 'receiving_error', 'other')),
  notes TEXT,
  counted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  counted_by UUID REFERENCES auth.users(id)
);

-- Create inventory_suppliers table
CREATE TABLE public.inventory_suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  website TEXT,
  payment_terms TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create inventory_purchase_orders table
CREATE TABLE public.inventory_purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.inventory_suppliers(id),
  po_number TEXT NOT NULL,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery_date DATE,
  actual_delivery_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'received', 'cancelled')),
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  shipping_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  received_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(gym_id, po_number)
);

-- Add new columns to inventory_items
ALTER TABLE public.inventory_items
ADD COLUMN cost_price NUMERIC(10, 2),
ADD COLUMN supplier_id UUID REFERENCES public.inventory_suppliers(id),
ADD COLUMN reorder_point INTEGER,
ADD COLUMN reorder_quantity INTEGER,
ADD COLUMN barcode TEXT,
ADD COLUMN sku TEXT,
ADD COLUMN last_counted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN last_counted_quantity INTEGER;

-- Create trigger function to automatically log inventory changes
CREATE OR REPLACE FUNCTION public.log_inventory_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.quantity != NEW.quantity THEN
    INSERT INTO public.inventory_transactions (
      gym_id, item_id, transaction_type, quantity_change,
      previous_quantity, new_quantity, transaction_date, 
      performed_by, reference_type
    ) VALUES (
      NEW.gym_id, NEW.id, 'adjustment',
      NEW.quantity - OLD.quantity, OLD.quantity, NEW.quantity,
      now(), auth.uid(), 'manual_adjustment'
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger on inventory_items
CREATE TRIGGER track_inventory_changes
  AFTER UPDATE ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION public.log_inventory_transaction();

-- Create indexes for performance
CREATE INDEX idx_inv_transactions_item_date ON public.inventory_transactions(item_id, transaction_date DESC);
CREATE INDEX idx_inv_transactions_gym_date ON public.inventory_transactions(gym_id, transaction_date DESC);
CREATE INDEX idx_inv_transactions_type ON public.inventory_transactions(transaction_type);
CREATE INDEX idx_inv_counts_gym_date ON public.inventory_counts(gym_id, count_date DESC);
CREATE INDEX idx_inv_counts_status ON public.inventory_counts(status);
CREATE INDEX idx_inv_count_items_count ON public.inventory_count_items(count_id);
CREATE INDEX idx_inv_items_barcode ON public.inventory_items(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_inv_items_sku ON public.inventory_items(sku) WHERE sku IS NOT NULL;
CREATE INDEX idx_inv_items_reorder ON public.inventory_items(gym_id, quantity) WHERE reorder_point IS NOT NULL;

-- Enable RLS on new tables
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_count_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_purchase_orders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for inventory_transactions
CREATE POLICY "Gym staff can view transactions for their gym"
  ON public.inventory_transactions FOR SELECT
  USING (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ));

CREATE POLICY "System can insert transactions"
  ON public.inventory_transactions FOR INSERT
  WITH CHECK (true);

-- RLS Policies for inventory_counts
CREATE POLICY "Gym staff can manage counts for their gym"
  ON public.inventory_counts FOR ALL
  USING (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ))
  WITH CHECK (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ));

-- RLS Policies for inventory_count_items
CREATE POLICY "Gym staff can manage count items for their gym"
  ON public.inventory_count_items FOR ALL
  USING (count_id IN (
    SELECT id FROM public.inventory_counts 
    WHERE gym_id IN (
      SELECT gym_id FROM public.users WHERE id = auth.uid()
    )
  ))
  WITH CHECK (count_id IN (
    SELECT id FROM public.inventory_counts 
    WHERE gym_id IN (
      SELECT gym_id FROM public.users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for inventory_suppliers
CREATE POLICY "Gym staff can manage suppliers for their gym"
  ON public.inventory_suppliers FOR ALL
  USING (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ))
  WITH CHECK (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ));

-- RLS Policies for inventory_purchase_orders
CREATE POLICY "Gym staff can manage purchase orders for their gym"
  ON public.inventory_purchase_orders FOR ALL
  USING (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ))
  WITH CHECK (gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  ));