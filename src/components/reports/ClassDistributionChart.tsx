
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from "recharts";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { ChartPie } from "lucide-react";

interface ClassDistributionDataItem {
  name: string;
  value: number;
  color: string;
}

interface ClassDistributionChartProps {
  data?: ClassDistributionDataItem[];
  loading?: boolean;
}

const DEFAULT_CLASS_DISTRIBUTION = [
  { name: 'Yoga', value: 35, color: '#9b87f5' },
  { name: 'Cardio', value: 25, color: '#82ca9d' },
  { name: 'Strength', value: 20, color: '#ffc658' },
  { name: 'Dance', value: 15, color: '#ff8042' },
  { name: 'Martial Arts', value: 5, color: '#0EA5E9' }
];

export function ClassDistributionChart({ data = DEFAULT_CLASS_DISTRIBUTION, loading = false }: ClassDistributionChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  
  const chartConfig = data.reduce((acc, item) => {
    acc[item.name] = { 
      label: item.name,
      theme: {
        light: item.color,
        dark: item.color
      }
    };
    return acc;
  }, {} as Record<string, { label: string; theme: { light: string; dark: string } }>);

  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  const onPieLeave = () => {
    setActiveIndex(null);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Class Distribution</CardTitle>
          <CardDescription>Enrollment by class type</CardDescription>
        </CardHeader>
        <CardContent className="h-64 flex items-center justify-center">
          <p className="text-muted-foreground">Loading chart data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Class Distribution</CardTitle>
          <CardDescription>Enrollment by class type</CardDescription>
        </div>
        <ChartPie className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ChartContainer config={chartConfig}>
            <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                innerRadius={0}
                fill="#8884d8"
                dataKey="value"
                onMouseEnter={onPieEnter}
                onMouseLeave={onPieLeave}
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.color} 
                    stroke={activeIndex === index ? "#fff" : "transparent"}
                    strokeWidth={activeIndex === index ? 2 : 0}
                  />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltipContent />} />
              <Legend 
                layout="horizontal" 
                verticalAlign="bottom" 
                align="center"
                formatter={(value) => <span className="text-xs">{value}</span>}
              />
            </PieChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
}
