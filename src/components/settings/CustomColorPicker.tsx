import { useState } from "react";
import { HslColorPicker } from "react-colorful";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RefreshCw } from "lucide-react";

interface HslColor {
  h: number;
  s: number;
  l: number;
}

interface CustomColorPickerProps {
  label: string;
  color: string; // HSL format: "hue saturation lightness"
  onChange: (color: string) => void;
  onReset: () => void;
}

// Convert "hue saturation lightness" string to HslColor object
const parseHslString = (hslString?: string): HslColor => {
  const safe = hslString && typeof hslString === "string" && hslString.trim().length > 0
    ? hslString
    : "262 83% 58%"; // fallback
  const [h, s, l] = safe.split(" ");
  return {
    h: parseInt(h),
    s: parseInt(s.replace("%", "")),
    l: parseInt(l.replace("%", "")),
  };
};

// Convert HslColor object to "hue saturation lightness" string
const formatHslString = (hsl: HslColor): string => {
  return `${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%`;
};

export function CustomColorPicker({ label, color, onChange, onReset }: CustomColorPickerProps) {
  const [hslColor, setHslColor] = useState<HslColor>(parseHslString(color));

  const handleColorChange = (newColor: HslColor) => {
    setHslColor(newColor);
    onChange(formatHslString(newColor));
  };

  const handleReset = () => {
    onReset();
    // Use fallback when color is temporarily undefined during parent re-render
    setHslColor(parseHslString(color));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="h-8 px-2"
        >
          <RefreshCw className="h-3 w-3 mr-1" />
          Reset
        </Button>
      </div>
      
      <Card className="p-4 space-y-4">
        <div className="flex justify-center">
          <HslColorPicker color={hslColor} onChange={handleColorChange} />
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Preview:</span>
            <div
              className="h-8 w-24 rounded border"
              style={{ backgroundColor: `hsl(${formatHslString(hslColor)})` }}
            />
          </div>
          
          <div className="text-xs text-muted-foreground font-mono">
            HSL: {formatHslString(hslColor)}
          </div>
        </div>
      </Card>
    </div>
  );
}
