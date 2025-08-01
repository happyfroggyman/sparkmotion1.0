
import React, { useState, useRef, useEffect } from 'react';
import { format, isToday } from 'date-fns';
import { 
  MessageSquare, 
  Send,
  User,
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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/contexts/MessageContext';
import { useAuth } from '@/contexts/AuthContext';

export function MessageMenu() {
  const { user } = useAuth();
  const { 
    messages, 
    unreadCount, 
    loading, 
    error, 
    availableUsers, 
    searchTerm,
    setSearchTerm,
    loadingUsers,
    errorUsers,
    markAsRead, 
    markAllAsRead, 
    sendMessage,
    selectedThreadId,
    setSelectedThreadId,
    getUserThreads,
    getThreadMessages
  } = useMessages();
  
  const [open, setOpen] = useState(false);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Create a function to open new message dialog that can be called externally
  const openNewMessageDialog = () => {
    setSelectedUserId(null);
    setSelectedThreadId(null);
    setChatDialogOpen(true);
    setOpen(false);
  };

  // Expose the function globally so Quick Actions can use it
  useEffect(() => {
    (window as any).openNewMessageDialog = openNewMessageDialog;
    return () => {
      delete (window as any).openNewMessageDialog;
    };
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [getThreadMessages(selectedThreadId || '').length]);

  const handleSendMessage = async () => {
    if (!selectedUserId || !messageInput.trim()) return;

    setSendingMessage(true);
    try {
      await sendMessage(selectedUserId, messageInput, selectedThreadId || undefined);
      setMessageInput('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return isToday(date) 
      ? format(date, 'h:mm a') 
      : format(date, 'MMM d, yyyy');
  };

  const threads = getUserThreads();
  const threadEntries = Object.entries(threads).map(([threadId, threadMessages]) => {
    const latestMessage = threadMessages[threadMessages.length - 1];
    const otherParticipant = latestMessage.sender_id === user?.id 
      ? latestMessage.recipient_name 
      : latestMessage.sender_name;
    
    return {
      threadId,
      latestMessage,
      otherParticipant,
      unreadCount: threadMessages.filter(m => !m.read && m.recipient_id === user?.id).length
    };
  }).sort((a, b) => new Date(b.latestMessage.created_at).getTime() - new Date(a.latestMessage.created_at).getTime());

  const openChatWithUser = (userId: string, threadId?: string) => {
    setSelectedUserId(userId);
    setSelectedThreadId(threadId || null);
    setChatDialogOpen(true);
    setOpen(false);
  };

  const selectedThreadMessages = selectedThreadId ? getThreadMessages(selectedThreadId) : [];

  return (
    <>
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
                onClick={(e) => {
                  e.stopPropagation();
                  markAllAsRead();
                }}
              >
                Mark all read
              </Button>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            className="cursor-pointer"
            onClick={() => {
              console.log('Opening new message dialog, availableUsers:', availableUsers);
              console.log('loadingUsers:', loadingUsers, 'errorUsers:', errorUsers);
              setSelectedUserId(null);
              setSelectedThreadId(null);
              setChatDialogOpen(true);
              setOpen(false);
            }}
          >
            <User className="mr-2 h-4 w-4" />
            New Message
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <ScrollArea className="max-h-[300px]">
            {loading || loadingUsers ? (
              <div className="py-6 text-center text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
                Loading...
              </div>
            ) : error || errorUsers ? (
              <div className="py-6 text-center text-red-500 text-sm">
                {error || errorUsers}
              </div>
            ) : threadEntries.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground text-sm">
                No conversations yet
              </div>
            ) : (
              threadEntries.map(({ threadId, latestMessage, otherParticipant, unreadCount: threadUnreadCount }) => (
                <DropdownMenuItem 
                  key={threadId}
                  className="flex flex-col items-start p-3 cursor-pointer space-y-1"
                  onClick={() => {
                    const otherUserId = latestMessage.sender_id === user?.id 
                      ? latestMessage.recipient_id 
                      : latestMessage.sender_id;
                    openChatWithUser(otherUserId, threadId);
                    // Mark thread messages as read
                    if (threadUnreadCount > 0) {
                      const unreadMsgs = getThreadMessages(threadId).filter(m => !m.read && m.recipient_id === user?.id);
                      unreadMsgs.forEach(msg => markAsRead(msg.id));
                    }
                  }}
                >
                  <div className="flex justify-between w-full">
                    <span className="font-medium text-sm">{otherParticipant || 'Unknown User'}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatMessageDate(latestMessage.created_at)}
                      </span>
                      {threadUnreadCount > 0 && (
                        <Badge variant="secondary" className="h-5 text-xs">
                          {threadUnreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1 w-full">
                    {latestMessage.sender_id === user?.id ? 'You: ' : ''}{latestMessage.content}
                  </p>
                </DropdownMenuItem>
              ))
            )}
          </ScrollArea>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={chatDialogOpen} onOpenChange={setChatDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedUserId ? (() => {
                const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
                const selectedUser = allUsers.find(u => u.id === selectedUserId);
                return selectedUser ? `Chat with ${selectedUser.name}` : 'New Message';
              })() : 'New Message'}
            </DialogTitle>
          </DialogHeader>
          
          {!selectedUserId ? (
            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-2"
              />
              <Select value={selectedUserId || undefined} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user to message" />
                </SelectTrigger>
                <SelectContent>
                  {(() => {
                    console.log('Rendering SelectContent, availableUsers:', availableUsers);
                    console.log('loadingUsers:', loadingUsers, 'errorUsers:', errorUsers);
                    
                    if (loadingUsers) {
                      return (
                        <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                          Loading users...
                        </div>
                      );
                    }
                    
                    if (errorUsers) {
                      return (
                        <div className="px-2 py-4 text-sm text-red-500 text-center">
                          {errorUsers}
                        </div>
                      );
                    }
                    
                    const hasUsers = Object.values(availableUsers).some(users => users.length > 0);
                    
                    if (!hasUsers) {
                      return (
                        <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                          No users found in your gym
                        </div>
                      );
                    }
                    
                    return Object.entries(availableUsers).map(([role, users]) => (
                      users.length > 0 && (
                        <React.Fragment key={role}>
                          <div className="px-2 py-1 text-sm font-medium text-muted-foreground border-b">
                            {role}
                          </div>
                          {users.map((availableUser) => (
                            <SelectItem key={availableUser.id} value={availableUser.id}>
                              {availableUser.name} ({availableUser.role})
                            </SelectItem>
                          ))}
                        </React.Fragment>
                      )
                    ));
                  })()}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <ScrollArea ref={scrollAreaRef} className="h-[300px] pr-4">
                {selectedThreadMessages.length === 0 ? (
                  <div className="py-6 text-center text-muted-foreground text-sm">
                    Start a conversation...
                  </div>
                ) : (
                  selectedThreadMessages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender_id === user?.id ? 'justify-end' : 'justify-start'} mb-3`}>
                      <div className={`max-w-[80%] p-3 rounded-lg ${
                        message.sender_id === user?.id 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted'
                      }`}>
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${
                          message.sender_id === user?.id 
                            ? 'text-primary-foreground/70' 
                            : 'text-muted-foreground'
                        }`}>
                          {formatMessageDate(message.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
              
              <DialogFooter className="flex-row gap-2 p-0">
                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type a message..."
                  className="flex-1"
                  disabled={sendingMessage}
                />
                <Button 
                  onClick={handleSendMessage} 
                  disabled={!messageInput.trim() || !selectedUserId || sendingMessage}
                  size="icon"
                >
                  {sendingMessage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
