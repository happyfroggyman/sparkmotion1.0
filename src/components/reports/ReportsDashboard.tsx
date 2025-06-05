
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EnrollmentReport } from "@/components/reports/EnrollmentReport";
import { RevenueReport } from "@/components/reports/RevenueReport";
import { PerformanceReport } from "@/components/reports/PerformanceReport";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, TrendingUp } from "lucide-react";

export function ReportsDashboard() {
  const [activeTab, setActiveTab] = useState("enrollment");

  return (
    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur text-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-white">Business Analytics</CardTitle>
        <CardDescription className="text-slate-300">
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
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-slate-700/50">
            <TabsTrigger value="enrollment" className="flex items-center gap-2 data-[state=active]:bg-slate-600">
              <Users className="h-4 w-4" />
              <span>Enrollment</span>
            </TabsTrigger>
            <TabsTrigger value="revenue" className="flex items-center gap-2 data-[state=active]:bg-slate-600">
              <DollarSign className="h-4 w-4" />
              <span>Revenue</span>
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-2 data-[state=active]:bg-slate-600">
              <TrendingUp className="h-4 w-4" />
              <span>Performance</span>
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
        </Tabs>
      </CardContent>
    </Card>
  );
}
