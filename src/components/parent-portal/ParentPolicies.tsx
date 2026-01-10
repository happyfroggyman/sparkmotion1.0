import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { FileText, Check, AlertCircle, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

interface Policy {
  id: string;
  title: string;
  file_path: string;
  uploaded_at: string;
  accepted_by: { [key: string]: boolean };
  gym_id: string;
}

export function ParentPolicies() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);

  const gymId = user?.user_metadata?.gym_id || profile?.gym_id;

  const { data: policies = [], isLoading, error } = useQuery({
    queryKey: ['parent-policies', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('No gym ID found');
      
      const { data, error } = await supabase
        .from('policies')
        .select('*')
        .eq('gym_id', gymId)
        .order('uploaded_at', { ascending: false });
        
      if (error) throw error;
      
      return (data || []).map(item => ({
        id: item.id,
        title: item.title,
        file_path: item.file_path,
        uploaded_at: item.uploaded_at || '',
        accepted_by: (item.accepted_by as { [key: string]: boolean }) || {},
        gym_id: item.gym_id,
      })) as Policy[];
    },
    enabled: !!gymId,
  });

  const acceptMutation = useMutation({
    mutationFn: async (policyId: string) => {
      if (!user?.id) throw new Error('User not authenticated');

      const policy = policies.find(p => p.id === policyId);
      if (!policy) throw new Error('Policy not found');

      const updatedAcceptedBy = {
        ...policy.accepted_by,
        [user.id]: true
      };

      const { error } = await supabase
        .from('policies')
        .update({ accepted_by: updatedAcceptedBy })
        .eq('id', policyId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-policies', gymId] });
      toast({
        title: "Agreement accepted",
        description: "You have successfully accepted this policy agreement.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error accepting agreement",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getFileUrl = (filePath: string) => {
    const { data } = supabase.storage
      .from('policies')
      .getPublicUrl(filePath);
    return data.publicUrl;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const isAccepted = (policy: Policy) => {
    return user?.id ? policy.accepted_by[user.id] === true : false;
  };

  const pendingPolicies = policies.filter(p => !isAccepted(p));
  const acceptedPolicies = policies.filter(p => isAccepted(p));

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return null; // Silently fail if there's an error loading policies
  }

  if (policies.length === 0) {
    return null; // Don't show the section if there are no policies
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5" />
            Policies & Agreements
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Review and accept the gym's required documents
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Show pending policies first with alert styling */}
          {pendingPolicies.length > 0 && (
            <div className="space-y-2">
              {pendingPolicies.map((policy) => (
                <div
                  key={policy.id}
                  className="flex items-center justify-between p-3 rounded-lg border-2 border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                >
                  <div className="flex items-center gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    <div>
                      <p className="font-medium">{policy.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Action required
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedPolicy(policy);
                      setViewDialogOpen(true);
                    }}
                  >
                    View & Accept
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Show accepted policies */}
          {acceptedPolicies.length > 0 && (
            <div className="space-y-2">
              {acceptedPolicies.map((policy) => (
                <div
                  key={policy.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-600 dark:text-green-400" />
                    <div>
                      <p className="font-medium">{policy.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Accepted
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedPolicy(policy);
                      setViewDialogOpen(true);
                    }}
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    View
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Policy Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-5xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {selectedPolicy?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
            {selectedPolicy && (
              <>
                <div className="flex-1 w-full border rounded-lg overflow-hidden bg-muted/20">
                  <iframe
                    src={getFileUrl(selectedPolicy.file_path)}
                    width="100%"
                    height="100%"
                    className="border-0"
                    title={selectedPolicy.title}
                  />
                </div>
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    <p>Uploaded: {formatDate(selectedPolicy.uploaded_at)}</p>
                  </div>
                  {isAccepted(selectedPolicy) ? (
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                      <Check className="h-3 w-3 mr-1" />
                      Agreement Accepted
                    </Badge>
                  ) : (
                    <Button
                      onClick={() => {
                        acceptMutation.mutate(selectedPolicy.id);
                        setViewDialogOpen(false);
                      }}
                      disabled={acceptMutation.isPending}
                    >
                      {acceptMutation.isPending ? 'Accepting...' : 'Accept Agreement'}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
