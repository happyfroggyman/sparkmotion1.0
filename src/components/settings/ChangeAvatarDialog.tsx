import React, { useState, useRef, useCallback } from 'react';
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Upload, Crop as CropIcon, Save, Loader2 } from 'lucide-react';
import 'react-image-crop/dist/ReactCrop.css';
import { ImageCompressor } from '@/utils/imageCompression';

interface ChangeAvatarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAvatarUpdated?: () => void;
}

export function ChangeAvatarDialog({ open, onOpenChange, onAvatarUpdated }: ChangeAvatarDialogProps) {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    width: 30,
    height: 30,
    x: 35,
    y: 35,
  });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file using ImageCompressor
    const validation = ImageCompressor.validateFile(file);
    if (!validation.valid) {
      toast({
        title: 'Invalid File',
        description: validation.error,
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(0);

    try {
      // Compress the image with progress tracking
      const result = await ImageCompressor.compressImage(file, {
        onProgress: setProcessingProgress,
      });

      console.log('Image compressed:', result);

      // Convert compressed blob to data URL
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(result.blob);
    } catch (error: any) {
      console.error('Image compression failed:', error);
      toast({
        title: 'Processing Failed',
        description: error.message || 'Failed to process the image',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
    }
  };

  const getCroppedImg = useCallback(
    (image: HTMLImageElement, crop: PixelCrop): Promise<Blob> => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('No 2d context');
      }

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      // Set canvas size to crop size
      canvas.width = crop.width;
      canvas.height = crop.height;

      // Draw the cropped image
      ctx.drawImage(
        image,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width,
        crop.height
      );

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          }
        }, 'image/jpeg', 0.9);
      });
    },
    []
  );

  const handleSave = async () => {
    if (!user || !selectedImage || !completedCrop || !imgRef.current) {
      toast({
        title: 'Error',
        description: 'Please select and crop an image first.',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);

    try {
      // Get the cropped image as blob
      const croppedImageBlob = await getCroppedImg(imgRef.current, completedCrop);
      
      // Generate filename with timestamp
      const timestamp = Date.now();
      const filename = `${user.id}/${timestamp}.jpg`;

      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filename, croppedImageBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      console.log('Avatar uploaded successfully:', uploadData);

      // Update user's avatar_url in the users table
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: filename })
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      toast({
        title: 'Avatar Updated',
        description: 'Your profile picture has been updated successfully.',
      });

      // Reset state and close dialog
      setSelectedImage(null);
      setCrop({
        unit: '%',
        width: 30,
        height: 30,
        x: 35,
        y: 35,
      });
      setCompletedCrop(undefined);
      
      // Refresh profile to show updated avatar immediately
      await refreshProfile();
      onAvatarUpdated?.();
      onOpenChange(false);

    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      toast({
        title: 'Upload Failed',
        description: error.message || 'Failed to upload avatar. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = () => {
    setSelectedImage(null);
    setCrop({
      unit: '%',
      width: 30,
      height: 30,
      x: 35,
      y: 35,
    });
    setCompletedCrop(undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Change Avatar
          </DialogTitle>
          <DialogDescription>
            Upload a new profile picture. You can crop the image to fit perfectly.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!selectedImage ? (
            <div className="space-y-4">
              <Label htmlFor="avatar-upload">Select Image</Label>
              <Input
                id="avatar-upload"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="cursor-pointer"
              />
              <p className="text-sm text-muted-foreground">
                Supported formats: JPG, PNG, GIF. Max size: 25MB.
              </p>
              {isProcessing && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing image... {processingProgress}%
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <CropIcon className="h-4 w-4" />
                  Crop Your Image
                </Label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCrop({
                        unit: '%',
                        width: 30,
                        height: 30,
                        x: 35,
                        y: 35,
                      });
                    }}
                  >
                    Fit to View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedImage(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                  >
                    Select Different Image
                  </Button>
                </div>
              </div>
              
              <div className="w-full flex justify-center rounded-lg border bg-muted/20 p-4">
                <div className="max-w-full max-h-[80vh] overflow-auto">
                  <ReactCrop
                    crop={crop}
                    onChange={(c) => setCrop(c)}
                    onComplete={(c) => setCompletedCrop(c)}
                    aspect={1}
                    minWidth={50}
                    minHeight={50}
                  >
                    <img
                      ref={imgRef}
                      src={selectedImage}
                      alt="Crop preview"
                      className="max-w-none w-auto h-auto"
                      style={{ maxWidth: 'none' }}
                    />
                  </ReactCrop>
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground">
                Drag to adjust the crop area. The image will be saved as a square. Use "Fit to View" to see the entire image.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleCancel} disabled={isUploading || isProcessing}>
            Cancel
          </Button>
          {selectedImage && (
            <Button 
              onClick={handleSave} 
              disabled={!completedCrop || isUploading || isProcessing}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {isUploading ? 'Uploading...' : 'Save Avatar'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}