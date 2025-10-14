import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Legend, Cell, ResponsiveContainer } from "recharts";
import { ChartConfig } from "@/types/CustomReport";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";

interface ReportChartProps {
  data: any[];
  config: ChartConfig;
}

const DEFAULT_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function ReportChart({ data, config }: ReportChartProps) {
  const { settings } = useReportBuilderSettings();
  
  // Use colors from config, then settings, then defaults
  const COLORS = config.colors || settings?.chart_color_scheme || DEFAULT_COLORS;

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{config.title || "Chart"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] flex items-center justify-center text-muted-foreground">
            No data available for visualization
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartConfig = {
    [config.xAxis]: {
      label: config.xAxis,
      color: "hsl(var(--chart-1))",
    },
    ...(Array.isArray(config.yAxis)
      ? Object.fromEntries(
          config.yAxis.map((axis, idx) => [
            axis,
            { label: axis, color: COLORS[idx % COLORS.length] },
          ])
        )
      : {
          [config.yAxis]: {
            label: config.yAxis,
            color: "hsl(var(--chart-1))",
          },
        }),
  };

  const renderChart = () => {
    const yAxisFields = Array.isArray(config.yAxis) ? config.yAxis : [config.yAxis];

    switch (config.type) {
      case "bar":
        return (
          <ChartContainer config={chartConfig}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={config.xAxis} />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              {yAxisFields.map((field, idx) => (
                <Bar
                  key={field}
                  dataKey={field}
                  fill={COLORS[idx % COLORS.length]}
                />
              ))}
            </BarChart>
          </ChartContainer>
        );

      case "line":
        return (
          <ChartContainer config={chartConfig}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={config.xAxis} />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              {yAxisFields.map((field, idx) => (
                <Line
                  key={field}
                  type="monotone"
                  dataKey={field}
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          </ChartContainer>
        );

      case "area":
        return (
          <ChartContainer config={chartConfig}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={config.xAxis} />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              {yAxisFields.map((field, idx) => (
                <Area
                  key={field}
                  type="monotone"
                  dataKey={field}
                  fill={COLORS[idx % COLORS.length]}
                  stroke={COLORS[idx % COLORS.length]}
                />
              ))}
            </AreaChart>
          </ChartContainer>
        );

      case "pie":
        return (
          <ChartContainer config={chartConfig}>
            <PieChart>
              <Pie
                data={data}
                dataKey={yAxisFields[0]}
                nameKey={config.xAxis}
                cx="50%"
                cy="50%"
                outerRadius={120}
                label
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
            </PieChart>
          </ChartContainer>
        );

      case "scatter":
        return (
          <ChartContainer config={chartConfig}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={config.xAxis} />
              <YAxis dataKey={yAxisFields[0]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Scatter
                data={data}
                fill={COLORS[0]}
              />
            </ScatterChart>
          </ChartContainer>
        );

      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{config.title || "Chart"}</CardTitle>
        <CardDescription>
          {config.type.charAt(0).toUpperCase() + config.type.slice(1)} chart
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          {renderChart()}
        </div>
      </CardContent>
    </Card>
  );
}
