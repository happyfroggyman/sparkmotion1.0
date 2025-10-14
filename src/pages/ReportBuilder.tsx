import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, FileText, LayoutTemplate, Calendar, Settings, ArrowLeft } from "lucide-react";
import { CustomReportConfig } from "@/types/CustomReport";
import { CustomReportsGallery } from "@/components/reports/builder/CustomReportsGallery";
import { ReportTemplatesGallery } from "@/components/reports/builder/ReportTemplatesGallery";
import { ReportBuilderWizard } from "@/components/reports/builder/ReportBuilderWizard";

export default function ReportBuilder() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>("gallery");
  const [showWizard, setShowWizard] = useState(false);
  const [editingReport, setEditingReport] = useState<CustomReportConfig | null>(null);

  const handleCreateNew = () => {
    setEditingReport(null);
    setShowWizard(true);
  };

  const handleEditReport = (report: CustomReportConfig) => {
    setEditingReport(report);
    setShowWizard(true);
  };

  const handleCloseWizard = () => {
    setShowWizard(false);
    setEditingReport(null);
  };

  if (showWizard) {
    return (
      <DashboardLayout>
        <div className="container py-6">
          <ReportBuilderWizard
            initialConfig={editingReport}
            onClose={handleCloseWizard}
          />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/reports')}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Report Builder</h1>
              <p className="text-muted-foreground mt-2">
                Create custom reports, use templates, and schedule automated reports
              </p>
            </div>
          </div>
          <Button onClick={handleCreateNew} size="lg">
            <Plus className="h-4 w-4 mr-2" />
            Create New Report
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="gallery" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">My Reports</span>
            </TabsTrigger>
            <TabsTrigger value="templates" className="flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4" />
              <span className="hidden sm:inline">Templates</span>
            </TabsTrigger>
            <TabsTrigger value="scheduled" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Scheduled</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="gallery" className="mt-6">
            <CustomReportsGallery onEditReport={handleEditReport} />
          </TabsContent>

          <TabsContent value="templates" className="mt-6">
            <ReportTemplatesGallery onUseTemplate={handleEditReport} />
          </TabsContent>

          <TabsContent value="scheduled" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Scheduled Reports</CardTitle>
                <CardDescription>
                  Manage automated report generation and email delivery
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8">
                  Scheduled reports coming soon...
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Report Settings</CardTitle>
                <CardDescription>
                  Configure report builder preferences and defaults
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8">
                  Settings coming soon...
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
