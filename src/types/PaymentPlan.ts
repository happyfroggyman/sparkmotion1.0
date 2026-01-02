// Payment plan types for class payment options

export type PaymentFrequency = 'monthly' | 'bi-monthly' | '6_months' | 'yearly' | 'custom';
export type PaymentType = 'one_time' | 'recurring';

export interface PaymentPlan {
  id: string;
  frequency: PaymentFrequency;
  price: number;
  discount_percentage?: number;
  discount_fixed?: number;
  is_default?: boolean;
  stripe_price_id?: string;
  payment_type: PaymentType; // One-time or recurring
  custom_months?: number; // For custom frequency
  custom_label?: string; // Custom label for display
}

export const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  'monthly': 'Monthly',
  'bi-monthly': 'Every 2 Months',
  '6_months': 'Every 6 Months',
  'yearly': 'Yearly',
  'custom': 'Custom',
};

export const FREQUENCY_MONTHS: Record<PaymentFrequency, number> = {
  'monthly': 1,
  'bi-monthly': 2,
  '6_months': 6,
  'yearly': 12,
  'custom': 1, // Will be overridden by custom_months
};

// Get months for a plan (handles custom frequency)
export function getPlanMonths(plan: PaymentPlan): number {
  if (plan.frequency === 'custom' && plan.custom_months) {
    return plan.custom_months;
  }
  return FREQUENCY_MONTHS[plan.frequency];
}

// Calculate the total price for a payment plan (with discounts applied)
export function calculatePlanPrice(plan: PaymentPlan, baseMonthlyPrice: number): number {
  const months = getPlanMonths(plan);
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
  const months = getPlanMonths(plan);
  const monthlyTotal = monthlyPrice * months;
  const planPrice = calculatePlanPrice(plan, monthlyPrice);
  return Math.max(0, monthlyTotal - planPrice);
}

// Check if a plan is recurring (uses Stripe Subscriptions)
export function isRecurringPlan(plan: PaymentPlan): boolean {
  return plan.payment_type === 'recurring';
}

// Get display label for a plan
export function getPlanDisplayLabel(plan: PaymentPlan): string {
  if (plan.frequency === 'custom' && plan.custom_label) {
    return plan.custom_label;
  }
  if (plan.frequency === 'custom' && plan.custom_months) {
    return `Every ${plan.custom_months} Month${plan.custom_months > 1 ? 's' : ''}`;
  }
  return FREQUENCY_LABELS[plan.frequency];
}
