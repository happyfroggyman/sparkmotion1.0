
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Gym } from '@/types/supabase';

export default function ParentSignup() {
  const { gymCode } = useParams<{ gymCode: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [gym, setGym] = useState<Gym | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingGym, setFetchingGym] = useState(true);

  // Fetch gym data based on parent_signup_code
  useEffect(() => {
    const fetchGym = async () => {
      setFetchingGym(true);
      console.log(`Fetching gym data by parent_signup_code: ${gymCode}`);
      
      try {
        // Use secure function to get gym data by parent signup code
        const { data, error } = await supabase
          .rpc('get_gym_by_parent_code', { parent_code_param: gymCode });
        
        // Convert the array result to single object for compatibility
        const gymData = data && data.length > 0 ? data[0] : null;

        if (error) {
          console.error('Error fetching gym data:', error.message, error.details);
          setError('Failed to fetch gym data. Please try again later.');
          return;
        }

        if (!gymData) {
          console.log(`No gym found for parent_signup_code: ${gymCode}`);
          setError('Invalid gym code. No gym found with this code.');
          return;
        }

        console.log('Gym data fetched successfully:', gymData);
        setGym(gymData);
      } catch (err: any) {
        console.error('Error:', err.message);
        setError('Failed to load gym data. Please try again.');
      } finally {
        setFetchingGym(false);
      }
    };

    if (gymCode) {
      fetchGym();
    } else {
      setError('No gym code provided in the URL.');
      setFetchingGym(false);
    }
  }, [gymCode]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!gym) {
        throw new Error('Gym information not available');
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            role: 'parent',
            gym_id: gym.id,
          },
        },
      });

      if (error) {
        console.error('Signup error:', error.message);
        throw error;
      }

      if (!data.user) {
        throw new Error('User creation failed');
      }

      console.log(`Parent signup successful for gym_id: ${gym.id}`, data);

      // Insert the user into the `users` table
      const { error: insertError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email,
          role: 'parent',
          gym_id: gym.id,
          first_name: firstName,
          last_name: lastName,
          created_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error('Error inserting user into users table:', insertError.message);
        throw new Error('Failed to complete registration. Please contact support.');
      }

      // Fetch gym slug for redirect
      const { data: gymData } = await supabase
        .from('gyms')
        .select('slug')
        .eq('id', gym.id)
        .single();

      toast({
        title: 'Account created successfully',
        description: 'Please check your email to verify your account.',
      });
      
      // Redirect to gym-specific public portal
      if (gymData?.slug) {
        navigate(`/${gymData.slug}/parent/auth?mode=login&signup_success=true`);
      } else {
        navigate('/parent-signup-success');
      }
    } catch (err: any) {
      setError(err.message);
      toast({
        title: 'Signup failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetchingGym) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Loading...</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Please wait while we load the gym information.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !gym) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-500">{error}</p>
            <Button className="mt-4" onClick={() => navigate('/')}>
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign up for {gym?.name || 'Loading...'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading || !gym}>
                {loading ? 'Signing up...' : 'Sign Up'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
