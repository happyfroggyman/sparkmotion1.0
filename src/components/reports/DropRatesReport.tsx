import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingDown, AlertCircle } from 'lucide-react';
import { getDropRates, DropRateData } from '@/utils/dropUtils';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function DropRatesReport() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activePeriod, setActivePeriod] = useState<'week' | 'month' | 'year'>('month');
  
  const gymId = profile?.gym_id;

  const { data: dropRatesData, isLoading, error } = useQuery({
    queryKey: ['dropRates', gymId, activePeriod],
    queryFn: () => getDropRates(gymId!, activePeriod),
    enabled: !!gymId,
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle error state with toast
  if (error && !isLoading) {
    toast({
      title: 'Error Loading Drop Rates',
      description: error?.message || 'Failed to load drop rates data. Please try again.',
      variant: 'destructive',
    });
  }

  const formatPeriodLabel = (period: string) => {
    switch (activePeriod) {
      case 'week':
        return period.replace('-W', ' Week ');
      case 'month':
        const [year, month] = period.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
      case 'year':
        return period;
      default:
        return period;
    }
  };

  const chartData = dropRatesData?.map((item: DropRateData) => ({
    period: formatPeriodLabel(item.period),
    count: item.count,
    fullPeriod: item.period
  })) || [];

  const totalDrops = dropRatesData?.reduce((sum, item) => sum + item.count, 0) || 0;

  if (!gymId) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Authentication Error</AlertTitle>
        <AlertDescription>
          Unable to load gym information. Please log in again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingDown className="h-5 w-5 text-destructive" />
          <div>
            <CardTitle>Student Drop Rates</CardTitle>
            <CardDescription>
              Track student dropouts by {activePeriod} • Total drops: {totalDrops}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Tabs value={activePeriod} onValueChange={(value) => setActivePeriod(value as 'week' | 'month' | 'year')}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="week">Weekly</TabsTrigger>
              <TabsTrigger value="month">Monthly</TabsTrigger>
              <TabsTrigger value="year">Yearly</TabsTrigger>
            </TabsList>
          </Tabs>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-sm text-muted-foreground">Loading drop rates...</p>
              </div>
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                {error instanceof Error ? error.message : 'Failed to load drop rates. Please try again or contact support.'}
              </AlertDescription>
            </Alert>
          ) : chartData.length > 0 ? (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="period" 
                    className="text-sm"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    className="text-sm"
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                    labelFormatter={(label) => `Period: ${label}`}
                    formatter={(value, name) => [value, 'Drops']}
                  />
                  <Legend />
                  <Bar 
                    dataKey="count" 
                    fill="hsl(var(--destructive))" 
                    name="Student Drops"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
              
              {/* Summary stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-2xl font-bold text-destructive">{totalDrops}</div>
                  <div className="text-sm text-muted-foreground">Total Drops</div>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-2xl font-bold">{Math.round((totalDrops / Math.max(chartData.length, 1)) * 100) / 100}</div>
                  <div className="text-sm text-muted-foreground">Avg per {activePeriod}</div>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <div className="text-2xl font-bold">{chartData.length}</div>
                  <div className="text-sm text-muted-foreground">Periods with drops</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-2">
              <TrendingDown className="h-12 w-12 text-muted-foreground mx-auto" />
              <h3 className="text-lg font-medium">No Drop Data Available</h3>
              <p className="text-sm text-muted-foreground">
                No student drops have been recorded for the selected time period yet.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}