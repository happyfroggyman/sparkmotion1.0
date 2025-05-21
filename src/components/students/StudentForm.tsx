import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { v4 as uuidv4 } from 'uuid';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ImageIcon } from "lucide-react";

const formSchema = z.object({
  firstName: z.string().min(2, {
    message: "First name must be at least 2 characters.",
  }),
  lastName: z.string().min(2, {
    message: "Last name must be at least 2 characters.",
  }),
  dateOfBirth: z.date({
    required_error: "A date of birth is required.",
  }),
  gender: z.string().optional(),
  skillLevel: z.string().optional(),
  medicalInfo: z.string().optional(),
  parentName: z.string().optional(),
  relationship: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email({
    message: "Please enter a valid email address.",
  }).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  avatarUrl: z.string().optional(),
  isActive: z.boolean().default(true).optional(),
});

interface StudentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  studentId?: string;
}

export function StudentForm({ onSuccess, onCancel, studentId }: StudentFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [open, setOpen] = useState(false)
  const { user } = useAuth();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: new Date(),
      gender: "",
      skillLevel: "",
      medicalInfo: "",
      parentName: "",
      relationship: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      avatarUrl: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (studentId) {
      setLoading(true);
      supabase
        .from('students')
        .select('*')
        .eq('id', studentId)
        .single()
        .then(({ data, error }) => {
          if (error) {
            toast({
              title: "Error",
              description: "Failed to fetch student details.",
              variant: "destructive"
            });
            console.error("Error fetching student:", error);
          }
          if (data) {
            // Convert date strings to Date objects
            const dateOfBirth = data.dob ? new Date(data.dob) : new Date();
            form.reset({
              firstName: data.first_name || '',
              lastName: data.last_name || '',
              dateOfBirth: dateOfBirth,
              gender: data.gender || '',
              skillLevel: data.skill_level || '',
              medicalInfo: data.medical_info || '',
              parentName: data.parent_name || '',
              relationship: data.relationship || '',
              phone: data.phone || '',
              email: data.email || '',
              address: data.address || '',
              city: data.city || '',
              state: data.state || '',
              zip: data.zip || '',
              avatarUrl: data.avatar_url || '',
              isActive: true,
            });
            setAvatarPreview(data.avatar_url || null);
          }
        })
        .finally(() => setLoading(false));
    } else {
      // Fetch parent profile data if creating a new student
      const fetchParentProfile = async () => {
        if (!user?.id) return;

        try {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

          if (profileError) {
            console.error("Error fetching parent profile:", profileError);
            toast({
              title: "Error",
              description: "Failed to fetch parent profile data.",
              variant: "destructive"
            });
            return;
          }

          // Set default values based on parent profile
          if (profileData) {
            form.setValue("parentName", `${profileData.first_name} ${profileData.last_name}`);
            form.setValue("relationship", "Parent");
          }
          
          const defaultValues = {
            phone: profileData?.phone || '',
            address: profileData?.address || '',
            city: profileData?.city || '',
            state: profileData?.state || '',
            zip: profileData?.zip || '',
          };
          
          form.setValue("phone", profileData?.phone || '');
          form.setValue("address", profileData?.address || '');
          form.setValue("city", profileData?.city || '');
          form.setValue("state", profileData?.state || '');
          form.setValue("zip", profileData?.zip || '');

        } catch (error: any) {
          console.error("Error fetching parent profile:", error.message);
          toast({
            title: "Error",
            description: "Failed to fetch parent profile data.",
            variant: "destructive"
          });
        }
      };

      fetchParentProfile();
    }
  }, [studentId, form, toast, user?.id]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSaving(true);
    try {
      const { firstName, lastName, dateOfBirth, gender, skillLevel, medicalInfo, parentName, relationship, phone, email, address, city, state, zip, avatarUrl, isActive } = values;

      // Ensure dateOfBirth is correctly formatted as an ISO string
      const dob = dateOfBirth ? format(dateOfBirth, 'yyyy-MM-dd') : null;

      if (studentId) {
        // Update existing student
        const { error } = await supabase
          .from('students')
          .update({
            first_name: firstName,
            last_name: lastName,
            dob: dob,
            gender: gender,
            skill_level: skillLevel,
            medical_info: medicalInfo,
            parent_name: parentName,
            relationship: relationship,
            phone: phone,
            email: email,
            address: address,
            city: city,
            state: state,
            zip: zip,
            avatar_url: avatarUrl,
          })
          .eq('id', studentId);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Student information updated successfully.",
        });
      } else {
        // Create new student
        const { error } = await supabase
          .from('students')
          .insert({
            id: uuidv4(),
            gym_id: 'your_gym_id', // Replace with the actual gym ID
            parent_id: user?.id,
            first_name: firstName,
            last_name: lastName,
            dob: dob,
            gender: gender,
            skill_level: skillLevel,
            medical_info: medicalInfo,
            parent_name: parentName,
            relationship: relationship,
            phone: phone,
            email: email,
            address: address,
            city: city,
            state: state,
            zip: zip,
            avatar_url: avatarUrl,
          });

        if (error) throw error;

        toast({
          title: "Success",
          description: "Student registered successfully.",
        });
      }
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
      console.error("Form submission error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please upload an image file.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (example: max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image size exceeds the maximum limit of 5MB.",
        variant: "destructive",
      });
      return;
    }

    // Optimistic UI update
    const imageUrl = URL.createObjectURL(file);
    setAvatarPreview(imageUrl);

    try {
      // Upload image to Supabase storage
      const timestamp = new Date().getTime();
      const filePath = `avatars/${timestamp}-${file.name}`;

      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        throw error;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(data.path);

      // Update the form value with the public URL
      form.setValue("avatarUrl", urlData.publicUrl);

      toast({
        title: "Success",
        description: "Avatar updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to upload avatar.",
        variant: "destructive",
      });
      console.error("Avatar upload error:", error);
      // Revert optimistic UI update on failure
      setAvatarPreview(null);
      form.setValue("avatarUrl", ""); // Clear the URL in case of failure
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First name</FormLabel>
                  <FormControl>
                    <Input placeholder="First name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last name</FormLabel>
                  <FormControl>
                    <Input placeholder="Last name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="dateOfBirth"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date of birth</FormLabel>
                  <FormControl>
                    <DatePicker
                      date={field.value}
                      setDate={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="skillLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skill Level</FormLabel>
                  <FormControl>
                    <Input placeholder="Skill Level" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="medicalInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medical Info</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any relevant medical information..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="parentName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Parent Name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="relationship"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Relationship</FormLabel>
                  <FormControl>
                    <Input placeholder="Relationship" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="Phone" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="Email" type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="Address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="City" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>State</FormLabel>
                  <FormControl>
                    <Input placeholder="State" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="zip"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Zip Code</FormLabel>
                  <FormControl>
                    <Input placeholder="Zip Code" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div></div>
          </div>

          <div>
            <Label htmlFor="avatar">Avatar</Label>
            <div className="flex items-center space-x-4 mt-2">
              <Avatar className="h-12 w-12">
                {avatarPreview ? (
                  <AvatarImage src={avatarPreview} alt="Avatar Preview" />
                ) : (
                  <AvatarFallback>{form.getValues("firstName") ? getInitials(form.getValues("firstName"), form.getValues("lastName")) : <ImageIcon className="h-6 w-6" />}</AvatarFallback>
                )}
              </Avatar>
              <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
                Change
              </Button>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Change avatar</DialogTitle>
                  <DialogDescription>
                    Upload a new avatar
                  </DialogDescription>
                </DialogHeader>
                <FormField
                  control={form.control}
                  name="avatarUrl"
                  render={() => (
                    <FormItem>
                      <FormControl>
                        <Input
                          id="avatar"
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarChange}
                          className="hidden"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 py-4">
                  <Label htmlFor="avatar" className="cursor-pointer hover:underline">
                    Click to upload
                  </Label>
                </div>
                {/*<DialogFooter>
                  <Button type="submit">Save</Button>
                </DialogFooter>*/}
              </DialogContent>
            </Dialog>
          </div>

          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Submit"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </Button>
        </form>
      </Form>
    </div>
  );
}
