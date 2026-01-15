
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const SubscriptionSuccess = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [processing, setProcessing] = useState(true);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let hasProcessed = false;

    const processSubscription = async (sessionId: string, retryCount = 0): Promise<boolean> => {
      const maxRetries = 3;
      const retryDelay = 1500;

      try {
        const { data, error } = await supabase.functions.invoke('handle-subscription-success', {
          body: { sessionId },
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
        });

        if (error) {
          // Silently retry on transient errors
          if (retryCount < maxRetries) {
            console.log(`Retry ${retryCount + 1}/${maxRetries} for subscription processing...`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
            return processSubscription(sessionId, retryCount + 1);
          }
          throw new Error(`Failed to process subscription: ${error.message}`);
        }

        if (data?.error) {
          // Silently retry on data errors (could be timing issue)
          if (retryCount < maxRetries) {
            console.log(`Retry ${retryCount + 1}/${maxRetries} for subscription processing...`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
            return processSubscription(sessionId, retryCount + 1);
          }
          throw new Error(data.error);
        }

        console.log('Subscription processed successfully:', data);
        return true;
      } catch (error) {
        if (retryCount < maxRetries) {
          console.log(`Retry ${retryCount + 1}/${maxRetries} for subscription processing...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
          return processSubscription(sessionId, retryCount + 1);
        }
        throw error;
      }
    };

    const handleSubscriptionSuccess = async () => {
      // Prevent duplicate processing
      if (hasProcessed) return;
      hasProcessed = true;

      const sessionId = searchParams.get('session_id');
      
      if (!sessionId) {
        toast({
          title: 'Error',
          description: 'No session ID found in URL',
          variant: 'destructive',
        });
        navigate('/admin/subscribe');
        return;
      }

      try {
        await processSubscription(sessionId);
        
        if (!isMounted) return;
        
        // Clear the subscription cache to force fresh data fetch on next page load
        const cacheKey = `subscription_cache_${session?.user?.id}`;
        localStorage.removeItem(cacheKey);
        console.log('Subscription cache cleared for user:', session?.user?.id);
        
        setSuccess(true);
        
        toast({
          title: 'Subscription Activated!',
          description: 'Your SparkMotion Pro subscription is now active.',
        });

        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          if (isMounted) {
            navigate('/dashboard');
          }
        }, 2000);

      } catch (error: any) {
        console.error('Error processing subscription:', error);
        if (!isMounted) return;
        
        toast({
          title: 'Error',
          description: error.message || 'Failed to process subscription.',
          variant: 'destructive',
        });
        navigate('/admin/subscribe');
      } finally {
        if (isMounted) {
          setProcessing(false);
        }
      }
    };

    handleSubscriptionSuccess();

    return () => {
      isMounted = false;
    };
  }, [searchParams, session, navigate, toast]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex items-center p-4">
          <Button variant="ghost" onClick={() => navigate('/')} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <h2 className="text-xl font-bold gym-gradient-text ml-auto">SparkMotion</h2>
        </div>
      </header>
      
      {/* Success Container */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4">
                {processing ? (
                  <Loader2 className="h-12 w-12 text-primary animate-spin" />
                ) : success ? (
                  <CheckCircle className="h-12 w-12 text-green-500" />
                ) : null}
              </div>
              <CardTitle className="text-2xl">
                {processing ? 'Processing...' : success ? 'Success!' : 'Error'}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              {processing && (
                <p className="text-muted-foreground">
                  We're setting up your SparkMotion Pro subscription. This will only take a moment.
                </p>
              )}
              
              {success && (
                <>
                  <p className="text-muted-foreground">
                    Your subscription has been activated successfully! You'll be redirected to your dashboard shortly.
                  </p>
                  <Button onClick={() => navigate('/dashboard')} className="w-full">
                    Go to Dashboard Now
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="border-t py-6">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2023 SparkMotion. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default SubscriptionSuccess;
