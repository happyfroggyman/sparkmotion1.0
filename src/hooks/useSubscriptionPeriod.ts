import { useMemo } from 'react';

interface SubscriptionPeriodInfo {
  daysRemaining: number | null;
  totalDays: number | null;
  percentComplete: number;
  isExpiringSoon: boolean;
  willRenew: boolean;
  formattedTimeRemaining: string;
  periodEndDate: Date | null;
  periodStartDate: Date | null;
}

interface UseSubscriptionPeriodParams {
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  willRenew?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  paymentPlan?: string | null;
}

export function useSubscriptionPeriod({
  currentPeriodStart,
  currentPeriodEnd,
  cancelAtPeriodEnd = false,
  willRenew = true,
  startDate,
  endDate,
  paymentPlan,
}: UseSubscriptionPeriodParams): SubscriptionPeriodInfo {
  return useMemo(() => {
    const now = new Date();
    
    // For subscriptions with Stripe period data
    if (currentPeriodEnd) {
      const periodEnd = new Date(currentPeriodEnd);
      const periodStart = currentPeriodStart ? new Date(currentPeriodStart) : null;
      
      const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      const totalDays = periodStart 
        ? Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24))
        : null;
      
      const percentComplete = totalDays && totalDays > 0
        ? Math.min(100, Math.max(0, ((totalDays - daysRemaining) / totalDays) * 100))
        : 0;
      
      const isExpiringSoon = daysRemaining <= 7;
      const effectiveWillRenew = willRenew && !cancelAtPeriodEnd;
      
      return {
        daysRemaining,
        totalDays,
        percentComplete,
        isExpiringSoon,
        willRenew: effectiveWillRenew,
        formattedTimeRemaining: formatTimeRemaining(daysRemaining),
        periodEndDate: periodEnd,
        periodStartDate: periodStart,
      };
    }
    
    // For one-time payments with fixed end dates
    if (endDate && startDate) {
      const end = new Date(endDate);
      const start = new Date(startDate);
      
      const daysRemaining = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      
      const percentComplete = totalDays > 0
        ? Math.min(100, Math.max(0, ((totalDays - daysRemaining) / totalDays) * 100))
        : 0;
      
      return {
        daysRemaining,
        totalDays,
        percentComplete,
        isExpiringSoon: daysRemaining <= 7,
        willRenew: false, // One-time payments don't renew
        formattedTimeRemaining: formatTimeRemaining(daysRemaining),
        periodEndDate: end,
        periodStartDate: start,
      };
    }
    
    // For plans without explicit end dates, calculate based on payment plan
    if (startDate && paymentPlan) {
      const start = new Date(startDate);
      const monthsToAdd = getMonthsForPlan(paymentPlan);
      
      if (monthsToAdd > 0) {
        // Calculate the current period based on recurring cycles
        let periodStart = new Date(start);
        let periodEnd = new Date(start);
        periodEnd.setMonth(periodEnd.getMonth() + monthsToAdd);
        
        // For recurring plans, find the current active period
        const isRecurring = ['monthly', 'bi-monthly'].includes(paymentPlan);
        if (isRecurring) {
          while (periodEnd < now) {
            periodStart = new Date(periodEnd);
            periodEnd = new Date(periodStart);
            periodEnd.setMonth(periodEnd.getMonth() + monthsToAdd);
          }
        }
        
        const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
        const totalDays = Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24));
        
        const percentComplete = totalDays > 0
          ? Math.min(100, Math.max(0, ((totalDays - daysRemaining) / totalDays) * 100))
          : 0;
        
        return {
          daysRemaining,
          totalDays,
          percentComplete,
          isExpiringSoon: daysRemaining <= 7,
          willRenew: isRecurring && willRenew && !cancelAtPeriodEnd,
          formattedTimeRemaining: formatTimeRemaining(daysRemaining),
          periodEndDate: periodEnd,
          periodStartDate: periodStart,
        };
      }
    }
    
    // No period info available
    return {
      daysRemaining: null,
      totalDays: null,
      percentComplete: 0,
      isExpiringSoon: false,
      willRenew: willRenew && !cancelAtPeriodEnd,
      formattedTimeRemaining: 'Ongoing',
      periodEndDate: null,
      periodStartDate: null,
    };
  }, [currentPeriodStart, currentPeriodEnd, cancelAtPeriodEnd, willRenew, startDate, endDate, paymentPlan]);
}

function formatTimeRemaining(days: number): string {
  if (days <= 0) return 'Expired';
  if (days === 1) return '1 day';
  if (days < 7) return `${days} days`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    if (remainingDays === 0) return `${weeks} week${weeks > 1 ? 's' : ''}`;
    return `${weeks} week${weeks > 1 ? 's' : ''}, ${remainingDays} day${remainingDays > 1 ? 's' : ''}`;
  }
  
  const months = Math.floor(days / 30);
  const remainingDays = days % 30;
  if (remainingDays === 0) return `${months} month${months > 1 ? 's' : ''}`;
  return `${months} month${months > 1 ? 's' : ''}, ${remainingDays} day${remainingDays > 1 ? 's' : ''}`;
}

function getMonthsForPlan(plan: string): number {
  switch (plan) {
    case 'monthly':
      return 1;
    case 'bi-monthly':
      return 2;
    case '6-months':
      return 6;
    case 'yearly':
      return 12;
    default:
      return 0;
  }
}

// Utility function to calculate end date from start date and payment plan
export function calculateEndDateFromPlan(startDate: string, paymentPlan: string): Date | null {
  const months = getMonthsForPlan(paymentPlan);
  if (months === 0) return null;
  
  const start = new Date(startDate);
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  return end;
}
