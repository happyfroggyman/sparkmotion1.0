import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ColorSchemePreviewProps {
  name: string;
  label: string;
  description: string;
  isSelected: boolean;
  onClick: () => void;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

export function ColorSchemePreview({
  name,
  label,
  description,
  isSelected,
  onClick,
  colors,
}: ColorSchemePreviewProps) {
  return (
    <button
      onClick={onClick}
      className={`
        relative p-4 rounded-lg border-2 transition-all cursor-pointer
        hover:shadow-lg hover:scale-[1.02]
        ${isSelected ? 'border-primary shadow-md' : 'border-border hover:border-primary/50'}
      `}
    >
      {isSelected && (
        <Badge className="absolute -top-2 -right-2 bg-primary">
          Selected
        </Badge>
      )}
      
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-left">{label}</h3>
          <div className="flex gap-1.5">
            <div
              className="w-6 h-6 rounded-full border border-border"
              style={{ backgroundColor: colors.primary }}
            />
            <div
              className="w-6 h-6 rounded-full border border-border"
              style={{ backgroundColor: colors.secondary }}
            />
            <div
              className="w-6 h-6 rounded-full border border-border"
              style={{ backgroundColor: colors.accent }}
            />
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground text-left">
          {description}
        </p>
        
        <div className="flex gap-2 pt-2">
          <Button
            type="button"
            size="sm"
            variant="default"
            className="flex-1 pointer-events-none"
            style={{ backgroundColor: colors.primary }}
          >
            Primary
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1 pointer-events-none"
          >
            Outline
          </Button>
        </div>
      </div>
    </button>
  );
}
