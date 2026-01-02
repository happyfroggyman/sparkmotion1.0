import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Trash2, Plus, DollarSign, Percent, Star, AlertCircle, Repeat, CreditCard } from 'lucide-react';
import { PaymentPlan, PaymentFrequency, PaymentType, FREQUENCY_LABELS, getPlanMonths, calculatePlanPrice, getPlanDisplayLabel } from '@/types/PaymentPlan';
import { v4 as uuidv4 } from 'uuid';

interface PaymentPlanFormProps {
  plans: PaymentPlan[];
  onChange: (plans: PaymentPlan[]) => void;
}

export function PaymentPlanForm({ plans, onChange }: PaymentPlanFormProps) {
  // Derive monthly base price from the monthly plan (if exists) for savings calculations
  const monthlyPlan = plans.find(p => p.frequency === 'monthly');
  const baseMonthlyPrice = monthlyPlan?.price || 0;

  const addPlan = () => {
    const newPlan: PaymentPlan = {
      id: uuidv4(),
      frequency: plans.length === 0 ? 'monthly' : 'bi-monthly',
      price: 0,
      is_default: plans.length === 0,
      payment_type: 'recurring', // Default to recurring
    };
    onChange([...plans, newPlan]);
  };

  const updatePlan = (id: string, updates: Partial<PaymentPlan>) => {
    onChange(plans.map(plan => 
      plan.id === id ? { ...plan, ...updates } : plan
    ));
  };

  const removePlan = (id: string) => {
    const newPlans = plans.filter(plan => plan.id !== id);
    if (newPlans.length > 0 && !newPlans.some(p => p.is_default)) {
      newPlans[0].is_default = true;
    }
    onChange(newPlans);
  };

  const setDefault = (id: string) => {
    onChange(plans.map(plan => ({
      ...plan,
      is_default: plan.id === id
    })));
  };

  const getMonthlyEquivalent = (plan: PaymentPlan): number => {
    const months = getPlanMonths(plan);
    const totalPrice = calculatePlanPrice(plan, 0);
    return totalPrice / months;
  };

  const getSavings = (plan: PaymentPlan): number => {
    if (!monthlyPlan || plan.frequency === 'monthly') return 0;
    const months = getPlanMonths(plan);
    const monthlyTotal = monthlyPlan.price * months;
    const planPrice = calculatePlanPrice(plan, 0);
    return Math.max(0, monthlyTotal - planPrice);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Payment Plans
        </CardTitle>
        <CardDescription>
          Configure payment options for this class. At least one plan is required.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {plans.length === 0 ? (
          <div className="text-center py-6 border-2 border-dashed border-muted-foreground/25 rounded-lg">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground mb-3">No payment plans configured. Add at least one plan to set pricing.</p>
            <Button onClick={addPlan} variant="default" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Payment Plan
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {plans.map((plan, index) => (
                <div key={plan.id} className="border rounded-lg p-4 space-y-4 bg-card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Plan {index + 1}</span>
                      {plan.is_default && (
                        <Badge variant="secondary" className="gap-1">
                          <Star className="h-3 w-3" />
                          Default
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {!plan.is_default && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDefault(plan.id)}
                          className="text-xs"
                        >
                          Set Default
                        </Button>
                      )}
                      {plans.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removePlan(plan.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Payment Type Toggle */}
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      {plan.payment_type === 'recurring' ? (
                        <Repeat className="h-4 w-4 text-primary" />
                      ) : (
                        <CreditCard className="h-4 w-4 text-primary" />
                      )}
                      <div>
                        <Label className="text-sm font-medium">
                          {plan.payment_type === 'recurring' ? 'Recurring Subscription' : 'One-Time Payment'}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {plan.payment_type === 'recurring' 
                            ? 'Automatically charges on schedule' 
                            : 'Single payment, no auto-renewal'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={plan.payment_type === 'recurring'}
                      onCheckedChange={(checked) => updatePlan(plan.id, { 
                        payment_type: checked ? 'recurring' : 'one_time' 
                      })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Frequency */}
                    <div className="space-y-2">
                      <Label>Billing Frequency</Label>
                      <Select
                        value={plan.frequency}
                        onValueChange={(value: PaymentFrequency) => updatePlan(plan.id, { 
                          frequency: value,
                          custom_months: value === 'custom' ? 3 : undefined,
                          custom_label: value === 'custom' ? '' : undefined
                        })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(FREQUENCY_LABELS) as PaymentFrequency[]).map(freq => (
                            <SelectItem key={freq} value={freq}>
                              {FREQUENCY_LABELS[freq]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Price */}
                    <div className="space-y-2">
                      <Label>Price ($)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={plan.price}
                        onChange={(e) => updatePlan(plan.id, { price: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  {/* Custom Frequency Options */}
                  {plan.frequency === 'custom' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-muted/30 rounded-lg">
                      <div className="space-y-2">
                        <Label>Number of Months</Label>
                        <Input
                          type="number"
                          min="1"
                          max="36"
                          value={plan.custom_months || 3}
                          onChange={(e) => updatePlan(plan.id, { 
                            custom_months: parseInt(e.target.value) || 1 
                          })}
                          placeholder="3"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Custom Label (Optional)</Label>
                        <Input
                          value={plan.custom_label || ''}
                          onChange={(e) => updatePlan(plan.id, { custom_label: e.target.value })}
                          placeholder="e.g., Quarterly, Semester"
                        />
                      </div>
                    </div>
                  )}

                  {/* Discount Section */}
                  <div className="space-y-3 pt-2 border-t">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <Percent className="h-4 w-4" />
                      Discount (Optional)
                    </Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Percentage Off</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={plan.discount_percentage || ''}
                          onChange={(e) => updatePlan(plan.id, { 
                            discount_percentage: parseFloat(e.target.value) || undefined,
                            discount_fixed: undefined // Clear fixed when using percentage
                          })}
                          placeholder="e.g., 10"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Or Fixed Amount ($)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={plan.discount_fixed || ''}
                          onChange={(e) => updatePlan(plan.id, { 
                            discount_fixed: parseFloat(e.target.value) || undefined,
                            discount_percentage: undefined // Clear percentage when using fixed
                          })}
                          placeholder="e.g., 25"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Price Preview */}
                  <div className="bg-muted/50 rounded-md p-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">
                        {plan.payment_type === 'one_time' ? 'One-Time Price:' : 'Per Billing Cycle:'}
                      </span>
                      <span className="font-semibold text-lg">
                        ${calculatePlanPrice(plan, 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-muted-foreground mt-1">
                      <span>Frequency:</span>
                      <span>{getPlanDisplayLabel(plan)}{plan.payment_type === 'recurring' ? ' (recurring)' : ''}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-muted-foreground mt-1">
                      <span>Per Month Equivalent:</span>
                      <span>${getMonthlyEquivalent(plan).toFixed(2)}/mo</span>
                    </div>
                    {getSavings(plan) > 0 && (
                      <div className="flex justify-between items-center text-xs text-green-600 mt-1">
                        <span>Savings vs Monthly:</span>
                        <span>${getSavings(plan).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Button onClick={addPlan} variant="outline" size="sm" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Another Plan
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
