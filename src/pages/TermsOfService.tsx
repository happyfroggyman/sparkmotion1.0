import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, FileText, AlertTriangle, Mail } from "lucide-react";
import { Link } from "react-router-dom";

const TermsOfService = () => {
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
              <FileText className="h-8 w-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Terms of Service</h1>
            </div>
            <p className="text-muted-foreground text-lg">SparkMotion Gym Management Platform</p>
            <p className="text-sm text-muted-foreground mt-2">Effective Date: August 30, 2025</p>
          </div>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                1. Acceptance of Terms
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                By accessing and using SparkMotion ("the Service"), you accept and agree to be bound by the terms and provision of this agreement. 
                If you do not agree to abide by the above, please do not use this service.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                2. Usage Restrictions & Anti-Scraping Policy
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-destructive mb-2">Strictly Prohibited Activities:</h4>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Data Scraping:</strong> Automated extraction of data, content, or information from our platform</li>
                  <li><strong>Reverse Engineering:</strong> Decompiling, disassembling, or attempting to derive source code</li>
                  <li><strong>Unauthorized Access:</strong> Bypassing security measures or accessing restricted areas</li>  
                  <li><strong>Content Reproduction:</strong> Copying, distributing, or reproducing proprietary content without permission</li>
                  <li><strong>API Abuse:</strong> Excessive requests, rate limit circumvention, or unauthorized API usage</li>
                </ul>
              </div>
              <p>
                Violation of these restrictions may result in immediate account termination and legal action. 
                We employ advanced monitoring systems to detect and prevent unauthorized usage.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>3. Service Description</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                SparkMotion provides gym management software including but not limited to:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Class scheduling and management</li>
                <li>Student enrollment and progress tracking</li>
                <li>Staff management and payroll</li>
                <li>Inventory and point-of-sale systems</li>
                <li>Parent portal and communication tools</li>
                <li>Reporting and analytics</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>4. User Responsibilities</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>Users are responsible for:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Maintaining the confidentiality of account credentials</li>
                <li>Ensuring all information provided is accurate and up-to-date</li>
                <li>Using the service in compliance with applicable laws and regulations</li>
                <li>Respecting the intellectual property rights of SparkMotion</li>
                <li>Reporting any security vulnerabilities or unauthorized access immediately</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>5. Privacy and Data Protection</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                We are committed to protecting your privacy and personal data. Our data collection and usage practices are governed by our Privacy Policy, 
                which is incorporated by reference into these Terms of Service. We implement industry-standard security measures to protect your data.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>6. Limitation of Liability</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                SparkMotion shall not be liable for any indirect, incidental, special, consequential, or punitive damages, 
                including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your use of the service, 
                except in cases of gross negligence or willful misconduct.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>7. Service Availability</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                While we strive to maintain high service availability, SparkMotion does not guarantee uninterrupted access to the service. 
                We reserve the right to modify, suspend, or discontinue the service at any time with reasonable notice.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95">
            <CardHeader>
              <CardTitle>8. Modifications to Terms</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p>
                SparkMotion reserves the right to modify these Terms of Service at any time. 
                We will notify users of significant changes via email or through the platform. 
                Continued use of the service after modifications constitutes acceptance of the updated terms.
              </p>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/95 border-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                9. Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-slate dark:prose-invert max-w-none">
              <p className="mb-4">
                For questions, concerns, or to report violations of these Terms of Service, please contact us:
              </p>
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                <p className="font-semibold mb-2">SparkMotion Support Team</p>
                <p>Email: <a href="mailto:support@sparkmotion.io" className="text-primary hover:underline">support@sparkmotion.io</a></p>
                <p>Legal: <a href="mailto:legal@sparkmotion.io" className="text-primary hover:underline">legal@sparkmotion.io</a></p>
                <p className="text-sm text-muted-foreground mt-2">
                  Response time: 24-48 hours for general inquiries, immediate for security issues
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 pt-8 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Last updated: August 30, 2025 | Version 1.0
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            © 2025 SparkMotion. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;