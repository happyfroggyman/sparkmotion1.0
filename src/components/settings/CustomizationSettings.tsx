
import { PortalBrandingSettings } from "./customization/PortalBrandingSettings";

export function CustomizationSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Parent Portal Appearance</h3>
        <p className="text-sm text-muted-foreground">
          Customize your parent portal with branding, logos, colors, and images to align with your business identity.
        </p>
      </div>

      <PortalBrandingSettings />
    </div>
  );
}
