
import { Database, Json } from '@/integrations/supabase/types';
import { PaymentPlan } from './PaymentPlan';

// Define the DatabaseClass type
type DatabaseClass = Database['public']['Tables']['classes']['Row'];

// Helper to parse payment_plans from JSON or PaymentPlan array
export function parsePaymentPlans(data: PaymentPlan[] | Json | null | undefined): PaymentPlan[] {
  if (!data) return [];
  if (Array.isArray(data)) return data as unknown as PaymentPlan[];
  return [];
}

// Export the Class interface that extends the DatabaseClass
export interface Class {
  id: string;
  gym_id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  created_at: string;
  class_type_id?: string;
  is_recurring: boolean; // Required
  day_of_week: string; // Changed from optional to required
  min_age?: number; // Age range support
  max_age?: number; // Age range support
  price?: number; // Class price
  description?: string; // Optional class description
  registration_fee_required?: boolean; // Registration fee requirement
  registration_fee?: number; // Registration fee amount
  registration_fee_description?: string; // Registration fee description
  gender?: 'boys' | 'girls' | 'coed'; // Gender restriction
  payment_plans?: PaymentPlan[] | Json; // Flexible payment plan options (Json for DB compatibility)
  
  // For compatibility with the legacy schema
  title?: string;
  instructor_id?: string;
  capacity?: number;
  room?: string;
  level?: string;
  color?: string;
  schedule?: string;
}
