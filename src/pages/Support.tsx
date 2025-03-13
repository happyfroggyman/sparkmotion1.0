
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIChatbot } from "@/components/chat/AIChatbot";

const Support = () => {
  useEffect(() => {
    document.title = "Support - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1>AI Support Assistant</h1>
          <p className="text-muted-foreground">
            Get help with any questions about SparkMotion - our AI assistant is here to help
          </p>
        </div>
        
        <div className="bg-card rounded-lg border shadow p-4 md:p-6">
          <AIChatbot />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Support;
