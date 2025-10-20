import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload, X, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { uploadBrandingImage, deleteBrandingImage } from "@/utils/brandingUtils";

interface ImageUploaderProps {
  label: string;
  description?: string;
  recommendedDimensions?: string;
  currentImageUrl: string | null;
  imageType: "logo" | "background" | "splash";
  gymId: string;
  onImageUploaded: (url: string) => void;
  onImageDeleted: () => void;
}

export function ImageUploader({
  label,
  description,
  recommendedDimensions,
  currentImageUrl,
  imageType,
  gymId,
  onImageUploaded,
  onImageDeleted,
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const url = await uploadBrandingImage(file, imageType, gymId);
      
      // Delete old image if exists
      if (currentImageUrl) {
        await deleteBrandingImage(currentImageUrl, imageType);
      }
      
      onImageUploaded(url);
      toast({
        title: "Image uploaded",
        description: "Your image has been uploaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload image",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDelete = async () => {
    if (!currentImageUrl) return;

    try {
      await deleteBrandingImage(currentImageUrl, imageType);
      onImageDeleted();
      toast({
        title: "Image deleted",
        description: "Your image has been removed successfully.",
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Failed to delete image",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      {recommendedDimensions && (
        <p className="text-xs text-muted-foreground">
          Recommended: {recommendedDimensions}
        </p>
      )}

      {currentImageUrl ? (
        <div className="relative inline-block">
          <img
            src={currentImageUrl}
            alt={label}
            className="max-w-xs max-h-40 rounded-lg border"
          />
          <Button
            size="icon"
            variant="destructive"
            className="absolute top-2 right-2"
            onClick={handleDelete}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="border-2 border-dashed rounded-lg p-8 text-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
