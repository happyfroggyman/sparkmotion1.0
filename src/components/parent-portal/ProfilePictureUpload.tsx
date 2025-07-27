import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, Camera, Crop } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import ReactCrop, { centerCrop, makeAspectCrop, Crop as CropType, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

export function ProfilePictureUpload() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropType>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [showCropper, setShowCropper] = useState(false);

  // Get current avatar URL
  const getCurrentAvatarUrl = () => {
    if (profile?.avatar_url) {
      return `https://iaxqiebomkbwebxhzqcb.supabase.co/storage/v1/object/public/avatars/${profile.avatar_url}`;
    }
    return null;
  };

  // Create cropped image blob
  const getCroppedImg = useCallback((): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      if (!imgRef.current || !completedCrop) {
        reject(new Error('Image or crop data not available'));
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
      const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

      canvas.width = completedCrop.width * scaleX;
      canvas.height = completedCrop.height * scaleY;

      ctx.drawImage(
        imgRef.current,
        completedCrop.x * scaleX,
        completedCrop.y * scaleY,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY,
        0,
        0,
        canvas.width,
        canvas.height
      );

      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to create blob'));
        }
      }, 'image/jpeg', 0.8);
    });
  }, [completedCrop]);

  // Upload image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("User not authenticated");

      let fileToUpload: File;

      if (completedCrop && showCropper) {
        // Use cropped image
        const croppedBlob = await getCroppedImg();
        fileToUpload = new File([croppedBlob], `${user.id}-avatar.jpg`, {
          type: 'image/jpeg'
        });
      } else if (selectedFile) {
        // Use original file
        fileToUpload = selectedFile;
      } else {
        throw new Error("No file selected");
      }

      // Create a unique filename
      const fileName = `${user.id}/${Date.now()}.jpg`;

      // Upload to Supabase storage using the correct bucket name
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, fileToUpload, {
          upsert: true,
          contentType: 'image/jpeg'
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
      setShowCropper(false);
      setCrop(undefined);
      setCompletedCrop(undefined);
      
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
        .from('avatars')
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
    setShowCropper(true);
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadImageMutation.mutate();
    }
  };

  const handleRemove = () => {
    removeImageMutation.mutate();
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setShowCropper(false);
    setCrop(undefined);
    setCompletedCrop(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        1,
        width,
        height
      ),
      width,
      height
    );
    setCrop(crop);
  }, []);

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
                    disabled={uploadImageMutation.isPending || (showCropper && !completedCrop)}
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

        {/* Image Cropper */}
        {showCropper && previewUrl && (
          <div className="mt-4">
            <Label className="text-sm font-medium mb-2 block">
              <Crop className="h-4 w-4 inline mr-2" />
              Crop your image
            </Label>
            <div className="border rounded-lg p-4 bg-muted/50">
              <ReactCrop
                crop={crop}
                onChange={(newCrop) => setCrop(newCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={1}
                circularCrop
              >
                <img
                  ref={imgRef}
                  src={previewUrl}
                  alt="Crop preview"
                  style={{ maxWidth: '100%', maxHeight: '400px' }}
                  onLoad={onImageLoad}
                />
              </ReactCrop>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}