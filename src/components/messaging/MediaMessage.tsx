import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, FileImage, FileVideo, Play, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { MediaStorageService } from '@/services/mediaStorageService';

interface MediaMessageProps {
  mediaUrl: string;
  mediaType: 'image' | 'video';
  filename?: string;
  fileSize?: number;
  thumbnailUrl?: string;
  className?: string;
}

export const MediaMessage: React.FC<MediaMessageProps> = ({
  mediaUrl,
  mediaType,
  filename,
  fileSize,
  thumbnailUrl,
  className = ''
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(mediaUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `media-${Date.now()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: 'Download failed',
        description: 'Could not download the file. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleImageLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleImageError = async () => {
    setIsLoading(false);
    
    // Try to generate a signed URL as fallback if we haven't tried yet
    if (!fallbackUrl && mediaUrl.includes('/storage/v1/object/public/message-media/')) {
      try {
        const filePath = MediaStorageService.getFilePathFromUrl(mediaUrl);
        if (filePath) {
          const { data, error } = await supabase.storage
            .from('message-media')
            .createSignedUrl(filePath, 3600);
          
          if (!error && data.signedUrl) {
            setFallbackUrl(data.signedUrl);
            setIsLoading(true); // Try loading again
            return;
          }
        }
      } catch (error) {
        console.error('Failed to generate signed URL fallback:', error);
      }
    }
    
    setHasError(true);
  };

  if (hasError) {
    return (
      <div className={`flex items-center gap-2 p-3 rounded-lg border bg-muted/20 ${className}`}>
        {mediaType === 'image' ? (
          <FileImage className="h-8 w-8 text-muted-foreground" />
        ) : (
          <FileVideo className="h-8 w-8 text-muted-foreground" />
        )}
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">
            {filename || 'Media file'}
          </p>
          <p className="text-xs text-muted-foreground">
            Failed to load • {formatFileSize(fileSize)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          className="h-8 w-8 p-0"
        >
          <Download className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (mediaType === 'image') {
    return (
      <>
        <div className={`relative group cursor-pointer ${className}`}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-muted/20 rounded-lg">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          <img
            src={fallbackUrl || thumbnailUrl || mediaUrl}
            alt={filename || 'Image'}
            onLoad={handleImageLoad}
            onError={handleImageError}
            onClick={() => setIsFullscreen(true)}
            className={`max-w-xs max-h-64 rounded-lg object-cover ${
              isLoading ? 'opacity-0' : 'opacity-100'
            } transition-opacity`}
          />
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleDownload();
              }}
              className="h-8 w-8 p-0"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
          {filename && (
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {filename} • {formatFileSize(fileSize)}
            </p>
          )}
        </div>

        <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
          <DialogContent className="max-w-4xl max-h-[85vh] p-6 flex items-center justify-center !grid-cols-1">
            <DialogTitle className="sr-only">
              {filename || 'Image preview'}
            </DialogTitle>
            <img
              src={fallbackUrl || mediaUrl}
              alt={filename || 'Image'}
              className="max-w-[85vw] max-h-[75vh] w-auto h-auto object-contain rounded-lg"
            />
          </DialogContent>
        </Dialog>
      </>
    );
  }

  if (mediaType === 'video') {
    return (
      <div className={`relative group ${className}`}>
        <video
          controls
          className="max-w-xs max-h-64 rounded-lg"
          poster={thumbnailUrl}
          preload="metadata"
        >
          <source src={mediaUrl} />
          Your browser does not support the video tag.
        </video>
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownload}
            className="h-8 w-8 p-0"
          >
            <Download className="h-4 w-4" />
          </Button>
        </div>
        {filename && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {filename} • {formatFileSize(fileSize)}
          </p>
        )}
      </div>
    );
  }

  return null;
};