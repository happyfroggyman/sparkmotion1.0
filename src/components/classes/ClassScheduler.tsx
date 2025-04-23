import React, { useState, useEffect } from 'react';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useToast } from "@/hooks/use-toast"
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const FormSchema = z.object({
  name: z.string().min(2, {
    message: "Class name must be at least 2 characters.",
  }),
  date: z.date({
    required_error: "A date of birth is required.",
  }),
  startTime: z.string().min(5, {
    message: "Start time is required."
  }),
  endTime: z.string().min(5, {
    message: "End time is required."
  }),
  instructor: z.string().min(2, {
    message: "Instructor name must be at least 2 characters.",
  }),
  maxStudents: z.number().min(1, {
    message: "Must have at least one student."
  }),
  classTypeId: z.string().optional(),
})

interface ClassSchedulerProps {
  onClassAdded?: () => void;
}

export function ClassScheduler({ onClassAdded }: ClassSchedulerProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classTypes, setClassTypes] = useState([]);
  const { gymData } = useAuth();
  const gymId = gymData?.id;

  useEffect(() => {
    const fetchClassTypes = async () => {
      try {
        const { data, error } = await supabase
          .from('gym_settings')
          .select('class_types')
          .eq('id', gymId)
          .single();

        if (error) {
          console.error("Error fetching class types:", error);
        }

        if (data && data.class_types) {
          setClassTypes(data.class_types);
        }
      } catch (error) {
        console.error("Error fetching class types:", error);
      }
    };

    if (gymId) {
      fetchClassTypes();
    }
  }, [gymId]);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: "",
      date: new Date(),
      startTime: "09:00",
      endTime: "10:00",
      instructor: "",
      maxStudents: 1,
    },
  })

  function onSubmit(data: z.infer<typeof FormSchema>) {
    console.log("data", data)
    /**
     * @todo add class to database
     */
    toast({
      title: "You submitted the following values:",
      description: (
        <pre className="mt-2 w-[340px] rounded-md bg-slate-950 p-4">
          <code className="text-white">{JSON.stringify(data, null, 2)}</code>
        </pre>
      ),
    })
  }

  const addClass = async (formData: any) => {
    setIsSubmitting(true);
    
    try {
      const newClass = {
        gym_id: gymId,
        name: formData.name,
        date: formData.date,
        start_time: formData.startTime,
        end_time: formData.endTime,
        instructor: formData.instructor,
        max_students: formData.maxStudents,
        class_type_id: formData.classTypeId || null, // Add the missing property
      };
      
      const { data, error } = await supabase
        .from('classes')
        .insert([
          { 
            gym_id: gymId,
            name: formData.name,
            schedule: `${formData.date} ${formData.startTime} - ${formData.endTime}`,
          },
        ])
        .select()

      if (error) {
        console.error("Error adding class:", error);
        toast({
          title: "Error",
          description: "Failed to add class.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Class added successfully.",
        });
        
        // Call the onClassAdded callback if provided
        if (onClassAdded) {
          onClassAdded();
        }
      }
    } catch (error) {
      console.error("Error adding class:", error);
      toast({
        title: "Error",
        description: "Failed to add class.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(addClass)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Class name</FormLabel>
              <FormControl>
                <Input placeholder="Enter class name" {...field} />
              </FormControl>
              <FormDescription>
                This is the name of the class that will be displayed to students.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date of birth</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[240px] pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {field.value ? (
                        format(field.value, "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) =>
                      date > new Date() || date < new Date("1900-01-01")
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormDescription>
                The date of the class.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <FormField
            control={form.control}
            name="startTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Time</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormDescription>
                  The time the class starts.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End Time</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormDescription>
                  The time the class ends.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="instructor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instructor</FormLabel>
              <FormControl>
                <Input placeholder="Enter instructor name" {...field} />
              </FormControl>
              <FormDescription>
                The name of the instructor teaching the class.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="maxStudents"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Students</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="Enter max students"
                  {...field}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                />
              </FormControl>
              <FormDescription>
                The maximum number of students allowed in the class.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="classTypeId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Class Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a class type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {classTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                Select the type of class.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Add Class"}
        </Button>
      </form>
    </Form>
  )
}
