import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { X, FileImage, FileVideo } from 'lucide-react';

interface MediaFile {
  file: File;
  preview?: string;
  type: 'image' | 'video';
}

interface MediaPreviewProps {
  mediaFiles: MediaFile[];
  onRemove: (index: number) => void;
  onSend: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({
  mediaFiles,
  onRemove,
  onSend,
  onCancel,
  loading = false
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (mediaFiles.length === 0) return null;

  return (
    <Card className="mb-4">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">
              {mediaFiles.length} file{mediaFiles.length > 1 ? 's' : ''} selected
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="grid gap-2">
            {mediaFiles.map((mediaFile, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-2 rounded-lg border bg-muted/20"
              >
                <div className="flex-shrink-0">
                  {mediaFile.type === 'image' ? (
                    mediaFile.preview ? (
                      <img
                        src={mediaFile.preview}
                        alt="Preview"
                        className="w-12 h-12 object-cover rounded"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                        <FileImage className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )
                  ) : (
                    <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                      <FileVideo className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {mediaFile.file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(mediaFile.file.size)}
                  </p>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(index)}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2 pt-2">
            <Button
              onClick={onSend}
              disabled={loading}
              className="flex-1"
            >
              {loading ? 'Sending...' : 'Send'}
            </Button>
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};