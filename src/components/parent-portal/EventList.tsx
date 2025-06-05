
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
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (events.length === 0) {
    return <p className="text-slate-300">No events available for registration.</p>;
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-slate-700 hover:bg-slate-700/50">
            <TableHead className="text-slate-300">Event Name</TableHead>
            <TableHead className="text-slate-300">Type</TableHead>
            <TableHead className="text-slate-300">Schedule</TableHead>
            <TableHead className="text-slate-300">Location</TableHead>
            <TableHead className="text-slate-300">Price</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id} className="hover:bg-slate-700/50 border-slate-700">
              <TableCell className="text-white">
                {event.name}
              </TableCell>
              <TableCell className="text-slate-300">
                {event.type}
              </TableCell>
              <TableCell className="text-slate-300">
                {getEventSchedule(event)}
              </TableCell>
              <TableCell className="text-slate-300">
                {event.location}
              </TableCell>
              <TableCell className="text-slate-300">
                ${event.price.toFixed(2)}
              </TableCell>
              <TableCell>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onAddToCart(event.id)}
                  className="text-purple-400 hover:text-purple-300 hover:bg-slate-700/50"
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Add to Cart
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
