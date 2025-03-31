import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';

interface AuthFormsProps {
  onComplete?: () => void;
}

export function AuthForms({ onComplete }: AuthFormsProps) {
  const [activeTab, setActiveTab] = useState('login');
  const { signIn, signUp, loading } = useAuth();
  
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gymName, setGymName] = useState('');
  const [registerError, setRegisterError] = useState('');
  
  const [passwordError, setPasswordError] = useState('');

  const generateRandomCode = (length: number): string => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    if (!loginEmail || !loginPassword) {
      setLoginError('Please fill in all fields');
      return;
    }
    
    const { success, error } = await signIn(loginEmail, loginPassword);
    if (!success && error) {
      setLoginError(error);
    } else if (success && onComplete) {
      onComplete();
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    setPasswordError('');
    
    if (!firstName || !lastName || !registerEmail || !registerPassword || !confirmPassword || !gymName) {
      setRegisterError('Please fill in all fields');
      return;
    }
    
    if (registerPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    
    if (registerPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }
    
    const { success, error } = await signUp(
      registerEmail, 
      registerPassword, 
      { first_name: firstName, last_name: lastName }
    );
    
    if (!success) {
      setRegisterError(error || 'Failed to create account');
      return;
    }
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session || !session.user) {
        throw new Error('Failed to get user session after signup');
      }
      
      const userId = session.user.id;
      
      const { data: existingUser, error: userCheckError } = await supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();
        
      if (userCheckError) {
        console.error('Error checking user existence:', userCheckError);
      }
      
      if (!existingUser) {
        console.log('Creating user record in users table');
        const { error: createUserError } = await supabase
          .from('users')
          .insert({
            id: userId,
            first_name: firstName,
            last_name: lastName,
            email: registerEmail,
            role: 'admin'
          });
          
        if (createUserError) {
          console.error('Error creating user record:', createUserError);
          throw createUserError;
        }
      }
      
      const gymCode = generateRandomCode(8);
      const staffSignupCode = generateRandomCode(6);
      const parentSignupCode = generateRandomCode(6);
      
      console.log('Generated codes:', {
        gymCode,
        staffSignupCode,
        parentSignupCode
      });
      
      const { data: gym, error: gymError } = await supabase
        .from('gyms')
        .insert([{ 
          name: gymName,
          code: gymCode,
          signup_code: staffSignupCode,
          parent_signup_code: parentSignupCode,
          created_by: userId 
        }])
        .select()
        .single();
      
      if (gymError) {
        console.error('Error creating gym:', gymError);
        throw gymError;
      }
      
      console.log('Gym created successfully:', gym);
      
      const { data: gymCheck, error: gymCheckError } = await supabase
        .from('gyms')
        .select('code, signup_code, parent_signup_code')
        .eq('id', gym.id)
        .single();
        
      if (gymCheckError) {
        console.error('Error verifying gym codes:', gymCheckError);
      } else {
        console.log('Gym codes in database:', gymCheck);
      }
      
      const { error: userError } = await supabase
        .from('users')
        .update({ 
          gym_id: gym.id,
          role: 'admin'
        })
        .eq('id', userId);
      
      if (userError) {
        console.error('Error updating user with gym_id:', userError);
        throw userError;
      }
      
      if (onComplete) {
        onComplete();
      }
    } catch (err: any) {
      console.error('Error during admin signup process:', err);
      setRegisterError(err.message || 'Account created but failed to setup gym. Please try again.');
    }
  };

  return (
    <Tabs defaultValue="login" className="w-full" onValueChange={(value) => {
      setActiveTab(value);
      setLoginError('');
      setRegisterError('');
      setPasswordError('');
    }}>
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="login">Admin Login</TabsTrigger>
        <TabsTrigger value="register">Admin Sign Up</TabsTrigger>
      </TabsList>
      
      <TabsContent value="login">
        <Card>
          <form onSubmit={handleLogin}>
            <CardHeader>
              <CardTitle>Login to Admin Portal</CardTitle>
              <CardDescription>
                Enter your credentials to access the admin dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loginError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{loginError}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="Enter your email" 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <a href="#" className="text-sm text-primary hover:underline">
                    Forgot password?
                  </a>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="••••••••" 
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  'Login to Admin'
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </TabsContent>
      
      <TabsContent value="register">
        <Card>
          <form onSubmit={handleRegister}>
            <CardHeader>
              <CardTitle>Create Admin Account</CardTitle>
              <CardDescription>
                Register for a new admin account to manage your gym
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {registerError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{registerError}</AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First name</Label>
                  <Input 
                    id="firstName" 
                    placeholder="John" 
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input 
                    id="lastName" 
                    placeholder="Doe" 
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="registerEmail">Email</Label>
                <Input 
                  id="registerEmail" 
                  type="email" 
                  placeholder="Enter your email" 
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gymName">Gym Name</Label>
                <Input 
                  id="gymName" 
                  placeholder="Enter your gym's name" 
                  value={gymName}
                  onChange={(e) => setGymName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="registerPassword">Password</Label>
                <Input 
                  id="registerPassword" 
                  type="password" 
                  placeholder="Create a password" 
                  value={registerPassword}
                  onChange={(e) => {
                    setRegisterPassword(e.target.value);
                    setPasswordError('');
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  placeholder="Confirm your password" 
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError('');
                  }}
                  required
                />
                {passwordError && (
                  <p className="text-sm text-destructive">{passwordError}</p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating admin account...
                  </>
                ) : (
                  'Create Admin Account'
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
