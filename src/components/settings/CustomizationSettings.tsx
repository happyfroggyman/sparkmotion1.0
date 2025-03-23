
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClassTypesSettings } from "./customization/ClassTypesSettings";
import { PricingSettings } from "./customization/PricingSettings";
import { PolicySettings } from "./customization/PolicySettings";

export function CustomizationSettings() {
  const [activeTab, setActiveTab] = useState("class-types");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Load settings from Supabase
  const { data: settings, isLoading } = useQuery({
    queryKey: ["gym-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gym_settings")
        .select("*")
        .single();
      
      if (error) {
        // If no settings exist yet, return default values
        if (error.code === "PGRST116") {
          return {
            class_types: [],
            pricing_options: [],
            policies: []
          };
        }
        console.error("Error fetching settings:", error);
        throw error;
      }
      
      return data;
    },
  });

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (updatedSettings: any) => {
      const { data, error } = await supabase
        .from("gym_settings")
        .upsert(updatedSettings, { onConflict: "id" });
      
      if (error) {
        console.error("Error saving settings:", error);
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gym-settings"] });
      toast({
        title: "Settings saved",
        description: "Your customization settings have been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error saving settings",
        description: "An error occurred while saving your settings.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Customization Settings</h3>
        <p className="text-sm text-muted-foreground">
          Configure your gym's class types, pricing, and policies to fit your needs.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-3 mb-6">
          <TabsTrigger value="class-types">Class Types</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="policies">Policies</TabsTrigger>
        </TabsList>

        <TabsContent value="class-types" className="space-y-4">
          <ClassTypesSettings 
            classTypes={settings?.class_types || []} 
            isLoading={isLoading}
            onSave={(classTypes) => {
              saveSettingsMutation.mutate({
                ...settings,
                class_types: classTypes,
              });
            }}
          />
        </TabsContent>

        <TabsContent value="pricing" className="space-y-4">
          <PricingSettings 
            pricingOptions={settings?.pricing_options || []}
            isLoading={isLoading}
            onSave={(pricingOptions) => {
              saveSettingsMutation.mutate({
                ...settings,
                pricing_options: pricingOptions,
              });
            }}
          />
        </TabsContent>

        <TabsContent value="policies" className="space-y-4">
          <PolicySettings 
            policies={settings?.policies || []}
            isLoading={isLoading}
            onSave={(policies) => {
              saveSettingsMutation.mutate({
                ...settings,
                policies: policies,
              });
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
