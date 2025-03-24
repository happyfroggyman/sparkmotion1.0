
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIChatbot } from "@/components/chat/AIChatbot";
import { Flame } from "lucide-react";

const Support = () => {
  useEffect(() => {
    document.title = "Support - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="flex items-center">
            <Flame className="h-8 w-8 mr-2 text-red-500" />
            Sparky Support
          </h1>
          <p className="text-muted-foreground">
            Get help with any questions about SparkMotion - Sparky is here to help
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
