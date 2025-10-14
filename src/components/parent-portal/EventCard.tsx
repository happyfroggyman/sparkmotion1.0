import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, MapPin, DollarSign, Repeat } from "lucide-react";

interface EventCardProps {
  event: {
    id: string;
    name: string;
    type: string;
    date: string | null;
    startTime: string;
    endTime: string;
    location: string;
    price: number;
    isRecurring: boolean;
    dayOfWeek: string | null;
  };
  schedule: string;
  onEnroll: (eventId: string) => void;
}

export function EventCard({ event, schedule, onEnroll }: EventCardProps) {
  const getEventTypeColor = () => {
    switch (event.type.toLowerCase()) {
      case 'competition': return 'bg-red-100 text-red-800';
      case 'workshop': return 'bg-blue-100 text-blue-800';
      case 'social': return 'bg-green-100 text-green-800';
      case 'fundraiser': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="hover:shadow-lg transition-all hover:-translate-y-1">
      <CardContent className="p-6">
        {/* Header */}
        <div className="mb-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-bold text-xl flex-1">{event.name}</h3>
            {event.isRecurring && (
              <div className="ml-2">
                <Repeat className="h-5 w-5 text-primary" />
              </div>
            )}
          </div>
          <Badge className={getEventTypeColor()}>
            {event.type}
          </Badge>
        </div>

        {/* Details */}
        <div className="space-y-3 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{schedule}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>{event.startTime} - {event.endTime}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span>{event.location}</span>
          </div>
        </div>

        {/* Pricing */}
        <div className="border-t pt-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Event Fee</span>
            </div>
            <span className="text-2xl font-bold">
              {event.price > 0 ? `$${event.price.toFixed(2)}` : 'Free'}
            </span>
          </div>
        </div>

        {/* Action Button */}
        <Button
          className="w-full"
          size="lg"
          onClick={() => onEnroll(event.id)}
        >
          Register Now
        </Button>
      </CardContent>
    </Card>
  );
}
