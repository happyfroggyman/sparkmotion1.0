import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, Camera } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function ProfilePictureUpload() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Get current avatar URL
  const getCurrentAvatarUrl = () => {
    if (profile?.avatar_url) {
      return `https://iaxqiebomkbwebxhzqcb.supabase.co/storage/v1/object/public/Student Avatars/${profile.avatar_url}`;
    }
    return null;
  };

  // Upload image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!user?.id) throw new Error("User not authenticated");

      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = fileName;

      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('Student Avatars')
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type
        });

      if (uploadError) throw uploadError;

      // Update user's avatar_url in the users table
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: uploadData.path } as any)
        .eq('id', user.id);

      if (updateError) throw updateError;

      return uploadData.path;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile picture updated successfully",
        variant: "default",
      });
      
      // Clear the selected file and preview
      setSelectedFile(null);
      setPreviewUrl(null);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Refresh auth context to get updated profile
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upload profile picture",
        variant: "destructive",
      });
    },
  });

  // Remove image mutation
  const removeImageMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !profile?.avatar_url) return;

      // Remove from storage
      const { error: deleteError } = await supabase.storage
        .from('Student Avatars')
        .remove([profile.avatar_url]);

      if (deleteError) console.warn("Could not delete old file:", deleteError);

      // Update user's avatar_url to null
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: null } as any)
        .eq('id', user.id);

      if (updateError) throw updateError;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile picture removed successfully",
        variant: "default",
      });
      
      // Refresh auth context
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove profile picture",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadImageMutation.mutate(selectedFile);
    }
  };

  const handleRemove = () => {
    removeImageMutation.mutate();
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
    }
    return "?";
  };

  const displayUrl = previewUrl || getCurrentAvatarUrl();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Profile Picture
        </CardTitle>
        <CardDescription>
          Upload a profile picture for your account. Accepted formats: JPG, PNG, GIF (max 5MB)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center space-x-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={displayUrl || undefined} alt="Profile picture" />
            <AvatarFallback className="text-lg font-medium">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          
          <div className="space-y-2">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadImageMutation.isPending}
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose Image
              </Button>
              
              {profile?.avatar_url && !selectedFile && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRemove}
                  disabled={removeImageMutation.isPending}
                >
                  <X className="h-4 w-4 mr-2" />
                  Remove
                </Button>
              )}
            </div>
            
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            {selectedFile && (
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Selected: {selectedFile.name}
                </Label>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleUpload}
                    disabled={uploadImageMutation.isPending}
                  >
                    {uploadImageMutation.isPending ? "Uploading..." : "Save Picture"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    disabled={uploadImageMutation.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}