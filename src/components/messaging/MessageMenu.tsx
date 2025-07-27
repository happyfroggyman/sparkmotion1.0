
import React, { useState } from 'react';
import { format, isToday } from 'date-fns';
import { 
  MessageSquare, 
  Check, 
  CheckCheck, 
  Loader2
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useMessages } from '@/contexts/MessageContext';

export function MessageMenu() {
  const { messages, unreadCount, loading, error, markAsRead, markAllAsRead } = useMessages();
  const [open, setOpen] = useState(false);

  const handleMarkAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    markAsRead(id);
  };

  const handleMarkAllAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAllAsRead();
  };

  const formatMessageDate = (timestamp: string) => {
    const date = new Date(timestamp);
    
    return isToday(date) 
      ? format(date, 'h:mm a') 
      : format(date, 'MMM d, yyyy');
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <MessageSquare className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 px-1.5 py-0.5 min-w-5 h-5 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80" style={{ maxHeight: '300px' }}>
        <DropdownMenuLabel className="flex justify-between items-center">
          <span>Messages</span>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 text-xs"
              onClick={handleMarkAllAsRead}
            >
              <CheckCheck className="mr-1 h-3 w-3" />
              Mark all as read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <ScrollArea className="h-full">
          {loading ? (
            <div className="py-6 text-center text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
              Loading messages...
            </div>
          ) : error ? (
            <div className="py-6 text-center text-red-500">
              {error}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground">
              No messages
            </div>
          ) : (
            messages.map((message) => (
              <DropdownMenuItem 
                key={message.id} 
                className={`flex justify-between items-center cursor-pointer ${!message.read ? 'bg-accent/50' : ''}`}
                onClick={() => !message.read && markAsRead(message.id)}
              >
                <div className="flex-1">
                  <p className="font-medium text-sm">{message.sender_name || 'Unknown User'}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {message.content}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatMessageDate(message.created_at)}
                  </p>
                </div>
                {!message.read && <Badge variant="secondary">New</Badge>}
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
        
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          className="justify-center text-center cursor-pointer"
          asChild
        >
          <Button variant="ghost" className="w-full">View All Messages</Button>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
