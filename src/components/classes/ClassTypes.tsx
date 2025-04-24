
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';

type ClassType = Database['public']['Tables']['class_types']['Row'];

export function ClassTypes() {
  const [newTypeName, setNewTypeName] = useState('');
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: classTypes, isLoading } = useQuery({
    queryKey: ['class-types', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('name', { ascending: true });

      if (error) throw error;
      return data as ClassType[];
    },
    enabled: !!profile?.gym_id,
  });

  const addClassTypeMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      const { data, error } = await supabase
        .from('class_types')
        .insert([{ name, gym_id: profile.gym_id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Class type added successfully',
      });
      setNewTypeName('');
      queryClient.invalidateQueries({ queryKey: ['class-types'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add class type',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName.trim()) return;
    addClassTypeMutation.mutate(newTypeName.trim());
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="flex gap-4">
        <Input
          value={newTypeName}
          onChange={(e) => setNewTypeName(e.target.value)}
          placeholder="Enter class type name"
          className="flex-1"
        />
        <Button 
          type="submit" 
          disabled={addClassTypeMutation.isPending || !newTypeName.trim()}
        >
          {addClassTypeMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Adding...
            </>
          ) : (
            'Add Type'
          )}
        </Button>
      </form>

      <ScrollArea className="h-[300px]">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : classTypes?.length === 0 ? (
          <p className="text-center text-muted-foreground">No class types found</p>
        ) : (
          <div className="space-y-2">
            {classTypes?.map((type) => (
              <div
                key={type.id}
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <span>{type.name}</span>
                <span className="text-sm text-muted-foreground">
                  {new Date(type.created_at || '').toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
