
import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  MessageSquare, 
  Check, 
  CheckCheck, 
  Bell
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
import { useMessages, Message } from '@/contexts/MessageContext';

export function MessageMenu() {
  const { messages, unreadCount, markAsRead, markAllAsRead } = useMessages();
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
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    return isToday 
      ? format(date, 'h:mm a') 
      : format(date, 'MMM d');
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
      <DropdownMenuContent align="end" className="w-80">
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
        
        <ScrollArea className="h-[300px]">
          {messages.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground">
              No messages
            </div>
          ) : (
            messages.map((message) => (
              <DropdownMenuItem 
                key={message.id} 
                className={`flex flex-col items-start p-3 cursor-pointer space-y-1 ${!message.read ? 'bg-accent/50' : ''}`}
                onClick={() => markAsRead(message.id)}
              >
                <div className="flex justify-between w-full">
                  <span className="font-medium">{message.sender}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatMessageDate(message.timestamp)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 w-full">
                  {message.content}
                </p>
                {!message.read && (
                  <div className="flex justify-between w-full items-center mt-1">
                    <Badge variant="secondary" className="h-5 text-xs">New</Badge>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => handleMarkAsRead(message.id, e)}
                    >
                      <Check className="h-3 w-3" />
                    </Button>
                  </div>
                )}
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
