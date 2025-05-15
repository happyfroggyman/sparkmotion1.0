
import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";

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
  selectedEventIds: string[];
  onToggleSelection: (eventId: string) => void;
  onAddToCart: (eventId: string) => void;
  getEventSchedule: (event: EventInfo) => string;
}

export const EventList = ({
  events,
  loading,
  selectedEventIds,
  onToggleSelection,
  onAddToCart,
  getEventSchedule
}: EventListProps) => {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (events.length === 0) {
    return <p className="text-muted-foreground">No events available for registration.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12"></TableHead>
          <TableHead>Event Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Schedule</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Price</TableHead>
          <TableHead></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <TableRow key={event.id} className="cursor-pointer hover:bg-muted/50">
            <TableCell>
              <input
                type="checkbox"
                className="rounded border-gray-300"
                checked={selectedEventIds.includes(event.id)}
                onChange={() => onToggleSelection(event.id)}
                onClick={(e) => e.stopPropagation()}
              />
            </TableCell>
            <TableCell onClick={() => onToggleSelection(event.id)}>
              {event.name}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(event.id)}>
              {event.type}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(event.id)}>
              {getEventSchedule(event)}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(event.id)}>
              {event.location}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(event.id)}>
              ${event.price.toFixed(2)}
            </TableCell>
            <TableCell>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(event.id);
                }}
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Add to Cart
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
