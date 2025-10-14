import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar,
  BarChart3,
  UserCheck,
  Package,
  Clock
} from "lucide-react";
import { CustomReportConfig, ReportTemplate } from "@/types/CustomReport";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ReportTemplatesGalleryProps {
  onUseTemplate: (report: CustomReportConfig) => void;
}

// Pre-built report templates
const TEMPLATES: ReportTemplate[] = [
  {
    id: "revenue-by-class-type",
    name: "Revenue by Class Type",
    description: "Breakdown of revenue by different class types to identify top performers",
    category: "financial",
    icon: "DollarSign",
    config: {
      name: "Revenue by Class Type",
      report_type: "revenue",
      data_sources: ["classes", "enrollments", "payments"],
      columns: [
        { table: "classes", field: "name", alias: "Class Type" },
        { table: "payments", field: "amount", aggregation: "sum", format: "currency", alias: "Total Revenue" },
        { table: "enrollments", field: "id", aggregation: "count", alias: "Enrollments" }
      ],
      filters: [
        { table: "payments", field: "paid", operator: "equals", value: true }
      ],
      grouping: {
        table: "classes",
        field: "name",
        aggregations: []
      },
      chart_config: {
        type: "bar",
        xAxis: "Class Type",
        yAxis: "Total Revenue"
      }
    }
  },
  {
    id: "student-retention-cohorts",
    name: "Student Retention Cohorts",
    description: "Track retention rates by enrollment month to identify trends",
    category: "student",
    icon: "Users",
    config: {
      name: "Student Retention Cohorts",
      report_type: "enrollment",
      data_sources: ["enrollments", "students"],
      columns: [
        { table: "enrollments", field: "start_date", format: "date", alias: "Cohort Month" },
        { table: "students", field: "id", aggregation: "count", alias: "Total Students" },
        { table: "enrollments", field: "active", aggregation: "count", alias: "Still Active" }
      ],
      filters: [],
      grouping: {
        table: "enrollments",
        field: "start_date",
        aggregations: []
      },
      chart_config: {
        type: "line",
        xAxis: "Cohort Month",
        yAxis: ["Total Students", "Still Active"]
      }
    }
  },
  {
    id: "attendance-patterns",
    name: "Class Attendance Patterns",
    description: "Analyze attendance trends by day and time to optimize scheduling",
    category: "operational",
    icon: "Calendar",
    config: {
      name: "Class Attendance Patterns",
      report_type: "attendance",
      data_sources: ["attendance", "classes"],
      columns: [
        { table: "classes", field: "day_of_week", alias: "Day" },
        { table: "classes", field: "start_time", alias: "Time" },
        { table: "attendance", field: "present", aggregation: "count", alias: "Attendance Count" }
      ],
      filters: [
        { table: "attendance", field: "present", operator: "equals", value: true }
      ],
      grouping: {
        table: "classes",
        field: "day_of_week",
        aggregations: []
      },
      chart_config: {
        type: "bar",
        xAxis: "Day",
        yAxis: "Attendance Count"
      }
    }
  },
  {
    id: "outstanding-balances",
    name: "Outstanding Balances Report",
    description: "Track parents with unpaid balances for follow-up",
    category: "financial",
    icon: "DollarSign",
    config: {
      name: "Outstanding Balances",
      report_type: "financial",
      data_sources: ["payments", "students", "users"],
      columns: [
        { table: "users", field: "first_name", alias: "Parent First Name" },
        { table: "users", field: "last_name", alias: "Parent Last Name" },
        { table: "payments", field: "amount", aggregation: "sum", format: "currency", alias: "Amount Owed" },
        { table: "payments", field: "due_date", format: "date", alias: "Oldest Due Date" }
      ],
      filters: [
        { table: "payments", field: "paid", operator: "equals", value: false }
      ],
      grouping: {
        table: "users",
        field: "id",
        aggregations: []
      },
      sorting: [
        { field: "Amount Owed", direction: "desc" }
      ]
    }
  },
  {
    id: "instructor-utilization",
    name: "Instructor Utilization",
    description: "Track classes taught, capacity utilization, and ratings by instructor",
    category: "staff",
    icon: "UserCheck",
    config: {
      name: "Instructor Utilization",
      report_type: "performance",
      data_sources: ["classes", "users", "enrollments", "ratings"],
      columns: [
        { table: "users", field: "first_name", alias: "Instructor First Name" },
        { table: "users", field: "last_name", alias: "Instructor Last Name" },
        { table: "classes", field: "id", aggregation: "count", alias: "Classes Taught" },
        { table: "enrollments", field: "id", aggregation: "count", alias: "Total Students" },
        { table: "ratings", field: "rating", aggregation: "avg", format: "number", alias: "Avg Rating" }
      ],
      filters: [
        { table: "users", field: "role", operator: "equals", value: "staff" }
      ],
      grouping: {
        table: "users",
        field: "id",
        aggregations: []
      },
      chart_config: {
        type: "bar",
        xAxis: "Instructor",
        yAxis: "Classes Taught"
      }
    }
  },
  {
    id: "inventory-turnover",
    name: "Inventory Turnover Report",
    description: "Analyze merchandise sales velocity to optimize stock levels",
    category: "operational",
    icon: "Package",
    config: {
      name: "Inventory Turnover",
      report_type: "financial",
      data_sources: ["inventory_items", "inventory_sales"],
      columns: [
        { table: "inventory_items", field: "name", alias: "Item Name" },
        { table: "inventory_items", field: "quantity", alias: "Current Stock" },
        { table: "inventory_sales", field: "sale_amount", aggregation: "sum", format: "currency", alias: "Total Sales" },
        { table: "inventory_sales", field: "id", aggregation: "count", alias: "Units Sold" }
      ],
      filters: [],
      grouping: {
        table: "inventory_items",
        field: "id",
        aggregations: []
      },
      sorting: [
        { field: "Total Sales", direction: "desc" }
      ]
    }
  },
  {
    id: "class-capacity-optimization",
    name: "Class Capacity Optimization",
    description: "Identify underutilized and overbooked classes",
    category: "operational",
    icon: "BarChart3",
    config: {
      name: "Class Capacity Optimization",
      report_type: "attendance",
      data_sources: ["classes", "enrollments"],
      columns: [
        { table: "classes", field: "name", alias: "Class Name" },
        { table: "classes", field: "max_students", alias: "Capacity" },
        { table: "enrollments", field: "id", aggregation: "count", alias: "Current Enrollment" },
        { table: "classes", field: "day_of_week", alias: "Day" },
        { table: "classes", field: "start_time", alias: "Time" }
      ],
      filters: [
        { table: "enrollments", field: "active", operator: "equals", value: true }
      ],
      grouping: {
        table: "classes",
        field: "id",
        aggregations: []
      }
    }
  },
  {
    id: "staff-hours-payroll",
    name: "Staff Hours & Payroll",
    description: "Track staff time clock entries and calculate payroll costs",
    category: "staff",
    icon: "Clock",
    config: {
      name: "Staff Hours & Payroll",
      report_type: "financial",
      data_sources: ["time_clock_entries", "users"],
      columns: [
        { table: "users", field: "first_name", alias: "Staff First Name" },
        { table: "users", field: "last_name", alias: "Staff Last Name" },
        { table: "time_clock_entries", field: "clock_in", aggregation: "count", alias: "Shifts" },
        { table: "users", field: "hourly_rate", format: "currency", alias: "Hourly Rate" }
      ],
      filters: [
        { table: "users", field: "role", operator: "in", value: ["staff", "admin"] }
      ],
      grouping: {
        table: "users",
        field: "id",
        aggregations: []
      }
    }
  }
];

const iconMap: Record<string, any> = {
  DollarSign,
  Users,
  Calendar,
  BarChart3,
  UserCheck,
  Package,
  Clock,
  TrendingUp
};

export function ReportTemplatesGallery({ onUseTemplate }: ReportTemplatesGalleryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredTemplates = TEMPLATES.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      financial: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
      student: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
      staff: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
      operational: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList>
          <TabsTrigger value="all">All Templates</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="student">Student</TabsTrigger>
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="operational">Operational</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedCategory} className="mt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((template) => {
              const Icon = iconMap[template.icon] || BarChart3;
              
              return (
                <Card key={template.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <Badge 
                          variant="secondary" 
                          className={`mt-2 ${getCategoryColor(template.category)}`}
                        >
                          {template.category}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="line-clamp-2">
                      {template.description}
                    </CardDescription>
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="w-full"
                      onClick={() => onUseTemplate(template.config as CustomReportConfig)}
                    >
                      Use Template
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredTemplates.length === 0 && (
            <Card>
              <CardContent className="py-12">
                <p className="text-center text-muted-foreground">
                  No templates found matching your criteria
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
