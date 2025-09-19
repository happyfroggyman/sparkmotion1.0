// ZNE - 08/30/2025
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Users, Target, Shield, MessageCircle, Calendar, BarChart3, Crown, Mail, ArrowLeft } from 'lucide-react';

export default function About() {
  const navigate = useNavigate();

  const benefits = [
    {
      icon: <Users className="h-6 w-6 text-primary" />,
      title: "Streamlined Student & Staff Management",
      description: "Comprehensive enrollment tracking, attendance monitoring, and staff scheduling in one unified platform."
    },
    {
      icon: <MessageCircle className="h-6 w-6 text-primary" />,
      title: "Real-time Chat & Parent Portal",
      description: "Instant communication between staff, parents, and students with dedicated portals for each user type."
    },
    {
      icon: <BarChart3 className="h-6 w-6 text-primary" />,
      title: "Advanced Reporting & Analytics",
      description: "Detailed insights into enrollment trends, revenue tracking, and performance metrics to drive business growth."
    },
    {
      icon: <Crown className="h-6 w-6 text-primary" />,
      title: "Flexible Subscription Options",
      description: "Scalable pricing plans with beta trial access to cutting-edge features and exclusive benefits."
    }
  ];

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-primary" />,
      label: "Email",
      value: "support@sparkmotion.io"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/50">
      <Helmet>
        <title>About SparkMotion | Comprehensive Gym Management Software</title>
        <meta name="description" content="Learn about SparkMotion's mission to empower gymnastics gym owners with streamlined management solutions, real-time communication, and advanced analytics." />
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
      <section className="relative py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent mb-6">
            About SparkMotion
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            Empowering gymnastics gym owners with comprehensive management solutions that simplify operations, 
            enhance communication, and deliver exceptional experiences to members and their families.
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <Card className="p-8 bg-gradient-to-r from-primary/5 to-blue-500/5 border-primary/20">
            <CardHeader className="text-center pb-6">
              <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                <Target className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-3xl font-bold">Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg text-muted-foreground text-center leading-relaxed">
                At SparkMotion, our mission is to revolutionize gymnastics gym management by providing intuitive, 
                powerful tools that streamline operations and foster stronger connections between gyms, students, 
                and families. We believe that by simplifying administrative tasks, gym owners can focus on what 
                they do best: inspiring athletes and building thriving communities.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Target Audience Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Who We Serve</h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              SparkMotion is designed specifically for gymnastics gym owners, administrators, and staff 
              who are passionate about delivering excellence in their programs.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="text-center p-6">
              <CardHeader>
                <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <CardTitle>Gym Owners</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Business owners seeking comprehensive solutions to manage operations, 
                  track revenue, and scale their gymnastics programs effectively.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center p-6">
              <CardHeader>
                <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <CardTitle>Administrators</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Program coordinators and managers who handle enrollment, scheduling, 
                  and communication with families on a daily basis.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center p-6">
              <CardHeader>
                <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                  <Calendar className="h-8 w-8 text-primary" />
                </div>
                <CardTitle>Staff Members</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Coaches and instructors who need efficient tools for attendance tracking, 
                  student progress monitoring, and parent communication.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Key Benefits Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Key Benefits</h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              Discover how SparkMotion transforms gym management with powerful features 
              designed to save time, increase efficiency, and improve member satisfaction.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {benefits.map((benefit, index) => (
              <Card key={index} className="p-6">
                <CardHeader>
                  <div className="flex items-center space-x-3 mb-3">
                    {benefit.icon}
                    <CardTitle className="text-xl">{benefit.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {benefit.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Get in Touch</h2>
            <p className="text-lg text-muted-foreground">
              Ready to transform your gym management? We're here to help you get started.
            </p>
          </div>

          <Card className="p-8">
            <CardContent className="space-y-6">
              {contactInfo.map((contact, index) => (
                <div key={index} className="flex items-center space-x-4">
                  {contact.icon}
                  <div>
                    <p className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                      {contact.label}
                    </p>
                    <p className="text-lg">{contact.value}</p>
                  </div>
                </div>
              ))}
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