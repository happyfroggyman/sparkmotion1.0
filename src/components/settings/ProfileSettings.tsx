
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAvatarUrlWithFallback, getInitialsFromFullName, handleAvatarError as utilsHandleAvatarError } from '@/utils/avatarUtils';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ChangeAvatarDialog } from "./ChangeAvatarDialog";

export function ProfileSettings() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [avatarCacheBuster, setAvatarCacheBuster] = useState<number | undefined>(undefined);
  const [formData, setFormData] = useState({
    first_name: profile?.first_name || "",
    last_name: profile?.last_name || "",
    email: user?.email || "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    
    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
        })
        .eq("id", user.id);
        
      if (error) throw error;
      
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Get user initials for avatar fallback
  const getInitials = () => {
    return getInitialsFromFullName(`${formData.first_name || ''} ${formData.last_name || ''}`.trim() || user?.email || 'User');
  };

  const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const userName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim() || user?.email || 'User';
    utilsHandleAvatarError(e, userName);
  };

  const handleAvatarUpdated = async () => {
    // Add cache buster to force image refresh
    setAvatarCacheBuster(Date.now());
    // Refresh profile to show the new avatar immediately
    await refreshProfile();
    toast({
      title: "Avatar Updated",
      description: "Your profile picture has been updated successfully.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Profile Information</h3>
        <p className="text-sm text-muted-foreground">
          Update your account profile information and email address.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <Card className="w-full md:w-auto p-6 flex flex-col items-center space-y-4">
            <Avatar className="h-24 w-24">
              <AvatarImage 
                src={getAvatarUrlWithFallback(
                  profile?.avatar_url, 
                  `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim(),
                  128,
                  avatarCacheBuster
                )} 
                alt={`${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User'}
                onError={handleAvatarError}
              />
              <AvatarFallback className="text-2xl">{getInitials()}</AvatarFallback>
            </Avatar>
            <div className="text-center">
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setAvatarDialogOpen(true)}
              >
                Change Avatar
              </Button>
            </div>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            <div className="space-y-2">
              <Label htmlFor="first_name">First Name</Label>
              <Input
                id="first_name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name</Label>
              <Input
                id="last_name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
              />
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                disabled
              />
              <p className="text-xs text-muted-foreground">
                Your email address is associated with your account and cannot be changed.
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
      
      <ChangeAvatarDialog
        open={avatarDialogOpen}
        onOpenChange={setAvatarDialogOpen}
        onAvatarUpdated={handleAvatarUpdated}
      />
    </div>
  );
}
