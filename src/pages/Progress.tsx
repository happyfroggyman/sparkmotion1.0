
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SkillTracker } from "@/components/progress/SkillTracker";
import { ProgressReports } from "@/components/progress/ProgressReports";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, FileChartLine } from "lucide-react";

const Progress = () => {
  const [activeTab, setActiveTab] = useState("skills");

  useEffect(() => {
    document.title = "Progress - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1>Progress Tracking</h1>
          <p className="text-muted-foreground">
            Monitor student skills and track their progress over time
          </p>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Student Progress Overview</CardTitle>
            <CardDescription>
              Track skills development and view detailed progress reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs 
              defaultValue="skills" 
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="skills" className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" />
                  <span>Skill Tracking</span>
                </TabsTrigger>
                <TabsTrigger value="reports" className="flex items-center gap-2">
                  <FileChartLine className="h-4 w-4" />
                  <span>Progress Reports</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="skills" className="w-full">
                <SkillTracker />
              </TabsContent>
              
              <TabsContent value="reports" className="w-full">
                <ProgressReports />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Progress;
