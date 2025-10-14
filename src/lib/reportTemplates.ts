import { ReportTemplate } from "@/types/CustomReport";
import { BarChart, DollarSign, Users, TrendingUp, FileText, Calendar } from "lucide-react";

export const reportTemplates: ReportTemplate[] = [
  {
    id: "enrollment-summary",
    name: "Enrollment Summary",
    description: "Overview of student enrollments by class and time period",
    category: "student",
    icon: "Users",
    config: {
      name: "Enrollment Summary",
      description: "Track student enrollments across all classes",
      report_type: "enrollment",
      data_sources: ["enrollments", "students", "classes"],
      columns: [
        { table: "classes", field: "name", alias: "Class Name" },
        { table: "enrollments", field: "id", aggregation: "count", alias: "Total Enrollments", format: "number" },
        { table: "enrollments", field: "active", aggregation: "count", alias: "Active Enrollments", format: "number" },
      ],
      filters: [
        { table: "enrollments", field: "active", operator: "equals", value: true }
      ],
      grouping: {
        table: "classes",
        field: "name",
        aggregations: [
          { table: "enrollments", field: "id", aggregation: "count", alias: "Count" }
        ]
      },
      sorting: [
        { field: "Count", direction: "desc" }
      ],
      chart_config: {
        type: "bar",
        xAxis: "Class Name",
        yAxis: ["Total Enrollments"],
        title: "Enrollments by Class"
      }
    }
  },
  {
    id: "revenue-by-month",
    name: "Monthly Revenue",
    description: "Track revenue trends over time by payment date",
    category: "financial",
    icon: "DollarSign",
    config: {
      name: "Monthly Revenue Report",
      description: "Analyze revenue patterns by month",
      report_type: "revenue",
      data_sources: ["payments"],
      columns: [
        { table: "payments", field: "payment_date", alias: "Month", format: "date" },
        { table: "payments", field: "amount", aggregation: "sum", alias: "Total Revenue", format: "currency" },
        { table: "payments", field: "id", aggregation: "count", alias: "Payment Count", format: "number" },
      ],
      filters: [
        { table: "payments", field: "paid", operator: "equals", value: true }
      ],
      grouping: {
        table: "payments",
        field: "payment_date",
        aggregations: [
          { table: "payments", field: "amount", aggregation: "sum", alias: "Revenue" },
          { table: "payments", field: "id", aggregation: "count", alias: "Count" }
        ]
      },
      sorting: [
        { field: "Month", direction: "asc" }
      ],
      chart_config: {
        type: "line",
        xAxis: "Month",
        yAxis: ["Total Revenue"],
        title: "Revenue Over Time"
      }
    }
  },
  {
    id: "attendance-rate",
    name: "Class Attendance Rate",
    description: "Calculate attendance percentages by class",
    category: "operational",
    icon: "Calendar",
    config: {
      name: "Attendance Rate Analysis",
      description: "Monitor class attendance patterns",
      report_type: "attendance",
      data_sources: ["attendance", "classes"],
      columns: [
        { table: "classes", field: "name", alias: "Class Name" },
        { table: "attendance", field: "id", aggregation: "count", alias: "Total Sessions", format: "number" },
        { table: "attendance", field: "present", aggregation: "count", alias: "Present Count", format: "number" },
      ],
      filters: [],
      grouping: {
        table: "classes",
        field: "name",
        aggregations: [
          { table: "attendance", field: "id", aggregation: "count", alias: "Total" },
          { table: "attendance", field: "present", aggregation: "count", alias: "Present" }
        ]
      },
      sorting: [
        { field: "Total Sessions", direction: "desc" }
      ],
      chart_config: {
        type: "bar",
        xAxis: "Class Name",
        yAxis: ["Present Count"],
        title: "Attendance by Class"
      }
    }
  },
  {
    id: "student-demographics",
    name: "Student Demographics",
    description: "Breakdown of students by age group and enrollment status",
    category: "student",
    icon: "Users",
    config: {
      name: "Student Demographics Report",
      description: "Analyze student population characteristics",
      report_type: "custom",
      data_sources: ["students"],
      columns: [
        { table: "students", field: "first_name", alias: "First Name" },
        { table: "students", field: "last_name", alias: "Last Name" },
        { table: "students", field: "date_of_birth", alias: "Date of Birth", format: "date" },
      ],
      filters: [],
      sorting: [
        { field: "last_name", direction: "asc" }
      ]
    }
  },
  {
    id: "payment-status",
    name: "Outstanding Payments",
    description: "List of unpaid invoices and amounts due",
    category: "financial",
    icon: "FileText",
    config: {
      name: "Outstanding Payments Report",
      description: "Track unpaid balances and due dates",
      report_type: "financial",
      data_sources: ["payments", "students"],
      columns: [
        { table: "students", field: "first_name", alias: "Student First Name" },
        { table: "students", field: "last_name", alias: "Student Last Name" },
        { table: "payments", field: "amount", alias: "Amount Due", format: "currency" },
        { table: "payments", field: "due_date", alias: "Due Date", format: "date" },
        { table: "payments", field: "description", alias: "Description" },
      ],
      filters: [
        { table: "payments", field: "paid", operator: "equals", value: false }
      ],
      sorting: [
        { field: "Due Date", direction: "asc" }
      ]
    }
  },
  {
    id: "inventory-value",
    name: "Inventory Valuation",
    description: "Total inventory value and stock levels",
    category: "operational",
    icon: "TrendingUp",
    config: {
      name: "Inventory Valuation Report",
      description: "Calculate total inventory value and quantities",
      report_type: "custom",
      data_sources: ["inventory_items"],
      columns: [
        { table: "inventory_items", field: "name", alias: "Item Name" },
        { table: "inventory_items", field: "quantity", alias: "Quantity", format: "number" },
        { table: "inventory_items", field: "cost_price", alias: "Cost Price", format: "currency" },
        { table: "inventory_items", field: "price", alias: "Sell Price", format: "currency" },
      ],
      filters: [
        { table: "inventory_items", field: "quantity", operator: "greater_than", value: 0 }
      ],
      sorting: [
        { field: "quantity", direction: "desc" }
      ],
      chart_config: {
        type: "pie",
        xAxis: "Item Name",
        yAxis: ["Quantity"],
        title: "Inventory Distribution"
      }
    }
  }
];

export const getTemplatesByCategory = (category: string) => {
  return reportTemplates.filter(template => template.category === category);
};

export const getTemplateById = (id: string) => {
  return reportTemplates.find(template => template.id === id);
};
