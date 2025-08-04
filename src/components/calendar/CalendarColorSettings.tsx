import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Palette, Loader2 } from 'lucide-react';

interface CalendarSetting {
  id: string;
  type_id: string | null;
  color: string;
  gym_id: string;
}

interface ClassType {
  id: string;
  name: string;
  gym_id: string;
}

const CalendarColorSettings = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch calendar settings
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['calendar-settings', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('Gym ID not found');
      
      const { data, error } = await supabase
        .from('calendar_settings')
        .select('*')
        .eq('gym_id', gymId);
      
      if (error) throw error;
      return data as CalendarSetting[];
    },
    enabled: !!gymId,
  });

  // Fetch class types
  const { data: classTypes, isLoading: classTypesLoading } = useQuery({
    queryKey: ['class-types', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('Gym ID not found');
      
      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .eq('gym_id', gymId);
      
      if (error) throw error;
      return data as ClassType[];
    },
    enabled: !!gymId,
  });

  // Mutation to update or create calendar settings
  const updateColorMutation = useMutation({
    mutationFn: async ({ typeId, color }: { typeId: string | null; color: string }) => {
      if (!gymId) throw new Error('Gym ID not found');
      
      const existingSetting = Array.isArray(settings) ? settings.find(s => s.type_id === typeId) : null;
      
      if (existingSetting) {
        // Update existing setting
        const { error } = await supabase
          .from('calendar_settings')
          .update({ color, updated_at: new Date().toISOString() })
          .eq('id', existingSetting.id);
        
        if (error) throw error;
      } else {
        // Create new setting
        const { error } = await supabase
          .from('calendar_settings')
          .insert({ 
            type_id: typeId, 
            color, 
            gym_id: gymId 
          });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Color Updated",
        description: "Calendar color has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['calendar-settings', gymId] });
      // Also invalidate calendar classes to trigger re-render with new colors
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['calendar-classes'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to update color. Please try again.',
        variant: "destructive",
      });
    },
  });

  const handleColorChange = (typeId: string | null, color: string) => {
    updateColorMutation.mutate({ typeId, color });
  };

  const getColorForType = (typeId: string | null) => {
    if (!settings || !Array.isArray(settings)) {
      return '#3b82f6'; // Default blue color
    }
    const setting = settings.find(s => s.type_id === typeId);
    return setting?.color || '#3b82f6'; // Default blue color
  };

  if (settingsLoading || classTypesLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Loading color settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Palette className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-lg font-medium">Calendar Colors</h3>
      </div>
      
      {/* Class Types Colors */}
      <div className="space-y-4">
        <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
          Class Types
        </h4>
        {classTypes && classTypes.length > 0 ? (
          <div className="space-y-3">
            {classTypes.map((type) => (
              <div key={type.id} className="flex items-center justify-between p-3 border rounded-lg">
                <Label className="font-medium">{type.name}</Label>
                <div className="flex items-center space-x-2">
                  <div 
                    className="w-6 h-6 rounded border-2 border-border"
                    style={{ backgroundColor: getColorForType(type.id) }}
                  />
                  <Input
                    type="color"
                    value={getColorForType(type.id)}
                    onChange={(e) => handleColorChange(type.id, e.target.value)}
                    className="w-16 h-8 p-1 cursor-pointer"
                    disabled={updateColorMutation.isPending}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground p-4 border rounded-lg">
            No class types available. Create class types to customize their colors.
          </div>
        )}
      </div>

      {/* Events Color */}
      <div className="space-y-4">
        <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
          Events
        </h4>
        <div className="flex items-center justify-between p-3 border rounded-lg">
          <Label className="font-medium">All Events</Label>
          <div className="flex items-center space-x-2">
            <div 
              className="w-6 h-6 rounded border-2 border-border"
              style={{ backgroundColor: getColorForType(null) }}
            />
            <Input
              type="color"
              value={getColorForType(null)}
              onChange={(e) => handleColorChange(null, e.target.value)}
              className="w-16 h-8 p-1 cursor-pointer"
              disabled={updateColorMutation.isPending}
            />
          </div>
        </div>
      </div>

      {updateColorMutation.isPending && (
        <div className="flex items-center justify-center py-2">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          <span className="text-sm text-muted-foreground">Updating color...</span>
        </div>
      )}
    </div>
  );
};

export default CalendarColorSettings;