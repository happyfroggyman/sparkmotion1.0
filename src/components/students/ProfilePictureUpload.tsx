
import React, { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Upload, X, Camera, Crop } from 'lucide-react';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import Cropper from 'react-easy-crop';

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
  
  // Crop related states
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    const nameParts = name.split(' ');
    if (nameParts.length >= 2) {
      return `${nameParts[0].charAt(0)}${nameParts[1].charAt(0)}`.toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // Create a canvas with the cropped image
  const createCroppedImage = async () => {
    if (!cropImage || !croppedAreaPixels) return null;
    
    try {
      const image = new Image();
      image.src = cropImage;
      
      await new Promise((resolve) => {
        image.onload = resolve;
      });
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) return null;
      
      // Set canvas size to the cropped size
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;
      
      // Draw the cropped image onto the canvas
      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );
      
      // Convert the canvas to a blob
      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas to Blob conversion failed'));
          }
        }, 'image/jpeg', 0.95);
      });
    } catch (e) {
      console.error('Error creating cropped image:', e);
      return null;
    }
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
    
    // Store the file for later upload after cropping
    setSelectedFile(file);
    
    // Create URL for the crop dialog
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setCropImage(e.target.result.toString());
        setCropDialogOpen(true);
      }
    };
    reader.readAsDataURL(file);
  };
  
  const handleCropCancel = () => {
    setCropDialogOpen(false);
    setCropImage(null);
    setSelectedFile(null);
  };
  
  const handleCropSave = async () => {
    if (!selectedFile) return;
    
    setUploading(true);
    setCropDialogOpen(false);
    
    try {
      // Create the cropped image blob
      const croppedImageBlob = await createCroppedImage();
      
      if (!croppedImageBlob) {
        throw new Error("Failed to create cropped image");
      }
      
      // Create a file from the blob
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${studentId}_${Date.now()}.${fileExt}`;
      const croppedFile = new File([croppedImageBlob], fileName, { 
        type: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}` 
      });
      
      // Upload file to Supabase Storage
      const filePath = `${studentId}/${fileName}`;
      
      const { error: uploadError, data } = await supabase.storage
        .from('student-avatars')
        .upload(filePath, croppedFile);
        
      if (uploadError) {
        throw uploadError;
      }
      
      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('student-avatars')
        .getPublicUrl(filePath);
        
      // Update student record with new avatar URL
      const { error: updateError } = await supabase
        .from('students')
        .update({ avatar_url: publicUrl })
        .eq('id', studentId);
        
      if (updateError) {
        throw updateError;
      }
      
      setAvatarUrl(publicUrl);
      onSuccess(publicUrl);
      
      toast({
        title: "Success",
        description: "Profile picture updated successfully.",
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
      setPreviewUrl(null);
      setCropImage(null);
      setSelectedFile(null);
    }
  };
  
  const handleRemoveImage = async () => {
    if (!avatarUrl) return;
    
    // Extract filename from URL
    const urlParts = avatarUrl.split('/');
    const filePath = `${studentId}/${urlParts[urlParts.length - 1]}`;
    
    setUploading(true);
    
    try {
      // First update student record to remove avatar URL
      const { error: updateError } = await supabase
        .from('students')
        .update({ avatar_url: null })
        .eq('id', studentId);
        
      if (updateError) {
        throw updateError;
      }
      
      // Then try to remove file from storage (might fail if file doesn't exist anymore)
      const { error: deleteError } = await supabase.storage
        .from('student-avatars')
        .remove([filePath]);
        
      if (deleteError) {
        console.warn('Could not delete file from storage:', deleteError.message);
        // Don't throw error here, as we've already updated the DB record
      }
      
      setAvatarUrl(null);
      onSuccess('');
      
      toast({
        title: "Success",
        description: "Profile picture removed successfully.",
      });
      
    } catch (error: any) {
      console.error('Error removing image:', error.message);
      toast({
        title: "Error",
        description: error.message || "There was an error removing the image.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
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
        
        {avatarUrl && (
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

      {/* Image Cropping Dialog */}
      <Dialog open={cropDialogOpen} onOpenChange={setCropDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crop className="h-5 w-5" /> Crop Profile Picture
            </DialogTitle>
          </DialogHeader>
          
          <div className="relative h-80 w-full my-4">
            {cropImage && (
              <Cropper
                image={cropImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
                objectFit="contain"
              />
            )}
          </div>
          
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-gray-500">Zoom:</span>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full max-w-xs"
            />
          </div>
          
          <DialogFooter className="mt-4 sm:justify-between">
            <Button type="button" variant="outline" onClick={handleCropCancel}>
              Cancel
            </Button>
            <Button type="button" onClick={handleCropSave}>
              Apply & Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
