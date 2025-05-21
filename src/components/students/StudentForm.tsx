import React, { useState, useEffect } from 'react';
import { useFormik, FormikHelpers } from 'formik';
import * as Yup from 'yup';
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { DatePicker } from "@/components/ui/date-picker"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/router';

interface FormValues {
  first_name: string;
  last_name: string;
  date_of_birth: Date | null;
  gender: string;
  relationship: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  medical_info: string;
  skill_level: string;
  avatar_url: string;
}

interface StudentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function StudentForm({ onSuccess, onCancel }: StudentFormProps) {
  const { toast } = useToast();
  const { profile, user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const validationSchema = Yup.object().shape({
    first_name: Yup.string().required('First name is required'),
    last_name: Yup.string().required('Last name is required'),
    date_of_birth: Yup.date().required('Date of birth is required'),
    gender: Yup.string().required('Gender is required'),
    relationship: Yup.string().required('Relationship is required'),
    email: Yup.string().email('Invalid email').required('Email is required'),
    phone: Yup.string().required('Phone is required'),
    address: Yup.string().required('Address is required'),
    city: Yup.string().required('City is required'),
    state: Yup.string().required('State is required'),
    zip: Yup.string().required('Zip is required'),
    medical_info: Yup.string(),
    skill_level: Yup.string(),
    avatar_url: Yup.string(),
  });
  
  const parent = profile;

  const initialValues: FormValues = {
    first_name: '',
    last_name: '',
    date_of_birth: null,
    gender: '',
    relationship: '',
    email: '',
    phone: typeof parent?.phone === 'string' ? parent.phone : '',
    address: typeof parent?.address === 'string' ? parent.address : '',
    city: typeof parent?.city === 'string' ? parent.city : '',
    state: typeof parent?.state === 'string' ? parent.state : '',
    zip: typeof parent?.zip === 'string' ? parent.zip : '',
    medical_info: '',
    skill_level: '',
    avatar_url: '',
  };

  const onSubmit = async (values: FormValues, { setSubmitting, resetForm }: FormikHelpers<FormValues>) => {
    setIsSubmitting(true);
    try {
      if (!profile?.id) {
        throw new Error("Parent profile ID not found.");
      }
      
      const { data, error } = await supabase
        .from('students')
        .insert([
          { 
            ...values, 
            parent_id: profile.id,
          },
        ]);
        
      if (error) {
        throw error;
      }
      
      toast({
        title: "Success",
        description: `${values.first_name} ${values.last_name} has been successfully registered.`,
      });
      
      resetForm();
      onSuccess();
    } catch (error: any) {
      console.error("Error registering student:", error);
      toast({
        title: "Error",
        description: "Failed to register student. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
      setIsSubmitting(false);
    }
  };

  const formik = useFormik({
    initialValues: initialValues,
    validationSchema: validationSchema,
    onSubmit: onSubmit,
  });

  return (
    <Form {...formik}>
      <form onSubmit={formik.handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FormItem>
              <FormLabel>First Name</FormLabel>
              <FormControl>
                <Input 
                  name="first_name" 
                  {...formik.getFieldProps('first_name')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.first_name && formik.touched.first_name ? (<div>{formik.errors.first_name}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>Last Name</FormLabel>
              <FormControl>
                <Input 
                  name="last_name" 
                  {...formik.getFieldProps('last_name')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.last_name && formik.touched.last_name ? (<div>{formik.errors.last_name}</div>) : null}</FormMessage>
            </FormItem>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FormItem className="flex flex-col">
              <FormLabel>Date of Birth</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[240px] pl-3 text-left font-normal",
                        !formik.values.date_of_birth && "text-muted-foreground"
                      )}
                    >
                      {formik.values.date_of_birth ? (
                        format(formik.values.date_of_birth, "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <DatePicker
                    mode="single"
                    selected={formik.values.date_of_birth}
                    onSelect={(date) => {
                      formik.setFieldValue('date_of_birth', date);
                    }}
                    disabled={false}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage>{formik.errors.date_of_birth && formik.touched.date_of_birth ? (<div>{formik.errors.date_of_birth}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>Gender</FormLabel>
              <FormControl>
                <Select onValueChange={(value) => formik.setFieldValue('gender', value)} defaultValue={formik.values.gender}>
                  <SelectTrigger className="w-[240px]">
                    <SelectValue placeholder="Select a gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage>{formik.errors.gender && formik.touched.gender ? (<div>{formik.errors.gender}</div>) : null}</FormMessage>
            </FormItem>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FormItem>
              <FormLabel>Relationship to Student</FormLabel>
              <FormControl>
                <Input 
                  name="relationship" 
                  {...formik.getFieldProps('relationship')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.relationship && formik.touched.relationship ? (<div>{formik.errors.relationship}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input 
                  name="email" 
                  type="email"
                  {...formik.getFieldProps('email')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.email && formik.touched.email ? (<div>{formik.errors.email}</div>) : null}</FormMessage>
            </FormItem>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input 
                  name="phone" 
                  {...formik.getFieldProps('phone')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.phone && formik.touched.phone ? (<div>{formik.errors.phone}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Input 
                  name="address" 
                  {...formik.getFieldProps('address')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.address && formik.touched.address ? (<div>{formik.errors.address}</div>) : null}</FormMessage>
            </FormItem>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input 
                  name="city" 
                  {...formik.getFieldProps('city')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.city && formik.touched.city ? (<div>{formik.errors.city}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>State</FormLabel>
              <FormControl>
                <Input 
                  name="state" 
                  {...formik.getFieldProps('state')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.state && formik.touched.state ? (<div>{formik.errors.state}</div>) : null}</FormMessage>
            </FormItem>
          </div>

          <div>
            <FormItem>
              <FormLabel>Zip Code</FormLabel>
              <FormControl>
                <Input 
                  name="zip" 
                  {...formik.getFieldProps('zip')} 
                />
              </FormControl>
              <FormMessage>{formik.errors.zip && formik.touched.zip ? (<div>{formik.errors.zip}</div>) : null}</FormMessage>
            </FormItem>
          </div>
        </div>

        <div>
          <FormItem>
            <FormLabel>Medical Information</FormLabel>
            <FormControl>
              <Textarea
                name="medical_info"
                placeholder="Any relevant medical information (allergies, conditions, etc.)"
                className="resize-none"
                {...formik.getFieldProps('medical_info')}
              />
            </FormControl>
            <FormMessage>{formik.errors.medical_info && formik.touched.medical_info ? (<div>{formik.errors.medical_info}</div>) : null}</FormMessage>
          </FormItem>
        </div>

        <div>
          <FormItem>
            <FormLabel>Skill Level</FormLabel>
            <FormControl>
              <Input
                name="skill_level"
                placeholder="Enter skill level"
                {...formik.getFieldProps('skill_level')}
              />
            </FormControl>
            <FormMessage>{formik.errors.skill_level && formik.touched.skill_level ? (<div>{formik.errors.skill_level}</div>) : null}</FormMessage>
          </FormItem>
        </div>
        
        <div>
          <FormItem>
            <FormLabel>Avatar URL</FormLabel>
            <FormControl>
              <Input
                name="avatar_url"
                placeholder="Enter avatar URL"
                {...formik.getFieldProps('avatar_url')}
              />
            </FormControl>
            <FormMessage>{formik.errors.avatar_url && formik.touched.avatar_url ? (<div>{formik.errors.avatar_url}</div>) : null}</FormMessage>
          </FormItem>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
