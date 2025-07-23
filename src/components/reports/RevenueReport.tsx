import { useState, useEffect } from "react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { FileChartLine, DollarSign, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Revenue trends data will be fetched dynamically

// Dynamic membership revenue data will be fetched from Supabase

export function RevenueReport() {
  const [monthlyRevenue, setMonthlyRevenue] = useState<number>(0);
  const [changePercentage, setChangePercentage] = useState<string>('0%');
  const [merchandiseSales, setMerchandiseSales] = useState<number>(0);
  const [revenuePerStudent, setRevenuePerStudent] = useState<number>(0);
  const [revenuePerStudentChange, setRevenuePerStudentChange] = useState<string>('0%');
  const [revenueTrendsData, setRevenueTrendsData] = useState<any[]>([]);
  const [membershipRevenueData, setMembershipRevenueData] = useState<any[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const formatCurrency = (value: number) => `$${value.toLocaleString()}`;

  useEffect(() => {
    const fetchRevenueData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get current user to find their gym_id
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error('User not authenticated');

        // Get gym_id from users table
        const { data: userData, error: userDataError } = await supabase
          .from('users')
          .select('gym_id')
          .eq('id', user.id)
          .single();

        if (userDataError) throw userDataError;
        if (!userData?.gym_id) throw new Error('User gym not found');

        const gymId = userData.gym_id;
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastYear = currentMonth === 0 ? currentYear - 1 : currentYear;

        // Get current month date range
        const currentMonthStart = new Date(currentYear, currentMonth, 1);
        const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);

        // Get last month date range
        const lastMonthStart = new Date(lastYear, lastMonth, 1);
        const lastMonthEnd = new Date(lastYear, lastMonth + 1, 0, 23, 59, 59);

        // Fetch current month's sales data
        const { data: currentSales, error: currentSalesError } = await supabase
          .from('inventory_sales')
          .select('sale_amount')
          .eq('gym_id', gymId)
          .gte('sale_date', currentMonthStart.toISOString())
          .lte('sale_date', currentMonthEnd.toISOString());

        if (currentSalesError) throw currentSalesError;

        // Fetch current month's payments data
        const { data: currentPayments, error: currentPaymentsError } = await supabase
          .from('payments')
          .select('amount')
          .eq('gym_id', gymId)
          .gte('payment_date', currentMonthStart.toISOString())
          .lte('payment_date', currentMonthEnd.toISOString());

        if (currentPaymentsError) throw currentPaymentsError;

        // Calculate current month totals
        const currentSalesTotal = (currentSales || []).reduce((sum, sale) => sum + Number(sale.sale_amount || 0), 0);
        const currentPaymentsTotal = (currentPayments || []).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        const currentTotal = currentSalesTotal + currentPaymentsTotal;

        // Fetch last month's sales data
        const { data: lastSales, error: lastSalesError } = await supabase
          .from('inventory_sales')
          .select('sale_amount')
          .eq('gym_id', gymId)
          .gte('sale_date', lastMonthStart.toISOString())
          .lte('sale_date', lastMonthEnd.toISOString());

        if (lastSalesError) throw lastSalesError;

        // Fetch last month's payments data
        const { data: lastPayments, error: lastPaymentsError } = await supabase
          .from('payments')
          .select('amount')
          .eq('gym_id', gymId)
          .gte('payment_date', lastMonthStart.toISOString())
          .lte('payment_date', lastMonthEnd.toISOString());

        if (lastPaymentsError) throw lastPaymentsError;

        // Calculate last month totals
        const lastSalesTotal = (lastSales || []).reduce((sum, sale) => sum + Number(sale.sale_amount || 0), 0);
        const lastPaymentsTotal = (lastPayments || []).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        const lastTotal = lastSalesTotal + lastPaymentsTotal;

        // Fetch current student count
        const { data: currentStudents, error: currentStudentsError } = await supabase
          .from('students')
          .select('id', { count: 'exact' })
          .eq('gym_id', gymId);

        if (currentStudentsError) throw currentStudentsError;

        const currentStudentCount = currentStudents?.length || 0;

        // Calculate revenue per student
        const currentRevenuePerStudent = currentStudentCount > 0 ? currentTotal / currentStudentCount : 0;
        const lastRevenuePerStudent = currentStudentCount > 0 ? lastTotal / currentStudentCount : 0;

        // Calculate percentage change for monthly revenue
        let change = 0;
        if (lastTotal > 0) {
          change = ((currentTotal - lastTotal) / lastTotal) * 100;
        } else if (currentTotal > 0) {
          change = 100;
        }

        // Calculate percentage change for revenue per student
        let revenuePerStudentChangeValue = 0;
        if (lastRevenuePerStudent > 0) {
          revenuePerStudentChangeValue = ((currentRevenuePerStudent - lastRevenuePerStudent) / lastRevenuePerStudent) * 100;
        } else if (currentRevenuePerStudent > 0) {
          revenuePerStudentChangeValue = 100;
        }

        const changeText = change >= 0 ? `↑ ${change.toFixed(1)}%` : `↓ ${Math.abs(change).toFixed(1)}%`;
        const revenuePerStudentChangeText = revenuePerStudentChangeValue >= 0 
          ? `↑ ${revenuePerStudentChangeValue.toFixed(1)}%` 
          : `↓ ${Math.abs(revenuePerStudentChangeValue).toFixed(1)}%`;

        // Fetch revenue trends for the last 12 months
        const months = Array.from({ length: 12 }, (_, i) => {
          const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
          return {
            year: month.getFullYear(),
            month: month.getMonth(),
            monthName: month.toLocaleString('default', { month: 'short' }),
          };
        }).reverse();

        const trendsData = await Promise.all(months.map(async (m) => {
          const startDate = new Date(m.year, m.month, 1);
          const endDate = new Date(m.year, m.month + 1, 0, 23, 59, 59);

          // Fetch merchandise revenue for this month
          const { data: salesData } = await supabase
            .from('inventory_sales')
            .select('sale_amount')
            .eq('gym_id', gymId)
            .gte('sale_date', startDate.toISOString())
            .lte('sale_date', endDate.toISOString());

          // Fetch class payments (non-event payments)
          const { data: classPaymentsData } = await supabase
            .from('payments')
            .select('amount')
            .eq('gym_id', gymId)
            .not('class_id', 'is', null)
            .gte('payment_date', startDate.toISOString())
            .lte('payment_date', endDate.toISOString());

          // Fetch event payments
          const { data: eventPaymentsData } = await supabase
            .from('payments')
            .select('amount')
            .eq('gym_id', gymId)
            .not('event_id', 'is', null)
            .gte('payment_date', startDate.toISOString())
            .lte('payment_date', endDate.toISOString());

          // Fetch membership revenue
          const { data: membershipData } = await supabase
            .from('memberships')
            .select('amount')
            .eq('gym_id', gymId)
            .gte('start_date', startDate.toISOString())
            .lte('start_date', endDate.toISOString());

          const merchandise = (salesData || []).reduce((sum, s) => sum + Number(s.sale_amount || 0), 0);
          const events = (eventPaymentsData || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
          const classes = (classPaymentsData || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
          const memberships = (membershipData || []).reduce((sum, m) => sum + Number(m.amount || 0), 0);
          const total = merchandise + events + classes + memberships;

          return {
            month: `${m.monthName}`,
            total: Math.round(total * 100) / 100,
            merchandise: Math.round(merchandise * 100) / 100,
            events: Math.round(events * 100) / 100,
            memberships: Math.round(memberships * 100) / 100,
          };
        }));

        // Fetch membership revenue by type for the current month
        const { data: membershipTypeData, error: membershipTypeError } = await supabase
          .from('memberships')
          .select('amount, type')
          .eq('gym_id', gymId)
          .gte('start_date', currentMonthStart.toISOString())
          .lte('start_date', currentMonthEnd.toISOString());

        if (membershipTypeError) throw membershipTypeError;

        // Calculate membership revenue percentages
        const totalMembershipRevenue = (membershipTypeData || []).reduce((sum, m) => sum + Number(m.amount || 0), 0);
        
        const membershipPercentages = [
          { 
            name: 'Monthly', 
            value: totalMembershipRevenue > 0 
              ? Math.round((membershipTypeData?.filter(m => m.type === 'Monthly').reduce((sum, m) => sum + Number(m.amount || 0), 0) / totalMembershipRevenue) * 100) 
              : 0 
          },
          { 
            name: 'Quarterly', 
            value: totalMembershipRevenue > 0 
              ? Math.round((membershipTypeData?.filter(m => m.type === 'Quarterly').reduce((sum, m) => sum + Number(m.amount || 0), 0) / totalMembershipRevenue) * 100) 
              : 0 
          },
          { 
            name: 'Annual', 
            value: totalMembershipRevenue > 0 
              ? Math.round((membershipTypeData?.filter(m => m.type === 'Annual').reduce((sum, m) => sum + Number(m.amount || 0), 0) / totalMembershipRevenue) * 100) 
              : 0 
          },
        ];

        // Update state
        setMonthlyRevenue(currentTotal);
        setMerchandiseSales(currentSalesTotal);
        setChangePercentage(`${changeText} vs last month`);
        setRevenuePerStudent(currentRevenuePerStudent);
        setRevenuePerStudentChange(`${revenuePerStudentChangeText} vs last month`);
        setRevenueTrendsData(trendsData);
        setMembershipRevenueData(membershipPercentages);
        setLastUpdated(new Date().toLocaleString());

      } catch (err) {
        console.error('Error fetching revenue data:', err);
        setError('Failed to load revenue data');
        toast({
          title: "Error",
          description: "Failed to load revenue data. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchRevenueData();
  }, [toast]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="text-sm text-destructive">{error}</div>
            ) : (
              <>
                <div className="text-2xl font-bold">{formatCurrency(monthlyRevenue)}</div>
                <p className={`text-xs ${changePercentage.includes('↑') ? 'text-green-600' : 'text-red-600'}`}>
                  {changePercentage}
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Revenue Per Student</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="text-sm text-destructive">{error}</div>
            ) : (
              <>
                <div className="text-2xl font-bold">{formatCurrency(revenuePerStudent)}</div>
                <p className={`text-xs ${revenuePerStudentChange.includes('↑') ? 'text-green-600' : 'text-red-600'}`}>
                  {revenuePerStudentChange}
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Merchandise Sales</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="text-sm text-destructive">{error}</div>
            ) : (
              <>
                <div className="text-2xl font-bold">{formatCurrency(merchandiseSales)}</div>
                <p className="text-xs text-green-600">Current month total</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue Trends</CardTitle>
          <CardDescription>Monthly revenue breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-80">
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading revenue trends...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-80">
              <div className="text-sm text-destructive">{error}</div>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={revenueTrendsData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => `$${value >= 1000 ? (value/1000).toFixed(1) + 'k' : value}`} />
                  <Tooltip formatter={(value) => [`$${value}`, `Revenue`]} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="total" 
                    name="Total Revenue" 
                    stroke="#8884d8" 
                    activeDot={{ r: 8 }}
                    strokeWidth={2}
                  />
                  <Line type="monotone" dataKey="memberships" name="Memberships" stroke="#82ca9d" />
                  <Line type="monotone" dataKey="merchandise" name="Merchandise" stroke="#ffc658" />
                  <Line type="monotone" dataKey="events" name="Events" stroke="#ff8042" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Updated daily</span>
          <span className="flex items-center">
            <FileChartLine className="mr-1 h-4 w-4" />
            Last updated: {lastUpdated || 'Loading...'}
          </span>
        </CardFooter>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Membership Revenue</CardTitle>
            <CardDescription>Revenue by membership type</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading membership data...</span>
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-sm text-destructive">{error}</div>
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={membershipRevenueData}
                    layout="vertical"
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tickFormatter={(value) => `${value}%`} />
                    <YAxis type="category" dataKey="name" />
                    <Tooltip formatter={(value) => [`${value}%`, 'Percentage']} />
                    <Legend />
                    <Bar dataKey="value" name="Revenue %" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
