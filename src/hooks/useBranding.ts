import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface PortalBranding {
  id: string;
  gym_id: string;
  primary_color: string;
  secondary_color: string;
  mobile_color: string;
  logo_url: string | null;
  background_image_url: string | null;
  background_transparency: boolean;
  splash_image_url: string | null;
  splash_title: string | null;
  created_at: string;
  updated_at: string;
}

export function useBranding(gymId?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: branding, isLoading, error } = useQuery({
    queryKey: ["portal-branding", gymId],
    queryFn: async () => {
      if (!gymId) return null;
      
      const { data, error } = await supabase
        .from("portal_branding")
        .select("*")
        .eq("gym_id", gymId)
        .single();

      if (error) throw error;
      return data as PortalBranding;
    },
    enabled: !!gymId,
  });

  const updateBranding = useMutation({
    mutationFn: async (updates: Partial<PortalBranding>) => {
      if (!gymId) throw new Error("Gym ID is required");

      const { data, error } = await supabase
        .from("portal_branding")
        .update(updates)
        .eq("gym_id", gymId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal-branding", gymId] });
      toast({
        title: "Branding updated",
        description: "Your portal branding has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating branding",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    branding,
    isLoading,
    error,
    updateBranding: updateBranding.mutate,
    isUpdating: updateBranding.isPending,
  };
}
