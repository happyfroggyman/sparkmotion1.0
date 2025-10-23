
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAvatarUrlWithFallback, getInitialsFromFullName, handleAvatarError as utilsHandleAvatarError } from '@/utils/avatarUtils';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ChangeAvatarDialog } from "./ChangeAvatarDialog";
import { useQueryClient } from "@tanstack/react-query";

export function ProfileSettings() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [avatarCacheBuster, setAvatarCacheBuster] = useState<number | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState(false);
  const [gymData, setGymData] = useState<{ id: string; name: string; street: string | null; city: string | null; postal_code: string | null; state: string | null; phone_number: string | null } | null>(null);
  const [formData, setFormData] = useState({
    first_name: profile?.first_name || "",
    last_name: profile?.last_name || "",
    email: user?.email || "",
  });
  const [gymFormData, setGymFormData] = useState({
    name: "",
    street: "",
    city: "",
    postal_code: "",
    state: "",
    phone_number: "",
  });

  useEffect(() => {
    const fetchGymData = async () => {
      if (!user) return;
      
      // Check if user is admin
      const { data: userData } = await supabase
        .from("users")
        .select("role, gym_id")
        .eq("id", user.id)
        .single();
      
      if (userData?.role === "admin" && userData.gym_id) {
        setIsAdmin(true);
        
        // Fetch gym data
        const { data: gym } = await supabase
          .from("gyms")
          .select("id, name, street, city, postal_code, state, phone_number")
          .eq("id", userData.gym_id)
          .single();
        
        if (gym) {
          setGymData(gym);
          setGymFormData({
            name: gym.name || "",
            street: gym.street || "",
            city: gym.city || "",
            postal_code: gym.postal_code || "",
            state: gym.state || "",
            phone_number: gym.phone_number || "",
          });
        }
      }
    };
    
    fetchGymData();
  }, [user]);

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
      // Update user profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
        })
        .eq("id", user.id);
        
      if (profileError) throw profileError;
      
      // Update gym information if user is admin
      if (isAdmin && gymData) {
        // Get the old slug BEFORE updating
        const { data: oldGymData } = await supabase
          .from("gyms")
          .select("slug")
          .eq("id", gymData.id)
          .single();
        
        // Generate new slug from gym name
         const newSlug = gymFormData.name
           .toLowerCase()
           .replace(/[^a-z0-9]/g, '');
        
        const { error: gymError } = await supabase
          .from("gyms")
          .update({
            name: gymFormData.name,
            slug: newSlug,
            street: gymFormData.street,
            city: gymFormData.city,
            postal_code: gymFormData.postal_code,
            state: gymFormData.state,
            phone_number: gymFormData.phone_number,
          })
          .eq("id", gymData.id);
        
        if (gymError) throw gymError;
        
        // Clear localStorage cache for old slug
        if (oldGymData?.slug) {
          localStorage.removeItem(`gym_branding_${oldGymData.slug}`);
        }
        
        // Clear localStorage cache for new slug
        localStorage.removeItem(`gym_branding_${newSlug}`);
        
         // Clear the parent signup widget cache
         localStorage.removeItem(`parent_signup_${gymData.id}`);
         localStorage.removeItem(`cache_parent_signup_${gymData.id}`);
         sessionStorage.removeItem(`parent_signup_${gymData.id}`);
        
        // Update local state
        setGymData({
          ...gymData,
          name: gymFormData.name,
          street: gymFormData.street,
          city: gymFormData.city,
          postal_code: gymFormData.postal_code,
          state: gymFormData.state,
          phone_number: gymFormData.phone_number,
         });
         
         // Update auth user metadata so headers show the new gym name immediately
         try {
           await supabase.auth.updateUser({ data: { gym_name: gymFormData.name } });
         } catch (e) {
           console.warn('Failed to update auth user metadata gym_name', e);
         }
        
        // Invalidate all gym-related queries to force refetch
        queryClient.invalidateQueries({ queryKey: ['gym-with-branding'] });
        queryClient.invalidateQueries({ queryKey: ['gym'] });
        queryClient.invalidateQueries({ queryKey: ['gyms'] });
        
        // Force refresh the AuthContext to update gym data in header
        await refreshProfile();
        
        // Force page reload to ensure all components get the updated data
        window.location.reload();
      }
      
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
        
        {isAdmin && gymData && (
          <div className="space-y-4 pt-6 border-t">
            <div>
              <h3 className="text-lg font-medium">Gym Information</h3>
              <p className="text-sm text-muted-foreground">
                Update your gym's address and contact information.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="gym_name">Gym Name</Label>
                <Input
                  id="gym_name"
                  value={gymFormData.name}
                  onChange={(e) => setGymFormData({ ...gymFormData, name: e.target.value })}
                  placeholder="Your Gym Name"
                />
              </div>
              
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="street">Street Address</Label>
                <Input
                  id="street"
                  value={gymFormData.street}
                  onChange={(e) => setGymFormData({ ...gymFormData, street: e.target.value })}
                  placeholder="123 Main Street"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={gymFormData.city}
                  onChange={(e) => setGymFormData({ ...gymFormData, city: e.target.value })}
                  placeholder="San Francisco"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="postal_code">Postal Code</Label>
                <Input
                  id="postal_code"
                  value={gymFormData.postal_code}
                  onChange={(e) => setGymFormData({ ...gymFormData, postal_code: e.target.value })}
                  placeholder="94102"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={gymFormData.state}
                  onChange={(e) => setGymFormData({ ...gymFormData, state: e.target.value })}
                  placeholder="California"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone_number">Phone Number</Label>
                <Input
                  id="phone_number"
                  type="tel"
                  value={gymFormData.phone_number}
                  onChange={(e) => setGymFormData({ ...gymFormData, phone_number: e.target.value })}
                  placeholder="(555) 123-4567"
                />
              </div>
            </div>
          </div>
        )}
        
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
