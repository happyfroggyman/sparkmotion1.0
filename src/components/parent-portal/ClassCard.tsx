import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Users, DollarSign, User } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { parsePaymentPlans } from "@/types/Class";
import { PaymentPlan, calculatePlanPrice, FREQUENCY_MONTHS } from "@/types/PaymentPlan";

interface ClassCardProps {
  classInfo: {
    id: string;
    name: string;
    schedule: string;
    instructor: string;
    ageRange: string;
    maxStudents: number;
    price: number;
    description?: string;
    enrollment_count?: number;
    registration_fee?: number;
    registration_fee_required?: boolean;
    payment_plans?: any;
  };
  onEnroll: (classId: string) => void;
}

export function ClassCard({ classInfo, onEnroll }: ClassCardProps) {
  const enrollmentPercentage = classInfo.enrollment_count 
    ? (classInfo.enrollment_count / classInfo.maxStudents) * 100 
    : 0;

  const getCapacityColor = () => {
    if (enrollmentPercentage >= 90) return "text-red-500";
    if (enrollmentPercentage >= 70) return "text-orange-500";
    return "text-green-500";
  };

  const spotsLeft = classInfo.maxStudents - (classInfo.enrollment_count || 0);

  // Parse payment plans and determine pricing display
  const paymentPlans = parsePaymentPlans(classInfo.payment_plans);
  const hasPaymentPlans = paymentPlans.length > 0;
  
  // Get the display price from payment plans
  const getDisplayPrice = () => {
    if (!hasPaymentPlans) {
      // Fallback to legacy price for old classes without payment plans
      return { price: classInfo.price || 0, isFromPrice: false, isMonthly: false };
    }
    
    // Find the default plan or monthly plan
    const defaultPlan = paymentPlans.find(p => p.is_default);
    const monthlyPlan = paymentPlans.find(p => p.frequency === 'monthly');
    const displayPlan = defaultPlan || monthlyPlan || paymentPlans[0];
    
    // Calculate monthly equivalent for display
    const planPrice = calculatePlanPrice(displayPlan, 0);
    const months = FREQUENCY_MONTHS[displayPlan.frequency];
    const monthlyEquivalent = planPrice / months;
    
    return { 
      price: monthlyEquivalent, 
      isFromPrice: paymentPlans.length > 1,
      isMonthly: true
    };
  };

  const displayPricing = getDisplayPrice();

  return (
    <Card className="hover:shadow-lg transition-all hover:-translate-y-1">
      <CardContent className="p-4">
        {/* Header */}
        <div className="mb-3">
          <h3 className="font-bold text-base mb-1.5">{classInfo.name}</h3>
          <Badge variant="secondary" className="text-xs">
            {classInfo.ageRange}
          </Badge>
          {classInfo.description && (
            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
              {classInfo.description}
            </p>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{classInfo.schedule}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{classInfo.instructor}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <span className={getCapacityColor()}>
                {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
              </span>
            </div>
          </div>

          <Progress value={enrollmentPercentage} className="h-1.5" />
        </div>

        {/* Pricing */}
        <div className="border-t pt-3 mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">
                {displayPricing.isFromPrice ? 'Starting at' : 'Class Fee'}
              </span>
              {hasPaymentPlans && paymentPlans.length > 1 && (
                <Badge variant="outline" className="text-[10px] mt-1 w-fit">
                  {paymentPlans.length} payment options
                </Badge>
              )}
            </div>
            <div className="text-right">
              <span className="text-lg font-bold">
                {displayPricing.price > 0 
                  ? `${displayPricing.isFromPrice ? 'From ' : ''}$${displayPricing.price.toFixed(2)}` 
                  : 'Free'}
              </span>
              {displayPricing.isMonthly && displayPricing.price > 0 && (
                <span className="text-xs text-muted-foreground block">/mo</span>
              )}
            </div>
          </div>
          
          {classInfo.registration_fee_required && classInfo.registration_fee && classInfo.registration_fee > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Registration Fee (one-time)</span>
              <span className="text-orange-600 font-medium">
                ${classInfo.registration_fee.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <Button
          className="w-full"
          size="sm"
          onClick={() => onEnroll(classInfo.id)}
          disabled={spotsLeft === 0}
        >
          {spotsLeft === 0 ? 'Class Full' : 'Enroll Now'}
        </Button>
      </CardContent>
    </Card>
  );
}
