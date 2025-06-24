
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { useTheme } from "@/contexts/ThemeContext";
import { Routes, Route, Navigate } from "react-router-dom";
import GymSettings from "@/components/admin/GymSettings";

const Settings = () => {
  const { theme } = useTheme();
  
  useEffect(() => {
    document.title = "Settings - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <Routes>
        <Route index element={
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
        } />
        <Route path="gym" element={<GymSettings />} />
        <Route path="*" element={<Navigate to="/settings" replace />} />
      </Routes>
    </DashboardLayout>
  );
};

export default Settings;
