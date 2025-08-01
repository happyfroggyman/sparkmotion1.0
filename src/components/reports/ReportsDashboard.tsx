
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EnrollmentReport } from "@/components/reports/EnrollmentReport";
import { RevenueReport } from "@/components/reports/RevenueReport";
import { PerformanceReport } from "@/components/reports/PerformanceReport";
import { DropRatesReport } from "@/components/reports/DropRatesReport";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, TrendingUp, TrendingDown } from "lucide-react";

export function ReportsDashboard() {
  const [activeTab, setActiveTab] = useState("enrollment");

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Business Analytics</CardTitle>
        <CardDescription>
          Monitor key performance metrics and generate detailed reports
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs 
          defaultValue="enrollment" 
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="enrollment" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Enrollment</span>
            </TabsTrigger>
            <TabsTrigger value="revenue" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              <span>Revenue</span>
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span>Performance</span>
            </TabsTrigger>
            <TabsTrigger value="droprates" className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4" />
              <span>Drop Rates</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="enrollment" className="w-full">
            <EnrollmentReport />
          </TabsContent>
          
          <TabsContent value="revenue" className="w-full">
            <RevenueReport />
          </TabsContent>
          
          <TabsContent value="performance" className="w-full">
            <PerformanceReport />
          </TabsContent>
          
          <TabsContent value="droprates" className="w-full">
            <DropRatesReport />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
