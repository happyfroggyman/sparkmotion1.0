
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
import { useAuth } from "@/contexts/AuthContext";

export function ProfileManager() {
  const { user, profile } = useAuth();
  const [edit, setEdit] = useState<Record<string, boolean>>({});
  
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
  
  // Mock policy data
  const policyData = [
    {
      id: "policy1",
      title: "General Terms & Conditions",
      accepted: true,
      acceptedDate: "2023-03-15",
      required: true
    },
    {
      id: "policy2",
      title: "Liability Waiver",
      accepted: true,
      acceptedDate: "2023-03-15",
      required: true
    },
    {
      id: "policy3",
      title: "Photo & Video Release",
      accepted: false,
      acceptedDate: null,
      required: false
    },
    {
      id: "policy4",
      title: "COVID-19 Guidelines",
      accepted: true,
      acceptedDate: "2023-03-15",
      required: true
    }
  ];
  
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
        <TabsList className="grid w-full md:w-auto grid-cols-3">
          <TabsTrigger value="family">Family Info</TabsTrigger>
          <TabsTrigger value="children">Children</TabsTrigger>
          <TabsTrigger value="policies">Policies</TabsTrigger>
        </TabsList>
        
        <TabsContent value="family" className="space-y-6 mt-4">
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
        
        <TabsContent value="children" className="space-y-6 mt-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Children Information</h3>
            <Button className="flex items-center gap-1">
              <Plus className="h-4 w-4" />
              Add Child
            </Button>
          </div>
          
          {familyData.children.map((child, index) => (
            <Card key={child.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>{child.firstName} {child.lastName}</CardTitle>
                  <CardDescription>
                    Student • {new Date().getFullYear() - new Date(child.dateOfBirth).getFullYear()} years old
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={() => toggleEdit(`child-${index}`)}>
                  {edit[`child-${index}`] ? 'Cancel' : 'Edit'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    {edit[`child-${index}`] ? (
                      <Input defaultValue={child.firstName} />
                    ) : (
                      <div className="p-2 border rounded-md">{child.firstName}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    {edit[`child-${index}`] ? (
                      <Input defaultValue={child.lastName} />
                    ) : (
                      <div className="p-2 border rounded-md">{child.lastName}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    {edit[`child-${index}`] ? (
                      <Input type="date" defaultValue={child.dateOfBirth} />
                    ) : (
                      <div className="p-2 border rounded-md">
                        {new Date(child.dateOfBirth).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    {edit[`child-${index}`] ? (
                      <Select defaultValue={child.gender}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Non-binary">Non-binary</SelectItem>
                          <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="p-2 border rounded-md">{child.gender}</div>
                    )}
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Medical Information</Label>
                    {edit[`child-${index}`] ? (
                      <Textarea 
                        defaultValue={child.medicalInfo} 
                        placeholder="Enter any medical information, allergies, or special needs"
                      />
                    ) : (
                      <div className="p-2 border rounded-md min-h-[60px]">
                        {child.medicalInfo || "None provided"}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mt-6">
                  <h4 className="text-sm font-medium mb-2">Current Programs</h4>
                  <div className="flex flex-wrap gap-2">
                    {child.programs.map((program) => (
                      <div key={program} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                        {program}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
              {edit[`child-${index}`] && (
                <CardFooter>
                  <Button onClick={() => saveChanges(`child-${index}`)} className="ml-auto">
                    Save Changes
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </TabsContent>
        
        <TabsContent value="policies" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Policies & Agreements</CardTitle>
              <CardDescription>Review and accept the gym's policies and agreements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {policyData.map((policy) => (
                  <div key={policy.id} className="border rounded-md p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{policy.title}</h3>
                        {policy.required && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded mt-1 inline-block">
                            Required
                          </span>
                        )}
                      </div>
                      <div className="flex items-center">
                        {policy.accepted ? (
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
                    
                    {policy.acceptedDate && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Accepted on {new Date(policy.acceptedDate).toLocaleDateString()}
                      </p>
                    )}
                    
                    <div className="mt-4 flex justify-between items-center">
                      <Button variant="outline" size="sm">
                        View Policy
                      </Button>
                      
                      {!policy.accepted && (
                        <Button size="sm">
                          Accept
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
