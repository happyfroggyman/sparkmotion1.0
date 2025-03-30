
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AuthSelection() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Helmet>
        <title>Choose Your Role | SparkMotion</title>
      </Helmet>

      <Card className="w-full max-w-md">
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
  );
}
