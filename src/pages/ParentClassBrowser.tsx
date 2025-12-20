import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowLeft, SlidersHorizontal, Loader2 } from "lucide-react";
import { useGymBranding } from "@/hooks/useGymBranding";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EnrollmentDialog } from "@/components/parent-portal/EnrollmentDialog";
import { formatTime } from "@/utils/enrollment";
import { Helmet } from "react-helmet";

interface ClassInfo {
  id: string;
  name: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  instructor: string;
  schedule: string;
  maxStudents: number;
  minAge: number | null;
  maxAge: number | null;
  ageRange: string;
  price: number;
  gym_id?: string;
  currentEnrollments?: number;
  payment_plans?: any;
}

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_MAP: { [key: string]: number } = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export default function ParentClassBrowser() {
  const navigate = useNavigate();
  const { profile, gymData } = useAuth();
  const { toast } = useToast();
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [enrollmentDialogOpen, setEnrollmentDialogOpen] = useState(false);
  const [gymId, setGymId] = useState<string | null>(null);
  const [gymName, setGymName] = useState<string | null>(null);
  
  // Apply gym branding
  const { gymDetails, branding, isLoading: brandingLoading } = useGymBranding(gymSlug);
  
  // Filter states
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [programFilter, setProgramFilter] = useState<string>("all");
  const [dayFilter, setDayFilter] = useState<string>("all");

  useEffect(() => {
    const init = async () => {
      if (profile?.gym_id) {
        setGymId(profile.gym_id);
        setGymName(gymData?.name || null);
        return;
      }
      if (gymSlug) {
        try {
          const { data: gym, error } = await supabase
            .from('gyms')
            .select('id, name')
            .eq('slug', gymSlug)
            .maybeSingle();
          if (!error && gym) {
            setGymId(gym.id);
            setGymName(gym.name);
          }
        } catch (e) {
          console.error('Error fetching gym by slug:', e);
        }
      }
    };
    init();
  }, [profile?.gym_id, gymSlug, gymData?.name]);

  useEffect(() => {
    if (profile?.gym_id || gymId) {
      fetchClasses();
    }
  }, [profile?.gym_id, gymId]);

  const getAgeRange = (minAge: number | null, maxAge: number | null): string => {
    if (minAge !== null && maxAge !== null) {
      return `Ages ${minAge}-${maxAge}`;
    } else if (minAge !== null) {
      return `Ages ${minAge}+`;
    } else if (maxAge !== null) {
      return `Ages up to ${maxAge}`;
    }
    return 'All ages';
  };

  const fetchClasses = async () => {
    const currentGymId = profile?.gym_id || gymId;
    if (!currentGymId) return;

    setLoading(true);
    try {
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, name, day_of_week, start_time, end_time, instructor, max_students, min_age, max_age, price, gym_id, payment_plans')
        .eq('gym_id', currentGymId);
        
      if (classError) throw classError;

      // Get enrollment counts for each class only if authenticated
      const classesWithEnrollments = await Promise.all(
        (classData || []).map(async (cls) => {
          let currentEnrollments: number | undefined = undefined;
          if (profile?.gym_id) {
            const { count } = await supabase
              .from('enrollments')
              .select('*', { count: 'exact', head: true })
              .eq('class_id', cls.id);
            currentEnrollments = count || 0;
          }

          const schedule = cls.day_of_week ? 
            `${cls.day_of_week}s, ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}` : 
            'Schedule not available';

          return {
            id: cls.id,
            name: cls.name || 'Unnamed Class',
            dayOfWeek: cls.day_of_week || '',
            startTime: cls.start_time,
            endTime: cls.end_time,
            instructor: '',
            schedule,
            maxStudents: cls.max_students || 0,
            minAge: cls.min_age,
            maxAge: cls.max_age,
            ageRange: getAgeRange(cls.min_age, cls.max_age),
            price: cls.price || 0,
            gym_id: cls.gym_id,
            currentEnrollments,
            payment_plans: cls.payment_plans,
          };
        })
      );
      
      setClasses(classesWithEnrollments);
    } catch (error: any) {
      console.error('Error fetching classes:', error.message);
      toast({
        title: "Error",
        description: "Failed to fetch classes. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = (classInfo: ClassInfo) => {
    setSelectedClass(classInfo);
    setEnrollmentDialogOpen(true);
  };

  const handleEnrollmentSuccess = () => {
    fetchClasses();
    toast({
      title: "Enrollment Successful",
      description: "Your student has been enrolled in the class"
    });
  };

  const getClassStatus = (cls: ClassInfo) => {
    if (cls.currentEnrollments === undefined) return "OPEN";
    if (cls.currentEnrollments >= cls.maxStudents) return "WAITLIST";
    return "OPEN";
  };

  const getDayIndex = (dayOfWeek: string): number => {
    return DAY_MAP[dayOfWeek.toLowerCase()] ?? -1;
  };

  // Filter classes
  const filteredClasses = classes.filter((cls) => {
    if (dayFilter !== "all" && cls.dayOfWeek.toLowerCase() !== dayFilter) return false;
    if (ageFilter !== "all") {
      const age = parseInt(ageFilter);
      if (cls.minAge !== null && age < cls.minAge) return false;
      if (cls.maxAge !== null && age > cls.maxAge) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-primary-foreground">
      <Helmet>
        <title>Browse Classes | {gymName || gymData?.name || "Parent Portal"}</title>
      </Helmet>

      {/* Header */}
      <div className="bg-primary/50 backdrop-blur-sm border-b border-white/10">
        <div className="container mx-auto px-3 py-3 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const path = isPortalSubdomain ? `/${gymSlug}` : `/${gymSlug}/parent-portal`;
              navigate(path);
            }}
            className="text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-white text-lg font-bold">Classes</h1>
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="container mx-auto px-3 py-4">
        <div className="flex flex-wrap gap-2 mb-4">
          <Select value={ageFilter} onValueChange={setAgeFilter}>
            <SelectTrigger className="w-[120px] h-9 text-sm bg-white/95 backdrop-blur-sm border-white/20">
              <SelectValue placeholder="Ages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Ages</SelectItem>
              <SelectItem value="3">3 years</SelectItem>
              <SelectItem value="4">4 years</SelectItem>
              <SelectItem value="5">5 years</SelectItem>
              <SelectItem value="6">6 years</SelectItem>
              <SelectItem value="7">7+ years</SelectItem>
            </SelectContent>
          </Select>

          <Select value={genderFilter} onValueChange={setGenderFilter}>
            <SelectTrigger className="w-[120px] h-9 text-sm bg-white/95 backdrop-blur-sm border-white/20">
              <SelectValue placeholder="Genders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genders</SelectItem>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="coed">Co-Ed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={programFilter} onValueChange={setProgramFilter}>
            <SelectTrigger className="w-[120px] h-9 text-sm bg-white/95 backdrop-blur-sm border-white/20">
              <SelectValue placeholder="Programs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Programs</SelectItem>
              <SelectItem value="gymnastics">Gymnastics</SelectItem>
              <SelectItem value="tumbling">Tumbling</SelectItem>
              <SelectItem value="ninja">Ninja</SelectItem>
            </SelectContent>
          </Select>

          <Select value={dayFilter} onValueChange={setDayFilter}>
            <SelectTrigger className="w-[120px] h-9 text-sm bg-white/95 backdrop-blur-sm border-white/20">
              <SelectValue placeholder="Days" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Days</SelectItem>
              <SelectItem value="monday">Monday</SelectItem>
              <SelectItem value="tuesday">Tuesday</SelectItem>
              <SelectItem value="wednesday">Wednesday</SelectItem>
              <SelectItem value="thursday">Thursday</SelectItem>
              <SelectItem value="friday">Friday</SelectItem>
              <SelectItem value="saturday">Saturday</SelectItem>
              <SelectItem value="sunday">Sunday</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Classes Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredClasses.map((cls, index) => {
              const status = getClassStatus(cls);
              const dayIndex = getDayIndex(cls.dayOfWeek);

              return (
                <Card
                  key={cls.id}
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 animate-fade-in cursor-pointer"
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => handleEnroll(cls)}
                >
                  <div className="p-4 space-y-3">
                    {/* Class Name and Age */}
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        {cls.name}
                      </h3>
                      <p className="text-xs text-gray-600">{cls.ageRange}</p>
                    </div>

                    {/* Schedule */}
                    <div className="text-xs text-gray-700">
                      <span className="font-medium">{cls.dayOfWeek}</span>
                      {" | "}
                      <span>
                        {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                      </span>
                    </div>

                    {/* Days of Week */}
                    <div className="flex gap-1.5">
                      {DAYS.map((day, index) => (
                        <div
                          key={index}
                          className={`w-7 h-7 flex items-center justify-center text-xs font-medium rounded ${
                            index === dayIndex
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Status Badge */}
                    <div className="flex justify-end">
                      <Badge
                        variant={status === "OPEN" ? "default" : "destructive"}
                        className={`text-xs ${
                          status === "OPEN"
                            ? "bg-green-500 hover:bg-green-600 border-green-600"
                            : "bg-red-500 hover:bg-red-600 border-red-600"
                        }`}
                      >
                        {status}
                      </Badge>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {!loading && filteredClasses.length === 0 && (
          <div className="text-center py-20">
            <p className="text-white text-xl">No classes found matching your filters</p>
          </div>
        )}
      </div>

      <EnrollmentDialog
        isOpen={enrollmentDialogOpen}
        onClose={() => setEnrollmentDialogOpen(false)}
        classInfo={selectedClass}
        onSuccess={handleEnrollmentSuccess}
      />
    </div>
  );
}
