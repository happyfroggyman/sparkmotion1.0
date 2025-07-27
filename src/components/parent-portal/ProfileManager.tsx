
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserRound, Phone, Mail, Home, Plus, Check, X, AlertTriangle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ProfilePictureUpload } from "./ProfilePictureUpload";

export function ProfileManager() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [edit, setEdit] = useState<Record<string, boolean>>({});
  const [selectedPolicy, setSelectedPolicy] = useState<any>(null);
  
  // Mock family data
  const familyData = {
    id: "family123",
    primaryGuardian: {
      firstName: "John",
      lastName: "Smith",
      email: "john.smith@example.com",
      phone: "555-123-4567",
      role: "Father"
    },
    secondaryGuardian: {
      firstName: "Jane",
      lastName: "Smith",
      email: "jane.smith@example.com",
      phone: "555-765-4321",
      role: "Mother"
    },
    address: {
      street: "123 Main St",
      city: "Anytown",
      state: "CA",
      zip: "12345"
    },
    children: [
      {
        id: "child1",
        firstName: "Emma",
        lastName: "Smith",
        dateOfBirth: "2015-05-12",
        gender: "Female",
        programs: ["Gymnastics", "Dance"],
        medicalInfo: "Mild peanut allergy"
      },
      {
        id: "child2",
        firstName: "Michael",
        lastName: "Smith",
        dateOfBirth: "2013-08-24",
        gender: "Male",
        programs: ["Gymnastics"],
        medicalInfo: "None"
      }
    ]
  };
  
  // Fetch policies from Supabase
  const { data: policies = [], isLoading: loadingPolicies, error: policiesError } = useQuery({
    queryKey: ['policies', user?.user_metadata?.gym_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('policies')
        .select('*')
        .eq('gym_id', user?.user_metadata?.gym_id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.user_metadata?.gym_id,
  });

  // Mutation to accept a policy
  const acceptMutation = useMutation({
    mutationFn: async (policyId: string) => {
      const policy = policies.find(p => p.id === policyId);
      const currentAccepted = policy?.accepted_by as Record<string, boolean> || {};
      const updatedAcceptedBy = {
        ...currentAccepted,
        [user?.id]: true
      };
      
      const { data, error } = await supabase
        .from('policies')
        .update({ accepted_by: updatedAcceptedBy })
        .eq('id', policyId)
        .eq('gym_id', user?.user_metadata?.gym_id)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies', user?.user_metadata?.gym_id] });
      setSelectedPolicy(null);
    },
  });
  
  // Toggle edit mode for a specific section
  const toggleEdit = (section: string) => {
    setEdit(prev => ({ ...prev, [section]: !prev[section] }));
  };
  
  // Mock save function
  const saveChanges = (section: string) => {
    // Here you would handle saving the changes to the backend
    toggleEdit(section);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="family" className="w-full">
        <TabsList className="grid w-full md:w-auto grid-cols-2">
          <TabsTrigger value="family">Family Info</TabsTrigger>
          <TabsTrigger value="policies">Policies</TabsTrigger>
        </TabsList>
        
        <TabsContent value="family" className="space-y-6 mt-4">
          {/* Profile Picture Upload */}
          <ProfilePictureUpload />
          
          {/* Primary Guardian Information */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle>Primary Guardian</CardTitle>
                <CardDescription>Main contact information for your family</CardDescription>
              </div>
              <Button variant="outline" onClick={() => toggleEdit('primary')}>
                {edit.primary ? 'Cancel' : 'Edit'}
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>First Name</Label>
                  {edit.primary ? (
                    <Input defaultValue={familyData.primaryGuardian.firstName} />
                  ) : (
                    <div className="p-2 border rounded-md">{familyData.primaryGuardian.firstName}</div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Last Name</Label>
                  {edit.primary ? (
                    <Input defaultValue={familyData.primaryGuardian.lastName} />
                  ) : (
                    <div className="p-2 border rounded-md">{familyData.primaryGuardian.lastName}</div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  {edit.primary ? (
                    <Input defaultValue={familyData.primaryGuardian.email} />
                  ) : (
                    <div className="p-2 border rounded-md flex items-center">
                      <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
                      {familyData.primaryGuardian.email}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  {edit.primary ? (
                    <Input defaultValue={familyData.primaryGuardian.phone} />
                  ) : (
                    <div className="p-2 border rounded-md flex items-center">
                      <Phone className="mr-2 h-4 w-4 text-muted-foreground" />
                      {familyData.primaryGuardian.phone}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Relationship</Label>
                  {edit.primary ? (
                    <Select defaultValue={familyData.primaryGuardian.role}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Father">Father</SelectItem>
                        <SelectItem value="Mother">Mother</SelectItem>
                        <SelectItem value="Guardian">Guardian</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="p-2 border rounded-md">{familyData.primaryGuardian.role}</div>
                  )}
                </div>
              </div>
            </CardContent>
            {edit.primary && (
              <CardFooter>
                <Button onClick={() => saveChanges('primary')} className="ml-auto">
                  Save Changes
                </Button>
              </CardFooter>
            )}
          </Card>
          
          {/* Secondary Guardian Information */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle>Secondary Guardian</CardTitle>
                <CardDescription>Additional contact for your family</CardDescription>
              </div>
              <Button variant="outline" onClick={() => toggleEdit('secondary')}>
                {edit.secondary ? 'Cancel' : 'Edit'}
              </Button>
            </CardHeader>
            <CardContent>
              {familyData.secondaryGuardian ? (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    {edit.secondary ? (
                      <Input defaultValue={familyData.secondaryGuardian.firstName} />
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.secondaryGuardian.firstName}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    {edit.secondary ? (
                      <Input defaultValue={familyData.secondaryGuardian.lastName} />
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.secondaryGuardian.lastName}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    {edit.secondary ? (
                      <Input defaultValue={familyData.secondaryGuardian.email} />
                    ) : (
                      <div className="p-2 border rounded-md flex items-center">
                        <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
                        {familyData.secondaryGuardian.email}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    {edit.secondary ? (
                      <Input defaultValue={familyData.secondaryGuardian.phone} />
                    ) : (
                      <div className="p-2 border rounded-md flex items-center">
                        <Phone className="mr-2 h-4 w-4 text-muted-foreground" />
                        {familyData.secondaryGuardian.phone}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Relationship</Label>
                    {edit.secondary ? (
                      <Select defaultValue={familyData.secondaryGuardian.role}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Father">Father</SelectItem>
                          <SelectItem value="Mother">Mother</SelectItem>
                          <SelectItem value="Guardian">Guardian</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.secondaryGuardian.role}</div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">No secondary guardian added</p>
                  <Button>Add Secondary Guardian</Button>
                </div>
              )}
            </CardContent>
            {edit.secondary && (
              <CardFooter className="flex justify-between">
                <Button variant="destructive">Remove Guardian</Button>
                <Button onClick={() => saveChanges('secondary')}>
                  Save Changes
                </Button>
              </CardFooter>
            )}
          </Card>
          
          {/* Address Information */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle>Mailing Address</CardTitle>
                <CardDescription>Your family's mailing address</CardDescription>
              </div>
              <Button variant="outline" onClick={() => toggleEdit('address')}>
                {edit.address ? 'Cancel' : 'Edit'}
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Street Address</Label>
                  {edit.address ? (
                    <Input defaultValue={familyData.address.street} />
                  ) : (
                    <div className="p-2 border rounded-md">{familyData.address.street}</div>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label>City</Label>
                    {edit.address ? (
                      <Input defaultValue={familyData.address.city} />
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.address.city}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>State</Label>
                    {edit.address ? (
                      <Select defaultValue={familyData.address.state}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CA">California</SelectItem>
                          <SelectItem value="NY">New York</SelectItem>
                          <SelectItem value="TX">Texas</SelectItem>
                          {/* Add more states as needed */}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.address.state}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>ZIP Code</Label>
                    {edit.address ? (
                      <Input defaultValue={familyData.address.zip} />
                    ) : (
                      <div className="p-2 border rounded-md">{familyData.address.zip}</div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
            {edit.address && (
              <CardFooter>
                <Button onClick={() => saveChanges('address')} className="ml-auto">
                  Save Changes
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="policies" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Policies & Agreements</CardTitle>
              <CardDescription>Review and accept the gym's policies and agreements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {loadingPolicies ? (
                  <p>Loading policies...</p>
                ) : policiesError ? (
                  <p className="text-red-500">Error loading policies: {policiesError.message}</p>
                ) : policies.length === 0 ? (
                  <p>No policies to review</p>
                ) : (
                  policies.map((policy) => {
                    const acceptedBy = policy.accepted_by as Record<string, boolean> || {};
                    const isAccepted = acceptedBy[user?.id];
                    return (
                      <div key={policy.id} className="border rounded-md p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium">{policy.title}</h3>
                          </div>
                          <div className="flex items-center">
                            {isAccepted ? (
                              <div className="flex items-center text-green-600">
                                <Check className="h-4 w-4 mr-1" />
                                <span className="text-sm">Accepted</span>
                              </div>
                            ) : (
                              <div className="flex items-center text-amber-600">
                                <AlertTriangle className="h-4 w-4 mr-1" />
                                <span className="text-sm">Not Accepted</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {isAccepted && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Accepted on {new Date(policy.uploaded_at).toLocaleDateString()}
                          </p>
                        )}
                        
                        <div className="mt-4 flex justify-between items-center">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedPolicy(policy)}
                          >
                            View Policy
                          </Button>
                          
                          {!isAccepted && (
                            <Button 
                              size="sm"
                              onClick={() => acceptMutation.mutate(policy.id)}
                              disabled={acceptMutation.isPending}
                            >
                              {acceptMutation.isPending ? 'Accepting...' : 'Accept'}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Policy Viewing Dialog */}
          <Dialog open={!!selectedPolicy} onOpenChange={() => setSelectedPolicy(null)}>
            <DialogContent className="max-w-4xl max-h-[80vh]">
              <DialogHeader>
                <DialogTitle>{selectedPolicy?.title}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <iframe
                  src={`https://iaxqiebomkbwebxhzqcb.supabase.co/storage/v1/object/public/policies/${selectedPolicy?.file_path}`}
                  width="100%"
                  height="400"
                  title={selectedPolicy?.title}
                  className="border rounded"
                />
                <p><strong>Uploaded:</strong> {selectedPolicy && new Date(selectedPolicy.uploaded_at).toLocaleDateString()}</p>
                <p><strong>Accepted By:</strong> {selectedPolicy && Object.keys((selectedPolicy.accepted_by as Record<string, boolean>) || {}).length > 0 ? Object.keys((selectedPolicy.accepted_by as Record<string, boolean>) || {}).length + ' users' : 'None'}</p>
              </div>
              {selectedPolicy && !((selectedPolicy.accepted_by as Record<string, boolean>) || {})[user?.id] && (
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setSelectedPolicy(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => acceptMutation.mutate(selectedPolicy.id)}
                    disabled={acceptMutation.isPending}
                  >
                    {acceptMutation.isPending ? 'Accepting...' : 'Accept Agreement'}
                  </Button>
                </DialogFooter>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
}
