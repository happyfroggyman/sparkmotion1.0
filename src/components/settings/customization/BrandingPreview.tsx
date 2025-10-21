import { Card } from "@/components/ui/card";

interface BrandingPreviewProps {
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  backgroundImageUrl: string | null;
  backgroundTransparency?: number;
}

export function BrandingPreview({
  primaryColor,
  secondaryColor,
  logoUrl,
  backgroundImageUrl,
  backgroundTransparency = 0,
}: BrandingPreviewProps) {
  // Calculate opacity: 0% transparency = 1 opacity, 100% transparency = 0.3 opacity
  const backgroundOpacity = 1 - (backgroundTransparency / 100) * 0.7;
  return (
    <Card className="p-4">
      <h3 className="text-lg font-semibold mb-4">Preview</h3>
      <div
        className="relative rounded-lg overflow-hidden border aspect-video"
        style={{
          backgroundImage: backgroundImageUrl ? `url(${backgroundImageUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundColor: !backgroundImageUrl ? primaryColor : undefined,
          opacity: backgroundImageUrl ? backgroundOpacity : 1,
        }}
      >
        {/* Header preview */}
        <div className="p-4 flex items-center justify-between bg-background/80 backdrop-blur-sm">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="h-8 object-contain" />
          ) : (
            <div className="h-8 w-32 bg-muted rounded" />
          )}
          <div className="h-8 w-24 bg-muted rounded" />
        </div>

        {/* Content preview */}
        <div className="p-4 space-y-4">
          <div
            className="p-4 rounded-lg text-white"
            style={{ backgroundColor: secondaryColor }}
          >
            <div className="h-4 w-3/4 bg-white/20 rounded mb-2" />
            <div className="h-3 w-1/2 bg-white/20 rounded" />
          </div>

          <div
            className="p-4 rounded-lg text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="h-4 w-2/3 bg-white/20 rounded mb-2" />
            <div className="h-3 w-1/3 bg-white/20 rounded" />
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2 text-center">
        This is a simplified preview of how your branding will appear
      </p>
    </Card>
  );
}
