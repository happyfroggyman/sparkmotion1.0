
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from 'lucide-react';

interface ClassType {
  id: string;
  name: string;
  created_at: string;
}

export default function ClassTypes() {
  const { profile } = useAuth();
  const [classTypes, setClassTypes] = useState<ClassType[]>([]);
  const [newClassTypeName, setNewClassTypeName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.gym_id) {
      fetchClassTypes();
    }
    // eslint-disable-next-line
  }, [profile?.gym_id]);

  const fetchClassTypes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('class_types')
      .select('id, name, created_at')
      .eq('gym_id', profile.gym_id)
      .order('created_at', { ascending: false });

    if (error) {
      setError("Failed to load class types.");
    } else {
      setClassTypes(data || []);
    }
    setLoading(false);
  };

  const handleCreateClassType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassTypeName.trim()) {
      setError("Class type name cannot be empty.");
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error } = await supabase.functions.invoke('create-class-type', {
      body: JSON.stringify({ name: newClassTypeName.trim() }),
    });

    if (error || data?.error) {
      setError("Failed to create class type.");
    } else {
      setNewClassTypeName('');
      fetchClassTypes();
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto py-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Manage Class Types</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateClassType} className="flex gap-2 mb-4">
            <Input
              type="text"
              value={newClassTypeName}
              onChange={(e) => setNewClassTypeName(e.target.value)}
              placeholder="Enter class type name (e.g., Yoga)"
              disabled={loading}
            />
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Class Type"}
            </Button>
          </form>
          {error && <p className="text-destructive mb-4">{error}</p>}
          {loading && !classTypes.length ? (
            <p>Loading class types...</p>
          ) : classTypes.length === 0 ? (
            <p>No class types found. Add a class type above.</p>
          ) : (
            <ul className="space-y-2">
              {classTypes.map((classType) => (
                <li key={classType.id} className="border-b pb-2">
                  <span>{classType.name}</span>
                  <span className="text-sm text-muted-foreground ml-2">
                    (Created: {new Date(classType.created_at).toLocaleDateString()})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
