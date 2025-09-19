import React, { useState, useRef, useEffect, useCallback } from 'react';
import { format, isToday } from 'date-fns';
import { 
  MessageSquare, 
  Send,
  User,
  Users,
  Plus,
  Settings,
  Loader2,
  Trash2,
  Smile,
  ArrowDown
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
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useMessages } from '@/contexts/MessageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getAvatarUrlWithFallback, getInitialsFromFullName, handleAvatarError as utilsHandleAvatarError } from '@/utils/avatarUtils';
import { supabase } from '@/integrations/supabase/client';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import { MediaUploadButton } from './MediaUploadButton';
import { MediaPreview } from './MediaPreview';
import { MediaMessage } from './MediaMessage';
import { MediaProcessor, ProcessedMedia } from '@/utils/mediaProcessor';
import { MediaStorageService } from '@/services/mediaStorageService';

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
    updateGroup,
    addGroupMember,
    removeGroupMember,
    deleteGroup
  } = useMessages();

  
  const [open, setOpen] = useState(false);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingGroupName, setEditingGroupName] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [saveNameDialogOpen, setSaveNameDialogOpen] = useState(false);
  const [savingGroupName, setSavingGroupName] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [currentGroup, setCurrentGroup] = useState<string | null>(null);
  const [groupToDelete, setGroupToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deletingGroup, setDeletingGroup] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<ProcessedMedia[]>([]);
  const [showMediaPreview, setShowMediaPreview] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [isUserNearBottom, setIsUserNearBottom] = useState(true);
  const [showNewMessageIndicator, setShowNewMessageIndicator] = useState(false);
  const [lastMessageCount, setLastMessageCount] = useState(0);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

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

  // Show error if users fail to load - DISABLED
  // useEffect(() => {
  //   if (errorUsers) {
  //     console.error('Error loading users:', errorUsers);
  //     toast({
  //       title: 'Error loading users',
  //       description: errorUsers,
  //       variant: 'destructive',
  //     });
  //   }
  // }, [errorUsers, toast]);

  const selectedThreadMessages = selectedThreadId ? getThreadMessages(selectedThreadId) : [];
  const selectedGroupMessages = selectedGroupId ? getGroupMessages(selectedGroupId) : [];
  const currentMessages = selectedGroupId ? selectedGroupMessages : selectedThreadMessages;

  const selectedGroup = selectedGroupId ? groups.find(g => g.id === selectedGroupId) : null;

  // Check if user is near the bottom of the chat
  const checkIfNearBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        const { scrollTop, scrollHeight, clientHeight } = scrollElement;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
        setIsUserNearBottom(isNearBottom);
        return isNearBottom;
      }
    }
    return true;
  }, []);

  // Smart auto-scroll: only scroll to bottom if user is near bottom or sent a message
  useEffect(() => {
    if (chatDialogOpen && currentMessages.length > 0) {
      const messageCountIncreased = currentMessages.length > lastMessageCount;
      setLastMessageCount(currentMessages.length);
      
      if (messageCountIncreased) {
        const wasNearBottom = checkIfNearBottom();
        
        if (wasNearBottom) {
          // User is near bottom, auto-scroll
          setTimeout(() => {
            if (scrollAreaRef.current) {
              const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
              if (scrollElement) {
                scrollElement.scrollTop = scrollElement.scrollHeight;
              }
            }
          }, 100);
          setShowNewMessageIndicator(false);
        } else {
          // User has scrolled up, show new message indicator
          setShowNewMessageIndicator(true);
        }
      }
    }
  }, [currentMessages, chatDialogOpen, checkIfNearBottom, lastMessageCount]);

  // Handle manual scroll to track user position
  const handleScroll = useCallback(() => {
    const isNearBottom = checkIfNearBottom();
    if (isNearBottom && showNewMessageIndicator) {
      setShowNewMessageIndicator(false);
    }
  }, [checkIfNearBottom, showNewMessageIndicator]);

  // Scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
        setShowNewMessageIndicator(false);
        setIsUserNearBottom(true);
      }
    }
  }, []);

  const handleSendMessage = async () => {
    if ((!selectedUserId && !selectedGroupId) || (!messageInput.trim() && mediaFiles.length === 0)) return;

    setSendingMessage(true);
    try {
      // Handle media messages
      if (mediaFiles.length > 0) {
        for (const mediaFile of mediaFiles) {
          await sendMediaMessage(mediaFile);
        }
        // Clear media files after sending
        setMediaFiles([]);
        setShowMediaPreview(false);
      }

      // Handle text message
      if (messageInput.trim()) {
        if (selectedGroupId) {
          await sendGroupMessage(selectedGroupId, messageInput);
        } else if (selectedUserId) {
          // Use existing thread if available, or create new one
          const existingThreadId = selectedThreadId || findExistingThread(user?.id!, selectedUserId);
          const finalThreadId = await sendMessage(selectedUserId, messageInput, existingThreadId || undefined);
          
          // Always update the selected thread to the thread used for the message
          if (finalThreadId && finalThreadId !== selectedThreadId) {
            setSelectedThreadId(finalThreadId);
          }
        }
      }
      
      setMessageInput('');
      
      // Always scroll to bottom after sending message
      setTimeout(() => {
        scrollToBottom();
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

  const sendMediaMessage = async (mediaFile: ProcessedMedia) => {
    if (!user?.id || (!selectedUserId && !selectedGroupId)) return;

    try {
      setUploadingMedia(true);

      // Get user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        throw new Error('Failed to get gym information');
      }

      // Upload media file
      const uploadResult = await MediaStorageService.uploadMedia(
        mediaFile.processedFile,
        user.id,
        currentUserData.gym_id,
        mediaFile.thumbnail ? new File([await fetch(mediaFile.thumbnail).then(r => r.blob())], 'thumbnail.jpg', { type: 'image/jpeg' }) : undefined
      );

      // Prepare message data
      const messageData = {
        sender_id: user.id,
        recipient_id: selectedGroupId ? null : selectedUserId,
        group_id: selectedGroupId || null,
        content: '', // Empty content for media messages
        gym_id: currentUserData.gym_id,
        thread_id: selectedGroupId || selectedThreadId || `${user.id}-${selectedUserId}`,
        media_type: mediaFile.type,
        media_url: uploadResult.url,
        media_filename: uploadResult.filename,
        media_size: uploadResult.size,
        thumbnail_url: uploadResult.thumbnailUrl
      };

      // Insert message into database
      const { data, error } = await supabase
        .from('messages')
        .insert([messageData])
        .select()
        .single();

      if (error) throw error;

      // Update local state would be handled by the context's real-time subscription
      
    } catch (error) {
      console.error('Failed to send media message:', error);
      toast({
        title: 'Error',
        description: 'Failed to send media. Please try again.',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMediaSelect = async (files: File[]) => {
    try {
      setUploadingMedia(true);
      const processedFiles = await MediaProcessor.processFiles(files);
      setMediaFiles(processedFiles);
      setShowMediaPreview(true);
    } catch (error) {
      console.error('Error processing media files:', error);
      toast({
        title: 'Error',
        description: 'Failed to process media files. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMediaPreviewSend = async () => {
    await handleSendMessage();
  };

  const handleMediaPreviewCancel = () => {
    setMediaFiles([]);
    setShowMediaPreview(false);
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
    if (mediaFiles.length === 1) {
      setShowMediaPreview(false);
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
    } catch (err: any) {
      console.error('Failed to create group:', err);
      
      // Provide specific error messages for different error types
      let errorMessage = 'Failed to create group. Please try again.';
      
      if (err?.message?.includes('permission issue') || 
          err?.message?.includes('infinite recursion')) {
        errorMessage = err.message;
      } else if (err?.code === '42P17') {
        errorMessage = 'Failed to create group due to a system issue. Please contact support.';
      } else if (err?.message?.includes('gym information')) {
        errorMessage = 'Unable to determine your gym. Please refresh and try again.';
      }
      
      toast({
        title: 'Error',
        description: errorMessage,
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

  const handleDeleteGroup = async () => {
    if (!groupToDelete) return;
    
    setDeletingGroup(true);
    try {
      await deleteGroup(groupToDelete.id);
      toast({
        title: 'Success',
        description: `Group "${groupToDelete.name}" has been deleted.`,
      });
      setDeleteDialogOpen(false);
      setGroupToDelete(null);
    } catch (err) {
      console.error('Failed to delete group:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete group. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setDeletingGroup(false);
    }
  };

  const openDeleteDialog = (group: { id: string; name: string }) => {
    setGroupToDelete(group);
    setDeleteDialogOpen(true);
  };

  const startEditingGroupName = (groupName: string) => {
    setEditGroupName(groupName);
    setEditingGroupName(true);
  };

  const cancelEditingGroupName = () => {
    setEditingGroupName(false);
    setEditGroupName('');
  };

  const confirmSaveGroupName = () => {
    if (editGroupName.trim() && editGroupName.trim() !== currentGroup) {
      setSaveNameDialogOpen(true);
    } else {
      cancelEditingGroupName();
    }
  };

  const saveGroupName = async () => {
    if (!currentGroup || !editGroupName.trim()) return;

    setSavingGroupName(true);
    try {
      await updateGroup(currentGroup, editGroupName.trim());
      toast({
        title: 'Success',
        description: 'Group name updated successfully',
      });
      setEditingGroupName(false);
      setEditGroupName('');
      setSaveNameDialogOpen(false);
    } catch (error) {
      console.error('Error updating group name:', error);
      toast({
        title: 'Error',
        description: 'Failed to update group name. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSavingGroupName(false);
    }
  };

  const handleEmojiSelect = (emoji: any) => {
    const emojiNative = emoji.native || emoji.emoji || '😊';
    setMessageInput(prev => prev + emojiNative);
    setEmojiPickerOpen(false);
    
    // Focus back to input after emoji selection
    if (messageInputRef.current) {
      messageInputRef.current.focus();
    }
  };

  // Helper function to get user avatar with enhanced fallback strategy
  const getUserAvatar = (userId: string): { avatarUrl: string; name: string } => {
    const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
    const foundUser = allUsers.find(u => u.id === userId);
    
    if (!foundUser) {
      console.log('[MessageMenu] User not found for avatar:', userId);
      const fallbackUrl = getAvatarUrlWithFallback(null, 'Unknown User');
      return { avatarUrl: fallbackUrl, name: 'Unknown User' };
    }
    
    const avatarUrl = getAvatarUrlWithFallback(foundUser.avatar_url, foundUser.name);
    console.log('[MessageMenu] getUserAvatar result:', {
      userId,
      userName: foundUser.name,
      rawAvatarUrl: foundUser.avatar_url,
      processedAvatarUrl: avatarUrl,
      strategy: 'UI Avatars primary'
    });
    
    return {
      avatarUrl,
      name: foundUser.name || 'User'
    };
  };

  // Enhanced avatar error handling
  const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const userName = e.currentTarget.alt || 'User';
    utilsHandleAvatarError(e, userName);
  };

  // Helper function to get initials from name
  const getInitials = (name?: string) => {
    return getInitialsFromFullName(name);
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
    const otherParticipant = latestMessage.sender_id === user?.id 
      ? latestMessage.recipient_name 
      : latestMessage.sender_name;
    
    return {
      threadId,
      latestMessage,
      otherParticipant,
      unreadCount: threadMessages.filter(m => !m.read && m.recipient_id === user?.id).length,
      type: 'individual' as const
    };
  });

  const groupEntries = Object.entries(groupThreads).map(([groupId, groupMessages]) => {
    const group = groups.find(g => g.id === groupId);
    const latestMessage = groupMessages[groupMessages.length - 1];
    const unreadCount = groupMessages.filter(m => !m.read && m.sender_id !== user?.id).length;
    
    return {
      threadId: groupId,
      latestMessage,
      groupName: group?.name || 'Unknown Group',
      unreadCount,
      type: 'group' as const,
      group
    };
  });

  const allConversations = [...threadEntries, ...groupEntries]
    .sort((a, b) => new Date(b.latestMessage.created_at).getTime() - new Date(a.latestMessage.created_at).getTime());

  // Get groups that don't have any messages yet
  const groupsWithoutMessages = groups.filter(group => !groupThreads[group.id]);

  const openChatWithUser = (userId: string, threadId?: string) => {
    // If no specific thread is provided, look for existing thread
    const existingThreadId = threadId || findExistingThread(user?.id!, userId);
    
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
    <div>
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
        <DropdownMenuContent align="end" className="w-80 max-h-[500px]">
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
          
          <ScrollArea className="h-[400px] w-full">
            {loading || loadingUsers ? (
              <div className="py-6 text-center text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
                Loading...
              </div>
            ) : error || errorUsers ? (
              <div className="py-6 text-center text-red-500 text-sm">
                {error || errorUsers}
              </div>
            ) : allConversations.length === 0 && groupsWithoutMessages.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground text-sm">
                No conversations yet
              </div>
            ) : (
              <>
                {/* Groups without messages */}
                {groupsWithoutMessages.length > 0 && (
                  <>
                    <div className="px-3 py-2">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Groups
                      </span>
                    </div>
                     {groupsWithoutMessages.map((group) => (
                       <DropdownMenuItem 
                         key={group.id}
                         className="flex flex-col items-start p-3 cursor-pointer space-y-1 group"
                         onClick={(e) => {
                           // Don't open group chat if delete button was clicked
                           if ((e.target as HTMLElement).closest('.delete-button')) {
                             return;
                           }
                           openGroupChat(group.id);
                         }}
                       >
                         <div className="flex justify-between w-full">
                           <div className="flex items-center gap-2">
                             <Avatar className="h-8 w-8">
                               <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                 <Users className="h-4 w-4" />
                               </AvatarFallback>
                             </Avatar>
                             <span className="font-medium text-sm">
                               {group.name}
                             </span>
                           </div>
                           <div className="flex items-center gap-2">
                             <span className="text-xs text-muted-foreground">
                               {formatMessageDate(group.created_at)}
                             </span>
                             {isAdmin && group.creator_id === user?.id && (
                               <Button
                                 variant="ghost"
                                 size="icon"
                                 className="h-6 w-6 opacity-0 group-hover:opacity-100 delete-button text-destructive hover:text-destructive hover:bg-destructive/10"
                                 onClick={(e) => {
                                   e.stopPropagation();
                                   openDeleteDialog({ id: group.id, name: group.name });
                                 }}
                               >
                                 <Trash2 className="h-3 w-3" />
                               </Button>
                             )}
                           </div>
                         </div>
                         <p className="text-sm text-muted-foreground line-clamp-1 w-full ml-10">
                           No messages yet
                         </p>
                       </DropdownMenuItem>
                     ))}
                    {allConversations.length > 0 && <DropdownMenuSeparator />}
                  </>
                )}
                
                {/* Recent conversations */}
                {allConversations.length > 0 && (
                  <>
                    <div className="px-3 py-2">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Recent Conversations
                      </span>
                    </div>
                    {allConversations.map((conversation) => {
                const otherUserId = conversation.type === 'individual' 
                  ? (conversation.latestMessage.sender_id === user?.id 
                      ? conversation.latestMessage.recipient_id 
                      : conversation.latestMessage.sender_id)
                  : null;
                const userInfo = otherUserId ? getUserAvatar(otherUserId) : { name: conversation.type === 'group' ? conversation.groupName : 'Unknown' };
                
                return (
                  <DropdownMenuItem 
                    key={conversation.threadId}
                    className="flex flex-col items-start p-3 cursor-pointer space-y-1 group"
                    onClick={(e) => {
                      // Don't handle click if delete button was clicked
                      if ((e.target as HTMLElement).closest('.delete-button')) {
                        return;
                      }
                      
                      if (conversation.type === 'group') {
                        openGroupChat(conversation.threadId);
                      } else {
                        const otherUserId = conversation.latestMessage.sender_id === user?.id 
                          ? conversation.latestMessage.recipient_id 
                          : conversation.latestMessage.sender_id;
                        openChatWithUser(otherUserId!, conversation.threadId);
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
                        {conversation.type === 'group' ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                <Users className="h-4 w-4" />
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-sm">
                              {conversation.groupName}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                             <Avatar className="h-8 w-8">
                              <AvatarImage 
                                src={'avatarUrl' in userInfo ? userInfo.avatarUrl : undefined} 
                                alt={userInfo.name || 'User'}
                                onError={handleAvatarError}
                              />
                               <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                                 {getInitials(userInfo.name)}
                               </AvatarFallback>
                             </Avatar>
                             <span className="font-medium text-sm">
                               {conversation.otherParticipant || 'Unknown User'}
                             </span>
                          </div>
                        )}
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
                        {conversation.type === 'group' && isAdmin && conversation.group?.creator_id === user?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 delete-button text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteDialog({ id: conversation.threadId, name: conversation.groupName });
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1 w-full ml-10">
                      {conversation.latestMessage.sender_id === user?.id ? 'You: ' : 
                       (conversation.type === 'group' ? `${conversation.latestMessage.sender_name}: ` : '')
                      }{conversation.latestMessage.content}
                    </p>
                  </DropdownMenuItem>
                    );
                  })}
                </>
                )}
              </>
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
                  const selectedUser = allUsers.find(u => u.id === selectedUserId);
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
                if (value) {
                  // Check for existing thread when selecting a user
                  const existingThreadId = findExistingThread(user?.id!, value);
                  setSelectedUserId(value);
                  setSelectedThreadId(existingThreadId);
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
                            <SelectItem key={availableUser.id} value={availableUser.id}>
                              {availableUser.name} ({availableUser.role})
                            </SelectItem>
                          ))}
                        </React.Fragment>
                      )
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <div className="flex-1 relative">
                <ScrollArea 
                  ref={scrollAreaRef} 
                  className="h-[300px] pr-4"
                  onScrollCapture={handleScroll}
                >
                  {currentMessages.length === 0 ? (
                    <div className="py-6 text-center text-muted-foreground text-sm">
                      Start a conversation...
                    </div>
                ) : (
                  currentMessages.map((message) => {
                    const senderInfo = getUserAvatar(message.sender_id);
                    const isOwnMessage = message.sender_id === user?.id;
                    
                    return (
                      <div key={message.id} className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-3`}>
                         {!isOwnMessage && (
                           <Avatar className="h-8 w-8 mr-2 mt-1 flex-shrink-0">
                              <AvatarImage 
                                src={senderInfo.avatarUrl} 
                                alt={senderInfo.name || message.sender_name || 'User'}
                                onError={handleAvatarError}
                                onLoad={() => {
                                  console.log(`[MessageMenu] Avatar loaded successfully for ${message.sender_id}:`, senderInfo.avatarUrl);
                                }}
                              />
                             <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
                               {getInitials(senderInfo.name || message.sender_name || 'User')}
                             </AvatarFallback>
                           </Avatar>
                         )}
                         <div className={`max-w-[80%] p-3 rounded-lg ${
                           isOwnMessage 
                             ? 'bg-primary text-primary-foreground' 
                             : 'bg-muted'
                         }`}>
                           {selectedGroupId && !isOwnMessage && (
                             <p className="text-xs font-medium mb-1 opacity-70">
                               {message.sender_name}
                             </p>
                           )}
                           {message.media_type && message.media_url ? (
                             <MediaMessage
                               mediaUrl={message.media_url}
                               mediaType={message.media_type}
                               filename={message.media_filename}
                               fileSize={message.media_size}
                               thumbnailUrl={message.thumbnail_url}
                               className="mb-2"
                             />
                           ) : (
                             <p className="text-sm">{message.content}</p>
                           )}
                           <p className={`text-xs mt-1 ${
                             isOwnMessage 
                               ? 'text-primary-foreground/70' 
                               : 'text-muted-foreground'
                           }`}>
                             {formatMessageDate(message.created_at)}
                           </p>
                         </div>
                         {isOwnMessage && (
                            <Avatar className="h-8 w-8 ml-2 mt-1 flex-shrink-0">
                              <AvatarImage 
                                src={getAvatarUrlWithFallback(currentUser?.avatar_url, currentUser?.name)} 
                                alt={currentUser?.name || 'You'}
                                onError={handleAvatarError}
                                onLoad={() => {
                                  console.log(`[MessageMenu] Current user avatar loaded successfully:`, getAvatarUrlWithFallback(currentUser?.avatar_url, currentUser?.name));
                                }}
                              />
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                                {getInitials(currentUser?.name || 'You')}
                              </AvatarFallback>
                            </Avatar>
                         )}
                      </div>
                    );
                  })
                  )}
                </ScrollArea>
                
                {/* New message indicator */}
                {showNewMessageIndicator && (
                  <div className="absolute bottom-2 right-4 z-10">
                    <Button
                      size="sm"
                      onClick={scrollToBottom}
                      className="rounded-full shadow-lg bg-primary hover:bg-primary/90 text-white"
                    >
                      <ArrowDown className="h-4 w-4 mr-1" />
                      New messages
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Media Preview */}
              {showMediaPreview && mediaFiles.length > 0 && (
                <MediaPreview
                  mediaFiles={mediaFiles.map(mf => ({
                    file: mf.processedFile,
                    preview: mf.preview,
                    type: mf.type
                  }))}
                  onRemove={removeMediaFile}
                  onSend={handleMediaPreviewSend}
                  onCancel={handleMediaPreviewCancel}
                  loading={sendingMessage || uploadingMedia}
                />
              )}
              
              <DialogFooter className="flex-row gap-2 p-0">
                <MediaUploadButton
                  onMediaSelect={handleMediaSelect}
                  disabled={sendingMessage || uploadingMedia}
                  loading={uploadingMedia}
                />
                <Input
                  ref={messageInputRef}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type a message..."
                  className="flex-1"
                  disabled={sendingMessage || uploadingMedia}
                />
                <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      disabled={sendingMessage || uploadingMedia}
                    >
                      <Smile className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent 
                    className="w-auto p-0 border-0" 
                    side="top"
                    align="end"
                  >
                    <Picker
                      data={data}
                      onEmojiSelect={handleEmojiSelect}
                      theme="light"
                      set="native"
                      showPreview={false}
                      showSkinTones={false}
                      emojiButtonSize={28}
                      emojiSize={18}
                      maxFrequentRows={2}
                      perLine={8}
                      categories={['people', 'nature', 'foods', 'activity', 'places', 'objects']}
                    />
                  </PopoverContent>
                </Popover>
                <Button 
                  onClick={handleSendMessage} 
                  disabled={(!messageInput.trim() && mediaFiles.length === 0) || (!selectedUserId && !selectedGroupId) || sendingMessage || uploadingMedia}
                  size="icon"
                >
                  {(sendingMessage || uploadingMedia) ? (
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
                      {users.map((user) => (
                           <div key={user.id} className="flex items-center space-x-2 mb-2">
                               <Avatar className="h-6 w-6">
                                 <AvatarImage 
                                   src={getAvatarUrlWithFallback(user.avatar_url, user.name)} 
                                   alt={user.name}
                                   onError={handleAvatarError}
                                 />
                                 <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                                   {getInitials(user.name)}
                                 </AvatarFallback>
                               </Avatar>
                             <Checkbox
                               id={user.id}
                               checked={selectedMembers.includes(user.id)}
                               onCheckedChange={(checked) => {
                                 if (checked) {
                                   setSelectedMembers([...selectedMembers, user.id]);
                                 } else {
                                   setSelectedMembers(selectedMembers.filter(id => id !== user.id));
                                 }
                               }}
                             />
                             <label htmlFor={user.id} className="text-sm flex-1">
                               {user.name} ({user.role})
                             </label>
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
            const group = groups.find(g => g.id === currentGroup);
            return group ? (
              <div className="space-y-4">
                <div>
                  <Label>Group Name</Label>
                  {editingGroupName ? (
                    <div className="flex gap-2 mt-1">
                      <Input
                        value={editGroupName}
                        onChange={(e) => setEditGroupName(e.target.value)}
                        placeholder="Enter group name..."
                        maxLength={50}
                        className="flex-1"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={cancelEditingGroupName}
                        disabled={savingGroupName}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={confirmSaveGroupName}
                        disabled={savingGroupName || !editGroupName.trim()}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{group.name}</p>
                      {isAdmin && group.creator_id === user?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditingGroupName(group.name)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                
                <div>
                  <Label>Members</Label>
                  <ScrollArea className="h-[200px] border rounded-md p-2">
                     {group.members?.map((member) => (
                       <div key={member.id} className="flex items-center justify-between p-2">
                         <div className="flex items-center gap-2">
                             <Avatar className="h-6 w-6">
                               <AvatarImage 
                                 src={getAvatarUrlWithFallback(member.avatar_url, member.name)} 
                                 alt={member.name}
                                 onError={handleAvatarError}
                               />
                               <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                                 {getInitials(member.name)}
                               </AvatarFallback>
                             </Avatar>
                           <span className="text-sm">{member.name} ({member.role})</span>
                         </div>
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
                     ))}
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

      {/* Save Group Name Confirmation Dialog */}
      <Dialog open={saveNameDialogOpen} onOpenChange={setSaveNameDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Group Name Change</DialogTitle>
            <DialogDescription>
              Are you sure you want to change the group name to "{editGroupName}"?
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setSaveNameDialogOpen(false)}
              disabled={savingGroupName}
            >
              Cancel
            </Button>
            <Button 
              onClick={saveGroupName}
              disabled={savingGroupName}
            >
              {savingGroupName ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Group Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Delete Group
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the group "{groupToDelete?.name}"? 
              This action cannot be undone and will permanently remove all group messages and member associations.
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deletingGroup}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteGroup}
              disabled={deletingGroup}
            >
              {deletingGroup ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Group
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}