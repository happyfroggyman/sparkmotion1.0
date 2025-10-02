import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Clock, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PolicyAcceptanceDialog } from './PolicyAcceptanceDialog';

interface Policy {
  id: string;
  title: string;
  file_path: string;
  uploaded_at: string;
  accepted_by: { [key: string]: boolean };
  gym_id: string;
  created_at: string;
  updated_at: string;
}

export const PoliciesTab: React.FC = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [acceptanceDialogOpen, setAcceptanceDialogOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);

  // Get user's gym_id from user metadata or users table
  const gymId = user?.user_metadata?.gym_id;

  const { data: policies = [], isLoading: loadingPolicies, error: policiesError } = useQuery({
    queryKey: ['policies', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('No gym ID found');
      
      const { data, error } = await supabase
        .from('policies')
        .select('*')
        .eq('gym_id', gymId)
        .order('uploaded_at', { ascending: false });
        
      if (error) throw error;
      
      // Transform the data to match our Policy interface
      return (data || []).map(item => ({
        id: item.id,
        title: item.title,
        file_path: item.file_path,
        uploaded_at: item.uploaded_at || '',
        accepted_by: (item.accepted_by as { [key: string]: boolean }) || {},
        gym_id: item.gym_id,
        created_at: item.created_at || '',
        updated_at: item.updated_at || ''
      })) as Policy[];
    },
    enabled: !!gymId,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file || !title.trim() || !gymId) {
        throw new Error('Missing required fields: title, file, or gym ID');
      }

      setUploading(true);

      try {
        // Upload file to storage
        const fileExtension = file.name.split('.').pop();
        const fileName = `${Date.now()}-${file.name}`;
        const filePath = `${gymId}/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('policies')
          .upload(filePath, file, { 
            cacheControl: '3600',
            upsert: false 
          });

        if (uploadError) throw uploadError;

        // Insert policy metadata
        const { error: insertError } = await supabase
          .from('policies')
          .insert({
            gym_id: gymId,
            title: title.trim(),
            file_path: uploadData.path
          });

        if (insertError) throw insertError;

        return uploadData;
      } finally {
        setUploading(false);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies', gymId] });
      setUploadDialogOpen(false);
      setFile(null);
      setTitle('');
      toast({
        title: "Policy uploaded successfully",
        description: "The policy document has been uploaded and is now available.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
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
        .eq('id', policyId)
        .eq('gym_id', gymId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies', gymId] });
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Check file type
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(selectedFile.type)) {
        toast({
          title: "Invalid file type",
          description: "Please upload a PDF or Word document.",
          variant: "destructive",
        });
        return;
      }
      
      // Check file size (10MB limit)
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload a file smaller than 10MB.",
          variant: "destructive",
        });
        return;
      }
      
      setFile(selectedFile);
    }
  };

  const handleViewPolicy = (policy: Policy) => {
    setSelectedPolicy(policy);
    setViewDialogOpen(true);
  };

  const handleViewAcceptance = (policy: Policy, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPolicy(policy);
    setAcceptanceDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loadingPolicies) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading policies...</p>
        </div>
      </div>
    );
  }

  if (policiesError) {
    return (
      <div className="text-center p-8">
        <p className="text-destructive">Error loading policies: {policiesError.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Policies & Agreements</h3>
          <p className="text-sm text-muted-foreground">
            Upload and manage policy documents for your gym
          </p>
        </div>
        <Button onClick={() => setUploadDialogOpen(true)} className="flex items-center gap-2">
          <Upload className="h-4 w-4" />
          Upload Policy
        </Button>
      </div>

      {policies.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No policies uploaded</h3>
            <p className="text-muted-foreground mb-4">
              Upload your first policy document to get started
            </p>
            <Button onClick={() => setUploadDialogOpen(true)}>
              Upload Policy
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {policies.map((policy) => (
            <Card key={policy.id} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1" onClick={() => handleViewPolicy(policy)}>
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <h4 className="font-medium">{policy.title}</h4>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        Uploaded {formatDate(policy.uploaded_at)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        <Badge 
                          variant="secondary"
                          className="cursor-pointer hover:bg-brand-primary/10 transition-colors"
                          onClick={(e) => handleViewAcceptance(policy, e)}
                        >
                          {Object.keys(policy.accepted_by).length} accepted
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewPolicy(policy)}
                    >
                      View
                    </Button>
                    {/* Only show Accept button for non-admins who haven't accepted */}
                    {profile?.role !== 'admin' && !policy.accepted_by[user?.id || ''] && (
                      <Button
                        size="sm"
                        onClick={() => acceptMutation.mutate(policy.id)}
                        disabled={acceptMutation.isPending}
                      >
                        {acceptMutation.isPending ? 'Accepting...' : 'Accept'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Policy & Agreement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Policy Title</label>
              <Input
                placeholder="Enter policy title (e.g., Liability Waiver, Code of Conduct)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Document File</label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Supported formats: PDF, DOC, DOCX (max 10MB)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setUploadDialogOpen(false)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button 
              onClick={() => uploadMutation.mutate()} 
              disabled={uploading || !file || !title.trim()}
            >
              {uploading ? 'Uploading...' : 'Upload Policy'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Policy Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-5xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedPolicy?.title}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
            {selectedPolicy && (
              <>
                <div className="flex-1 w-full border rounded-lg overflow-hidden">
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
                    <p>Accepted by: {Object.keys(selectedPolicy.accepted_by).length} people</p>
                  </div>
                  {/* Only show Accept button for non-admins */}
                  {profile?.role !== 'admin' && !selectedPolicy.accepted_by[user?.id || ''] && (
                    <Button
                      onClick={() => acceptMutation.mutate(selectedPolicy.id)}
                      disabled={acceptMutation.isPending}
                    >
                      {acceptMutation.isPending ? 'Accepting...' : 'Accept Agreement'}
                    </Button>
                  )}
                  {selectedPolicy.accepted_by[user?.id || ''] && (
                    <Badge variant="secondary">Agreement Accepted</Badge>
                  )}
                </div>
              </>
            )}
          </div>
          <DialogFooter className="mt-4">
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Policy Acceptance Dialog */}
      <PolicyAcceptanceDialog
        open={acceptanceDialogOpen}
        onOpenChange={setAcceptanceDialogOpen}
        policy={selectedPolicy}
        gymId={gymId || ""}
      />
    </div>
  );
};