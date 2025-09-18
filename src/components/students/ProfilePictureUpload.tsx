
import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Upload, X, Loader2, Crop } from 'lucide-react';
import Cropper from 'react-easy-crop';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Slider } from '@/components/ui/slider';
import { ImageCompressor } from '@/utils/imageCompression';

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
  
  // Cropper state
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);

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
    
    // Validate file using ImageCompressor
    const validation = ImageCompressor.validateFile(file);
    if (!validation.valid) {
      toast({
        title: "Invalid file",
        description: validation.error,
        variant: "destructive"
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

      // Create preview URL from compressed blob
      const objectUrl = URL.createObjectURL(result.blob);
      setImageToCrop(objectUrl);
      setCropDialogOpen(true);
    } catch (error: any) {
      console.error('Image compression failed:', error);
      toast({
        title: "Processing failed",
        description: error.message || "Failed to process the image",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
    }
  };

  // Function to handle crop complete
  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  // Function to create cropped image
  const createCroppedImage = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    
    try {
      const canvas = document.createElement('canvas');
      const image = new Image();
      image.src = imageToCrop;
      
      await new Promise((resolve) => {
        image.onload = resolve;
      });
      
      // Set canvas dimensions to the cropped size
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Draw the cropped image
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
      
      // Convert to blob
      const croppedImageBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.95);
      });
      
      // Create URL for preview
      const croppedImageUrl = URL.createObjectURL(croppedImageBlob);
      setPreviewUrl(croppedImageUrl);
      
      // Close the dialog
      setCropDialogOpen(false);
      
      // Upload the cropped image
      await uploadImage(croppedImageBlob);
      
    } catch (error) {
      console.error('Error creating cropped image:', error);
      toast({
        title: "Error",
        description: "Failed to crop the image.",
        variant: "destructive"
      });
    }
  };
  
  const uploadImage = async (fileBlob: Blob) => {
    setUploading(true);

    try {
      // We'll generate a unique filename to avoid collisions
      const fileName = `${studentId}_${Date.now()}.jpg`;
      const filePath = `${studentId}/${fileName}`;
      
      // Upload file to Supabase Storage
      const { error: uploadError, data } = await supabase.storage
        .from('student-avatars')
        .upload(filePath, fileBlob, {
          contentType: 'image/jpeg'
        });
        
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
    
    // Clean up object URLs to prevent memory leaks
    if (imageToCrop) {
      URL.revokeObjectURL(imageToCrop);
      setImageToCrop(null);
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  const cancelCrop = () => {
    setCropDialogOpen(false);
    if (imageToCrop) {
      URL.revokeObjectURL(imageToCrop);
      setImageToCrop(null);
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
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Processing... {processingProgress}%</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span>Upload Image</span>
            </>
          )}
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading || isProcessing}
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

      {compressionInfo && (
        <p className="text-xs text-muted-foreground text-center mt-2">
          {compressionInfo}
        </p>
      )}

      {/* Image Cropper Dialog */}
      <Dialog open={cropDialogOpen} onOpenChange={(open) => !open && cancelCrop()}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Crop Image</DialogTitle>
          </DialogHeader>
          
          <div className="mt-2">
            <div className="relative w-full h-[300px] mb-6">
              {imageToCrop && (
                <Cropper
                  image={imageToCrop}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm">Zoom</p>
                <p className="text-sm text-muted-foreground">{zoom.toFixed(1)}x</p>
              </div>
              <Slider 
                value={[zoom]} 
                min={1} 
                max={3} 
                step={0.1} 
                onValueChange={(value) => setZoom(value[0])} 
              />
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={cancelCrop}>Cancel</Button>
              <Button onClick={createCroppedImage}>Apply</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
