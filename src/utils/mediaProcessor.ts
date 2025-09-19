export interface MediaFile {
  file: File;
  preview?: string;
  type: 'image' | 'video';
  compressed?: File;
}

export interface ProcessedMedia {
  originalFile: File;
  processedFile: File;
  type: 'image' | 'video';
  preview?: string;
  thumbnail?: string;
}

export class MediaProcessor {
  private static readonly MAX_IMAGE_WIDTH = 1920;
  private static readonly MAX_IMAGE_HEIGHT = 1080;
  private static readonly IMAGE_QUALITY = 0.8;
  private static readonly THUMBNAIL_SIZE = 200;

  static async processFiles(files: File[]): Promise<ProcessedMedia[]> {
    const processed: ProcessedMedia[] = [];
    
    for (const file of files) {
      try {
        const type = file.type.startsWith('image/') ? 'image' : 'video';
        const processedMedia = await this.processFile(file, type);
        processed.push(processedMedia);
      } catch (error) {
        console.error('Error processing file:', file.name, error);
        // Include original file even if processing fails
        processed.push({
          originalFile: file,
          processedFile: file,
          type: file.type.startsWith('image/') ? 'image' : 'video'
        });
      }
    }
    
    return processed;
  }

  private static async processFile(file: File, type: 'image' | 'video'): Promise<ProcessedMedia> {
    if (type === 'image') {
      return await this.processImage(file);
    } else {
      return await this.processVideo(file);
    }
  }

  private static async processImage(file: File): Promise<ProcessedMedia> {
    return new Promise<ProcessedMedia>((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      img.onload = () => {
        try {
          // Calculate new dimensions
          let { width, height } = this.calculateImageDimensions(
            img.naturalWidth, 
            img.naturalHeight
          );

          // Set canvas dimensions
          canvas.width = width;
          canvas.height = height;

          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);
          
          canvas.toBlob(
            (compressedBlob) => {
              if (!compressedBlob) {
                reject(new Error('Failed to compress image'));
                return;
              }

              const compressedFile = new File(
                [compressedBlob],
                file.name,
                { type: file.type }
              );

              // Generate preview URL
              const preview = URL.createObjectURL(compressedBlob);

              resolve({
                originalFile: file,
                processedFile: compressedFile,
                type: 'image',
                preview
              });
            },
            file.type,
            this.IMAGE_QUALITY
          );
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  private static async processVideo(file: File): Promise<ProcessedMedia> {
    return new Promise<ProcessedMedia>((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      video.onloadedmetadata = () => {
        try {
          // Generate thumbnail at 1 second or beginning
          video.currentTime = Math.min(1, video.duration);
        } catch (error) {
          reject(error);
        }
      };

      video.onseeked = () => {
        try {
          // Create thumbnail
          canvas.width = this.THUMBNAIL_SIZE;
          canvas.height = (video.videoHeight / video.videoWidth) * this.THUMBNAIL_SIZE;
          
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob(
            (thumbnailBlob) => {
              let thumbnail: string | undefined;
              if (thumbnailBlob) {
                thumbnail = URL.createObjectURL(thumbnailBlob);
              }

              resolve({
                originalFile: file,
                processedFile: file, // Don't compress videos for now
                type: 'video',
                thumbnail
              });
            },
            'image/jpeg',
            0.7
          );
        } catch (error) {
          reject(error);
        }
      };

      video.onerror = () => reject(new Error('Failed to load video'));
      video.src = URL.createObjectURL(file);
    });
  }

  private static calculateImageDimensions(
    originalWidth: number, 
    originalHeight: number
  ): { width: number; height: number } {
    let width = originalWidth;
    let height = originalHeight;

    if (width > this.MAX_IMAGE_WIDTH) {
      height = (height * this.MAX_IMAGE_WIDTH) / width;
      width = this.MAX_IMAGE_WIDTH;
    }

    if (height > this.MAX_IMAGE_HEIGHT) {
      width = (width * this.MAX_IMAGE_HEIGHT) / height;
      height = this.MAX_IMAGE_HEIGHT;
    }

    return { width: Math.round(width), height: Math.round(height) };
  }

  static createPreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        resolve(url);
      } else if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        video.onloadedmetadata = () => {
          video.currentTime = 1;
        };

        video.onseeked = () => {
          canvas.width = 200;
          canvas.height = (video.videoHeight / video.videoWidth) * 200;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob));
            } else {
              reject(new Error('Failed to create video thumbnail'));
            }
          });
        };

        video.src = URL.createObjectURL(file);
      } else {
        reject(new Error('Unsupported file type'));
      }
    });
  }

  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}