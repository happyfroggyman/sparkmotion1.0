import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidHexColor } from "@/utils/brandingUtils";

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  description?: string;
}

export function ColorPicker({ label, value, onChange, description }: ColorPickerProps) {
  const handleColorChange = (newColor: string) => {
    if (newColor.startsWith("#") && isValidHexColor(newColor)) {
      onChange(newColor);
    } else if (!newColor.startsWith("#")) {
      onChange(`#${newColor}`);
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      <div className="flex gap-2 items-center">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-12 h-12 rounded border cursor-pointer"
        />
        <Input
          type="text"
          value={value}
          onChange={(e) => handleColorChange(e.target.value)}
          placeholder="#1E40AF"
          maxLength={7}
          className="flex-1"
        />
      </div>
    </div>
  );
}
