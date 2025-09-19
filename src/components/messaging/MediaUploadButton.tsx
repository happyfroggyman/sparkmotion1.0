import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ImageIcon, VideoIcon, Upload, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface MediaUploadButtonProps {
  onMediaSelect: (files: File[]) => void;
  disabled?: boolean;
  loading?: boolean;
  accept?: string;
  multiple?: boolean;
}

export const MediaUploadButton: React.FC<MediaUploadButtonProps> = ({
  onMediaSelect,
  disabled = false,
  loading = false,
  accept = "image/*,video/*",
  multiple = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  const MAX_FILES = 5;

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: 'File too large',
        description: `${file.name} is larger than 50MB. Please choose a smaller file.`,
        variant: 'destructive',
      });
      return false;
    }

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (!isImage && !isVideo) {
      toast({
        title: 'Invalid file type',
        description: `${file.name} is not a supported image or video file.`,
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length === 0) return;
    
    if (files.length > MAX_FILES) {
      toast({
        title: 'Too many files',
        description: `You can only upload up to ${MAX_FILES} files at once.`,
        variant: 'destructive',
      });
      return;
    }

    const validFiles = files.filter(validateFile);
    
    if (validFiles.length > 0) {
      onMediaSelect(validFiles);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="hidden"
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleButtonClick}
        disabled={disabled || loading}
        className="h-8 w-8 p-0"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
      </Button>
    </>
  );
};