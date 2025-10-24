import { supabase } from "@/integrations/supabase/client";
import { ImageCompressor } from "./imageCompression";

export async function uploadBrandingImage(
  file: File,
  type: "logo" | "background" | "splash",
  gymId: string
): Promise<string> {
  // Validate file
  const validation = ImageCompressor.validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Compress image
  const maxSizeBytes = type === "background" ? 1 * 1024 * 1024 : type === "logo" ? 0.2 * 1024 * 1024 : 0.5 * 1024 * 1024;
  const maxDimension = type === "background" ? 1500 : type === "logo" ? 500 : 1000;
  
  const compressionOptions = {
    maxSizeBytes,
    maxWidth: maxDimension,
    maxHeight: maxDimension,
    quality: 0.9,
  };

  const result = await ImageCompressor.compressImage(file, compressionOptions);

  // Determine bucket
  const bucketMap = {
    logo: "portal-logos",
    background: "portal-backgrounds",
    splash: "portal-splash-images",
  };
  const bucket = bucketMap[type];

  // Create file path
  const fileExt = file.name.split(".").pop();
  const fileName = `${gymId}/${Date.now()}.${fileExt}`;

  // Upload to Supabase storage
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, result.blob, {
      contentType: file.type,
      upsert: true,
    });

  if (error) throw error;

  // Get public URL
  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);

  return urlData.publicUrl;
}

export async function deleteBrandingImage(url: string, type: "logo" | "background" | "splash") {
  if (!url) return;

  const bucketMap = {
    logo: "portal-logos",
    background: "portal-backgrounds",
    splash: "portal-splash-images",
  };
  const bucket = bucketMap[type];

  // Extract file path from URL
  const urlParts = url.split(`${bucket}/`);
  if (urlParts.length < 2) return;

  const filePath = urlParts[1];

  const { error } = await supabase.storage.from(bucket).remove([filePath]);

  if (error) {
    console.error("Error deleting image:", error);
  }
}

export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-F]{6}$/i.test(color);
}

export function applyBrandingToDocument(branding: {
  primary_color: string;
  secondary_color: string;
  mobile_color: string;
}) {
  const root = document.documentElement;

  const hasValidPrimary = isValidHexColor(branding.primary_color);
  const hasValidSecondary = isValidHexColor(branding.secondary_color);
  const hasValidMobile = isValidHexColor(branding.mobile_color);

  // Apply HSL values only when colors are valid hex; otherwise, clear overrides to use defaults
  if (hasValidPrimary) {
    const primaryHsl = hexToHsl(branding.primary_color);
    root.style.setProperty("--primary", primaryHsl);
    root.style.setProperty("--portal-primary", branding.primary_color);
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--portal-primary");
  }

  if (hasValidSecondary) {
    const secondaryHsl = hexToHsl(branding.secondary_color);
    root.style.setProperty("--secondary", secondaryHsl);
    root.style.setProperty("--portal-secondary", branding.secondary_color);
  } else {
    root.style.removeProperty("--secondary");
    root.style.removeProperty("--portal-secondary");
  }

  if (hasValidMobile) {
    root.style.setProperty("--portal-mobile", branding.mobile_color);
  } else {
    root.style.removeProperty("--portal-mobile");
  }
}

export function resetBrandingToDefault() {
  const root = document.documentElement;
  ["--primary", "--secondary", "--portal-primary", "--portal-secondary", "--portal-mobile"].forEach((v) =>
    root.style.removeProperty(v)
  );
}

function hexToHsl(hex: string): string {
  // Remove the hash if present
  hex = hex.replace(/^#/, '');
  
  // Parse the hex values
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  
  // Convert to degrees and percentages
  h = Math.round(h * 360);
  s = Math.round(s * 100);
  l = Math.round(l * 100);
  
  return `${h} ${s}% ${l}%`;
}
