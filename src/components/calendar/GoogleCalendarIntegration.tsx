import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

// Replace these with your actual Google API credentials when ready
const CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID'; 
const API_KEY = 'YOUR_GOOGLE_API_KEY';
const SCOPES = 'https://www.googleapis.com/auth/calendar.readonly';

declare global {
  interface Window {
    gapi: any;
  }
}

export function GoogleCalendarIntegration() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [calendarUrl, setCalendarUrl] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    // Check if the Google API script is already loaded
    if (!document.getElementById('google-api-script')) {
      setIsLoading(true);
      const script = document.createElement('script');
      script.id = 'google-api-script';
      script.src = 'https://apis.google.com/js/api.js';
      script.async = true;
      script.defer = true;
      script.onload = initGoogleAPI;
      document.body.appendChild(script);
    } else if (window.gapi) {
      initGoogleAPI();
    }

    return () => {
      // Cleanup function
      const script = document.getElementById('google-api-script');
      if (script) {
        // script.remove(); // We could remove it but it's better to keep it for reuse
      }
    };
  }, []);

  const initGoogleAPI = () => {
    window.gapi.load('client:auth2', startGoogleAuth);
  };

  const startGoogleAuth = async () => {
    try {
      await window.gapi.client.init({
        apiKey: API_KEY,
        clientId: CLIENT_ID,
        scope: SCOPES,
        discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'],
      });
      
      const authInstance = window.gapi.auth2.getAuthInstance();
      setIsSignedIn(authInstance.isSignedIn.get());
      authInstance.isSignedIn.listen(updateSigninStatus);
      
      if (authInstance.isSignedIn.get()) {
        fetchCalendarUrl();
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error initializing Google API client:', error);
      toast({
        title: "Google Calendar Integration Error",
        description: "Failed to initialize Google Calendar API. Please try again later.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const updateSigninStatus = (isSignedIn: boolean) => {
    setIsSignedIn(isSignedIn);
    if (isSignedIn) {
      fetchCalendarUrl();
    } else {
      setCalendarUrl('');
    }
  };

  const fetchCalendarUrl = async () => {
    try {
      const response = await window.gapi.client.calendar.calendarList.list();
      const primaryCalendar = response.result.items?.find((cal: any) => cal.primary);
      
      if (primaryCalendar) {
        const embedUrl = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(primaryCalendar.id)}&ctz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`;
        setCalendarUrl(embedUrl);
      }
    } catch (error) {
      console.error('Error fetching calendar URL:', error);
      toast({
        title: "Google Calendar Error",
        description: "Failed to fetch your Google Calendar. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSignIn = () => {
    setIsLoading(true);
    try {
      window.gapi.auth2.getAuthInstance().signIn().then(() => {
        setIsLoading(false);
      }).catch((error: any) => {
        console.error('Error signing in:', error);
        toast({
          title: "Authentication Error",
          description: "Failed to sign in to Google. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      });
    } catch (error) {
      console.error('GAPI not initialized:', error);
      toast({
        title: "Google Calendar Error",
        description: "Google API not initialized. Please refresh the page and try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    try {
      window.gapi.auth2.getAuthInstance().signOut().then(() => {
        setIsSignedIn(false);
        setCalendarUrl('');
      }).catch((error: any) => {
        console.error('Error signing out:', error);
        toast({
          title: "Error",
          description: "Failed to sign out from Google. Please try again.",
          variant: "destructive",
        });
      });
    } catch (error) {
      console.error('GAPI not initialized:', error);
      toast({
        title: "Google Calendar Error",
        description: "Google API not initialized. Please refresh the page and try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Initializing Google Calendar...</p>
      </div>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <div className="p-4 flex-grow">
        {!isSignedIn ? (
          <div className="flex flex-col items-center justify-center h-full">
            <h3 className="text-lg font-medium mb-4">Connect to Google Calendar</h3>
            <p className="text-muted-foreground mb-6 text-center max-w-md">
              Integrate your Google Calendar to view and manage all your events in one place.
            </p>
            <Button onClick={handleSignIn} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                "Connect Google Calendar"
              )}
            </Button>
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <div className="flex justify-end mb-4">
              <Button variant="outline" onClick={handleSignOut}>
                Disconnect Google Calendar
              </Button>
            </div>
            {calendarUrl ? (
              <iframe
                src={calendarUrl}
                style={{ border: 0 }}
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                className="flex-grow rounded-md"
                title="Google Calendar"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
                <p className="ml-2 text-muted-foreground">Loading your calendar...</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

export default GoogleCalendarIntegration;
