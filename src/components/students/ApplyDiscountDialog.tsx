import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ApplyDiscountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  itemId: string;
  itemType: 'enrollment' | 'event_registration';
  itemName: string;
  originalPrice: number;
  existingDiscount?: {
    amount: number;
    type: string;
    reason: string;
  };
}

export const ApplyDiscountDialog = ({
  isOpen,
  onClose,
  onSuccess,
  itemId,
  itemType,
  itemName,
  originalPrice,
  existingDiscount
}: ApplyDiscountDialogProps) => {
  const [discountType, setDiscountType] = useState(existingDiscount?.type || 'percentage');
  const [discountAmount, setDiscountAmount] = useState(existingDiscount?.amount?.toString() || '');
  const [discountReason, setDiscountReason] = useState(existingDiscount?.reason || '');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const calculateDiscountedPrice = () => {
    const amount = parseFloat(discountAmount) || 0;
    if (discountType === 'percentage') {
      return originalPrice * (1 - amount / 100);
    } else {
      return Math.max(0, originalPrice - amount);
    }
  };

  const calculateDiscountValue = () => {
    const amount = parseFloat(discountAmount) || 0;
    if (discountType === 'percentage') {
      return originalPrice * (amount / 100);
    } else {
      return Math.min(amount, originalPrice);
    }
  };

  const isValidDiscount = () => {
    const amount = parseFloat(discountAmount) || 0;
    if (amount <= 0) return false;
    if (discountType === 'percentage' && amount > 100) return false;
    if (discountType === 'fixed' && amount > originalPrice) return false;
    return true;
  };

  const handleApplyDiscount = async () => {
    if (!isValidDiscount()) {
      toast({
        title: 'Invalid discount',
        description: 'Please enter a valid discount amount',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const tableName = itemType === 'enrollment' ? 'enrollments' : 'event_registrations';
      
      console.log('Attempting to update discount:', {
        tableName,
        itemId,
        updateData: {
          discount_amount: parseFloat(discountAmount),
          discount_type: discountType,
          discount_reason: discountReason || null,
        }
      });
      
      const { data, error } = await supabase
        .from(tableName)
        .update({
          discount_amount: parseFloat(discountAmount),
          discount_type: discountType,
          discount_reason: discountReason || null,
        })
        .eq('id', itemId)
        .select('id, discount_amount, discount_type, discount_reason');

      console.log('Update result:', { data, error });

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Discount applied to ${itemName}`,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error applying discount:', error);
      toast({
        title: 'Error',
        description: 'Failed to apply discount',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveDiscount = async () => {
    setIsLoading(true);
    try {
      const tableName = itemType === 'enrollment' ? 'enrollments' : 'event_registrations';
      
      const { error } = await supabase
        .from(tableName)
        .update({
          discount_amount: 0,
          discount_type: null,
          discount_reason: null,
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Discount removed from ${itemName}`,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error removing discount:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove discount',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const discountedPrice = calculateDiscountedPrice();
  const discountValue = calculateDiscountValue();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {existingDiscount ? 'Edit Discount' : 'Apply Discount'}
          </DialogTitle>
          <DialogDescription>
            Manage discount for: {itemName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="discountType">Discount Type</Label>
              <Select value={discountType} onValueChange={setDiscountType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="fixed">Fixed Amount</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="discountAmount">
                {discountType === 'percentage' ? 'Percentage (%)' : 'Amount ($)'}
              </Label>
              <Input
                id="discountAmount"
                type="number"
                min="0"
                max={discountType === 'percentage' ? '100' : originalPrice.toString()}
                step={discountType === 'percentage' ? '1' : '0.01'}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder={discountType === 'percentage' ? '10' : '5.00'}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="discountReason">Reason (Optional)</Label>
            <Textarea
              id="discountReason"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="Enter reason for discount..."
              rows={3}
            />
          </div>

          {isValidDiscount() && (
            <div className="p-4 bg-muted rounded-lg">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Original Price:</span>
                  <span>${originalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>Discount:</span>
                  <span>-${discountValue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-2">
                  <span>Final Price:</span>
                  <span>${discountedPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleApplyDiscount}
              disabled={!isValidDiscount() || isLoading}
              className="flex-1"
            >
              {existingDiscount ? 'Update Discount' : 'Apply Discount'}
            </Button>

            {existingDiscount && (
              <Button
                onClick={handleRemoveDiscount}
                disabled={isLoading}
                variant="destructive"
              >
                Remove
              </Button>
            )}

            <Button onClick={onClose} variant="outline">
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};