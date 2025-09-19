import { supabase } from '@/integrations/supabase/client';
import { v4 as uuidv4 } from 'uuid';

export interface MediaUploadResult {
  url: string;
  filename: string;
  size: number;
  thumbnailUrl?: string;
}

export class MediaStorageService {
  private static readonly BUCKET_NAME = 'message-media';

  static async uploadMedia(
    file: File,
    userId: string,
    gymId: string,
    thumbnail?: File
  ): Promise<MediaUploadResult> {
    try {
      const fileId = uuidv4();
      const fileExtension = file.name.split('.').pop() || '';
      const filename = `${fileId}.${fileExtension}`;
      const filePath = `${userId}/${gymId}/${filename}`;

      // Upload main file
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          contentType: file.type || 'image/jpeg',
          cacheControl: '3600'
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath);

      let thumbnailUrl: string | undefined;

      // Upload thumbnail if provided
      if (thumbnail) {
        const thumbnailExtension = thumbnail.name.split('.').pop() || 'jpg';
        const thumbnailFilename = `${fileId}_thumb.${thumbnailExtension}`;
        const thumbnailPath = `${userId}/${gymId}/thumbnails/${thumbnailFilename}`;

        const { error: thumbnailError } = await supabase.storage
          .from(this.BUCKET_NAME)
          .upload(thumbnailPath, thumbnail, {
            contentType: thumbnail.type || 'image/jpeg',
            cacheControl: '3600'
          });

        if (!thumbnailError) {
          const { data: thumbnailUrlData } = supabase.storage
            .from(this.BUCKET_NAME)
            .getPublicUrl(thumbnailPath);
          
          thumbnailUrl = thumbnailUrlData.publicUrl;
        }
      }

      return {
        url: urlData.publicUrl,
        filename: file.name,
        size: file.size,
        thumbnailUrl
      };
    } catch (error) {
      console.error('Media upload error:', error);
      throw error;
    }
  }

  static async uploadMultipleMedia(
    files: File[],
    userId: string,
    gymId: string,
    thumbnails?: File[]
  ): Promise<MediaUploadResult[]> {
    const results: MediaUploadResult[] = [];
    
    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.uploadMedia(
          files[i],
          userId,
          gymId,
          thumbnails?.[i]
        );
        results.push(result);
      } catch (error) {
        console.error(`Failed to upload file ${files[i].name}:`, error);
        // Continue with other files even if one fails
      }
    }

    return results;
  }

  static async deleteMedia(filePath: string): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([filePath]);

      if (error) {
        throw new Error(`Delete failed: ${error.message}`);
      }
    } catch (error) {
      console.error('Media delete error:', error);
      throw error;
    }
  }

  static getFilePathFromUrl(url: string): string {
    // Extract file path from Supabase public URL
    const urlParts = url.split(`/storage/v1/object/public/${this.BUCKET_NAME}/`);
    return urlParts[1] || '';
  }
}