import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface CreditTransaction {
  id: string;
  amount: number;
  type: 'earned' | 'redeemed';
  source: string;
  description: string;
  created_at: string;
}

interface CreditBalance {
  balance: number;
  lastUpdated: string | null;
  recentTransactions: CreditTransaction[];
}

export function GymCreditsWidget() {
  const { data: creditData, isLoading, error } = useQuery({
    queryKey: ['gym-credit-balance'],
    queryFn: async (): Promise<CreditBalance> => {
      const { data, error } = await supabase.functions.invoke('get-credit-balance');
      
      if (error) throw error;
      return data;
    },
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getTransactionIcon = (type: 'earned' | 'redeemed') => {
    return type === 'earned' ? (
      <TrendingUp className="h-4 w-4 text-green-500" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-500" />
    );
  };

  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'refund':
        return 'Refund';
      case 'advance_payment':
        return 'Advance Payment';
      case 'admin_adjustment':
        return 'Admin Adjustment';
      default:
        return source;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Gym Credits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-muted rounded"></div>
              <div className="h-4 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Gym Credits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Unable to load credit information</p>
        </CardContent>
      </Card>
    );
  }

  const balance = creditData?.balance || 0;
  const recentTransactions = creditData?.recentTransactions || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Gym Credits
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Credit Balance */}
        <div className="text-center p-4 bg-brand-primary/5 rounded-lg border border-brand-primary/10">
          <div className="text-2xl font-bold text-brand-primary">
            {formatCurrency(balance)}
          </div>
          <p className="text-sm text-muted-foreground mt-1">Available Credits</p>
        </div>

        {/* Recent Transactions */}
        {recentTransactions.length > 0 && (
          <div>
            <h4 className="font-medium mb-3">Recent Activity</h4>
            <div className="space-y-2">
              {recentTransactions.slice(0, 5).map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getTransactionIcon(transaction.type)}
                    <div>
                      <p className="font-medium text-sm">
                        {transaction.description}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {getSourceLabel(transaction.source)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(transaction.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className={`font-medium ${
                    transaction.type === 'earned' 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    {transaction.type === 'earned' ? '+' : '-'}
                    {formatCurrency(transaction.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {balance === 0 && recentTransactions.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            <Wallet className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No gym credits yet</p>
            <p className="text-sm">Credits from refunds and advance payments will appear here</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}