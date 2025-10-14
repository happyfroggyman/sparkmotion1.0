
import React from "react";
import { EventCard } from "./EventCard";
import { Skeleton } from "@/components/ui/skeleton";

interface EventInfo {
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
}

interface EventListProps {
  events: EventInfo[];
  loading: boolean;
  onAddToCart: (eventId: string) => void;
  getEventSchedule: (event: EventInfo) => string;
}

export const EventList = ({
  events,
  loading,
  onAddToCart,
  getEventSchedule
}: EventListProps) => {
  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-[380px]" />
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">No events available for registration.</p>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          schedule={getEventSchedule(event)}
          onEnroll={onAddToCart}
        />
      ))}
    </div>
  );
};
