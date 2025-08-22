import React, { useState, useRef, useEffect } from 'react';
import { format, isToday } from 'date-fns';
import { 
  MessageSquare, 
  Send,
  User,
  Users,
  Plus,
  Settings,
  Loader2,
  Trash2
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
  DialogFooter,
  DialogDescription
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
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useMessages } from '@/contexts/MessageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function MessageMenu() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { 
    messages, 
    groups,
    unreadCount, 
    loading, 
    error, 
    availableUsers, 
    searchTerm,
    setSearchTerm,
    loadingUsers,
    errorUsers,
    currentUser,
    isAdmin,
    markAsRead, 
    markAllAsRead, 
    sendMessage,
    sendGroupMessage,
    selectedThreadId,
    selectedGroupId,
    setSelectedThreadId,
    setSelectedGroupId,
    getUserThreads,
    getGroupThreads,
    getThreadMessages,
    getGroupMessages,
    findExistingThread,
    createGroup,
    addGroupMember,
    removeGroupMember
  } = useMessages();

  
  const [open, setOpen] = useState(false);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [currentGroup, setCurrentGroup] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Create a function to open new message dialog that can be called externally
  const openNewMessageDialog = () => {
    setSelectedUserId(null);
    setSelectedThreadId(null);
    setSelectedGroupId(null);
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

  // Show error if users fail to load
  useEffect(() => {
    if (errorUsers) {
      console.error('Error loading users:', errorUsers);
      toast({
        title: 'Error loading users',
        description: errorUsers,
        variant: 'destructive',
      });
    }
  }, [errorUsers, toast]);

  const selectedThreadMessages = selectedThreadId ? getThreadMessages(selectedThreadId) : [];
  const selectedGroupMessages = selectedGroupId ? getGroupMessages(selectedGroupId) : [];
  const currentMessages = selectedGroupId ? selectedGroupMessages : selectedThreadMessages;

  const selectedGroup = selectedGroupId ? groups.find(g => g && g.id === selectedGroupId) : null;

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (chatDialogOpen && currentMessages.length > 0) {
      setTimeout(() => {
        if (scrollAreaRef.current) {
          const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
          if (scrollElement) {
            scrollElement.scrollTop = scrollElement.scrollHeight;
          }
        }
      }, 100);
    }
  }, [currentMessages, chatDialogOpen]);

  const handleSendMessage = async () => {
    if ((!selectedUserId && !selectedGroupId) || !messageInput.trim()) return;

    // Add null check for user before sending
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'User session not found. Please refresh and try again.',
        variant: 'destructive'
      });
      return;
    }

    setSendingMessage(true);
    try {
      if (selectedGroupId) {
        await sendGroupMessage(selectedGroupId, messageInput);
      } else if (selectedUserId) {
        // Use existing thread if available, or create new one
        const existingThreadId = selectedThreadId || findExistingThread(user.id, selectedUserId);
        const finalThreadId = await sendMessage(selectedUserId, messageInput, existingThreadId || undefined);
        
        // Always update the selected thread to the thread used for the message
        if (finalThreadId && finalThreadId !== selectedThreadId) {
          setSelectedThreadId(finalThreadId);
        }
      }
      setMessageInput('');
      
      // Scroll to bottom after sending message
      setTimeout(() => {
        if (scrollAreaRef.current) {
          const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
          if (scrollElement) {
            scrollElement.scrollTop = scrollElement.scrollHeight;
          }
        }
      }, 100);
    } catch (err) {
      console.error('Failed to send message:', err);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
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

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length === 0) {
      toast({
        title: 'Error',
        description: 'Please enter a group name and select at least one member.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createGroup(groupName, selectedMembers);
      setGroupName('');
      setSelectedMembers([]);
      setGroupDialogOpen(false);
      toast({
        title: 'Success',
        description: 'Group created successfully!',
      });
    } catch (err) {
      console.error('Failed to create group:', err);
      toast({
        title: 'Error',
        description: 'Failed to create group. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveMember = async (groupId: string, userId: string) => {
    try {
      await removeGroupMember(groupId, userId);
      toast({
        title: 'Success',
        description: 'Member removed from group.',
      });
    } catch (err) {
      console.error('Failed to remove member:', err);
      toast({
        title: 'Error',
        description: 'Failed to remove member. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const formatMessageDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return isToday(date) 
      ? format(date, 'h:mm a') 
      : format(date, 'MMM d, yyyy');
  };

  const threads = getUserThreads();
  const groupThreads = getGroupThreads();
  
  const threadEntries = Object.entries(threads).map(([threadId, threadMessages]) => {
    const latestMessage = threadMessages[threadMessages.length - 1];
    
    // Add null checks for safety
    if (!latestMessage || !user?.id) {
      return null;
    }
    
    const otherParticipant = latestMessage.sender_id === user.id 
      ? latestMessage.recipient_name 
      : latestMessage.sender_name;
    
    return {
      threadId,
      latestMessage,
      otherParticipant,
      unreadCount: threadMessages.filter(m => m && !m.read && m.recipient_id && user.id && m.recipient_id === user.id).length,
      type: 'individual' as const
    };
  }).filter(Boolean); // Filter out null entries

  const groupEntries = Object.entries(groupThreads).map(([groupId, groupMessages]) => {
    const group = groups.find(g => g && g.id === groupId);
    const latestMessage = groupMessages[groupMessages.length - 1];
    
    // Add null checks for safety
    if (!latestMessage || !user?.id) {
      return null;
    }
    
    const unreadCount = groupMessages.filter(m => m && !m.read && m.sender_id && user.id && m.sender_id !== user.id).length;
    
    return {
      threadId: groupId,
      latestMessage,
      groupName: group?.name || 'Unknown Group',
      unreadCount,
      type: 'group' as const,
      group
    };
  }).filter(Boolean); // Filter out null entries

                  const allConversations = [...threadEntries, ...groupEntries]
                    .filter(entry => entry !== null && entry.latestMessage && entry.threadId)
                    .sort((a, b) => {
                      try {
                        return new Date(b.latestMessage.created_at).getTime() - new Date(a.latestMessage.created_at).getTime();
                      } catch (err) {
                        console.error('Error sorting conversations:', err);
                        return 0;
                      }
                    });

  const openChatWithUser = (userId: string, threadId?: string) => {
    // Add null check for user before proceeding
    if (!user?.id) {
      console.error('No user ID available for openChatWithUser');
      toast({
        title: 'Error',
        description: 'User session not found. Please refresh and try again.',
        variant: 'destructive'
      });
      return;
    }
    
    // If no specific thread is provided, look for existing thread
    const existingThreadId = threadId || findExistingThread(user.id, userId);
    
    setSelectedUserId(userId);
    setSelectedThreadId(existingThreadId);
    setSelectedGroupId(null);
    setChatDialogOpen(true);
    setOpen(false);
  };

  const openGroupChat = (groupId: string) => {
    setSelectedGroupId(groupId);
    setSelectedUserId(null);
    setSelectedThreadId(null);
    setChatDialogOpen(true);
    setOpen(false);
  };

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
            onClick={openNewMessageDialog}
          >
            <User className="mr-2 h-4 w-4" />
            New Message
          </DropdownMenuItem>
          
          {isAdmin && (
            <DropdownMenuItem 
              className="cursor-pointer"
              onClick={() => {
                setGroupDialogOpen(true);
                setOpen(false);
              }}
            >
              <Users className="mr-2 h-4 w-4" />
              Create Group
            </DropdownMenuItem>
          )}
          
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
            ) : allConversations.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground text-sm">
                No conversations yet
              </div>
            ) : (
              allConversations.map((conversation) => (
                <DropdownMenuItem 
                  key={conversation.threadId}
                  className="flex flex-col items-start p-3 cursor-pointer space-y-1"
                  onClick={() => {
                    if (conversation.type === 'group') {
                      openGroupChat(conversation.threadId);
                    } else {
                      const otherUserId = conversation.latestMessage.sender_id === user?.id 
                        ? conversation.latestMessage.recipient_id 
                        : conversation.latestMessage.sender_id;
                      
                      // Add null check before opening chat
                      if (otherUserId && user?.id) {
                        openChatWithUser(otherUserId, conversation.threadId);
                      } else {
                        console.error('Invalid user IDs for chat:', { otherUserId, userId: user?.id });
                        toast({
                          title: 'Error',
                          description: 'Unable to open chat. Please refresh and try again.',
                          variant: 'destructive'
                        });
                      }
                    }
                    
                    // Mark messages as read
                    if (conversation.unreadCount > 0) {
                      const messages = conversation.type === 'group' 
                        ? getGroupMessages(conversation.threadId) 
                        : getThreadMessages(conversation.threadId);
                      const unreadMsgs = messages.filter(m => 
                        !m.read && (
                          (conversation.type === 'individual' && m.recipient_id === user?.id) ||
                          (conversation.type === 'group' && m.sender_id !== user?.id)
                        )
                      );
                      unreadMsgs.forEach(msg => markAsRead(msg.id));
                    }
                  }}
                >
                  <div className="flex justify-between w-full">
                    <div className="flex items-center gap-2">
                      {conversation.type === 'group' && <Users className="h-4 w-4 text-muted-foreground" />}
                      <span className="font-medium text-sm">
                        {conversation.type === 'group' 
                          ? conversation.groupName 
                          : conversation.otherParticipant || 'Unknown User'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatMessageDate(conversation.latestMessage.created_at)}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <Badge variant="secondary" className="h-5 text-xs">
                          {conversation.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1 w-full">
                    {conversation.latestMessage.sender_id === user?.id ? 'You: ' : 
                     (conversation.type === 'group' ? `${conversation.latestMessage.sender_name}: ` : '')
                    }{conversation.latestMessage.content}
                  </p>
                </DropdownMenuItem>
              ))
            )}
          </ScrollArea>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Individual/Group Chat Dialog */}
      <Dialog open={chatDialogOpen} onOpenChange={setChatDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>
                {selectedGroupId ? (
                  <>
                    <Users className="inline mr-2 h-4 w-4" />
                    {selectedGroup?.name || 'Group Chat'}
                  </>
                ) : selectedUserId ? (() => {
                  const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
                  const selectedUser = allUsers.find(u => u && u.id === selectedUserId);
                  return selectedUser ? `Chat with ${selectedUser.name}` : 'New Message';
                })() : 'New Message'}
              </span>
              {selectedGroupId && isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCurrentGroup(selectedGroupId);
                    setGroupSettingsOpen(true);
                  }}
                >
                  <Settings className="h-4 w-4" />
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {!selectedUserId && !selectedGroupId ? (
            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-2"
              />
              <Select value={selectedUserId || undefined} onValueChange={(value) => {
                if (value && user?.id) {
                  // Check for existing thread when selecting a user
                  const existingThreadId = findExistingThread(user.id, value);
                  setSelectedUserId(value);
                  setSelectedThreadId(existingThreadId);
                } else if (!user?.id) {
                  toast({
                    title: 'Error',
                    description: 'User session not found. Please refresh and try again.',
                    variant: 'destructive'
                  });
                }
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user to message" />
                </SelectTrigger>
                <SelectContent>
                  {loadingUsers ? (
                    <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                      Loading users...
                    </div>
          ) : errorUsers ? (
            <div className="px-2 py-4 text-sm text-red-500 text-center">
              Error: {errorUsers}
              <br />
              <small className="text-xs text-muted-foreground">
                Check console for details
              </small>
            </div>
          ) : !Object.values(availableUsers).some(users => users.length > 0) ? (
            <div className="px-2 py-4 text-sm text-muted-foreground text-center">
              No users found in your gym
              <br />
              <small className="text-xs">
                Total users loaded: {Object.values(availableUsers).reduce((sum, users) => sum + users.length, 0)}
              </small>
            </div>
                  ) : (
                    Object.entries(availableUsers).map(([role, users]) => (
                      users.length > 0 && (
                        <React.Fragment key={role}>
                          <div className="px-2 py-1 text-sm font-medium text-muted-foreground border-b">
                            {role}
                          </div>
                           {users.map((availableUser) => (
                             availableUser && availableUser.id ? (
                               <SelectItem key={availableUser.id} value={availableUser.id}>
                                 {availableUser.name} ({availableUser.role})
                               </SelectItem>
                             ) : null
                           )).filter(Boolean)}
                        </React.Fragment>
                      )
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <ScrollArea ref={scrollAreaRef} className="h-[300px] pr-4">
                {currentMessages.length === 0 ? (
                  <div className="py-6 text-center text-muted-foreground text-sm">
                    Start a conversation...
                  </div>
                ) : (
                  currentMessages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender_id === user?.id ? 'justify-end' : 'justify-start'} mb-3`}>
                      <div className={`max-w-[80%] p-3 rounded-lg ${
                        message.sender_id === user?.id 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted'
                      }`}>
                        {selectedGroupId && message.sender_id !== user?.id && (
                          <p className="text-xs font-medium mb-1 opacity-70">
                            {message.sender_name}
                          </p>
                        )}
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
                  disabled={!messageInput.trim() || (!selectedUserId && !selectedGroupId) || sendingMessage}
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

      {/* Create Group Dialog */}
      <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Group</DialogTitle>
            <DialogDescription>
              Create a group chat with multiple members from your gym.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="group-name">Group Name</Label>
              <Input
                id="group-name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name..."
              />
            </div>
            
            <div>
              <Label>Select Members</Label>
              <ScrollArea className="h-[200px] border rounded-md p-2">
                {Object.entries(availableUsers).map(([role, users]) => (
                  users.length > 0 && (
                    <div key={role} className="mb-3">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">{role}</h4>
                       {users.map((availableUser) => (
                         <div key={availableUser?.id || Math.random()} className="flex items-center space-x-2 mb-2">
                           {availableUser?.id && (
                             <>
                               <Checkbox
                                 id={availableUser.id}
                                 checked={selectedMembers.includes(availableUser.id)}
                                 onCheckedChange={(checked) => {
                                   if (checked) {
                                     setSelectedMembers([...selectedMembers, availableUser.id]);
                                   } else {
                                     setSelectedMembers(selectedMembers.filter(id => id !== availableUser.id));
                                   }
                                 }}
                               />
                               <label htmlFor={availableUser.id} className="text-sm">
                                 {availableUser.name} ({availableUser.role})
                               </label>
                             </>
                           )}
                         </div>
                       ))}
                    </div>
                  )
                ))}
              </ScrollArea>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setGroupDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateGroup}>
              Create Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group Settings Dialog */}
      <Dialog open={groupSettingsOpen} onOpenChange={setGroupSettingsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Group Settings</DialogTitle>
            <DialogDescription>
              Manage group members and settings.
            </DialogDescription>
          </DialogHeader>
          
          {currentGroup && (() => {
            const group = groups.find(g => g && g.id === currentGroup);
            return group ? (
              <div className="space-y-4">
                <div>
                  <Label>Group Name</Label>
                  <p className="font-medium">{group.name}</p>
                </div>
                
                <div>
                  <Label>Members</Label>
                  <ScrollArea className="h-[200px] border rounded-md p-2">
                    {group.members?.map((member) => (
                      member && member.id ? (
                        <div key={member.id} className="flex items-center justify-between p-2">
                          <span className="text-sm">{member.name} ({member.role})</span>
                          {isAdmin && member.id !== currentUser?.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveMember(group.id, member.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ) : null
                    )).filter(Boolean)}
                  </ScrollArea>
                </div>
              </div>
            ) : null;
          })()} 
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setGroupSettingsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}