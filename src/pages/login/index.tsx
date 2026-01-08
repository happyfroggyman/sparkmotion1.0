import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Helmet } from 'react-helmet';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  // Check if a user is already signed in
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        console.log('Login page: User already signed in:', session.user.id);
        console.log('Current user email:', session.user.email);
        setCurrentUser(session.user.email);
      } else {
        console.log('Login page: No user signed in');
        setCurrentUser(null);
      }
    };
    checkSession();
  }, []);

  const handleLogout = async () => {
    console.log('Logging out current user...');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error logging out:', error.message);
        toast({
          title: 'Logout Failed',
          description: error.message || 'An error occurred during logout.',
          variant: 'destructive',
        });
        return;
      }
      console.log('User logged out successfully');
      setCurrentUser(null);
      toast({
        title: 'Logged Out',
        description: 'You have been logged out successfully.',
      });
    } catch (err: any) {
      console.error('Logout error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      console.log('Starting login process...');
      console.log('Attempting login with email:', email);
      console.log('Password length:', password.length); // For security, only log the length
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Login error:', error.message);
        throw error;
      }

      console.log('Login successful:', data);
      console.log('User ID:', data.user?.id);
      console.log('User metadata:', data.user?.user_metadata);
      console.log('Session present:', !!data.session);
      
      // Get the user's role
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();
        
      if (userError) {
        console.error('Error fetching user role:', userError.message);
      } else {
        console.log('User role from database:', userData?.role);
      }
      
      const role = userData?.role || data.user.user_metadata?.role;
      console.log('Final determined user role:', role);

      toast({
        title: 'Login Successful',
        description: 'You have been logged in successfully.',
      });

      // Redirect based on user role
      if (role === 'parent') {
        console.log('Redirecting to parent portal');
        navigate('/parent-portal');
      } else {
        console.log('Redirecting to dashboard');
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('Login failed:', err.message);
      setError(err.message || 'An error occurred during login. Please try again.');
      
      toast({
        title: 'Login Failed',
        description: err.message || 'An error occurred during login. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      console.log('Login process completed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Helmet>
        <title>Login | SparkMotion</title>
      </Helmet>
      
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Login</CardTitle>
          <CardDescription>Enter your credentials to access your account.</CardDescription>
        </CardHeader>
        <CardContent>
          {currentUser && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-700">
                A user is currently logged in: <strong>{currentUser}</strong>
              </p>
              <Button 
                onClick={handleLogout} 
                className="mt-2 w-full bg-red-500 hover:bg-red-600 text-white"
                disabled={loading}
              >
                {loading ? 'Logging out...' : 'Logout Current User'}
              </Button>
            </div>
          )}
          {error && <div className="text-red-500 mb-4">{error}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <div className="flex justify-end mt-1">
                <Button 
                  type="button" 
                  variant="link" 
                  className="p-0 h-auto text-sm"
                  onClick={() => setForgotPasswordOpen(true)}
                >
                  Forgot password?
                </Button>
              </div>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2">
          <div className="text-sm text-center text-gray-600">
            Are you a parent? <Link to="/parent/auth" className="text-blue-600 hover:underline">Go to Parent Login</Link>
          </div>
          <div className="text-sm text-center text-gray-500">
            Don't have an account? Contact your administrator.
          </div>
        </CardFooter>
      </Card>
      
      <ForgotPasswordDialog 
        open={forgotPasswordOpen} 
        onOpenChange={setForgotPasswordOpen}
        defaultEmail={email}
      />
    </div>
  );
}
