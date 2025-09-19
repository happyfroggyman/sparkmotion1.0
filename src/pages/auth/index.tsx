
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function AuthSelection() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Helmet>
        <title>Choose Your Role | SparkMotion</title>
      </Helmet>

      <div className="w-full max-w-md">
        <Button asChild variant="ghost" className="mb-4">
          <Link to="/" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Welcome to SparkMotion</CardTitle>
            <CardDescription>Please select your role to log in.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button asChild className="w-full">
              <Link to="/admin/auth">Admin Login</Link>
            </Button>
            <Button asChild className="w-full">
              <Link to="/parent/auth">Parent Login</Link>
            </Button>
            <Button asChild className="w-full">
              <Link to="/staff/auth">Staff Login</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
