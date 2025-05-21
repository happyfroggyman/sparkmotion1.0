
import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Upload, X, Loader2 } from 'lucide-react';

interface ProfilePictureUploadProps {
  studentId: string;
  currentAvatarUrl: string | null;
  studentName: string;
  onSuccess: (avatarUrl: string) => void;
}

export const ProfilePictureUpload: React.FC<ProfilePictureUploadProps> = ({
  studentId,
  currentAvatarUrl,
  studentName,
  onSuccess
}) => {
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(currentAvatarUrl);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    const nameParts = name.split(' ');
    if (nameParts.length >= 2) {
      return `${nameParts[0].charAt(0)}${nameParts[1].charAt(0)}`.toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      return;
    }

    const file = event.target.files[0];
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (JPEG, PNG, or GIF).",
        variant: "destructive"
      });
      return;
    }
    
    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Image size should be less than 2MB.",
        variant: "destructive"
      });
      return;
    }

    // Create a preview URL
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    
    setUploading(true);

    try {
      // We'll generate a unique filename to avoid collisions
      const fileExt = file.name.split('.').pop();
      const fileName = `${studentId}_${Date.now()}.${fileExt}`;
      const filePath = `${studentId}/${fileName}`;
      
      // Upload file to Supabase Storage
      const { error: uploadError, data } = await supabase.storage
        .from('student-avatars')
        .upload(filePath, file);
        
      if (uploadError) {
        throw uploadError;
      }
      
      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('student-avatars')
        .getPublicUrl(filePath);
      
      setAvatarUrl(publicUrl);
      onSuccess(publicUrl);
      
      toast({
        title: "Success",
        description: "Profile picture uploaded successfully.",
      });
      
    } catch (error: any) {
      console.error('Error uploading image:', error.message);
      toast({
        title: "Upload failed",
        description: error.message || "There was an error uploading the image.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };
  
  const handleRemoveImage = () => {
    setPreviewUrl(null);
    setAvatarUrl(null);
    onSuccess('');
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <Avatar className="h-28 w-28 border-2 border-primary/20">
          {previewUrl ? (
            <AvatarImage src={previewUrl} alt={studentName} className="object-cover" />
          ) : avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={studentName} className="object-cover" />
          ) : (
            <AvatarFallback className="text-3xl bg-primary/10">
              {getInitials(studentName)}
            </AvatarFallback>
          )}
          
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full">
              <Loader2 className="h-8 w-8 text-white animate-spin" />
            </div>
          )}
        </Avatar>
        
        <label 
          htmlFor="avatar-upload" 
          className="absolute bottom-0 right-0 p-1 bg-primary text-white rounded-full cursor-pointer hover:bg-primary/80 transition-colors"
        >
          <Camera className="h-4 w-4" />
          <input
            id="avatar-upload"
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
      </div>
      
      <div className="flex space-x-2 mt-4">
        <label className="inline-flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-md cursor-pointer hover:bg-primary/80 transition-colors">
          <Upload className="h-4 w-4" />
          <span>Upload Image</span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
        
        {(previewUrl || avatarUrl) && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex items-center gap-1" 
            onClick={handleRemoveImage}
            disabled={uploading}
          >
            <X className="h-4 w-4" />
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}
