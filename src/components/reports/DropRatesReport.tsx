import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingDown, AlertCircle, TrendingUp } from 'lucide-react';
import { getDropRates, getComparisonData, DropRateData, ComparisonData } from '@/utils/dropUtils';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { StudentDropListDialog } from './StudentDropListDialog';
import { StudentEnrollmentListDialog } from './StudentEnrollmentListDialog';

export function DropRatesReport() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activePeriod, setActivePeriod] = useState<'week' | 'month' | 'year'>('month');
  const [dropDialogOpen, setDropDialogOpen] = useState(false);
  const [enrollmentDialogOpen, setEnrollmentDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  
  const gymId = profile?.gym_id;

  const { data: dropRatesData, isLoading, error } = useQuery({
    queryKey: ['dropRates', gymId, activePeriod],
    queryFn: () => getDropRates(gymId!, activePeriod),
    enabled: !!gymId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const { data: comparisonData, isLoading: comparisonLoading, error: comparisonError } = useQuery({
    queryKey: ['comparisonData', gymId, activePeriod],
    queryFn: () => getComparisonData(gymId!, activePeriod),
    enabled: !!gymId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  if (error && !isLoading) {
    toast({
      title: 'Error Loading Drop Rates',
      description: error?.message || 'Failed to load drop rates data. Please try again.',
      variant: 'destructive',
    });
  }

  if (comparisonError && !comparisonLoading) {
    toast({
      title: 'Error Loading Comparison Data',
      description: comparisonError?.message || 'Failed to load comparison data. Please try again.',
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

  const handleBarClick = (data: any) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const clickedData = data.activePayload[0].payload;
      if (clickedData.fullPeriod && gymId) {
        setSelectedPeriod(clickedData.fullPeriod);
        setDropDialogOpen(true);
      }
    }
  };

  const handleEnrollmentClick = (data: any) => {
    if (data && data.activePayload) {
      const enrollmentPoint = data.activePayload.find((p: any) => p.dataKey === 'enrollments');
      if (enrollmentPoint && enrollmentPoint.payload.fullPeriod && gymId) {
        setSelectedPeriod(enrollmentPoint.payload.fullPeriod);
        setEnrollmentDialogOpen(true);
      }
    }
  };

  const handleDropFromComparisonClick = (data: any) => {
    if (data && data.activePayload) {
      const dropPoint = data.activePayload.find((p: any) => p.dataKey === 'drops');
      if (dropPoint && dropPoint.payload.fullPeriod && gymId) {
        setSelectedPeriod(dropPoint.payload.fullPeriod);
        setDropDialogOpen(true);
      }
    }
  };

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

  const formattedComparisonData = comparisonData?.map((item: ComparisonData) => ({
    period: formatPeriodLabel(item.period),
    enrollments: item.enrollments,
    drops: item.drops,
    fullPeriod: item.period
  })) || [];

  return (
    <div className="space-y-6">
      <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingDown className="h-5 w-5 text-destructive" />
          <div>
            <CardTitle>Student Drop Rates</CardTitle>
            <CardDescription>
              Track student dropouts by {activePeriod} • Total drops: {totalDrops} • Click bars to view students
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
                <BarChart data={chartData} onClick={handleBarClick}>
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
                    formatter={(value, name) => [value, 'Drops (click to view students)']}
                  />
                  <Legend />
                  <Bar 
                    dataKey="count" 
                    fill="hsl(var(--destructive))" 
                    name="Student Drops"
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    className="hover:opacity-80 transition-opacity"
                  />
                </BarChart>
              </ResponsiveContainer>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="text-center p-3 bg-muted/30 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors" 
                     onClick={() => chartData.length > 0 && chartData[chartData.length - 1].fullPeriod && handleBarClick({ activePayload: [{ payload: chartData[chartData.length - 1] }] })}>
                  <div className="text-2xl font-bold text-destructive">{totalDrops}</div>
                  <div className="text-sm text-muted-foreground">Total Drops (click)</div>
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

    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Enrollment vs Drop Rates Comparison</CardTitle>
            <CardDescription>
              Compare new enrollments with student drops by {activePeriod} • Click lines to view students
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {comparisonLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-sm text-muted-foreground">Loading comparison data...</p>
            </div>
          </div>
        ) : comparisonError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {comparisonError instanceof Error ? comparisonError.message : 'Failed to load comparison data. Please try again or contact support.'}
            </AlertDescription>
          </Alert>
        ) : formattedComparisonData.length > 0 ? (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={formattedComparisonData} onClick={handleEnrollmentClick}>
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
                  labelFormatter={(label) => `Period: ${label} (click to view)`}
                />
                <Legend />
                <Line 
                  type="monotone"
                  dataKey="enrollments" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  name="New Enrollments"
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: 'hsl(var(--primary))', strokeWidth: 2, cursor: 'pointer' }}
                />
                <Line 
                  type="monotone"
                  dataKey="drops" 
                  stroke="hsl(var(--destructive))" 
                  strokeWidth={3}
                  name="Student Drops"
                  dot={{ fill: 'hsl(var(--destructive))', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: 'hsl(var(--destructive))', strokeWidth: 2, cursor: 'pointer' }}
                />
              </LineChart>
            </ResponsiveContainer>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
              <div className="text-center p-3 bg-muted/30 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                   onClick={() => formattedComparisonData.length > 0 && handleEnrollmentClick({ activePayload: [{ dataKey: 'enrollments', payload: formattedComparisonData[formattedComparisonData.length - 1] }] })}>
                <div className="text-2xl font-bold text-primary">
                  {formattedComparisonData.reduce((sum, item) => sum + item.enrollments, 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Enrollments (click)</div>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                   onClick={() => formattedComparisonData.length > 0 && handleDropFromComparisonClick({ activePayload: [{ dataKey: 'drops', payload: formattedComparisonData[formattedComparisonData.length - 1] }] })}>
                <div className="text-2xl font-bold text-destructive">
                  {formattedComparisonData.reduce((sum, item) => sum + item.drops, 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Drops (click)</div>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <div className="text-2xl font-bold">
                  {Math.round(
                    (formattedComparisonData.reduce((sum, item) => sum + item.enrollments, 0) - 
                     formattedComparisonData.reduce((sum, item) => sum + item.drops, 0))
                  )}
                </div>
                <div className="text-sm text-muted-foreground">Net Growth</div>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <div className="text-2xl font-bold">
                  {formattedComparisonData.length > 0 ? 
                    Math.round(
                      (formattedComparisonData.reduce((sum, item) => sum + item.enrollments, 0) / 
                       Math.max(formattedComparisonData.length, 1)) * 100
                    ) / 100 : 0
                  }
                </div>
                <div className="text-sm text-muted-foreground">Avg Enrollments</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 space-y-2">
            <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto" />
            <h3 className="text-lg font-medium">No Comparison Data Available</h3>
            <p className="text-sm text-muted-foreground">
              No enrollment or drop data available for the selected time period yet.
            </p>
          </div>
        )}
      </CardContent>
    </Card>

    {gymId && (
      <>
        <StudentDropListDialog
          open={dropDialogOpen}
          onOpenChange={setDropDialogOpen}
          gymId={gymId}
          period={selectedPeriod}
          periodType={activePeriod}
        />
        <StudentEnrollmentListDialog
          open={enrollmentDialogOpen}
          onOpenChange={setEnrollmentDialogOpen}
          gymId={gymId}
          period={selectedPeriod}
          periodType={activePeriod}
        />
      </>
    )}
    </div>
  );
}
