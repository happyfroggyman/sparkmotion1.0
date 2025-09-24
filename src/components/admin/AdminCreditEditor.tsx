import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';

interface AdminCreditEditorProps {
  isOpen: boolean;
  onClose: () => void;
  parentId: string;
  parentName: string;
  currentBalance: number;
}

interface AdminCreditManagementRequest {
  targetUserId: string;
  amount: number;
  reason: string;
  transactionType?: string;
}

export function AdminCreditEditor({
  isOpen,
  onClose,
  parentId,
  parentName,
  currentBalance
}: AdminCreditEditorProps) {
  const [operation, setOperation] = useState<'add' | 'remove'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const creditMutation = useMutation({
    mutationFn: async (data: AdminCreditManagementRequest) => {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        'https://iaxqiebomkbwebxhzqcb.supabase.co/functions/v1/admin-manage-credits',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session?.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to manage credits');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Credits Updated",
        description: `Successfully ${operation === 'add' ? 'added' : 'removed'} ${formatCurrency(parseFloat(amount))} ${operation === 'add' ? 'to' : 'from'} ${parentName}'s account.`,
      });
      
      // Invalidate and refetch credit data
      queryClient.invalidateQueries({ queryKey: ['parent-credit-balance', parentId] });
      
      // Reset form and close
      resetForm();
      onClose();
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    },
  });

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const resetForm = () => {
    setAmount('');
    setReason('');
    setOperation('add');
    setShowConfirmation(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast({
        variant: "destructive",
        title: "Invalid Amount",
        description: "Please enter a valid amount greater than $0.",
      });
      return;
    }

    if (!reason.trim()) {
      toast({
        variant: "destructive",
        title: "Reason Required",
        description: "Please provide a reason for this credit adjustment.",
      });
      return;
    }

    setShowConfirmation(true);
  };

  const confirmTransaction = () => {
    const numericAmount = parseFloat(amount);
    const finalAmount = operation === 'add' ? numericAmount : -numericAmount;
    
    creditMutation.mutate({
      targetUserId: parentId,
      amount: finalAmount,
      reason: reason.trim(),
      transactionType: 'admin_adjustment'
    });
  };

  const handleClose = () => {
    if (!creditMutation.isPending) {
      resetForm();
      onClose();
    }
  };

  const getNewBalance = (): number => {
    const numericAmount = parseFloat(amount) || 0;
    return operation === 'add' 
      ? currentBalance + numericAmount 
      : currentBalance - numericAmount;
  };

  if (showConfirmation) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <DollarSign className="h-5 w-5" />
              <span>Confirm Credit Adjustment</span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Parent:</span>
                <span className="font-medium">{parentName}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Current Balance:</span>
                <span className="font-medium">{formatCurrency(currentBalance)}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Change:</span>
                <div className="flex items-center space-x-2">
                  {operation === 'add' ? (
                    <Plus className="h-4 w-4 text-green-600" />
                  ) : (
                    <Minus className="h-4 w-4 text-red-600" />
                  )}
                  <span className={`font-medium ${
                    operation === 'add' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(parseFloat(amount))}
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between border-t pt-3">
                <span className="text-sm text-muted-foreground">New Balance:</span>
                <span className="font-semibold text-primary">
                  {formatCurrency(getNewBalance())}
                </span>
              </div>
              
              <div className="border-t pt-3">
                <span className="text-sm text-muted-foreground">Reason:</span>
                <p className="text-sm mt-1 font-medium">{reason}</p>
              </div>
            </div>
            
            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowConfirmation(false)}
                disabled={creditMutation.isPending}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={confirmTransaction}
                disabled={creditMutation.isPending}
                className="flex-1"
              >
                {creditMutation.isPending ? 'Processing...' : 'Confirm'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5" />
            <span>Edit Credits - {parentName}</span>
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Balance Display */}
          <div className="bg-muted p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Current Balance:</span>
              <span className="font-semibold text-lg">{formatCurrency(currentBalance)}</span>
            </div>
          </div>

          {/* Operation Type */}
          <div>
            <Label className="text-sm font-medium">Operation</Label>
            <div className="flex space-x-2 mt-2">
              <Button
                type="button"
                variant={operation === 'add' ? 'default' : 'outline'}
                onClick={() => setOperation('add')}
                className="flex-1 flex items-center justify-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Credits</span>
              </Button>
              <Button
                type="button"
                variant={operation === 'remove' ? 'default' : 'outline'}
                onClick={() => setOperation('remove')}
                className="flex-1 flex items-center justify-center space-x-2"
              >
                <Minus className="h-4 w-4" />
                <span>Remove Credits</span>
              </Button>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <Label htmlFor="amount" className="text-sm font-medium">
              Amount {operation === 'add' ? 'to Add' : 'to Remove'}
            </Label>
            <div className="relative mt-2">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-9"
                required
              />
            </div>
          </div>

          {/* New Balance Preview */}
          {amount && !isNaN(parseFloat(amount)) && (
            <div className="bg-muted p-3 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">New Balance:</span>
                <div className="flex items-center space-x-2">
                  <Badge variant={operation === 'add' ? 'secondary' : 'destructive'}>
                    {operation === 'add' ? '+' : '-'}{formatCurrency(parseFloat(amount))}
                  </Badge>
                  <span className="font-semibold">{formatCurrency(getNewBalance())}</span>
                </div>
              </div>
            </div>
          )}

          {/* Reason */}
          <div>
            <Label htmlFor="reason" className="text-sm font-medium">
              Reason for Adjustment <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter the reason for this credit adjustment..."
              className="mt-2 min-h-[80px]"
              required
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={creditMutation.isPending}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={creditMutation.isPending || !amount || !reason.trim()}
              className="flex-1"
            >
              Continue
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}