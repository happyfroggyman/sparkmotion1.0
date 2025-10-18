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
      <CardContent className="p-4">
        {/* Header */}
        <div className="mb-3">
          <div className="flex items-start justify-between mb-1.5">
            <h3 className="font-bold text-base flex-1">{event.name}</h3>
            {event.isRecurring && (
              <div className="ml-2">
                <Repeat className="h-4 w-4 text-primary" />
              </div>
            )}
          </div>
          <Badge className={`text-xs ${getEventTypeColor()}`}>
            {event.type}
          </Badge>
        </div>

        {/* Details */}
        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{schedule}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{event.startTime} - {event.endTime}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{event.location}</span>
          </div>
        </div>

        {/* Pricing */}
        <div className="border-t pt-3 mb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <DollarSign className="h-3.5 w-3.5" />
              <span>Event Fee</span>
            </div>
            <span className="text-lg font-bold">
              {event.price > 0 ? `$${event.price.toFixed(2)}` : 'Free'}
            </span>
          </div>
        </div>

        {/* Action Button */}
        <Button
          className="w-full"
          size="sm"
          onClick={() => onEnroll(event.id)}
        >
          Register Now
        </Button>
      </CardContent>
    </Card>
  );
}
