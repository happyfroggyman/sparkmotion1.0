export interface CompressionOptions {
  maxSizeBytes?: number;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  onProgress?: (progress: number) => void;
}

export interface CompressionResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

/**
 * Progressive image compression utility that automatically adjusts quality based on file size
 */
export class ImageCompressor {
  private static readonly MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
  private static readonly MAX_DIMENSION = 2048; // Maximum width/height
  
  /**
   * Validates if a file meets the size and type requirements
   */
  static validateFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: 'Please select an image file' };
    }

    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return { 
        valid: false, 
        error: `File size too large. Maximum size is ${Math.round(this.MAX_FILE_SIZE / (1024 * 1024))}MB` 
      };
    }

    return { valid: true };
  }

  /**
   * Gets the appropriate compression quality based on file size
   */
  private static getCompressionQuality(fileSizeBytes: number): number {
    const sizeMB = fileSizeBytes / (1024 * 1024);
    
    if (sizeMB < 2) return 0.95; // Highest quality for small files
    if (sizeMB < 5) return 0.85; // Good quality for medium files
    if (sizeMB < 8) return 0.7;  // Moderate compression for large files
    return 0.6; // Higher compression for very large files
  }

  /**
   * Loads an image file and returns an HTMLImageElement
   */
  private static loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Resizes an image if it exceeds maximum dimensions
   */
  private static getOptimalDimensions(
    originalWidth: number, 
    originalHeight: number,
    maxWidth: number = this.MAX_DIMENSION,
    maxHeight: number = this.MAX_DIMENSION
  ): { width: number; height: number; resized: boolean } {
    if (originalWidth <= maxWidth && originalHeight <= maxHeight) {
      return { width: originalWidth, height: originalHeight, resized: false };
    }

    const aspectRatio = originalWidth / originalHeight;
    let newWidth = originalWidth;
    let newHeight = originalHeight;

    if (originalWidth > maxWidth) {
      newWidth = maxWidth;
      newHeight = newWidth / aspectRatio;
    }

    if (newHeight > maxHeight) {
      newHeight = maxHeight;
      newWidth = newHeight * aspectRatio;
    }

    return { 
      width: Math.round(newWidth), 
      height: Math.round(newHeight), 
      resized: true 
    };
  }

  /**
   * Compresses an image file with automatic quality adjustment
   */
  static async compressImage(
    file: File, 
    options: CompressionOptions = {}
  ): Promise<CompressionResult> {
    const {
      maxSizeBytes = this.MAX_FILE_SIZE,
      maxWidth = this.MAX_DIMENSION,
      maxHeight = this.MAX_DIMENSION,
      quality,
      onProgress
    } = options;

    // Validate file first
    const validation = this.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    onProgress?.(10);

    // Load the image
    const img = await this.loadImage(file);
    onProgress?.(30);

    // Calculate optimal dimensions
    const { width, height, resized } = this.getOptimalDimensions(
      img.naturalWidth, 
      img.naturalHeight, 
      maxWidth, 
      maxHeight
    );

    onProgress?.(50);

    // Create canvas and draw the image
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Could not get canvas context');
    }

    canvas.width = width;
    canvas.height = height;

    // Use high-quality image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Draw the image
    ctx.drawImage(img, 0, 0, width, height);
    onProgress?.(70);

    // Determine compression quality
    const compressionQuality = quality || this.getCompressionQuality(file.size);

    // Determine output format - preserve PNG for transparency
    const isPng = file.type === 'image/png';
    const outputFormat = isPng ? 'image/png' : 'image/jpeg';
    
    // Create blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Failed to create compressed image'));
          }
        },
        outputFormat,
        compressionQuality
      );
    });

    onProgress?.(100);

    // Clean up
    URL.revokeObjectURL(img.src);

    const compressionRatio = ((file.size - blob.size) / file.size) * 100;

    return {
      blob,
      originalSize: file.size,
      compressedSize: blob.size,
      compressionRatio: Math.max(0, compressionRatio)
    };
  }

  /**
   * Formats file size for display
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Gets compression info text for user feedback
   */
  static getCompressionInfo(result: CompressionResult): string {
    const originalSize = this.formatFileSize(result.originalSize);
    const compressedSize = this.formatFileSize(result.compressedSize);
    
    if (result.compressionRatio > 5) {
      return `Compressed from ${originalSize} to ${compressedSize} (${Math.round(result.compressionRatio)}% reduction)`;
    }
    
    return `Processing complete (${compressedSize})`;
  }
}