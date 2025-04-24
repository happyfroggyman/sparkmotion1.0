import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ClassType {
  id: string;
  name: string;
  created_at: string;
}

export function ClassTypesTab() {
  const { profile } = useAuth();
  const [classTypes, setClassTypes] = useState<ClassType[]>([]);
  const [newClassTypeName, setNewClassTypeName] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [classTypeToDelete, setClassTypeToDelete] = useState<ClassType | null>(null);

  useEffect(() => {
    if (profile?.gym_id) {
      fetchClassTypes();
    }
  }, [profile?.gym_id]);

  const fetchClassTypes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('class_types')
      .select('id, name, created_at')
      .eq('gym_id', profile.gym_id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching class types:", error);
      toast({
        title: "Error",
        description: "Failed to load class types.",
        variant: "destructive"
      });
    } else {
      setClassTypes(data || []);
    }
    setLoading(false);
  };

  const handleCreateClassType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassTypeName.trim()) {
      toast({
        title: "Error",
        description: "Class type name cannot be empty.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.functions.invoke('create-class-type', {
      body: JSON.stringify({ name: newClassTypeName.trim() }),
    });

    if (error || data.error) {
      console.error("Error creating class type:", error || data.error);
      toast({
        title: "Error",
        description: "Failed to create class type.",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Success",
        description: "Class type created successfully."
      });
      setNewClassTypeName('');
      fetchClassTypes();
    }
    setLoading(false);
  };

  const handleDeleteClick = (classType: ClassType) => {
    setClassTypeToDelete(classType);
  };

  const handleConfirmDelete = async () => {
    if (!classTypeToDelete) return;
    
    setDeleteLoading(classTypeToDelete.id);

    const { error: deleteError } = await supabase
      .from('class_types')
      .delete()
      .eq('id', classTypeToDelete.id);

    if (deleteError) {
      console.error("Error deleting class type:", deleteError);
      toast({
        title: "Error",
        description: `Failed to delete class type: ${deleteError.message}`,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Success",
        description: "Class type and all associated classes deleted successfully."
      });
      fetchClassTypes();
    }

    setDeleteLoading(null);
    setClassTypeToDelete(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Class Types</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateClassType} className="flex space-x-2 mb-4">
            <Input
              type="text"
              value={newClassTypeName}
              onChange={(e) => setNewClassTypeName(e.target.value)}
              placeholder="Enter class type name (e.g., Yoga)"
              disabled={loading}
            />
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Type"}
            </Button>
          </form>
          {loading && !classTypes.length ? (
            <p>Loading class types...</p>
          ) : classTypes.length === 0 ? (
            <p>No class types found. Add a class type above.</p>
          ) : (
            <ul className="space-y-2">
              {classTypes.map((classType) => (
                <li key={classType.id} className="flex justify-between items-center border-b pb-2">
                  <div>
                    <span>{classType.name}</span>
                    <span className="text-sm text-muted-foreground ml-2">
                      ({new Date(classType.created_at).toLocaleDateString()})
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteClick(classType)}
                    disabled={deleteLoading === classType.id}
                  >
                    {deleteLoading === classType.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4 text-destructive" />
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!classTypeToDelete} onOpenChange={() => setClassTypeToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the class type "{classTypeToDelete?.name}" and all associated classes.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ClassTypesTab;
