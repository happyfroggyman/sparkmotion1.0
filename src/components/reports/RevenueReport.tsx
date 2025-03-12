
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileChartLine, DollarSign } from "lucide-react";

// Mock data for revenue reports
const REVENUE_DATA = [
  { month: 'Jan', memberships: 12500, merchandise: 2500, events: 1500, total: 16500 },
  { month: 'Feb', memberships: 13000, merchandise: 3000, events: 1000, total: 17000 },
  { month: 'Mar', memberships: 13500, merchandise: 3200, events: 2000, total: 18700 },
  { month: 'Apr', memberships: 14000, merchandise: 2800, events: 1800, total: 18600 },
  { month: 'May', memberships: 14500, merchandise: 3500, events: 2500, total: 20500 },
  { month: 'Jun', memberships: 15000, merchandise: 4000, events: 3000, total: 22000 },
];

const MEMBERSHIP_REVENUE = [
  { name: 'Monthly', value: 45 },
  { name: 'Quarterly', value: 25 },
  { name: 'Annual', value: 30 },
];

const TOP_SELLING_ITEMS = [
  { name: 'Premium Water Bottle', quantity: 68, revenue: 1360 },
  { name: 'Performance T-Shirt', quantity: 54, revenue: 1080 },
  { name: 'Gym Bag', quantity: 42, revenue: 1260 },
  { name: 'Yoga Mat', quantity: 38, revenue: 950 },
  { name: 'Protein Supplements', quantity: 35, revenue: 1225 },
];

export function RevenueReport() {
  const formatCurrency = (value: number) => `$${value.toLocaleString()}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$22,000</div>
            <p className="text-xs text-green-600">↑ 7.3% vs last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Revenue Per Student</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$64.33</div>
            <p className="text-xs text-green-600">↑ 2.1% vs last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Merchandise Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$4,000</div>
            <p className="text-xs text-green-600">↑ 14.3% vs last month</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue Trends</CardTitle>
          <CardDescription>Monthly revenue breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={REVENUE_DATA}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `$${value/1000}k`} />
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
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Updated daily</span>
          <span className="flex items-center">
            <FileChartLine className="mr-1 h-4 w-4" />
            Last updated: Today
          </span>
        </CardFooter>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Membership Revenue</CardTitle>
            <CardDescription>Revenue by membership type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={MEMBERSHIP_REVENUE}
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Top Selling Items</CardTitle>
              <CardDescription>Best performing merchandise</CardDescription>
            </div>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TOP_SELLING_ITEMS.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{formatCurrency(item.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
