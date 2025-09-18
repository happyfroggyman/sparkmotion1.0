import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, Crop, Save, X, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import ReactCrop, { Crop as CropType, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { ImageCompressor } from '@/utils/imageCompression';

interface EditStudentPhotoDialogProps {
  studentId: string;
  studentName: string;
  currentAvatarUrl?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
}

export function EditStudentPhotoDialog({
  studentId,
  studentName,
  currentAvatarUrl,
  isOpen,
  onClose,
}: EditStudentPhotoDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [crop, setCrop] = useState<CropType>({
    unit: '%',
    width: 90,
    height: 90,
    x: 5,
    y: 5,
  });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [showCropper, setShowCropper] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (croppedImageBlob: Blob) => {
      console.log('Starting photo upload for student:', studentId);
      
      // Create a unique filename
      const fileExtension = selectedFile?.type.includes('png') ? 'png' : 'jpg';
      const fileName = `${studentId}/profile-${Date.now()}.${fileExtension}`;
      
      console.log('Uploading to path:', fileName);
      
      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('student-photos')
        .upload(fileName, croppedImageBlob, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }

      // Get public URL
      const { data } = supabase.storage
        .from('student-photos')
        .getPublicUrl(fileName);

      console.log('Public URL:', data.publicUrl);

      // Update student record with new avatar URL
      const { error: updateError } = await supabase
        .from('students')
        .update({ avatar_url: data.publicUrl })
        .eq('id', studentId);

      if (updateError) {
        console.error('Update error:', updateError);
        throw updateError;
      }

      return data.publicUrl;
    },
    onSuccess: (avatarUrl) => {
      console.log('Photo upload successful:', avatarUrl);
      toast({
        title: 'Success',
        description: 'Student photo updated successfully',
      });
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['staff-students'] });
      
      handleClose();
    },
    onError: (error) => {
      console.error('Photo upload failed:', error);
      toast({
        title: 'Error',
        description: 'Failed to update student photo. Please try again.',
        variant: 'destructive',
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
        title: 'Invalid file',
        description: validation.error,
        variant: 'destructive',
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

      // Create a new File from the compressed blob for compatibility
      const compressedFile = new File([result.blob], file.name, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });

      setSelectedFile(compressedFile);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrl(reader.result as string);
        setShowCropper(true);
      };
      reader.readAsDataURL(result.blob);
    } catch (error: any) {
      console.error('Image compression failed:', error);
      toast({
        title: 'Processing failed',
        description: error.message || 'Failed to process the image',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
    }
  };

  const getCroppedImg = (image: HTMLImageElement, pixelCrop: PixelCrop): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    ctx.drawImage(
      image,
      pixelCrop.x * scaleX,
      pixelCrop.y * scaleY,
      pixelCrop.width * scaleX,
      pixelCrop.height * scaleY,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        }
      }, 'image/jpeg', 0.95);
    });
  };

  const handleSave = async () => {
    if (!completedCrop || !imgRef.current || !selectedFile) {
      toast({
        title: 'Error',
        description: 'Please select and crop an image',
        variant: 'destructive',
      });
      return;
    }

    try {
      console.log('Creating cropped image...');
      const croppedImageBlob = await getCroppedImg(imgRef.current, completedCrop);
      console.log('Cropped image created, starting upload...');
      await uploadMutation.mutateAsync(croppedImageBlob);
    } catch (error) {
      console.error('Error processing image:', error);
      toast({
        title: 'Error',
        description: 'Failed to process image',
        variant: 'destructive',
      });
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setShowCropper(false);
    setCrop({
      unit: '%',
      width: 90,
      height: 90,
      x: 5,
      y: 5,
    });
    setCompletedCrop(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Student Photo</DialogTitle>
          <DialogDescription>
            Upload and crop a new profile picture for {studentName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Photo */}
          <div className="flex flex-col items-center space-y-2">
            <Avatar className="h-24 w-24">
              <AvatarImage src={currentAvatarUrl} alt={studentName} />
              <AvatarFallback className="text-lg">
                {getInitials(studentName)}
              </AvatarFallback>
            </Avatar>
            <p className="text-sm text-muted-foreground">Current photo</p>
          </div>

          {/* File Upload */}
          <div className="space-y-4">
            <div className="flex items-center justify-center">
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="gap-2"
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
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* Image Cropper */}
            {showCropper && previewUrl && (
              <div className="space-y-4">
                <div className="flex items-center justify-center">
                  <div className="max-w-full max-h-64 overflow-hidden">
                    <ReactCrop
                      crop={crop}
                      onChange={(_, percentCrop) => setCrop(percentCrop)}
                      onComplete={(c) => setCompletedCrop(c)}
                      aspect={1}
                      className="max-w-full"
                    >
                      <img
                        ref={imgRef}
                        src={previewUrl}
                        alt="Crop preview"
                        className="max-w-full h-auto"
                        onLoad={() => {
                          console.log('Image loaded for cropping');
                        }}
                      />
                    </ReactCrop>
                  </div>
                </div>
                
                <div className="flex justify-center space-x-2">
                  <Button
                    onClick={handleSave}
                    disabled={uploadMutation.isPending || isProcessing}
                    className="gap-2"
                  >
                    <Save className="h-4 w-4" />
                    {uploadMutation.isPending ? 'Saving...' : 'Save Photo'}
                  </Button>
                  <Button
                    onClick={() => setShowCropper(false)}
                    variant="outline"
                    className="gap-2"
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>• Accepted formats: JPG, PNG</p>
            <p>• Maximum file size: 10MB</p>
            <p>• Square images work best</p>
            {compressionInfo && (
              <p>• {compressionInfo}</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}