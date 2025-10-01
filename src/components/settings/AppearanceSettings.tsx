
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { useLayout } from "@/contexts/LayoutContext";
import { Moon, Sun, LayoutGrid, Layers, AlignJustify, Palette, Sparkles, Pipette } from "lucide-react";
import { CustomColorPicker } from "./CustomColorPicker";
import { ColorPreview } from "./ColorPreview";

export function AppearanceSettings() {
  const { toast } = useToast();
  const { theme, setTheme, colorScheme, setColorScheme, customColors, setCustomColors } = useTheme();
  const { density, setDensity } = useLayout();
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState({
    fontSize: "medium",
  });

  const defaultColors = {
    primary: "262 83% 58%",
    secondary: "217 91% 60%",
    accent: "280 89% 65%",
    sidebarBackground: "262 83% 58%",
    sidebarForeground: "0 0% 100%",
    sidebarAccent: "0 0% 100%",
  };

  const handleThemeChange = (value: string) => {
    // Update theme in ThemeContext
    setTheme(value as "light" | "dark");
  };

  const handleColorSchemeChange = (value: string) => {
    // Update color scheme in ThemeContext
    setColorScheme(value as "brand" | "basic" | "custom");
  };

  const handleCustomColorChange = (colorKey: keyof typeof customColors, value: string) => {
    setCustomColors({
      ...customColors,
      [colorKey]: value,
    });
  };

const handleResetColor = (colorKey: keyof typeof customColors) => {
  const fallback = (defaultColors as any)[colorKey] ?? "262 83% 58%";
  setCustomColors({
    ...customColors,
    [colorKey]: fallback,
  });
};

  const handleDensityChange = (value: string) => {
    // Update density in LayoutContext
    setDensity(value as "compact" | "comfortable" | "expanded");
  };

  const handleFontSizeChange = (value: string) => {
    setSettings({
      ...settings,
      fontSize: value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // This would typically save a database or local storage
    setTimeout(() => {
      toast({
        title: "Appearance settings updated",
        description: "Your appearance preferences have been saved.",
      });
      setIsLoading(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Appearance Settings</h3>
        <p className="text-sm text-muted-foreground">
          Customize how SparkMotion looks and feels.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Theme</Label>
            <RadioGroup
              value={theme}
              onValueChange={handleThemeChange}
              className="flex flex-col space-y-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="light" id="theme-light" />
                <Label htmlFor="theme-light" className="font-normal flex items-center gap-2">
                  <Sun className="h-4 w-4" />
                  Light
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="dark" id="theme-dark" />
                <Label htmlFor="theme-dark" className="font-normal flex items-center gap-2">
                  <Moon className="h-4 w-4" />
                  Dark
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label>Color Scheme</Label>
            <RadioGroup
              value={colorScheme}
              onValueChange={handleColorSchemeChange}
              className="flex flex-col space-y-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="brand" id="color-brand" />
                <Label htmlFor="color-brand" className="font-normal flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Brand Colors (Default)
                  <span className="text-xs text-muted-foreground">- Colorful gradients</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="basic" id="color-basic" />
                <Label htmlFor="color-basic" className="font-normal flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Basic Colors
                  <span className="text-xs text-muted-foreground">- Neutral grays and blues</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="custom" id="color-custom" />
                <Label htmlFor="color-custom" className="font-normal flex items-center gap-2">
                  <Pipette className="h-4 w-4" />
                  Custom Colors
                  <span className="text-xs text-muted-foreground">- Pick any color</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {colorScheme === "custom" && (
            <div className="space-y-6 pt-4 border-t">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Main Colors</h4>
                  <CustomColorPicker
                    label="Primary Color"
                    color={customColors.primary ?? defaultColors.primary}
                    onChange={(value) => handleCustomColorChange("primary", value)}
                    onReset={() => handleResetColor("primary")}
                  />
                  
                  <CustomColorPicker
                    label="Secondary Color"
                    color={customColors.secondary ?? defaultColors.secondary}
                    onChange={(value) => handleCustomColorChange("secondary", value)}
                    onReset={() => handleResetColor("secondary")}
                  />
                  
                  <CustomColorPicker
                    label="Accent Color"
                    color={customColors.accent ?? defaultColors.accent}
                    onChange={(value) => handleCustomColorChange("accent", value)}
                    onReset={() => handleResetColor("accent")}
                  />
                  </div>

                  <div className="space-y-4 pt-4 border-t">
                    <h4 className="text-sm font-medium">Sidebar Colors</h4>
                    <CustomColorPicker
                      label="Sidebar Background"
                      color={customColors.sidebarBackground ?? defaultColors.sidebarBackground}
                      onChange={(value) => handleCustomColorChange("sidebarBackground", value)}
                      onReset={() => handleResetColor("sidebarBackground")}
                    />
                    <CustomColorPicker
                      label="Sidebar Text"
                      color={customColors.sidebarForeground ?? defaultColors.sidebarForeground}
                      onChange={(value) => handleCustomColorChange("sidebarForeground", value)}
                      onReset={() => handleResetColor("sidebarForeground")}
                    />
                    <CustomColorPicker
                      label="Sidebar Active/Accent"
                      color={customColors.sidebarAccent ?? defaultColors.sidebarAccent}
                      onChange={(value) => handleCustomColorChange("sidebarAccent", value)}
                      onReset={() => handleResetColor("sidebarAccent")}
                    />
                  </div>
                </div>

                <div className="lg:sticky lg:top-4">
                  <ColorPreview colors={customColors} />
                </div>
              </div>
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="font-size">Font Size</Label>
            <Select
              value={settings.fontSize}
              onValueChange={handleFontSizeChange}
            >
              <SelectTrigger id="font-size">
                <SelectValue placeholder="Select font size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="small">Small</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="large">Large</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label>Layout Density</Label>
            <RadioGroup
              value={density}
              onValueChange={handleDensityChange}
              className="flex flex-col space-y-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="compact" id="layout-compact" />
                <Label htmlFor="layout-compact" className="font-normal flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4" />
                  Compact
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="comfortable" id="layout-comfortable" />
                <Label htmlFor="layout-comfortable" className="font-normal flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  Comfortable
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="expanded" id="layout-expanded" />
                <Label htmlFor="layout-expanded" className="font-normal flex items-center gap-2">
                  <AlignJustify className="h-4 w-4" />
                  Expanded
                </Label>
              </div>
            </RadioGroup>
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </form>
    </div>
  );
}
