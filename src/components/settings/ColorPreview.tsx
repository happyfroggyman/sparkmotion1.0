import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ColorPreviewProps {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

export function ColorPreview({ colors }: ColorPreviewProps) {
  return (
    <Card className="p-6">
      <h4 className="text-sm font-medium mb-4">Live Preview</h4>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Primary Color (Buttons & Links)</p>
          <div className="flex gap-2">
            <Button
              style={{
                backgroundColor: `hsl(${colors.primary})`,
                color: "hsl(0 0% 100%)",
              }}
            >
              Primary Button
            </Button>
            <Button
              variant="outline"
              style={{
                borderColor: `hsl(${colors.primary})`,
                color: `hsl(${colors.primary})`,
              }}
            >
              Outline
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Secondary Color</p>
          <div className="flex gap-2">
            <Button
              style={{
                backgroundColor: `hsl(${colors.secondary})`,
                color: "hsl(0 0% 100%)",
              }}
            >
              Secondary Button
            </Button>
            <Badge
              style={{
                backgroundColor: `hsl(${colors.secondary})`,
                color: "hsl(0 0% 100%)",
              }}
            >
              Badge
            </Badge>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Accent Color</p>
          <div className="flex gap-2">
            <Button
              style={{
                backgroundColor: `hsl(${colors.accent})`,
                color: "hsl(0 0% 100%)",
              }}
            >
              Accent Button
            </Button>
            <Badge
              variant="secondary"
              style={{
                backgroundColor: `hsl(${colors.accent} / 0.2)`,
                color: `hsl(${colors.accent})`,
              }}
            >
              Accent Badge
            </Badge>
          </div>
        </div>

        <div className="pt-4 border-t">
          <p className="text-xs text-muted-foreground mb-2">Sample Card</p>
          <Card className="p-4" style={{ borderColor: `hsl(${colors.primary} / 0.2)` }}>
            <h5 className="font-medium mb-2" style={{ color: `hsl(${colors.primary})` }}>
              Card Title
            </h5>
            <p className="text-sm text-muted-foreground">
              This shows how your custom colors will look across the dashboard.
            </p>
          </Card>
        </div>
      </div>
    </Card>
  );
}
