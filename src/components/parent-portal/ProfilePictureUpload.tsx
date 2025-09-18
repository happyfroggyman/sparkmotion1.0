import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, Camera, Crop, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import ReactCrop, { centerCrop, makeAspectCrop, Crop as CropType, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { ImageCompressor } from "@/utils/imageCompression";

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
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);

  // Get current avatar URL
  const getCurrentAvatarUrl = () => {
    if (profile?.avatar_url) {
      return `https://iaxqiebomkbwebxhzqcb.supabase.co/storage/v1/object/public/avatars/${profile.avatar_url}`;
    }
    return null;
  };

  // Create cropped image blob
  const getCroppedImg = useCallback(async (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      if (!imgRef.current || !completedCrop || !imageLoaded) {
        reject(new Error('Image not fully loaded or crop data unavailable'));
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
          reject(new Error('Failed to create blob from cropped image'));
        }
      }, 'image/jpeg', 0.8);
    });
  }, [completedCrop, imageLoaded]);

  // Upload image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("User not authenticated");

      const croppedBlob = await getCroppedImg();
      const fileToUpload = new File([croppedBlob], `${user.id}-avatar.jpg`, {
        type: 'image/jpeg'
      });

      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, fileToUpload, {
          upsert: true,
          contentType: 'image/jpeg'
        });

      if (uploadError) throw uploadError;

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
      setCrop(undefined);
      setCompletedCrop(undefined);
      setCropModalOpen(false);
      setImageLoaded(false);
      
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

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      console.log('File selected:', file.name, 'Type:', file.type, 'Size:', file.size);

      // Validate file using ImageCompressor
      const validation = ImageCompressor.validateFile(file);
      if (!validation.valid) {
        toast({
          title: "Invalid file",
          description: validation.error,
          variant: "destructive",
        });
        return;
      }

      setIsProcessing(true);
      setProcessingProgress(0);
      setCompressionInfo(null);

      try {
        // Compress the image with progress tracking
        const result = await ImageCompressor.compressImage(file, {
          onProgress: setProcessingProgress,
        });

        console.log('Image compressed:', result);
        setCompressionInfo(ImageCompressor.getCompressionInfo(result));

        // Create object URL from compressed blob
        const newPreviewUrl = URL.createObjectURL(result.blob);
        
        // Create a new File from the compressed blob for compatibility
        const compressedFile = new File([result.blob], file.name, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        
        setSelectedFile(compressedFile);
        setPreviewUrl(newPreviewUrl);
        setCropModalOpen(true);
        setImageLoaded(false);
        setLoadError(null);
      } catch (error: any) {
        console.error('Image compression failed:', error);
        toast({
          title: "Processing failed",
          description: error.message || "Failed to process the image",
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
        setProcessingProgress(0);
      }
    };

  const handleUpload = () => {
    if (selectedFile && completedCrop && imageLoaded && !loadError) {
      uploadImageMutation.mutate();
    } else if (loadError) {
      toast({
        title: "Error",
        description: loadError,
        variant: "destructive",
      });
    } else if (!completedCrop) {
      toast({
        title: "Error",
        description: "Please adjust the crop area",
        variant: "destructive",
      });
    }
  };

  const handleRemove = () => {
    removeImageMutation.mutate();
  };

  const handleCancel = () => {
    // Clean up object URL to prevent memory leaks
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setCrop(undefined);
    setCompletedCrop(undefined);
    setCropModalOpen(false);
    setImageLoaded(false);
    setLoadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
    console.log('Image loaded successfully - naturalWidth:', width, 'naturalHeight:', height, 'src:', e.currentTarget.src);
    
    if (width === 0 || height === 0) {
      setLoadError('Image dimensions are invalid');
      console.error('Invalid image dimensions:', width, height);
      return;
    }
    
    const newCrop = centerCrop(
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
    console.log('Setting crop:', newCrop);
    setCrop(newCrop);
    setImageLoaded(true);
    setLoadError(null);
  }, []);

  const onImageError = useCallback(() => {
    console.error('Image load failed for URL:', previewUrl);
    setLoadError('Failed to load image');
    setImageLoaded(false);
    toast({
      title: "Error",
      description: "Failed to load image for cropping",
      variant: "destructive",
    });
  }, [previewUrl, toast]);

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
    }
    return "?";
  };

  const displayUrl = getCurrentAvatarUrl();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Profile Picture
        </CardTitle>
        <CardDescription>
          Upload a profile picture for your account. Accepted formats: JPG, PNG, GIF (max 10MB)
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
                disabled={uploadImageMutation.isPending || isProcessing}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing... {processingProgress}%
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Choose Image
                  </>
                )}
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
              disabled={isProcessing}
            />
            
            {compressionInfo && (
              <p className="text-xs text-muted-foreground mt-1">
                {compressionInfo}
              </p>
            )}
            
          </div>
        </div>

        {/* Crop Modal Dialog */}
        <Dialog open={cropModalOpen} onOpenChange={setCropModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Crop className="h-5 w-5" />
                Crop Your Profile Picture
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {loadError ? (
                <div className="text-center p-4 text-destructive">
                  <p>Error: {loadError}</p>
                  <p className="text-sm text-muted-foreground mt-2">Please select a valid image and try again.</p>
                </div>
              ) : previewUrl ? (
                <>
                  <p className="text-sm text-muted-foreground text-center">Adjust the crop area below:</p>
                  <div className="flex justify-center">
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
                        style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }}
                        onLoad={onImageLoad}
                        onError={onImageError}
                      />
                    </ReactCrop>
                  </div>
                </>
              ) : (
                <div className="text-center p-4 text-muted-foreground">
                  <p>No image selected for cropping.</p>
                </div>
              )}
              {selectedFile && (
                <Label className="text-sm text-muted-foreground block text-center">
                  Selected: {selectedFile.name}
                </Label>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={uploadImageMutation.isPending || !completedCrop || !imageLoaded || !!loadError}
              >
                {uploadImageMutation.isPending ? 'Saving...' : 'Save Cropped Image'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}