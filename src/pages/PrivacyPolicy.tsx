// ZNE - 08/30/2025
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Database, Lock, Eye, Mail, Users, Smartphone, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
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
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Privacy Policy</h1>
            </div>
            <p className="text-muted-foreground text-lg">SparkMotion Gym Management Platform</p>
            <p className="text-sm text-muted-foreground mt-2">Effective Date: January 11, 2026</p>
          </div>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                Our Privacy Commitment
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                At SparkMotion, we are committed to protecting your privacy and maintaining the security of your personal information. 
                This Privacy Policy explains how we collect, use, store, and protect your data when you use our gym management platform.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-blue-500" />
                1. Information We Collect
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <h4 className="font-semibold mb-3">Personal Information:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>Account Information:</strong> Name, email address, phone number, and profile pictures</li>
                <li><strong>Gym Membership Data:</strong> Gym affiliation, membership status, and role (admin, staff, parent)</li>
                <li><strong>Student Information:</strong> Names, ages, class enrollments, and progress tracking data</li>
                <li><strong>Payment Information:</strong> Billing addresses and payment method details (processed securely via Stripe)</li>
                <li><strong>Communication Data:</strong> Messages, announcements, and support interactions</li>
              </ul>
              
              <h4 className="font-semibold mb-3">Automatically Collected Information:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Usage Data:</strong> Features used, pages visited, and time spent in the application</li>
                <li><strong>Device Information:</strong> Browser type, operating system, and IP address</li>
                <li><strong>Session Data:</strong> Login times and activity patterns for security purposes</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-green-500" />
                2. How We Use Your Information
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p className="mb-4">We use your information to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Service Delivery:</strong> Manage gym operations, class scheduling, and student progress tracking</li>
                <li><strong>Account Management:</strong> Create and maintain user accounts, process payments, and provide customer support</li>
                <li><strong>Communication:</strong> Send important updates, announcements, and respond to inquiries</li>
                <li><strong>Analytics:</strong> Improve our services through usage analysis and performance optimization</li>
                <li><strong>Security:</strong> Detect and prevent unauthorized access, fraud, and system abuse</li>
                <li><strong>Legal Compliance:</strong> Meet regulatory requirements and protect our legal rights</li>
              </ul>
              
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
                <p className="font-semibold text-blue-800 dark:text-blue-200 mb-2">Data Sharing Policy:</p>
                <p className="text-blue-700 dark:text-blue-300 text-sm">
                  We do not sell, rent, or share your personal information with third parties for marketing purposes. 
                  Data is only shared with service providers necessary for platform functionality (e.g., payment processing, hosting).
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-red-500" />
                3. Data Security & Protection
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <h4 className="font-semibold mb-3">Security Measures:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>Encryption:</strong> All data is encrypted in transit using TLS/SSL and at rest using AES-256</li>
                <li><strong>Access Controls:</strong> Role-based permissions ensure users only access authorized data</li>
                <li><strong>Authentication:</strong> Secure login with optional two-factor authentication</li>
                <li><strong>Infrastructure:</strong> Hosted on Supabase with enterprise-grade security and compliance</li>
                <li><strong>Regular Audits:</strong> Ongoing security assessments and vulnerability testing</li>
                <li><strong>Data Backups:</strong> Regular automated backups with encryption and secure storage</li>
              </ul>

              <h4 className="font-semibold mb-3">Data Retention:</h4>
              <p className="mb-2">We retain your information only as long as necessary to provide services and comply with legal obligations. You may request data deletion at any time, subject to legal requirements.</p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>4. Your Privacy Rights</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p className="mb-4">You have the right to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Access:</strong> Request a copy of your personal data we hold</li>
                <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                <li><strong>Deletion:</strong> Request deletion of your personal data (subject to legal obligations)</li>
                <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format</li>
                <li><strong>Restrict Processing:</strong> Limit how we use your data in certain circumstances</li>
                <li><strong>Opt-out:</strong> Unsubscribe from non-essential communications</li>
              </ul>
              
              <div className="mt-4">
                <Link to="/request-deletion">
                  <Button variant="outline" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Request Account Deletion
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-purple-500" />
                5. Mobile App & Device Permissions
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <h4 className="font-semibold mb-3">Camera & Photo Library Access:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>Profile Pictures:</strong> Upload photos for students, parents, and staff member profiles</li>
                <li><strong>Media Attachments:</strong> Share images in messaging features between staff and parents</li>
                <li><strong>Staff Photo Management:</strong> Capture and manage staff identification photos</li>
                <li><strong>Local Processing:</strong> Photos are cropped and compressed on your device before upload to reduce file size</li>
                <li><strong>No Background Access:</strong> Camera and photo library are only accessed when you explicitly initiate an upload</li>
              </ul>

              <h4 className="font-semibold mb-3">Local Data Storage:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>User Preferences:</strong> Theme settings, layout density, and color scheme choices</li>
                <li><strong>Session Data:</strong> Authentication tokens for secure, persistent login</li>
                <li><strong>Cached Data:</strong> Temporary storage for improved app performance and offline viewing</li>
                <li><strong>Sidebar State:</strong> Navigation preferences and collapsed/expanded states</li>
                <li><strong>Clearing Data:</strong> All local storage can be cleared through your browser or device settings</li>
              </ul>

              <h4 className="font-semibold mb-3">Data Transmission & Protection:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>Secure Uploads:</strong> All file transfers use HTTPS/TLS encryption</li>
                <li><strong>Cloud Storage:</strong> Media files are stored securely in encrypted Supabase Storage</li>
                <li><strong>Temporary Files:</strong> Preview images are cleared from memory after upload completion</li>
                <li><strong>Minimal Storage:</strong> Only files you explicitly upload are stored on our servers</li>
              </ul>

              <h4 className="font-semibold mb-3">Device Permissions Used:</h4>
              <ul className="list-disc pl-6 space-y-1 mb-4">
                <li><strong>Camera:</strong> Optional - Only when taking new profile photos directly</li>
                <li><strong>Photo Library:</strong> Optional - Only when selecting existing photos to upload</li>
                <li><strong>Storage:</strong> Optional - For downloading reports, receipts, or exported data</li>
                <li><strong>Network:</strong> Required - For all app functionality and data synchronization</li>
              </ul>

              <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4 mt-4">
                <p className="font-semibold text-purple-800 dark:text-purple-200 mb-2">Your Control Over Permissions:</p>
                <p className="text-purple-700 dark:text-purple-300 text-sm">
                  All device permissions are optional and can be revoked at any time through your device settings. 
                  The app will continue to function with limited features if permissions are denied.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>6. Cookies & Tracking</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                We use essential cookies and local storage to maintain your session and preferences. 
                We do not use third-party tracking cookies or advertising networks. 
                You can manage cookie preferences through your browser settings.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>7. Children's Privacy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                SparkMotion is designed for gym management and may include information about minors enrolled in classes. 
                We collect this information only with parental consent and in accordance with applicable privacy laws. 
                Parents have full control over their children's information and can request access, correction, or deletion at any time.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>8. International Data Transfers</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                Your data may be processed in countries other than where you reside. We ensure appropriate safeguards are in place 
                and that all transfers comply with applicable data protection laws, including GDPR and CCPA where applicable.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>9. Policy Updates</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                We may update this Privacy Policy periodically to reflect changes in our practices or legal requirements. 
                We will notify you of significant changes via email or through the platform. Your continued use constitutes acceptance of the updated policy.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95 border-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                10. Contact Us
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p className="mb-4">
                For questions about this Privacy Policy or to exercise your privacy rights, please contact us:
              </p>
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                <p className="font-semibold mb-2">SparkMotion Privacy Team</p>
                <p>Email: <a href="mailto:privacy@sparkmotion.io" className="text-primary hover:underline">privacy@sparkmotion.io</a></p>
                <p>General Support: <a href="mailto:support@sparkmotion.io" className="text-primary hover:underline">support@sparkmotion.io</a></p>
                <p className="text-sm text-muted-foreground mt-2">
                  Response time: 30 days for privacy requests, 24-48 hours for general inquiries
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 pt-8 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Last updated: January 11, 2026 | Version 1.1
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            © 2026 SparkMotion. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;