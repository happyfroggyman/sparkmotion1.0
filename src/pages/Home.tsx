
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Helmet>
        <title>Welcome | SparkMotion</title>
      </Helmet>

      <Card className="w-full max-w-lg text-center">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Welcome to SparkMotion</CardTitle>
          <CardDescription className="mt-2 text-lg">
            Your platform for managing gymnastics and fitness activities. Whether you're an admin, parent, or staff member, we've got you covered!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button asChild className="w-full" variant="default">
            <Link to="/admin/auth">Admin Login</Link>
          </Button>
          <Button asChild className="w-full" variant="default">
            <Link to="/parent/auth">Parent Login</Link>
          </Button>
          <Button asChild className="w-full" variant="default">
            <Link to="/staff/auth">Staff Login</Link>
          </Button>
          <div className="pt-2">
            <Button asChild variant="outline" className="w-full">
              <Link to="/parent-signup/179997">Sign Up as Parent</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
