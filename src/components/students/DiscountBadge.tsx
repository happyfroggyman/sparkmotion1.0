import { Badge } from '@/components/ui/badge';
import { Percent, DollarSign } from 'lucide-react';

interface DiscountBadgeProps {
  discountType: 'percentage' | 'fixed';
  discountAmount: number;
  originalPrice: number;
}

export const DiscountBadge = ({
  discountType,
  discountAmount,
  originalPrice
}: DiscountBadgeProps) => {
  const discountValue = discountType === 'percentage' 
    ? originalPrice * (discountAmount / 100)
    : Math.min(discountAmount, originalPrice);

  const displayText = discountType === 'percentage'
    ? `${discountAmount}% OFF`
    : `$${discountAmount.toFixed(2)} OFF`;

  return (
    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
      {discountType === 'percentage' ? (
        <Percent className="w-3 h-3 mr-1" />
      ) : (
        <DollarSign className="w-3 h-3 mr-1" />
      )}
      {displayText}
    </Badge>
  );
};