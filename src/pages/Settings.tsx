
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { useTheme } from "@/contexts/ThemeContext";

const Settings = () => {
  const { theme } = useTheme();
  
  useEffect(() => {
    document.title = "Settings - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings and preferences
          </p>
        </div>
        
        <div className="bg-card rounded-lg border shadow">
          <SettingsTabs />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
