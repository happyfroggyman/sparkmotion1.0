
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { useLayout } from "@/contexts/LayoutContext";
import { Moon, Sun, LayoutGrid, Layers, AlignJustify, Palette, Sparkles } from "lucide-react";
import { ColorSchemePreview } from "./ColorSchemePreview";

const colorSchemes = [
  {
    name: "brand",
    label: "Brand",
    description: "Vibrant gradients and energetic colors",
    colors: { primary: "hsl(247, 84%, 67%)", secondary: "hsl(263, 84%, 70%)", accent: "hsl(280, 65%, 60%)" }
  },
  {
    name: "basic",
    label: "Basic",
    description: "Clean and professional neutral tones",
    colors: { primary: "hsl(220, 13%, 30%)", secondary: "hsl(220, 13%, 40%)", accent: "hsl(215, 20%, 65%)" }
  },
  {
    name: "ocean",
    label: "Ocean",
    description: "Calming blues and teals inspired by the sea",
    colors: { primary: "hsl(199, 89%, 48%)", secondary: "hsl(187, 85%, 43%)", accent: "hsl(174, 72%, 56%)" }
  },
  {
    name: "forest",
    label: "Forest",
    description: "Natural greens and earth tones",
    colors: { primary: "hsl(142, 71%, 45%)", secondary: "hsl(142, 76%, 36%)", accent: "hsl(159, 64%, 52%)" }
  },
  {
    name: "sunset",
    label: "Sunset",
    description: "Warm oranges and creative energy",
    colors: { primary: "hsl(24, 95%, 53%)", secondary: "hsl(14, 91%, 54%)", accent: "hsl(45, 93%, 58%)" }
  },
  {
    name: "galaxy",
    label: "Galaxy",
    description: "Deep purples and cosmic vibes",
    colors: { primary: "hsl(271, 81%, 56%)", secondary: "hsl(262, 83%, 58%)", accent: "hsl(291, 64%, 62%)" }
  },
  {
    name: "coral",
    label: "Coral",
    description: "Friendly pinks and coral tones",
    colors: { primary: "hsl(351, 83%, 61%)", secondary: "hsl(340, 82%, 52%)", accent: "hsl(320, 85%, 65%)" }
  },
  {
    name: "monochrome",
    label: "Monochrome",
    description: "Pure grayscale minimalism",
    colors: { primary: "hsl(0, 0%, 20%)", secondary: "hsl(0, 0%, 40%)", accent: "hsl(0, 0%, 60%)" }
  }
];

export function AppearanceSettings() {
  const { toast } = useToast();
  const { theme, setTheme, colorScheme, setColorScheme } = useTheme();
  const { density, setDensity } = useLayout();
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState({
    fontSize: "medium",
  });

  const handleThemeChange = (value: string) => {
    // Update theme in ThemeContext
    setTheme(value as "light" | "dark");
  };

  const handleColorSchemeChange = (value: string) => {
    // Update color scheme in ThemeContext
    setColorScheme(value as "brand" | "basic" | "ocean" | "forest" | "sunset" | "galaxy" | "coral" | "monochrome");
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

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <Label>Color Scheme</Label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {colorSchemes.map((scheme) => (
                <ColorSchemePreview
                  key={scheme.name}
                  name={scheme.name}
                  label={scheme.label}
                  description={scheme.description}
                  isSelected={colorScheme === scheme.name}
                  onClick={() => handleColorSchemeChange(scheme.name)}
                  colors={scheme.colors}
                />
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Choose the color palette for your dashboard. Changes apply instantly.
            </p>
          </div>
          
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
