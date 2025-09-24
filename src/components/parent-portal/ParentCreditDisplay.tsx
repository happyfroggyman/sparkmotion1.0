import React, { useState } from "react";
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Plus, Minus, Edit3 } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import { AdminCreditEditor } from "@/components/admin/AdminCreditEditor";
import { useAuthContext } from "@/contexts/AuthContext";

interface CreditTransaction {
  id: string;
  amount: number;
  type: 'earned' | 'redeemed';
  source: string;
  description?: string;
  created_at: string;
}

interface CreditBalance {
  balance: number;
  lastUpdated: string | null;
  recentTransactions: CreditTransaction[];
}

interface ParentCreditDisplayProps {
  parentId: string;
  parentName?: string;
  showEditButton?: boolean;
}

export function ParentCreditDisplay({ parentId, parentName = "Parent", showEditButton = false }: ParentCreditDisplayProps) {
  const [showCreditEditor, setShowCreditEditor] = useState(false);
  const { profile } = useAuthContext();
  const { data: creditData, isLoading, error } = useQuery<CreditBalance>({
    queryKey: ['parent-credit-balance', parentId],
    queryFn: async () => {
      const url = `https://iaxqiebomkbwebxhzqcb.supabase.co/functions/v1/get-credit-balance?user_id=${parentId}`;
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch credit balance');
      }
      
      return response.json();
    },
    enabled: !!parentId,
  });

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getTransactionIcon = (type: 'earned' | 'redeemed') => {
    return type === 'earned' ? (
      <Plus className="h-3 w-3 text-green-600" />
    ) : (
      <Minus className="h-3 w-3 text-red-600" />
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center space-x-2">
            <Coins className="h-4 w-4" />
            <span>Gym Credits</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="h-4 bg-muted rounded animate-pulse" />
            <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center space-x-2">
            <Coins className="h-4 w-4" />
            <span>Gym Credits</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Unable to load credit information</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Coins className="h-4 w-4" />
            <span>Gym Credits</span>
          </div>
          {showEditButton && profile?.role === 'admin' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCreditEditor(true)}
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Balance */}
          <div>
            <p className="text-sm text-muted-foreground">Current Balance</p>
            <p className="text-xl font-semibold text-primary">
              {formatCurrency(creditData?.balance || 0)}
            </p>
          </div>

          {/* Recent Transactions */}
          {creditData?.recentTransactions && creditData.recentTransactions.length > 0 && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Recent Activity</p>
              <div className="space-y-2">
                {creditData.recentTransactions.slice(0, 3).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2">
                      {getTransactionIcon(transaction.type)}
                      <span className="text-xs text-muted-foreground">
                        {formatDate(transaction.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={transaction.type === 'earned' ? 'secondary' : 'outline'}>
                        {transaction.source}
                      </Badge>
                      <span className={`font-medium ${
                        transaction.type === 'earned' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'earned' ? '+' : '-'}{formatCurrency(transaction.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No Activity Message */}
          {(!creditData?.recentTransactions || creditData.recentTransactions.length === 0) && (
            <div className="text-center py-2">
              <p className="text-sm text-muted-foreground">No credit activity yet</p>
            </div>
          )}
        </div>
      </CardContent>

      {/* Admin Credit Editor Dialog */}
      {showEditButton && profile?.role === 'admin' && (
        <AdminCreditEditor
          isOpen={showCreditEditor}
          onClose={() => setShowCreditEditor(false)}
          parentId={parentId}
          parentName={parentName}
          currentBalance={creditData?.balance || 0}
        />
      )}
    </Card>
  );
}