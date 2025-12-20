import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Star, Repeat, CreditCard } from 'lucide-react';
import { PaymentPlan, FREQUENCY_LABELS, FREQUENCY_MONTHS, calculatePlanPrice, isRecurringPlan } from '@/types/PaymentPlan';
import { cn } from '@/lib/utils';

interface PaymentPlanSelectorProps {
  plans: PaymentPlan[];
  selectedPlanId: string | null;
  onSelect: (plan: PaymentPlan) => void;
}

export function PaymentPlanSelector({ 
  plans, 
  selectedPlanId, 
  onSelect
}: PaymentPlanSelectorProps) {
  if (plans.length === 0) {
    return null;
  }

  // Sort plans: default first, then by frequency
  const sortedPlans = [...plans].sort((a, b) => {
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;
    return FREQUENCY_MONTHS[a.frequency] - FREQUENCY_MONTHS[b.frequency];
  });

  // Find the monthly plan to calculate savings
  const monthlyPlan = plans.find(p => p.frequency === 'monthly');
  const monthlyPrice = monthlyPlan?.price || 0;

  const getMonthlyEquivalent = (plan: PaymentPlan): number => {
    const months = FREQUENCY_MONTHS[plan.frequency];
    const totalPrice = calculatePlanPrice(plan, 0);
    return totalPrice / months;
  };

  // Calculate savings compared to monthly plan
  const getSavings = (plan: PaymentPlan): number => {
    if (!monthlyPlan || plan.frequency === 'monthly') return 0;
    const months = FREQUENCY_MONTHS[plan.frequency];
    const monthlyTotal = monthlyPrice * months;
    const planPrice = calculatePlanPrice(plan, 0);
    return Math.max(0, monthlyTotal - planPrice);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Choose Payment Plan</h4>
        <span className="text-xs text-muted-foreground">Select how you'd like to pay</span>
      </div>
      
      <div className="grid gap-3">
        {sortedPlans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const totalPrice = calculatePlanPrice(plan, 0);
          const savings = getSavings(plan);
          const monthlyEquivalent = getMonthlyEquivalent(plan);
          const isRecurring = isRecurringPlan(plan.frequency);

          return (
            <Card
              key={plan.id}
              className={cn(
                'cursor-pointer transition-all hover:border-primary/50',
                isSelected 
                  ? 'border-2 border-primary bg-primary/5' 
                  : 'border-border hover:bg-muted/30'
              )}
              onClick={() => onSelect(plan)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    {/* Plan Name & Badges */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{FREQUENCY_LABELS[plan.frequency]}</span>
                      {plan.is_default && (
                        <Badge variant="secondary" className="gap-1 text-xs">
                          <Star className="h-3 w-3" />
                          Recommended
                        </Badge>
                      )}
                      {savings > 0 && (
                        <Badge variant="default" className="bg-green-600 text-xs">
                          Save ${savings.toFixed(0)}
                        </Badge>
                      )}
                    </div>

                    {/* Payment Type */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {isRecurring ? (
                        <>
                          <Repeat className="h-4 w-4" />
                          <span>Auto-renews {plan.frequency === 'monthly' ? 'monthly' : 'every 2 months'}</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          <span>One-time payment</span>
                        </>
                      )}
                    </div>

                    {/* Price Breakdown */}
                    {plan.frequency !== 'monthly' && (
                      <div className="text-xs text-muted-foreground">
                        ${monthlyEquivalent.toFixed(2)}/month equivalent
                      </div>
                    )}
                  </div>

                  {/* Price & Selection */}
                  <div className="text-right flex flex-col items-end gap-2">
                    <div>
                      <div className="text-2xl font-bold">${totalPrice.toFixed(2)}</div>
                      {plan.frequency !== 'monthly' && (
                        <div className="text-xs text-muted-foreground">
                          for {FREQUENCY_MONTHS[plan.frequency]} months
                        </div>
                      )}
                    </div>
                    
                    <div className={cn(
                      'w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors',
                      isSelected 
                        ? 'border-primary bg-primary text-primary-foreground' 
                        : 'border-muted-foreground/30'
                    )}>
                      {isSelected && <Check className="h-4 w-4" />}
                    </div>
                  </div>
                </div>

                {/* Discount Info */}
                {(plan.discount_percentage || plan.discount_fixed) && (
                  <div className="mt-3 pt-3 border-t text-xs text-green-600">
                    {plan.discount_percentage 
                      ? `${plan.discount_percentage}% discount applied`
                      : `$${plan.discount_fixed?.toFixed(2)} discount applied`
                    }
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
