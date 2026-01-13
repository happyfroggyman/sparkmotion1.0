import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Trash2, AlertTriangle, Shield, CheckCircle2, Clock, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const RequestDeletion = () => {
  const { toast } = useToast();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    userRole: '',
    gymName: '',
    reason: '',
    comments: '',
    confirmed: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email) {
      toast({
        title: "Email Required",
        description: "Please enter the email address associated with your account.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.confirmed) {
      toast({
        title: "Confirmation Required",
        description: "Please confirm that you understand this action is permanent.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    // Simulate submission delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsLoading(false);
    setIsSubmitted(true);
    
    toast({
      title: "Request Submitted",
      description: "Your deletion request has been received. We'll process it within 30 days.",
    });
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <div className="flex items-center gap-4 mb-8">
            <Link to="/">
              <Button variant="outline" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </div>

          <Card className="backdrop-blur-sm bg-card/95 border-green-500">
            <CardContent className="pt-8 text-center">
              <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Request Submitted Successfully</h2>
              <p className="text-muted-foreground mb-6">
                We have received your account deletion request for <strong>{formData.email}</strong>.
              </p>
              
              <div className="bg-muted/50 rounded-lg p-4 text-left mb-6">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  What Happens Next
                </h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• We will verify your identity and account ownership</li>
                  <li>• Your request will be processed within <strong>30 days</strong></li>
                  <li>• You will receive a confirmation email once deletion is complete</li>
                  <li>• Some data may be retained for legal compliance purposes</li>
                </ul>
              </div>

              <p className="text-sm text-muted-foreground mb-4">
                Questions? Contact us at{' '}
                <a href="mailto:privacy@sparkmotion.io" className="text-primary hover:underline">
                  privacy@sparkmotion.io
                </a>
              </p>

              <div className="flex gap-4 justify-center">
                <Link to="/">
                  <Button>Return to Home</Button>
                </Link>
                <Link to="/privacy-policy">
                  <Button variant="outline">View Privacy Policy</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link to="/">
            <Button variant="outline" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trash2 className="h-8 w-8 text-destructive" />
              <h1 className="text-4xl font-bold text-foreground">Request Account Deletion</h1>
            </div>
            <p className="text-muted-foreground text-lg">
              Submit a request to permanently delete your SparkMotion account and associated data.
            </p>
          </div>

          {/* Information Card */}
          <Card className="backdrop-blur-sm bg-card/95 border-amber-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
                Important Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Trash2 className="h-4 w-4 text-destructive" />
                    Data That Will Be Deleted
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Account profile and login credentials</li>
                    <li>• Student records and enrollments</li>
                    <li>• Payment history and billing information</li>
                    <li>• Messages and communication history</li>
                    <li>• Uploaded photos and documents</li>
                  </ul>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-500" />
                    Data That May Be Retained
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Transaction records (legal requirement)</li>
                    <li>• Aggregated, anonymized analytics</li>
                    <li>• Data required for ongoing disputes</li>
                    <li>• Regulatory compliance records</li>
                  </ul>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <p className="text-amber-800 dark:text-amber-200 text-sm flex items-start gap-2">
                  <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Processing Time:</strong> Deletion requests are processed within 30 days. 
                    You will receive email confirmation once your data has been removed.
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Request Form */}
          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>Deletion Request Form</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter the email associated with your account"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    This must match the email address on your SparkMotion account.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="userRole">Account Type (Optional)</Label>
                  <Select
                    value={formData.userRole}
                    onValueChange={(value) => setFormData({ ...formData, userRole: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your account type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Gym Admin / Owner</SelectItem>
                      <SelectItem value="staff">Staff Member</SelectItem>
                      <SelectItem value="parent">Parent / Guardian</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gymName">Gym Name (Optional)</Label>
                  <Input
                    id="gymName"
                    type="text"
                    placeholder="Enter the gym name if applicable"
                    value={formData.gymName}
                    onChange={(e) => setFormData({ ...formData, gymName: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Helps us locate your account faster.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason">Reason for Deletion (Optional)</Label>
                  <Select
                    value={formData.reason}
                    onValueChange={(value) => setFormData({ ...formData, reason: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-longer-using">No longer using the service</SelectItem>
                      <SelectItem value="privacy-concerns">Privacy concerns</SelectItem>
                      <SelectItem value="switching-platform">Switching to another platform</SelectItem>
                      <SelectItem value="gym-closed">Gym closed or changed ownership</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comments">Additional Comments (Optional)</Label>
                  <Textarea
                    id="comments"
                    placeholder="Any additional information that might help us process your request..."
                    value={formData.comments}
                    onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="confirmed"
                      checked={formData.confirmed}
                      onCheckedChange={(checked) => 
                        setFormData({ ...formData, confirmed: checked === true })
                      }
                      className="mt-1"
                    />
                    <Label htmlFor="confirmed" className="text-sm font-normal cursor-pointer">
                      <strong className="text-destructive">I understand that this action is permanent and irreversible.</strong>
                      <br />
                      <span className="text-muted-foreground">
                        Once my account is deleted, all associated data will be permanently removed and cannot be recovered. 
                        I have saved any information I need before submitting this request.
                      </span>
                    </Label>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  variant="destructive" 
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? "Submitting..." : "Submit Deletion Request"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Footer Links */}
          <div className="text-center text-sm text-muted-foreground space-y-2">
            <p>
              Questions about your privacy rights?{' '}
              <Link to="/privacy-policy" className="text-primary hover:underline">
                View our Privacy Policy
              </Link>
            </p>
            <p>
              Need help?{' '}
              <Link to="/contact" className="text-primary hover:underline">
                Contact Support
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 pt-8 border-t border-border">
          <p className="text-xs text-muted-foreground">
            © 2026 SparkMotion. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RequestDeletion;
