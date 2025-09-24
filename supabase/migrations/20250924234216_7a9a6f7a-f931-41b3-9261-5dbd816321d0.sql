-- Add admin tracking columns to gym_credits table for enhanced audit logging
ALTER TABLE public.gym_credits 
ADD COLUMN admin_user_id uuid REFERENCES public.users(id),
ADD COLUMN admin_reason text;