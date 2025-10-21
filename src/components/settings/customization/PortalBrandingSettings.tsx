import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Loader2 } from "lucide-react";
import { ColorPicker } from "./ColorPicker";
import { ImageUploader } from "./ImageUploader";
import { BrandingPreview } from "./BrandingPreview";
import { useBranding } from "@/hooks/useBranding";
import { useAuth } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function PortalBrandingSettings() {
  const { user } = useAuth();
  const gymId = user?.user_metadata?.gym_id;
  const { branding, isLoading, updateBranding, isUpdating } = useBranding(gymId);

  const [primaryColor, setPrimaryColor] = useState("#1E40AF");
  const [secondaryColor, setSecondaryColor] = useState("#DC2626");
  const [mobileColor, setMobileColor] = useState("#1E40AF");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [backgroundImageUrl, setBackgroundImageUrl] = useState<string | null>(null);
  const [backgroundTransparency, setBackgroundTransparency] = useState(0);
  const [splashImageUrl, setSplashImageUrl] = useState<string | null>(null);
  const [splashTitle, setSplashTitle] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (branding) {
      setPrimaryColor(branding.primary_color);
      setSecondaryColor(branding.secondary_color);
      setMobileColor(branding.mobile_color);
      setLogoUrl(branding.logo_url);
      setBackgroundImageUrl(branding.background_image_url);
      setBackgroundTransparency(branding.background_transparency);
      setSplashImageUrl(branding.splash_image_url);
      setSplashTitle(branding.splash_title || "");
    }
  }, [branding]);

  useEffect(() => {
    if (branding) {
      const changed =
        primaryColor !== branding.primary_color ||
        secondaryColor !== branding.secondary_color ||
        mobileColor !== branding.mobile_color ||
        logoUrl !== branding.logo_url ||
        backgroundImageUrl !== branding.background_image_url ||
        backgroundTransparency !== branding.background_transparency ||
        splashImageUrl !== branding.splash_image_url ||
        splashTitle !== (branding.splash_title || "");
      setHasChanges(changed);
    }
  }, [
    branding,
    primaryColor,
    secondaryColor,
    mobileColor,
    logoUrl,
    backgroundImageUrl,
    backgroundTransparency,
    splashImageUrl,
    splashTitle,
  ]);

  const handleSave = () => {
    updateBranding({
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      mobile_color: mobileColor,
      logo_url: logoUrl,
      background_image_url: backgroundImageUrl,
      background_transparency: backgroundTransparency,
      splash_image_url: splashImageUrl,
      splash_title: splashTitle || null,
    });
    setHasChanges(false);
  };

  const handleReset = () => {
    if (branding) {
      setPrimaryColor(branding.primary_color);
      setSecondaryColor(branding.secondary_color);
      setMobileColor(branding.mobile_color);
      setLogoUrl(branding.logo_url);
      setBackgroundImageUrl(branding.background_image_url);
      setBackgroundTransparency(branding.background_transparency);
      setSplashImageUrl(branding.splash_image_url);
      setSplashTitle(branding.splash_title || "");
      setHasChanges(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!gymId || !branding) {
    return (
      <div className="text-center p-12">
        <p className="text-muted-foreground">Unable to load branding settings.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Color Customization */}
          <Card>
            <CardHeader>
              <CardTitle>Brand Colors</CardTitle>
              <CardDescription>
                Choose colors that align with your business identity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ColorPicker
                label="Primary Brand Color"
                value={primaryColor}
                onChange={setPrimaryColor}
                description="Used for larger sections and main design elements"
              />
              <ColorPicker
                label="Secondary Brand Color"
                value={secondaryColor}
                onChange={setSecondaryColor}
                description="Accent color to strengthen branding"
              />
              <ColorPicker
                label="Mobile Brand Color"
                value={mobileColor}
                onChange={setMobileColor}
                description="Color theme for mobile app"
              />
            </CardContent>
          </Card>

          {/* Logo & Images */}
          <Card>
            <CardHeader>
              <CardTitle>Visual Assets</CardTitle>
              <CardDescription>
                Upload images to customize your portal's appearance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ImageUploader
                label="Logo"
                description="Your gym's logo"
                recommendedDimensions="500px W"
                currentImageUrl={logoUrl}
                imageType="logo"
                gymId={gymId}
                onImageUploaded={setLogoUrl}
                onImageDeleted={() => setLogoUrl(null)}
              />

              <Separator />

              <ImageUploader
                label="Background Image"
                description="Background for login and navigation screens"
                recommendedDimensions="1500px W x 1000px H"
                currentImageUrl={backgroundImageUrl}
                imageType="background"
                gymId={gymId}
                onImageUploaded={setBackgroundImageUrl}
                onImageDeleted={() => setBackgroundImageUrl(null)}
              />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="transparency">Background Transparency</Label>
                  <span className="text-sm text-muted-foreground">{backgroundTransparency}%</span>
                </div>
                <Slider
                  id="transparency"
                  value={[backgroundTransparency]}
                  onValueChange={(value) => setBackgroundTransparency(value[0])}
                  min={0}
                  max={100}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  0% = No transparency (solid background) | 100% = Full transparency (dimmed background)
                </p>
              </div>

              <Separator />

              <ImageUploader
                label="Default Splash Image"
                description="Shown when no news/announcements are available"
                currentImageUrl={splashImageUrl}
                imageType="splash"
                gymId={gymId}
                onImageUploaded={setSplashImageUrl}
                onImageDeleted={() => setSplashImageUrl(null)}
              />

              <div className="space-y-2">
                <Label htmlFor="splash-title">Splash Title</Label>
                <Input
                  id="splash-title"
                  value={splashTitle}
                  onChange={(e) => setSplashTitle(e.target.value)}
                  placeholder="Welcome to our gym!"
                  maxLength={100}
                />
                <p className="text-xs text-muted-foreground">
                  Custom text overlay on the splash image
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        <div className="space-y-6">
          <BrandingPreview
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            logoUrl={logoUrl}
            backgroundImageUrl={backgroundImageUrl}
            backgroundTransparency={backgroundTransparency}
          />

          <Card>
            <CardContent className="pt-6">
              <div className="flex gap-2">
                <Button
                  onClick={handleSave}
                  disabled={!hasChanges || isUpdating}
                  className="flex-1"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" disabled={!hasChanges}>
                      Reset
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Reset changes?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will discard all unsaved changes and restore your previous branding settings.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleReset}>Reset</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
