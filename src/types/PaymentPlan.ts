// Payment plan types for class payment options

export type PaymentFrequency = 'monthly' | 'bi-monthly' | '6_months' | 'yearly';

export interface PaymentPlan {
  id: string;
  frequency: PaymentFrequency;
  price: number;
  discount_percentage?: number;
  discount_fixed?: number;
  is_default?: boolean;
  stripe_price_id?: string;
}

export const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  'monthly': 'Monthly',
  'bi-monthly': 'Every 2 Months',
  '6_months': 'Every 6 Months',
  'yearly': 'Yearly',
};

export const FREQUENCY_MONTHS: Record<PaymentFrequency, number> = {
  'monthly': 1,
  'bi-monthly': 2,
  '6_months': 6,
  'yearly': 12,
};

// Calculate the total price for a payment plan (with discounts applied)
export function calculatePlanPrice(plan: PaymentPlan, baseMonthlyPrice: number): number {
  const months = FREQUENCY_MONTHS[plan.frequency];
  let total = plan.price > 0 ? plan.price : baseMonthlyPrice * months;
  
  if (plan.discount_percentage && plan.discount_percentage > 0) {
    total = total * (1 - plan.discount_percentage / 100);
  } else if (plan.discount_fixed && plan.discount_fixed > 0) {
    total = Math.max(0, total - plan.discount_fixed);
  }
  
  return Math.round(total * 100) / 100; // Round to 2 decimal places
}

// Calculate savings compared to monthly
export function calculateSavings(plan: PaymentPlan, monthlyPrice: number): number {
  const months = FREQUENCY_MONTHS[plan.frequency];
  const monthlyTotal = monthlyPrice * months;
  const planPrice = calculatePlanPrice(plan, monthlyPrice);
  return Math.max(0, monthlyTotal - planPrice);
}

// Check if a plan is recurring (uses Stripe Subscriptions)
export function isRecurringPlan(frequency: PaymentFrequency): boolean {
  return frequency === 'monthly' || frequency === 'bi-monthly';
}
