-- Create inventory_sales table for merchandise sales
CREATE TABLE public.inventory_sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sale_amount DECIMAL NOT NULL,
  sale_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  gym_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create payments table for parent payments
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  amount DECIMAL NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  gym_id UUID NOT NULL,
  class_id UUID,
  event_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.inventory_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Create policies for inventory_sales
CREATE POLICY "Users can view sales for their gym" 
ON public.inventory_sales 
FOR SELECT 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can create sales for their gym" 
ON public.inventory_sales 
FOR INSERT 
WITH CHECK (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can update sales for their gym" 
ON public.inventory_sales 
FOR UPDATE 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can delete sales for their gym" 
ON public.inventory_sales 
FOR DELETE 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

-- Create policies for payments
CREATE POLICY "Users can view payments for their gym" 
ON public.payments 
FOR SELECT 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can create payments for their gym" 
ON public.payments 
FOR INSERT 
WITH CHECK (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can update payments for their gym" 
ON public.payments 
FOR UPDATE 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

CREATE POLICY "Users can delete payments for their gym" 
ON public.payments 
FOR DELETE 
USING (gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()));

-- Insert sample data for testing
INSERT INTO public.inventory_sales (sale_amount, gym_id) 
SELECT 100.50, id FROM public.gyms LIMIT 1;

INSERT INTO public.inventory_sales (sale_amount, gym_id) 
SELECT 75.25, id FROM public.gyms LIMIT 1;

INSERT INTO public.payments (amount, gym_id) 
SELECT 200.75, id FROM public.gyms LIMIT 1;

INSERT INTO public.payments (amount, gym_id) 
SELECT 150.00, id FROM public.gyms LIMIT 1;