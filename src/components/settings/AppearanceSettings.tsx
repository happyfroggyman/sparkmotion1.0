
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { useLayout } from "@/contexts/LayoutContext";
import { ColorPicker } from "./customization/ColorPicker";
import { Moon, Sun, LayoutGrid, Layers, AlignJustify, Palette, Sparkles, Paintbrush } from "lucide-react";

export function AppearanceSettings() {
  const { toast } = useToast();
  const { theme, setTheme, colorScheme, setColorScheme, customColors, setCustomColors } = useTheme();
  const { density, setDensity } = useLayout();
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState({
    fontSize: "medium",
  });

  const handleCustomColorChange = (colorType: keyof typeof customColors, value: string) => {
    // Convert hex to HSL
    const hsl = hexToHsl(value);
    setCustomColors({
      ...customColors,
      [colorType]: hsl,
    });
  };

  const hexToHsl = (hex: string): string => {
    hex = hex.replace(/^#/, '');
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
    
    h = Math.round(h * 360);
    s = Math.round(s * 100);
    l = Math.round(l * 100);
    
    return `${h} ${s}% ${l}%`;
  };

  const hslToHex = (hsl: string): string => {
    const [h, s, l] = hsl.split(' ').map(v => parseFloat(v));
    const sDecimal = s / 100;
    const lDecimal = l / 100;
    
    const c = (1 - Math.abs(2 * lDecimal - 1)) * sDecimal;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = lDecimal - c / 2;
    
    let r = 0, g = 0, b = 0;
    if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
    else if (h >= 60 && h < 120) { r = x; g = c; b = 0; }
    else if (h >= 120 && h < 180) { r = 0; g = c; b = x; }
    else if (h >= 180 && h < 240) { r = 0; g = x; b = c; }
    else if (h >= 240 && h < 300) { r = x; g = 0; b = c; }
    else if (h >= 300 && h < 360) { r = c; g = 0; b = x; }
    
    const toHex = (n: number) => {
      const hex = Math.round((n + m) * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  const handleThemeChange = (value: string) => {
    // Update theme in ThemeContext
    setTheme(value as "light" | "dark");
  };

  const handleColorSchemeChange = (value: string) => {
    // Update color scheme in ThemeContext
    setColorScheme(value as "brand" | "basic" | "custom");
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
                  <Paintbrush className="h-4 w-4" />
                  Custom Colors
                  <span className="text-xs text-muted-foreground">- Create your own palette</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {colorScheme === "custom" && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
              <p className="text-sm font-medium">Customize Dashboard Colors</p>
              <div className="grid gap-4">
                <ColorPicker
                  label="Primary Color"
                  value={hslToHex(customColors.primary)}
                  onChange={(color) => handleCustomColorChange("primary", color)}
                  description="Main brand color used for buttons and accents"
                />
                <ColorPicker
                  label="Secondary Color"
                  value={hslToHex(customColors.secondary)}
                  onChange={(color) => handleCustomColorChange("secondary", color)}
                  description="Secondary accent color"
                />
                <ColorPicker
                  label="Accent Color"
                  value={hslToHex(customColors.accent)}
                  onChange={(color) => handleCustomColorChange("accent", color)}
                  description="Highlight color for interactive elements"
                />
                <ColorPicker
                  label="Sidebar Background"
                  value={hslToHex(customColors.sidebar)}
                  onChange={(color) => handleCustomColorChange("sidebar", color)}
                  description="Background color for the sidebar navigation"
                />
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
