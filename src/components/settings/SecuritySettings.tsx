import { PasswordChangeForm } from "@/components/shared/PasswordChangeForm";
import { Button } from "@/components/ui/button";

export function SecuritySettings() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Security Settings</h3>
        <p className="text-sm text-muted-foreground">
          Update your password and manage security settings.
        </p>
      </div>
      
      <div className="max-w-md">
        <PasswordChangeForm showCurrentPassword={true} />
      </div>
      
      <div className="border-t pt-6 mt-8">
        <h4 className="text-lg font-medium mb-4">Two-Factor Authentication</h4>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Add an extra layer of security to your account</p>
            <p className="text-xs text-muted-foreground mt-1">
              Require a verification code when logging in from new devices
            </p>
          </div>
          <Button variant="outline">Enable 2FA</Button>
        </div>
      </div>
      
      <div className="border-t pt-6">
        <h4 className="text-lg font-medium mb-4">Active Sessions</h4>
        <p className="text-sm text-muted-foreground mb-4">
          Manage and sign out of your active sessions on other browsers and devices.
        </p>
        <Button variant="outline">Manage Sessions</Button>
      </div>
    </div>
  );
}
