
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, DollarSign, Users, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

export function EnrollmentManager() {
  const [view, setView] = useState("browse");
  
  // Mock data for available classes
  const availableClasses = [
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
    },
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
  ];
  
  // Mock data for current enrollments
  const currentEnrollments = [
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

  // Filter options
  const [filters, setFilters] = useState({
    ageRange: "",
    activityType: "",
    day: "",
    timeOfDay: ""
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

  return (
    <div className="space-y-6">
      <Tabs defaultValue="classes" className="w-full">
        <TabsList className="grid w-full md:w-auto grid-cols-3">
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="camps">Camps</TabsTrigger>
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
          
          <div className="grid gap-4 md:grid-cols-2">
            {availableClasses.filter(c => c.type !== 'camp').map((cls) => (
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
        </TabsContent>
        
        <TabsContent value="camps" className="space-y-4 mt-4">
          <h3 className="text-lg font-medium">Available Camps</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {availableClasses.filter(c => c.type === 'camp').map((camp) => (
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
        </TabsContent>
        
        <TabsContent value="my-enrollments" className="space-y-4 mt-4">
          <h3 className="text-lg font-medium">Current Enrollments</h3>
          {currentEnrollments.length > 0 ? (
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
                    <Button variant="destructive">Unenroll</Button>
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
                    <p className="text-sm text-muted-foreground">{item.schedule}</p>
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
            <Button>Proceed to Checkout</Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
