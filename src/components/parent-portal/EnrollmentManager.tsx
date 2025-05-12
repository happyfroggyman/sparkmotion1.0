import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, Filter, PercentIcon, Search, ShoppingCart, Users, DollarSign, MapPin } from "lucide-react";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Badge } from "@/components/ui/badge";
import { format as formatDate } from "date-fns";
import { formatTimeTo12Hour } from "@/lib/utils"; // Import the time formatting utility
import { useNavigate } from "react-router-dom";

interface Event {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  price: number;
  type: string;
  ageRange: string;
  spotsAvailable: number;
}

interface RegisteredEvent {
  id: string;
  eventName: string;
  student: string;
  date: string;
  time: string;
  location: string;
  status: string;
}

interface ClassItem {
  id: number;
  name: string;
  ageRange: string;
  schedule: string;
  price: number;
  spotsAvailable: number;
  startDate: string;
  type?: string;
}

export const EnrollmentManager: React.FC = () => {
  const [view, setView] = useState("browse");
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // State for data
  const [availableClasses, setAvailableClasses] = useState<ClassItem[]>([]);
  const [availableCamps, setAvailableCamps] = useState<ClassItem[]>([]);
  const [availableEvents, setAvailableEvents] = useState<Event[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<RegisteredEvent[]>([]);
  const [currentEnrollments, setCurrentEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState<{[key: string]: boolean}>({
    classes: false,
    camps: false,
    events: false,
    registeredEvents: false,
    enrollments: false
  });
  
  // Filter options
  const [filters, setFilters] = useState({
    ageRange: "",
    activityType: "",
    day: "",
    timeOfDay: "",
    eventType: "all"
  });

  // Shopping cart
  const [cart, setCart] = useState<any[]>([]);
  
  // Add to cart function
  const addToCart = (classItem: any) => {
    setCart([...cart, classItem]);
  };
  
  // Remove from cart function
  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.id !== id));
  };
  
  useEffect(() => {
    if (!profile?.gym_id) return;
    
    const fetchEvents = async () => {
      setLoading(prev => ({ ...prev, events: true, registeredEvents: true }));
      try {
        // Fetch available events from Supabase
        const { data: eventData, error: eventError } = await supabase
          .from('events')
          .select(`
            id,
            name,
            type,
            date,
            start_time,
            end_time,
            location,
            description,
            max_participants,
            price,
            gym_id
          `)
          .eq('gym_id', profile.gym_id);
        
        if (eventError) throw eventError;
        
        // Transform events data
        const transformedEvents = eventData?.map(event => {
          // Calculate spots available (mock for now)
          // In a real app, you would count registrations and compare with max_participants
          const spotsAvailable = event.max_participants || 0;
          
          return {
            id: event.id,
            name: event.name,
            date: event.date || 'Multiple dates',
            time: `${formatTimeTo12Hour(event.start_time)} - ${formatTimeTo12Hour(event.end_time)}`,
            location: event.location,
            price: event.price || 0, // Use the actual price from the database
            type: event.type || 'event',
            ageRange: 'All ages', // Mock age range - in production you'd have an age_range field
            spotsAvailable: spotsAvailable,
            description: event.description
          };
        }) || [];
        
        setAvailableEvents(transformedEvents);
        
        // Fetch registered events
        if (profile.id) {
          // In a real app, you'd use student_id to get registrations for student(s) associated with parent
          // Here we'll just mock some data for now
          const { data: registrationData, error: registrationError } = await supabase
            .from('event_registrations')
            .select(`
              id,
              event_instance_id,
              student_id,
              registration_date,
              attended,
              notes,
              event_instance:event_instances (
                event_id,
                date,
                start_time,
                end_time,
                event:events (
                  id,
                  name,
                  location,
                  gym_id
                )
              )
            `)
            .eq('student_id', profile.id);
          
          if (registrationError) throw registrationError;
          
          // Transform registration data
          const transformedRegistrations = registrationData?.filter(reg => {
            // Filter out registrations that don't have valid event data
            return reg.event_instance && 
                   reg.event_instance.event && 
                   reg.event_instance.event.gym_id === profile.gym_id;
          }).map(reg => {
            return {
              id: reg.id,
              eventName: reg.event_instance.event.name,
              student: profile.first_name + " " + profile.last_name, // Mock student name
              date: reg.event_instance.date,
              time: `${formatTimeTo12Hour(reg.event_instance.start_time)} - ${formatTimeTo12Hour(reg.event_instance.end_time)}`,
              location: reg.event_instance.event.location,
              status: reg.attended ? 'completed' : 'upcoming'
            };
          }) || [];
          
          setRegisteredEvents(transformedRegistrations);
        }
      } catch (error: any) {
        console.error("Error fetching events:", error.message);
        toast({
          title: "Error fetching events",
          description: error.message,
          variant: "destructive"
        });
      } finally {
        setLoading(prev => ({ ...prev, events: false, registeredEvents: false }));
      }
    };
    
    const fetchClasses = async () => {
      setLoading(prev => ({ ...prev, classes: true, camps: true, enrollments: true }));
      
      try {
        // In a real application, we would fetch actual class data from Supabase
        // For now we'll use the mock data
        
        // Mock data for available classes (would be replaced with Supabase query)
        const mockClasses = [
          {
            id: 1,
            name: "Beginner Gymnastics",
            ageRange: "3-5 years",
            schedule: "Mondays, 4:00 PM - 5:00 PM",
            price: 85,
            spotsAvailable: 3,
            startDate: "June 15, 2023",
          },
          {
            id: 2,
            name: "Intermediate Dance",
            ageRange: "6-8 years",
            schedule: "Tuesdays, 5:00 PM - 6:30 PM",
            price: 95,
            spotsAvailable: 5,
            startDate: "June 20, 2023",
          },
          {
            id: 3,
            name: "Advanced Gymnastics",
            ageRange: "9-12 years",
            schedule: "Wednesdays, 4:30 PM - 6:00 PM",
            price: 110,
            spotsAvailable: 2,
            startDate: "June 22, 2023",
          }
        ] as ClassItem[];
        
        // Mock data for available camps
        const mockCamps = [
          {
            id: 4,
            name: "Summer Camp: Olympic Stars",
            ageRange: "6-12 years",
            schedule: "July 10-14, 9:00 AM - 3:00 PM",
            price: 299,
            spotsAvailable: 8,
            startDate: "July 10, 2023",
            type: "camp"
          }
        ] as ClassItem[];
        
        // Mock data for current enrollments
        const mockEnrollments = [
          {
            id: 101,
            className: "Beginner Tumbling",
            student: "Emma Johnson",
            schedule: "Fridays, 3:30 PM - 4:30 PM",
            startDate: "May 5, 2023",
            endDate: "August 25, 2023",
            status: "active"
          },
          {
            id: 102,
            className: "Intermediate Ballet",
            student: "Michael Johnson",
            schedule: "Thursdays, 5:00 PM - 6:00 PM",
            startDate: "April 15, 2023",
            endDate: "July 30, 2023",
            status: "active"
          }
        ];
        
        setAvailableClasses(mockClasses.filter(c => !c.type));
        setAvailableCamps(mockCamps);
        setCurrentEnrollments(mockEnrollments);
      } catch (error: any) {
        console.error("Error fetching classes:", error.message);
        toast({
          title: "Error fetching classes",
          description: error.message,
          variant: "destructive"
        });
      } finally {
        setLoading(prev => ({ ...prev, classes: false, camps: false, enrollments: false }));
      }
    };
    
    const fetchEnrollments = async () => {
      if (!profile?.id) return;
      
      setLoading(prev => ({ ...prev, enrollments: true }));
      try {
        // First, get all students associated with this parent
        const { data: students, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentError) throw studentError;
        
        if (students && students.length > 0) {
          // Now get all enrollments for these students
          const studentIds = students.map(student => student.id);
          
          // Get the enrollments first
          const { data: enrollmentData, error: enrollmentError } = await supabase
            .from('enrollments')
            .select(`
              id, 
              start_date,
              end_date,
              student_id,
              class_id
            `)
            .in('student_id', studentIds);
            
          if (enrollmentError) throw enrollmentError;
          
          // Then get the classes separately
          const classIds = enrollmentData.map(enrollment => enrollment.class_id);
          
          const { data: classesData, error: classesError } = await supabase
            .from('classes')
            .select(`
              id,
              name,
              day_of_week,
              start_time,
              end_time
            `)
            .in('id', classIds);
            
          if (classesError) throw classesError;
          
          // Create a map of class details for easy lookup
          const classMap = {};
          classesData.forEach(cls => {
            classMap[cls.id] = cls;
          });
          
          // Transform the data into the format we need
          const formattedEnrollments = enrollmentData.map(enrollment => {
            // Find the student for this enrollment
            const student = students.find(s => s.id === enrollment.student_id);
            const studentName = student ? `${student.first_name} ${student.last_name}` : 'Unknown Student';
            
            // Find the class details
            const classDetails = classMap[enrollment.class_id];
            
            // Format the class schedule
            const schedule = classDetails?.day_of_week ? 
              `${classDetails.day_of_week}s, ${formatTimeTo12Hour(classDetails.start_time)} - ${formatTimeTo12Hour(classDetails.end_time)}` : 
              'Schedule not available';
            
            return {
              id: enrollment.id,
              className: classDetails?.name || 'Unknown Class',
              student: studentName,
              schedule,
              startDate: formatDate(new Date(enrollment.start_date), 'MMMM d, yyyy'),
              endDate: enrollment.end_date ? formatDate(new Date(enrollment.end_date), 'MMMM d, yyyy') : 'Ongoing',
              status: isEnrollmentActive(enrollment.end_date) ? 'active' : 'inactive'
            };
          });
          
          setCurrentEnrollments(formattedEnrollments);
        } else {
          setCurrentEnrollments([]);
        }
      } catch (error: any) {
        console.error('Error fetching enrollments:', error.message);
        toast({
          title: "Error fetching enrollments",
          description: error.message,
          variant: "destructive"
        });
        
        // Fallback to mock data for enrollments when there's an error
        setCurrentEnrollments([
          {
            id: 101,
            className: "Beginner Tumbling",
            student: "Emma Johnson",
            schedule: "Fridays, 3:30 PM - 4:30 PM",
            startDate: "May 5, 2023",
            endDate: "August 25, 2023",
            status: "active"
          },
          {
            id: 102,
            className: "Intermediate Ballet",
            student: "Michael Johnson",
            schedule: "Thursdays, 5:00 PM - 6:00 PM",
            startDate: "April 15, 2023",
            endDate: "July 30, 2023",
            status: "active"
          }
        ]);
      } finally {
        setLoading(prev => ({ ...prev, enrollments: false }));
      }
    };
    
    const isEnrollmentActive = (endDate: string | null) => {
      if (!endDate) return true; // If no end date, consider it active
      const today = new Date();
      const end = new Date(endDate);
      return end >= today;
    };
    
    fetchEvents();
    fetchClasses();
    fetchEnrollments();
  }, [profile, toast]);

  // Handle checkout
  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to your cart before proceeding to checkout.",
        variant: "destructive"
      });
      return;
    }

    // Navigate to checkout page with cart items
    navigate('/checkout', { state: { cartItems: cart } });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="classes" className="w-full">
        <TabsList className="grid w-full md:w-auto grid-cols-4">
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="camps">Camps</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="my-enrollments">My Enrollments</TabsTrigger>
        </TabsList>
        
        <TabsContent value="classes" className="space-y-4 mt-4">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <h3 className="text-lg font-medium">Available Classes</h3>
            
            <div className="flex flex-wrap gap-3">
              <Select value={filters.ageRange} onValueChange={(val) => setFilters({...filters, ageRange: val})}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Age Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3-5">3-5 years</SelectItem>
                  <SelectItem value="6-8">6-8 years</SelectItem>
                  <SelectItem value="9-12">9-12 years</SelectItem>
                  <SelectItem value="13+">13+ years</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filters.day} onValueChange={(val) => setFilters({...filters, day: val})}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Day of Week" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monday">Monday</SelectItem>
                  <SelectItem value="tuesday">Tuesday</SelectItem>
                  <SelectItem value="wednesday">Wednesday</SelectItem>
                  <SelectItem value="thursday">Thursday</SelectItem>
                  <SelectItem value="friday">Friday</SelectItem>
                  <SelectItem value="saturday">Saturday</SelectItem>
                  <SelectItem value="sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {loading.classes ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {availableClasses.map((cls) => (
                <Card key={cls.id}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle>{cls.name}</CardTitle>
                      <Badge variant="outline">{cls.ageRange}</Badge>
                    </div>
                    <CardDescription>{cls.startDate}</CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{cls.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">${cls.price} per month</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{cls.spotsAvailable} spots available</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      onClick={() => addToCart(cls)} 
                      className="w-full"
                      disabled={cart.some(item => item.id === cls.id)}
                    >
                      {cart.some(item => item.id === cls.id) ? "Added to Cart" : "Add to Cart"}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="camps" className="space-y-4 mt-4">
          <h3 className="text-lg font-medium">Available Camps</h3>
          
          {loading.camps ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {availableCamps.map((camp) => (
                <Card key={camp.id}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle>{camp.name}</CardTitle>
                      <Badge className="bg-orange-500">{camp.ageRange}</Badge>
                    </div>
                    <CardDescription>{camp.startDate}</CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{camp.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">${camp.price}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{camp.spotsAvailable} spots available</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      onClick={() => addToCart(camp)} 
                      className="w-full"
                      disabled={cart.some(item => item.id === camp.id)}
                    >
                      {cart.some(item => item.id === camp.id) ? "Added to Cart" : "Add to Cart"}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        {/* Events Tab */}
        <TabsContent value="events" className="space-y-4 mt-4">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <h3 className="text-lg font-medium">Upcoming Events</h3>
            
            <div className="flex flex-wrap gap-3">
              <Select value={filters.eventType} onValueChange={(val) => setFilters({...filters, eventType: val})}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Event Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  <SelectItem value="exhibition">Exhibitions</SelectItem>
                  <SelectItem value="workshop">Workshops</SelectItem>
                  <SelectItem value="social">Social Events</SelectItem>
                  <SelectItem value="clinic">Clinics</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {loading.events ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <>
              {/* Card view for events */}
              <div className="grid gap-4 md:grid-cols-2">
                {availableEvents
                  .filter(event => filters.eventType === 'all' || event.type === filters.eventType.toLowerCase())
                  .map((event) => (
                    <Card key={event.id}>
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle>{event.name}</CardTitle>
                          <Badge variant={event.type === 'exhibition' ? 'default' : 
                                  event.type === 'workshop' ? 'secondary' :
                                  event.type === 'social' ? 'outline' : 'destructive'}>
                            {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                          </Badge>
                        </div>
                        <CardDescription>{event.date}</CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.spotsAvailable} spots available</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">${event.price}</span>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button 
                          onClick={() => addToCart(event)} 
                          className="w-full"
                          disabled={cart.some(item => item.id === event.id)}
                        >
                          {cart.some(item => item.id === event.id) ? "Added to Cart" : "Register"}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
              </div>
              
              {/* Table view for events */}
              <div className="mt-8">
                <h4 className="text-lg font-medium mb-4">Events Table View</h4>
                <Card>
                  <CardContent className="p-6">
                    {availableEvents.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">No events available.</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Event Name</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {availableEvents
                            .filter(event => filters.eventType === 'all' || event.type === filters.eventType.toLowerCase())
                            .map((event) => (
                              <TableRow key={event.id}>
                                <TableCell className="font-medium">{event.name}</TableCell>
                                <TableCell>{event.date}</TableCell>
                                <TableCell>{event.time}</TableCell>
                                <TableCell>{event.location}</TableCell>
                                <TableCell>
                                  <Badge variant={event.type === 'exhibition' ? 'default' : 
                                          event.type === 'workshop' ? 'secondary' :
                                          event.type === 'social' ? 'outline' : 'destructive'}>
                                    {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    size="sm"
                                    onClick={() => addToCart(event)} 
                                    disabled={cart.some(item => item.id === event.id)}
                                  >
                                    {cart.some(item => item.id === event.id) ? "Added" : "Register"}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
          
          <div className="mt-8">
            <h3 className="text-lg font-medium mb-4">My Registered Events</h3>
            {loading.registeredEvents ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
              </div>
            ) : registeredEvents.length > 0 ? (
              <>
                {/* Card view for registered events */}
                <div className="grid gap-4 md:grid-cols-2">
                  {registeredEvents.map((event) => (
                    <Card key={event.id}>
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle>{event.eventName}</CardTitle>
                          <Badge variant={event.status === 'upcoming' ? 'default' : 'secondary'}>
                            {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                          </Badge>
                        </div>
                        <CardDescription>{event.student}</CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.date}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{event.location}</span>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button variant="outline" className="w-full">View Details</Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
                
                {/* Table view for registered events */}
                <div className="mt-6">
                  <Card>
                    <CardContent className="p-6">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Event Name</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {registeredEvents.map((event) => (
                            <TableRow key={event.id}>
                              <TableCell className="font-medium">{event.eventName}</TableCell>
                              <TableCell>{event.date}</TableCell>
                              <TableCell>{event.time}</TableCell>
                              <TableCell>{event.location}</TableCell>
                              <TableCell>
                                <Badge variant={event.status === 'upcoming' ? 'default' : 'secondary'}>
                                  {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              </>
            ) : (
              <p className="text-center py-6 text-muted-foreground">No registered events</p>
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="my-enrollments" className="space-y-4 mt-4">
          <h3 className="text-lg font-medium">Current Enrollments</h3>
          {loading.enrollments ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : currentEnrollments.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {currentEnrollments.map((enrollment) => (
                <Card key={enrollment.id}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle>{enrollment.className}</CardTitle>
                      <Badge variant={enrollment.status === 'active' ? 'default' : 'secondary'}>
                        {enrollment.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <CardDescription>{enrollment.student}</CardDescription>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{enrollment.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {enrollment.startDate} - {enrollment.endDate}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-between">
                    <Button variant="outline">View Details</Button>
                    {enrollment.status === 'active' && (
                      <Button variant="destructive">Unenroll</Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center py-6 text-muted-foreground">No current enrollments</p>
          )}
        </TabsContent>
      </Tabs>
      
      {cart.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Shopping Cart ({cart.length})</CardTitle>
            <CardDescription>Items in your cart will be reserved for 60 minutes</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {cart.map((item) => (
                <li key={item.id} className="flex justify-between items-center border-b pb-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.schedule || item.time}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-semibold">${item.price}</p>
                    <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.id)}>
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="flex justify-between">
            <div>
              <p className="text-lg font-bold">
                Total: ${cart.reduce((sum, item) => sum + item.price, 0)}
              </p>
            </div>
            <Button onClick={handleCheckout}>Proceed to Checkout</Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

export default EnrollmentManager;
