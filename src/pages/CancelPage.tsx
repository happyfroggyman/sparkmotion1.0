
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

const CancelPage = () => {
  const navigate = useNavigate();
  
  return (
    <div className="container max-w-md mx-auto py-12">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto bg-red-100 p-3 rounded-full w-16 h-16 flex items-center justify-center mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <CardTitle className="text-2xl">Payment Cancelled</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground mb-4">
            Your payment process was cancelled. No charges have been made.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button onClick={() => navigate('/checkout')} className="w-full">
            Return to Checkout
          </Button>
          <Button variant="outline" onClick={() => navigate('/parent-portal')} className="w-full">
            Return to Dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default CancelPage;
