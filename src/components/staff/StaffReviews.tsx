import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { Star, ChevronDown, ChevronUp } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface StaffReview {
  id: string;
  rating: number;
  review_text: string | null;
  satisfaction_rating: number | null;
  feedback: string | null;
  submitted_at: string;
  parent_id: string;
}

interface StaffMember {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  reviews: StaffReview[];
  averageRating: number;
  reviewCount: number;
}

const StaffReviews = () => {
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);

  const { data: staffWithReviews, isLoading, error } = useQuery({
    queryKey: ['staff-reviews'],
    queryFn: async () => {
      // First, get all staff members for the gym
      const { data: staffData, error: staffError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role')
        .in('role', ['staff', 'admin'])
        .eq('gym_id', (await supabase.from('users').select('gym_id').eq('id', (await supabase.auth.getUser()).data.user?.id).single()).data?.gym_id);

      if (staffError) {
        toast({
          title: "Error",
          description: "Failed to fetch staff members",
          variant: "destructive",
        });
        throw staffError;
      }

      // Then get reviews for each staff member
      const { data: reviewsData, error: reviewsError } = await supabase
        .from('staff_reviews')
        .select('*')
        .in('staff_id', staffData?.map(staff => staff.id) || []);

      if (reviewsError) {
        toast({
          title: "Error",
          description: "Failed to fetch reviews",
          variant: "destructive",
        });
        throw reviewsError;
      }

      // Combine staff data with their reviews
      const staffWithReviews: StaffMember[] = (staffData || []).map(staff => {
        const staffReviews = reviewsData?.filter(review => review.staff_id === staff.id) || [];
        const averageRating = staffReviews.length > 0
          ? staffReviews.reduce((sum, review) => sum + review.rating, 0) / staffReviews.length
          : 0;

        return {
          ...staff,
          reviews: staffReviews,
          averageRating: Math.round(averageRating * 10) / 10,
          reviewCount: staffReviews.length
        };
      });

      return staffWithReviews;
    },
  });

  const renderStars = (rating: number, size: 'sm' | 'md' = 'sm') => {
    const starSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-muted-foreground'
            }`}
          />
        ))}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div>
                    <Skeleton className="h-5 w-32 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
                <div className="text-right">
                  <Skeleton className="h-6 w-20 mb-2" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-destructive">Failed to load staff reviews. Please try again.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Staff Reviews</h2>
          <p className="text-muted-foreground">
            View ratings and feedback from parents for your staff members
          </p>
        </div>
      </div>

      {!staffWithReviews || staffWithReviews.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">No staff members found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {staffWithReviews.map((staff) => (
            <Card key={staff.id}>
              <CardContent className="p-0">
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="font-semibold text-primary">
                          {staff.first_name[0]}{staff.last_name[0]}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">
                          {staff.first_name} {staff.last_name}
                        </h3>
                        <Badge variant="secondary" className="capitalize">
                          {staff.role}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="flex items-center gap-2 justify-end mb-2">
                        {renderStars(Math.round(staff.averageRating))}
                        <span className="font-semibold">
                          {staff.averageRating > 0 ? staff.averageRating.toFixed(1) : 'No rating'}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {staff.reviewCount} review{staff.reviewCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  
                  {staff.reviews.length > 0 && (
                    <Collapsible
                      open={expandedStaff === staff.id}
                      onOpenChange={(open) => setExpandedStaff(open ? staff.id : null)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full mt-4 justify-between">
                          <span>View Reviews ({staff.reviews.length})</span>
                          {expandedStaff === staff.id ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      
                      <CollapsibleContent className="mt-4">
                        <div className="space-y-4 border-t pt-4">
                          {staff.reviews.map((review) => (
                            <div
                              key={review.id}
                              className="bg-muted/50 rounded-lg p-4 border-l-4 border-l-primary"
                            >
                              <div className="flex items-center justify-between mb-2">
                                {renderStars(review.rating, 'sm')}
                                 <span className="text-sm text-muted-foreground">
                                   {formatDate(review.submitted_at)}
                                 </span>
                               </div>
                               
                               <div className="space-y-3">
                                 {review.satisfaction_rating && (
                                   <div>
                                     <p className="text-xs text-muted-foreground mb-1">Student Satisfaction:</p>
                                     <div className="flex items-center gap-2">
                                       {renderStars(review.satisfaction_rating, 'sm')}
                                       <span className="text-xs">({review.satisfaction_rating}/5)</span>
                                     </div>
                                   </div>
                                 )}
                                 
                                 {review.review_text && (
                                   <div>
                                     <p className="text-xs text-muted-foreground mb-1">Review:</p>
                                     <p className="text-sm leading-relaxed">
                                       "{review.review_text}"
                                     </p>
                                   </div>
                                 )}
                                 
                                 {review.feedback && review.feedback !== review.review_text && (
                                   <div>
                                     <p className="text-xs text-muted-foreground mb-1">Additional Feedback:</p>
                                     <p className="text-sm leading-relaxed text-muted-foreground">
                                       "{review.feedback}"
                                     </p>
                                   </div>
                                 )}
                               </div>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StaffReviews;