-- Create inventory_po_items table for purchase order line items
CREATE TABLE IF NOT EXISTS public.inventory_po_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id UUID NOT NULL REFERENCES public.inventory_purchase_orders(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
  quantity_received INTEGER NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
  unit_cost NUMERIC(10,2) NOT NULL CHECK (unit_cost >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_po_items_po_id ON public.inventory_po_items(po_id);
CREATE INDEX IF NOT EXISTS idx_po_items_item_id ON public.inventory_po_items(item_id);

-- Enable RLS
ALTER TABLE public.inventory_po_items ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Gym staff can manage PO items for their gym"
ON public.inventory_po_items
FOR ALL
USING (
  po_id IN (
    SELECT id FROM public.inventory_purchase_orders
    WHERE gym_id IN (
      SELECT gym_id FROM public.users
      WHERE id = auth.uid()
      AND role IN ('admin', 'staff')
    )
  )
)
WITH CHECK (
  po_id IN (
    SELECT id FROM public.inventory_purchase_orders
    WHERE gym_id IN (
      SELECT gym_id FROM public.users
      WHERE id = auth.uid()
      AND role IN ('admin', 'staff')
    )
  )
);

-- Create trigger for updated_at
CREATE TRIGGER update_inventory_po_items_updated_at
  BEFORE UPDATE ON public.inventory_po_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();