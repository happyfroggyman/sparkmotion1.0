import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Smartphone, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const sessionId = searchParams.get('session_id');
  const isMobile = searchParams.get('mobile') === 'true';

  useEffect(() => {
    const processEnrollment = async () => {
      if (!sessionId) {
        setError('No session ID found');
        setProcessing(false);
        return;
      }

      // Check if this session has already been processed
      const processedKey = `enrollment_processed_${sessionId}`;
      if (sessionStorage.getItem(processedKey)) {
        console.log('Enrollment already processed for session:', sessionId);
        setProcessing(false);
        return;
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;

        const { data, error: fnError } = await supabase.functions.invoke('create-enrollment', {
          body: { session_id: sessionId },
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });

        if (fnError) {
          console.error('Error creating enrollment:', fnError);
          setError(fnError.message || 'Failed to process enrollment');
        } else {
          console.log('Enrollment created successfully:', data);
          // Mark this session as processed
          sessionStorage.setItem(processedKey, 'true');
          
          // Invalidate enrollment cache
          queryClient.invalidateQueries({ queryKey: ['enrollments'] });
          
          toast({
            title: "Enrollment Successful!",
            description: "Your enrollment has been completed.",
          });
        }
      } catch (err: any) {
        console.error('Error processing enrollment:', err);
        setError(err.message || 'An unexpected error occurred');
      } finally {
        setProcessing(false);
      }
    };

    processEnrollment();
  }, [sessionId, queryClient, toast]);

  const handleReturnToApp = () => {
    if (isMobile) {
      // Use Universal Link to return to the app
      // This will open the app if installed, or stay on web otherwise
      window.location.href = 'https://sparkmotion.io/parent-portal?tab=family';
    } else {
      navigate('/parent-portal?tab=family');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-muted">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          {processing ? (
            <Loader2 className="h-16 w-16 mx-auto text-primary mb-4 animate-spin" />
          ) : error ? (
            <div className="h-16 w-16 mx-auto text-destructive mb-4 flex items-center justify-center">
              <span className="text-4xl">⚠️</span>
            </div>
          ) : (
            <CheckCircle className="h-16 w-16 mx-auto text-green-500 mb-4" />
          )}
          <CardTitle className="text-2xl">
            {processing ? 'Processing...' : error ? 'Issue Detected' : 'Payment Successful!'}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {processing ? (
            <p className="text-muted-foreground">
              Finalizing your enrollment, please wait...
            </p>
          ) : error ? (
            <>
              <p className="text-muted-foreground">
                Your payment was successful, but there was an issue finalizing your enrollment.
              </p>
              <p className="text-sm text-destructive">{error}</p>
              <p className="text-sm text-muted-foreground">
                Please contact support if the issue persists.
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">
              Your enrollment has been completed successfully.
            </p>
          )}

          {!processing && isMobile && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <Smartphone className="h-8 w-8 mx-auto text-blue-500 mb-2" />
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Tap the button below to return to the SparkMotion app
              </p>
            </div>
          )}

          {!processing && (
            <Button onClick={handleReturnToApp} className="w-full" size="lg">
              {isMobile ? 'Return to App' : 'View Enrollments'}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
