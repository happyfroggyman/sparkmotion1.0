// ZNE - 08/30/2025
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';

export default function Contact() {
  const navigate = useNavigate();

  const contactInfo = {
    email: "support@sparkmotion.io",
    description: "Our support team is ready to help you with any questions or issues you may have."
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/50">
      <Helmet>
        <title>Contact SparkMotion | Get Support & Help</title>
        <meta name="description" content="Contact SparkMotion support team for help with your gym management software. Reach out to support@sparkmotion.io for assistance." />
      </Helmet>

      {/* Back Button */}
      <div className="container mx-auto px-4 pt-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Button>
      </div>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent mb-6">
            Contact SparkMotion
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            We're here to help you get the most out of your gym management experience. 
            Reach out to our support team for assistance with any questions or concerns.
          </p>
        </div>
      </section>

      {/* Contact Information */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <Card className="p-8 bg-gradient-to-r from-primary/5 to-blue-500/5 border-primary/20">
            <CardHeader className="text-center pb-6">
              <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                <Mail className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-3xl font-bold">Get in Touch</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <CardDescription className="text-lg leading-relaxed">
                {contactInfo.description}
              </CardDescription>
              
              <div className="bg-background/50 rounded-lg p-6 border border-primary/10">
                <div className="flex items-center justify-center space-x-3">
                  <Mail className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-1">
                      Support Email
                    </p>
                    <a 
                      href={`mailto:${contactInfo.email}`}
                      className="text-xl font-semibold text-primary hover:text-primary/80 transition-colors"
                    >
                      {contactInfo.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="space-y-4 text-muted-foreground">
                <p className="text-base">
                  <strong>Response Time:</strong> We typically respond within 24 hours during business days.
                </p>
                <p className="text-base">
                  <strong>Business Hours:</strong> Monday - Friday, 9:00 AM - 6:00 PM EST
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join hundreds of gyms already using SparkMotion to streamline operations 
            and deliver exceptional experiences to their members.
          </p>
          <div className="flex justify-center">
            <Button 
              size="lg" 
              onClick={() => navigate('/admin/signup')}
              className="text-lg font-medium bg-gradient-to-r from-primary to-blue-500 hover:from-primary/90 hover:to-blue-500/90 text-white px-8 py-4 rounded-full"
            >
              Start Free Trial
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}