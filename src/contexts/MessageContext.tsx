import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { v4 as uuidv4 } from 'uuid';

export interface Message {
  id: string;
  sender_id: string;
  recipient_id?: string;
  group_id?: string;
  content: string;
  read: boolean;
  created_at: string;
  thread_id: string;
  parent_id: string | null;
  gym_id: string;
  sender_name?: string;
  recipient_name?: string;
}

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  name: string;
  role: string;
  email: string;
}

export interface Group {
  id: string;
  name: string;
  creator_id: string;
  gym_id: string;
  created_at: string;
  members?: User[];
  unread_count?: number;
}

interface CategorizedUsers {
  Staff: User[];
  Parent: User[];
  Admin: User[];
}

interface MessageContextType {
  messages: Message[];
  groups: Group[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  selectedThreadId: string | null;
  selectedGroupId: string | null;
  setSelectedThreadId: (threadId: string | null) => void;
  setSelectedGroupId: (groupId: string | null) => void;
  availableUsers: CategorizedUsers;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  loadingUsers: boolean;
  errorUsers: string | null;
  currentUser: User | null;
  isAdmin: boolean;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  sendMessage: (recipientId: string, content: string, threadId?: string) => Promise<string>;
  sendGroupMessage: (groupId: string, content: string) => Promise<void>;
  getThreadMessages: (threadId: string) => Message[];
  getGroupMessages: (groupId: string) => Message[];
  getUserThreads: () => { [threadId: string]: Message[] };
  getGroupThreads: () => { [groupId: string]: Message[] };
  findExistingThread: (userId1: string, userId2: string) => string | null;
  createGroup: (name: string, memberIds: string[]) => Promise<void>;
  addGroupMember: (groupId: string, userId: string) => Promise<void>;
  removeGroupMember: (groupId: string, userId: string) => Promise<void>;
  refreshGroups: () => Promise<void>;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [availableUsers, setAvailableUsers] = useState<CategorizedUsers>({ Staff: [], Parent: [], Admin: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [errorUsers, setErrorUsers] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Use ref to track initial load to prevent excessive logging
  const initialLoad = useRef(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.id) {
        setLoadingUsers(false);
        setLoading(false);
        return;
      }

      // No need to check for gym_id here, we'll get it in each fetch function
      setLoadingUsers(true);
      setErrorUsers(null);
      setLoading(true);
      setError(null);

      try {
        await Promise.all([
          fetchCurrentUser(),
          fetchUsers(),
          fetchMessages(),
          fetchGroups()
        ]);
      } catch (err) {
        console.error('Error fetching messaging data:', err);
        setError('Failed to load messaging data');
      } finally {
        setLoading(false);
        setLoadingUsers(false);
      }
    };

    fetchData();

    // Set up real-time subscriptions with proper cleanup
    const messageChannel = supabase.channel('message_changes');
    const groupChannel = supabase.channel('group_changes');
    const groupMemberChannel = supabase.channel('group_member_changes');
    const userChannel = supabase.channel('user_changes');

    // Enhanced message subscription for real-time updates across accounts
    messageChannel
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `recipient_id=eq.${user.id}`
        },
        async (payload) => {
          console.log('New message received for current user:', payload.new);
          
          // Get sender information for the new message
          try {
            const { data: senderData } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', payload.new.sender_id)
              .maybeSingle();

            const newMessage: Message = {
              ...payload.new,
              sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}` : 'Unknown User',
              recipient_name: currentUser?.name || 'You',
            } as Message;

            // Add to messages state immediately
            setMessages(prev => [newMessage, ...prev]);
            
            // Update unread count if message is unread
            if (!payload.new.read) {
              setUnreadCount(prev => prev + 1);
            }
          } catch (err) {
            console.error('Error processing new message:', err);
          }
        }
      )
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `group_id=neq.null`
        },
        async (payload) => {
          // Handle group messages - only add if user is a member of the group
          try {
            const { data: groupMember } = await supabase
              .from('group_members')
              .select('user_id')
              .eq('group_id', payload.new.group_id)
              .eq('user_id', user.id)
              .maybeSingle();

            if (groupMember && payload.new.sender_id !== user.id) {
              console.log('New group message received:', payload.new);
              
              const { data: senderData } = await supabase
                .from('users')
                .select('first_name, last_name')
                .eq('id', payload.new.sender_id)
                .maybeSingle();

              const newMessage: Message = {
                ...payload.new,
                sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}` : 'Unknown User',
              } as Message;

              setMessages(prev => [newMessage, ...prev]);
              
              if (!payload.new.read) {
                setUnreadCount(prev => prev + 1);
              }
            }
          } catch (err) {
            console.error('Error processing new group message:', err);
          }
        }
      )
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'messages'
        },
        (payload) => {
          // Handle message updates (e.g., read status changes)
          setMessages(prev => 
            prev.map(msg => 
              msg.id === payload.new.id 
                ? { ...msg, ...payload.new }
                : msg
            )
          );
        }
      )
      .subscribe();

    groupChannel
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'groups'
        },
        () => {
          fetchGroups();
        }
      )
      .subscribe();

    groupMemberChannel
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'group_members'
        },
        () => {
          fetchGroups();
        }
      )
      .subscribe();

    // Add users subscription to handle user changes without excessive refetching
    userChannel
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'users'
        },
        () => {
          // Only refetch users on actual INSERT events
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      // Proper cleanup using removeChannel
      supabase.removeChannel(messageChannel);
      supabase.removeChannel(groupChannel);
      supabase.removeChannel(groupMemberChannel);
      supabase.removeChannel(userChannel);
    };
  }, [user?.id]);

  const fetchCurrentUser = async () => {
    try {
      if (!user?.id) {
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        throw error;
      }
      
      const userData = {
        ...data,
        name: `${data.first_name} ${data.last_name}`
      };
      setCurrentUser(userData);
      setIsAdmin(data.role === 'admin');
    } catch (err) {
      console.error('Error fetching current user:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      // First get current user's gym_id from the users table
      if (!user?.id) {
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers('No user session found');
        return;
      }

      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id:', currentUserError);
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers('No gym ID found for user');
        return;
      }

      console.log('Fetching users for gym_id:', currentUserData.gym_id);

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id, email')
        .eq('gym_id', currentUserData.gym_id)
        .neq('id', user.id);
        
      if (usersError) {
        console.error('Users fetch error:', usersError);
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers(`Failed to load users: ${usersError.message}`);
      } else {
        console.log('Users fetched:', usersData);
        const categorizedUsers = (usersData || []).reduce((acc, u) => {
          const category = u.role.charAt(0).toUpperCase() + u.role.slice(1) as keyof CategorizedUsers;
          if (!acc[category]) acc[category] = [];
          acc[category].push({
            ...u,
            name: `${u.first_name} ${u.last_name}`,
          });
          return acc;
        }, { Staff: [], Parent: [], Admin: [] } as CategorizedUsers);
        
        // Only log on initial load or significant changes to prevent console spam
        const hasChanges = JSON.stringify(categorizedUsers) !== JSON.stringify(availableUsers);
        if (initialLoad.current) {
          console.log('Initial users loaded:', categorizedUsers);
          initialLoad.current = false;
        } else if (hasChanges && categorizedUsers.Staff.length + categorizedUsers.Parent.length + categorizedUsers.Admin.length !== availableUsers.Staff.length + availableUsers.Parent.length + availableUsers.Admin.length) {
          console.log('Users count changed:', categorizedUsers);
        }
        setAvailableUsers(categorizedUsers);
        setErrorUsers(null); // Clear any previous errors
      }
    } catch (err) {
      console.error('Error in fetchUsers:', err);
      setErrorUsers('Failed to load users');
    }
  };

  const fetchMessages = async () => {
    try {
      if (!user?.id) {
        console.error('No user ID available for fetchMessages');
        return;
      }

      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for messages:', currentUserError);
        return;
      }

      console.log('Fetching messages for gym_id:', currentUserData.gym_id);

      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select(`
          id,
          sender_id,
          recipient_id,
          group_id,
          content,
          read,
          created_at,
          thread_id,
          parent_id,
          gym_id
        `)
        .eq('gym_id', currentUserData.gym_id)
        .order('created_at', { ascending: false });

      if (messagesError) {
        console.error('Messages fetch error:', messagesError);
        throw messagesError;
      }

      // Fetch sender information for all messages
      const formattedMessages = [];
      if (messagesData) {
        for (const msg of messagesData) {
          // Add null check for message
          if (!msg || !msg.sender_id) {
            console.warn('Invalid message data encountered:', msg);
            continue;
          }
          
          const { data: senderData } = await supabase
            .from('users')
            .select('first_name, last_name')
            .eq('id', msg.sender_id)
            .maybeSingle();

          let recipientData = null;
          if (msg.recipient_id) {
            const { data } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', msg.recipient_id)
              .maybeSingle();
            recipientData = data;
          }

          formattedMessages.push({
            ...msg,
            sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}` : 'Unknown User',
            recipient_name: recipientData ? `${recipientData.first_name} ${recipientData.last_name}` : undefined,
          });
        }
      }

      setMessages(formattedMessages);
      
      // Calculate unread count for individual and group messages
      const unread = formattedMessages.filter(msg => 
        !msg.read && (
          (msg.recipient_id === user?.id) || // Individual messages to me
          (msg.group_id && msg.sender_id !== user?.id) // Group messages not from me
        )
      ).length;
      setUnreadCount(unread);
    } catch (err) {
      console.error('Error fetching messages:', err);
      setError('Failed to load messages');
    }
  };

  const fetchGroups = async () => {
    try {
      if (!user?.id) {
        return;
      }

      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for groups:', currentUserError);
        return;
      }

      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select(`
          *,
          group_members (
            user_id,
            users (id, first_name, last_name, role, email)
          )
        `)
        .eq('gym_id', currentUserData.gym_id);

      if (groupsError) {
        console.error('Groups fetch error:', groupsError);
        throw groupsError;
      }

      console.log('Groups fetched:', groupsData);

      const groupsWithMembers = groupsData?.map(group => ({
        ...group,
        members: group.group_members?.map((gm: any) => ({
          ...gm.users,
          name: `${gm.users.first_name} ${gm.users.last_name}`
        })) || []
      })) || [];

      console.log('Groups with members:', groupsWithMembers);
      setGroups(groupsWithMembers);
    } catch (err) {
      console.error('Error fetching groups:', err);
    }
  };

  const markAsRead = async (id: string) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .eq('id', id);

      if (error) throw error;

      setMessages(prev => 
        prev.map(msg => 
          msg.id === id ? { ...msg, read: true } : msg
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking message as read:', err);
      setError('Failed to mark message as read');
    }
  };

  const markAllAsRead = async () => {
    if (!user?.id) return;

    try {
      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for markAllAsRead:', currentUserError);
        return;
      }

      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .eq('gym_id', currentUserData.gym_id)
        .or(`recipient_id.eq.${user.id},and(group_id.is.not.null,sender_id.neq.${user.id})`)
        .eq('read', false);

      if (error) throw error;

      setMessages(prev => 
        prev.map(msg => ({ ...msg, read: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all messages as read:', err);
      setError('Failed to mark all messages as read');
    }
  };

  const sendMessage = async (recipientId: string, content: string, threadId?: string): Promise<string> => {
    if (!user?.id || !content.trim()) throw new Error('Invalid message data');

    try {
      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for sendMessage:', currentUserError);
        throw new Error('Failed to get gym information');
      }

      const finalThreadId = threadId || uuidv4();
      const messageData = {
        sender_id: user.id,
        recipient_id: recipientId,
        content: content.trim(),
        gym_id: currentUserData.gym_id,
        thread_id: finalThreadId,
      };

      const { data, error } = await supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;

      const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
      const newMessage = {
        ...data,
        sender_name: currentUser?.name || 'You',
        recipient_name: allUsers.find(u => u.id === recipientId)?.name || 'Unknown User',
      };

      setMessages(prev => [newMessage, ...prev]);
      return finalThreadId;
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
      throw err;
    }
  };

  const sendGroupMessage = async (groupId: string, content: string) => {
    if (!user?.id || !content.trim()) return;

    try {
      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for sendGroupMessage:', currentUserError);
        throw new Error('Failed to get gym information');
      }

      const messageData = {
        sender_id: user.id,
        group_id: groupId,
        recipient_id: null, // Explicitly set to null for group messages
        content: content.trim(),
        gym_id: currentUserData.gym_id,
        thread_id: groupId, // Use group ID as thread ID for group messages
      };

      const { data, error } = await supabase
        .from('messages')
        .insert([messageData]) // Wrap in array
        .select()
        .single();

      if (error) throw error;

      const newMessage = {
        ...data,
        sender_name: currentUser?.name || 'You',
      };

      setMessages(prev => [newMessage, ...prev]);
    } catch (err) {
      console.error('Error sending group message:', err);
      setError('Failed to send group message');
      throw err;
    }
  };

  const createGroup = async (name: string, memberIds: string[]) => {
    try {
      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user?.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        console.error('Failed to get user gym_id for createGroup:', currentUserError);
        throw new Error('Failed to get gym information');
      }

      const { data: groupData, error: groupError } = await supabase
        .from('groups')
        .insert([{
          name,
          creator_id: user?.id,
          gym_id: currentUserData.gym_id
        }])
        .select()
        .single();

      if (groupError) throw groupError;

      // Add members to the group (including creator)
      const memberInserts = [...memberIds, user?.id].map(userId => ({
        group_id: groupData.id,
        user_id: userId
      }));

      const { error: membersError } = await supabase
        .from('group_members')
        .insert(memberInserts);

      if (membersError) throw membersError;

      await fetchGroups();
    } catch (err) {
      console.error('Error creating group:', err);
      throw err;
    }
  };

  const addGroupMember = async (groupId: string, userId: string) => {
    try {
      const { error } = await supabase
        .from('group_members')
        .insert([{ group_id: groupId, user_id: userId }]);

      if (error) throw error;
      await fetchGroups();
    } catch (err) {
      console.error('Error adding group member:', err);
      throw err;
    }
  };

  const removeGroupMember = async (groupId: string, userId: string) => {
    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);

      if (error) throw error;
      await fetchGroups();
    } catch (err) {
      console.error('Error removing group member:', err);
      throw err;
    }
  };

  const refreshGroups = async () => {
    await fetchGroups();
  };

  const getThreadMessages = (threadId: string): Message[] => {
    // Add null checks for safety
    if (!threadId || !messages || messages.length === 0) {
      return [];
    }
    
    return messages
      .filter(msg => msg && msg.thread_id === threadId && !msg.group_id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  };

  const getGroupMessages = (groupId: string): Message[] => {
    // Add null checks for safety
    if (!groupId || !messages || messages.length === 0) {
      return [];
    }
    
    return messages
      .filter(msg => msg && msg.group_id === groupId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  };

  const findExistingThread = (userId1: string, userId2: string): string | null => {
    // Add null checks for safety
    if (!userId1 || !userId2 || !messages || messages.length === 0) {
      return null;
    }
    
    const existingMessage = messages.find(msg => 
      msg && !msg.group_id && (
        (msg.sender_id === userId1 && msg.recipient_id === userId2) ||
        (msg.sender_id === userId2 && msg.recipient_id === userId1)
      )
    );
    return existingMessage ? existingMessage.thread_id : null;
  };

  const getUserThreads = (): { [threadId: string]: Message[] } => {
    const threads: { [threadId: string]: Message[] } = {};
    
    // Add null checks for safety
    if (!user?.id || !messages || messages.length === 0) {
      return threads;
    }
    
    messages
      .filter(msg => msg && !msg.group_id && (msg.sender_id === user.id || msg.recipient_id === user.id))
      .forEach(msg => {
        if (!threads[msg.thread_id]) {
          threads[msg.thread_id] = [];
        }
        threads[msg.thread_id].push(msg);
      });

    Object.keys(threads).forEach(threadId => {
      threads[threadId].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    });

    return threads;
  };

  const getGroupThreads = (): { [groupId: string]: Message[] } => {
    const threads: { [groupId: string]: Message[] } = {};
    
    // Add null checks for safety
    if (!messages || messages.length === 0) {
      return threads;
    }
    
    messages
      .filter(msg => msg && msg.group_id)
      .forEach(msg => {
        if (!threads[msg.group_id!]) {
          threads[msg.group_id!] = [];
        }
        threads[msg.group_id!].push(msg);
      });

    Object.keys(threads).forEach(groupId => {
      threads[groupId].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    });

    return threads;
  };

  // Filter users based on search term with null safety
  const filteredUsers: CategorizedUsers = {
    Staff: availableUsers.Staff.filter(u => u && u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())),
    Parent: availableUsers.Parent.filter(u => u && u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())),
    Admin: availableUsers.Admin.filter(u => u && u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())),
  };

  // Add null check for user and add defensive checks
  if (!user?.id) {
    console.warn('MessageProvider: No user ID available, returning empty state');
    return (
      <MessageContext.Provider value={{
        messages: [], 
        groups: [],
        unreadCount: 0, 
        loading: false,
        error: null,
        selectedThreadId: null,
        selectedGroupId: null,
        setSelectedThreadId: () => {},
        setSelectedGroupId: () => {},
        availableUsers: { Staff: [], Parent: [], Admin: [] },
        searchTerm: '',
        setSearchTerm: () => {},
        loadingUsers: false,
        errorUsers: null,
        currentUser: null,
        isAdmin: false,
        markAsRead: () => {}, 
        markAllAsRead: () => {}, 
        sendMessage: () => Promise.reject(new Error('No user session')),
        sendGroupMessage: () => Promise.reject(new Error('No user session')),
        getThreadMessages: () => [],
        getGroupMessages: () => [],
        getUserThreads: () => ({}),
        getGroupThreads: () => ({}),
        findExistingThread: () => null,
        createGroup: () => Promise.reject(new Error('No user session')),
        addGroupMember: () => Promise.reject(new Error('No user session')),
        removeGroupMember: () => Promise.reject(new Error('No user session')),
        refreshGroups: () => Promise.reject(new Error('No user session'))
      }}>
        {children}
      </MessageContext.Provider>
    );
  }

  return (
    <MessageContext.Provider value={{ 
      messages, 
      groups,
      unreadCount, 
      loading,
      error,
      selectedThreadId,
      selectedGroupId,
      setSelectedThreadId,
      setSelectedGroupId,
      availableUsers: filteredUsers,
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
      getThreadMessages,
      getGroupMessages,
      getUserThreads,
      getGroupThreads,
      findExistingThread,
      createGroup,
      addGroupMember,
      removeGroupMember,
      refreshGroups
    }}>
      {children}
    </MessageContext.Provider>
  );
};

export const useMessages = () => {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
};