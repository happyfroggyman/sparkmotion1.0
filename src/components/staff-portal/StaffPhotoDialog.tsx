import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Crop, Upload, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import ReactCrop, { centerCrop, makeAspectCrop, Crop as CropType, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { ImageCompressor } from "@/utils/imageCompression";

interface StaffPhotoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StaffPhotoDialog({ open, onOpenChange }: StaffPhotoDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropType>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);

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
        .from('profile-photos')
        .upload(fileName, fileToUpload, {
          upsert: true,
          contentType: 'image/jpeg'
        });

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: uploadData.path })
        .eq('id', user.id);

      if (updateError) throw updateError;

      return uploadData.path;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile picture updated successfully",
      });
      
      handleClose();
      queryClient.invalidateQueries({ queryKey: ['user-data', user.id] });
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

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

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

  const handleClose = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setCrop(undefined);
    setCompletedCrop(undefined);
    setImageLoaded(false);
    setLoadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onOpenChange(false);
  };

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
    
    if (width === 0 || height === 0) {
      setLoadError('Image dimensions are invalid');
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
    setCrop(newCrop);
    setImageLoaded(true);
    setLoadError(null);
  }, []);

  const onImageError = useCallback(() => {
    setLoadError('Failed to load image');
    setImageLoaded(false);
    toast({
      title: "Error",
      description: "Failed to load image for cropping",
      variant: "destructive",
    });
  }, [toast]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Change Profile Photo
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!selectedFile ? (
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                Select a photo to upload. Accepted formats: JPG, PNG (max 10MB)
              </p>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2"
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing... {processingProgress}%
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Choose Photo
                  </>
                )}
              </Button>
              {compressionInfo && (
                <p className="text-xs text-muted-foreground">
                  {compressionInfo}
                </p>
              )}
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
          ) : (
            <>
              {loadError ? (
                <div className="text-center p-4 text-destructive">
                  <p>Error: {loadError}</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Please select a valid image and try again.
                  </p>
                </div>
              ) : previewUrl ? (
                <>
                  <p className="text-sm text-muted-foreground text-center">
                    Adjust the crop area below:
                  </p>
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
                        style={{ 
                          maxWidth: '100%', 
                          maxHeight: '400px', 
                          objectFit: 'contain' 
                        }}
                        onLoad={onImageLoad}
                        onError={onImageError}
                      />
                    </ReactCrop>
                  </div>
                </>
              ) : null}
              
              {selectedFile && (
                <Label className="text-sm text-muted-foreground block text-center">
                  Selected: {selectedFile.name}
                </Label>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
            Cancel
          </Button>
          {selectedFile && (
            <Button
              onClick={handleUpload}
              disabled={uploadImageMutation.isPending || !completedCrop || !imageLoaded || !!loadError || isProcessing}
            >
              {uploadImageMutation.isPending ? 'Saving...' : 'Save Photo'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}