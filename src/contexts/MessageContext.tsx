// ZNE - 08/30/2025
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
  media_type?: 'image' | 'video';
  media_url?: string;
  media_filename?: string;
  media_size?: number;
  thumbnail_url?: string;
}

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  name: string;
  role: string;
  email: string;
  avatar_url?: string;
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

export interface MediaMessageData {
  recipientId: string | null;
  groupId: string | null;
  threadId: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  mediaFilename: string;
  mediaSize: number;
  thumbnailUrl?: string;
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
  sendMediaMessage: (data: MediaMessageData) => Promise<void>;
  getThreadMessages: (threadId: string) => Message[];
  getGroupMessages: (groupId: string) => Message[];
  getUserThreads: () => { [threadId: string]: Message[] };
  getGroupThreads: () => { [groupId: string]: Message[] };
  findExistingThread: (userId1: string, userId2: string) => string | null;
  createGroup: (name: string, memberIds: string[]) => Promise<void>;
  updateGroup: (groupId: string, name: string) => Promise<void>;
  addGroupMember: (groupId: string, userId: string) => Promise<void>;
  removeGroupMember: (groupId: string, userId: string) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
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
  
  // Track user creation state to prevent premature data fetching
  const userCreationTimeRef = useRef<number | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initialLoad = useRef(true);

  useEffect(() => {
    const fetchData = async () => {
      if (initialLoad.current) {
        console.log('DEBUG: MessageContext useEffect triggered');
        console.log('DEBUG: User object:', user);
        console.log('DEBUG: User ID:', user?.id);
        console.log('DEBUG: User metadata:', user?.user_metadata);
        console.log('DEBUG: User metadata gym_id:', user?.user_metadata?.gym_id);
      }

      if (!user?.id) {
        if (initialLoad.current) {
          console.log('DEBUG: No user ID found, skipping fetch');
        }
        setLoadingUsers(false);
        setLoading(false);
        return;
      }

      // Check if user was just created (within last 15 seconds)
      const userAuthTime = new Date(user.created_at || user.confirmed_at || '').getTime();
      const currentTime = Date.now();
      const isNewUser = currentTime - userAuthTime < 15000; // 15 seconds

      if (isNewUser && !userCreationTimeRef.current) {
        userCreationTimeRef.current = currentTime;
        if (initialLoad.current) {
          console.log('DEBUG: New user detected, delaying MessageContext initialization');
        }
        
        // Retry after a short delay for new users
        retryTimeoutRef.current = setTimeout(() => {
          fetchData();
        }, 2000);
        return;
      }

      if (initialLoad.current) {
        console.log('DEBUG: Starting data fetch...');
      }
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Error fetching messaging data:', err);
          setError('Failed to load messaging data');
        }
      } finally {
        setLoading(false);
        setLoadingUsers(false);
        initialLoad.current = false;
      }
    };

    // Clear any existing retry timeout
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    fetchData();

    // Cleanup timeout on unmount
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, [user?.id]);

  // Real-time subscriptions with enhanced error handling and null checks
  useEffect(() => {
    let cleanupFunctions: (() => void)[] = [];
    let subscriptionTimeout: NodeJS.Timeout | null = null;
    
    const setupRealtimeSubscriptions = async () => {
      // Enhanced null checks to prevent runtime errors
      if (!user?.id || typeof user.id !== 'string' || user.id.trim() === '') {
        console.log('DEBUG: Invalid or missing user ID for real-time subscriptions');
        return;
      }

      console.log('DEBUG: Setting up real-time subscriptions for user:', user.id);

      try {
        // Get current user's gym_id from database with enhanced error handling
        const { data: currentUserData, error: currentUserError } = await supabase
          .from('users')
          .select('gym_id, role')
          .eq('id', user.id)
          .single();

        if (currentUserError) {
          console.error('DEBUG: Error fetching user data for real-time:', currentUserError);
          return;
        }

        if (!currentUserData || !currentUserData.gym_id || typeof currentUserData.gym_id !== 'string') {
          console.error('DEBUG: Cannot setup real-time - invalid gym_id:', currentUserData);
          return;
        }

        const currentUserId = user.id;
        const currentGymId = currentUserData.gym_id;
        
        console.log('DEBUG: Setting up subscriptions for gym:', currentGymId);

        // Create unique channel names to prevent conflicts
        const channelSuffix = `${currentUserId}-${Date.now()}`;

        // Set up message real-time subscription
        const messageChannel = supabase
          .channel(`messages-realtime-${channelSuffix}`)
          .on(
            'postgres_changes',
            { 
              event: 'INSERT', 
              schema: 'public', 
              table: 'messages',
              filter: `gym_id=eq.${currentGymId}`
            },
            async (payload) => {
              try {
                console.log('DEBUG: Received real-time message INSERT:', payload?.new);
                
                // Enhanced null checks for payload
                if (!payload || !payload.new || typeof payload.new !== 'object') {
                  console.log('DEBUG: Invalid payload structure, skipping');
                  return;
                }

                const newMessageData = payload.new;
                
                // Validate all required message fields
                if (!newMessageData.id || 
                    !newMessageData.sender_id || 
                    !newMessageData.gym_id || 
                    typeof newMessageData.content !== 'string') {
                  console.log('DEBUG: Invalid message data, missing required fields:', newMessageData);
                  return;
                }

                if (newMessageData.gym_id !== currentGymId) {
                  console.log('DEBUG: Ignoring message - wrong gym ID');
                  return;
                }

                // Safely fetch sender info for the new message
                let senderData = null;
                try {
                  const senderResponse = await supabase
                    .from('users')
                    .select('first_name, last_name')
                    .eq('id', newMessageData.sender_id)
                    .maybeSingle();
                  
                  if (senderResponse.data && senderResponse.data.first_name && senderResponse.data.last_name) {
                    senderData = senderResponse.data;
                  }
                } catch (senderError) {
                  console.warn('Failed to fetch sender data:', senderError);
                }

                let recipientData = null;
                if (newMessageData.recipient_id && typeof newMessageData.recipient_id === 'string') {
                  try {
                    const recipientResponse = await supabase
                      .from('users')
                      .select('first_name, last_name')
                      .eq('id', newMessageData.recipient_id)
                      .maybeSingle();
                    
                    if (recipientResponse.data && recipientResponse.data.first_name && recipientResponse.data.last_name) {
                      recipientData = recipientResponse.data;
                    }
                  } catch (recipientError) {
                    console.warn('Failed to fetch recipient data:', recipientError);
                  }
                }

                const newMessage: Message = {
                  id: newMessageData.id,
                  sender_id: newMessageData.sender_id,
                  recipient_id: newMessageData.recipient_id || undefined,
                  group_id: newMessageData.group_id || undefined,
                  content: newMessageData.content || '',
                  read: Boolean(newMessageData.read),
                  created_at: newMessageData.created_at || new Date().toISOString(),
                  thread_id: newMessageData.thread_id || '',
                  parent_id: newMessageData.parent_id || null,
                  gym_id: newMessageData.gym_id,
                  sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}`.trim() : 'Unknown User',
                  recipient_name: recipientData ? `${recipientData.first_name} ${recipientData.last_name}`.trim() : undefined,
                  media_type: (newMessageData as any).media_type || null,
                  media_url: (newMessageData as any).media_url || null,
                  media_filename: (newMessageData as any).media_filename || null,
                  media_size: (newMessageData as any).media_size || null,
                  thumbnail_url: (newMessageData as any).thumbnail_url || null,
                };

                console.log('DEBUG: Processed new message:', newMessage);
                console.log('DEBUG: Current user ID:', currentUserId);
                console.log('DEBUG: Message group_id:', newMessage.group_id);
                console.log('DEBUG: Message recipient_id:', newMessage.recipient_id);
                
                // Show messages to current user if they are recipient OR if it's a group message
                // For groups, show ALL messages regardless of sender
                const isForCurrentUser = (newMessage.recipient_id === currentUserId) ||
                                        (newMessage.group_id !== undefined);
                
                console.log('DEBUG: isForCurrentUser result:', isForCurrentUser);
                
                if (!isForCurrentUser) {
                  console.log('DEBUG: Message not for current user, skipping');
                  return;
                }

                // Add new message to state (avoid duplicates)
                setMessages(prev => {
                  if (!prev || !Array.isArray(prev)) {
                    console.warn('DEBUG: Previous messages state is invalid, initializing');
                    return [newMessage];
                  }
                  
                  const exists = prev.some(msg => msg && msg.id === newMessage.id);
                  if (exists) {
                    console.log('DEBUG: Message already exists, skipping');
                    return prev;
                  }
                  return [newMessage, ...prev];
                });
                
                // Update unread count if this message is for current user
                if ((newMessage.recipient_id === currentUserId && newMessage.sender_id !== currentUserId) || 
                    (newMessage.group_id && newMessage.sender_id !== currentUserId)) {
                  console.log('DEBUG: Incrementing unread count for new message');
                  setUnreadCount(prev => (prev || 0) + 1);
                }
              } catch (err) {
                console.error('Error handling real-time message INSERT:', err);
              }
            }
          )
          .on(
            'postgres_changes',
            { 
              event: 'UPDATE', 
              schema: 'public', 
              table: 'messages',
              filter: `gym_id=eq.${currentGymId}`
            },
            (payload) => {
              try {
                console.log('DEBUG: Received real-time message UPDATE:', payload.new);
                if (!payload.new || payload.new.gym_id !== currentGymId) {
                  console.log('DEBUG: Ignoring update - wrong gym or invalid payload');
                  return;
                }

                // Update existing message in state
                setMessages(prev => 
                  prev.map(msg => 
                    msg.id === payload.new.id 
                      ? { ...msg, ...payload.new }
                      : msg
                  )
                );
                
                // Update unread count if message was marked as read
                if (payload.old?.read === false && payload.new?.read === true) {
                  console.log('DEBUG: Decrementing unread count for read message');
                  setUnreadCount(prev => Math.max(0, prev - 1));
                }
              } catch (err) {
                console.error('Error handling real-time message UPDATE:', err);
              }
            }
          )
          .subscribe((status) => {
            console.log('DEBUG: Message channel subscription status:', status);
          });

        // Set up groups real-time subscription
        const groupChannel = supabase
          .channel(`groups-realtime-${channelSuffix}`)
          .on(
            'postgres_changes',
            { 
              event: '*', 
              schema: 'public', 
              table: 'groups',
              filter: `gym_id=eq.${currentGymId}`
            },
            () => {
              console.log('DEBUG: Groups table changed, refetching...');
              fetchGroups().catch(err => console.error('Error refetching groups:', err));
            }
          )
          .subscribe((status) => {
            console.log('DEBUG: Groups channel subscription status:', status);
          });

        // Set up group members real-time subscription  
        const groupMemberChannel = supabase
          .channel(`group-members-realtime-${channelSuffix}`)
          .on(
            'postgres_changes',
            { 
              event: '*', 
              schema: 'public', 
              table: 'group_members'
            },
            () => {
              console.log('DEBUG: Group members changed, refetching groups...');
              fetchGroups().catch(err => console.error('Error refetching groups after member change:', err));
            }
          )
          .subscribe((status) => {
            console.log('DEBUG: Group members channel subscription status:', status);
          });

        // Store cleanup functions
        cleanupFunctions.push(() => {
          console.log('DEBUG: Cleaning up real-time subscriptions');
          supabase.removeChannel(messageChannel);
          supabase.removeChannel(groupChannel); 
          supabase.removeChannel(groupMemberChannel);
        });

      } catch (err) {
        console.error('Error setting up real-time subscriptions:', err);
      }
    };

    // Setup subscriptions
    setupRealtimeSubscriptions();

    // Cleanup function
    return () => {
      cleanupFunctions.forEach(cleanup => {
        try {
          cleanup();
        } catch (err) {
          console.error('Error during cleanup:', err);
        }
      });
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
        .maybeSingle();

      if (error) {
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Error fetching current user:', error);
        }
        return;
      }

      if (!data) {
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.log('User not found in public.users, attempting to create from metadata...');
        }
        return;
      }
      
      // Ensure data has required fields before processing
      if (!data.first_name || !data.last_name) {
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('ERROR: Incomplete user data:', data);
        }
        return;
      }

      const userData = {
        ...data,
        name: `${data.first_name} ${data.last_name}`
      };
      
      // Process current user data with proper avatar URL
      let currentUserData = userData;
      if (userData?.avatar_url && !userData.avatar_url.startsWith('http')) {
        const { data: avatarData } = supabase.storage
          .from('avatars')
          .getPublicUrl(userData.avatar_url);
        currentUserData = {
          ...userData,
          avatar_url: avatarData.publicUrl
        };
      }
      
      setCurrentUser(currentUserData);
      setIsAdmin(data.role === 'admin');
    } catch (err) {
      const isWithinGracePeriod = userCreationTimeRef.current && 
        (Date.now() - userCreationTimeRef.current) < 10000;
      
      if (!isWithinGracePeriod) {
        console.error('Error fetching current user:', err);
      }
    }
  };

  const fetchUsers = async () => {
    try {
      // First get current user's gym_id from the users table
      if (!user?.id) {
        console.log('DEBUG: No user.id found');
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers('No user session found');
        return;
      }

      console.log('DEBUG: Current user.id:', user.id);
      console.log('DEBUG: User metadata gym_id:', user?.user_metadata?.gym_id);

      // Get current user's gym_id with enhanced error handling
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id, role, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();

      // If user doesn't exist in public.users, try to create from auth metadata
      if (currentUserError?.code === 'PGRST116' || !currentUserData) {
        console.log('User not found in public.users, attempting to create from metadata...');
        if (user.user_metadata?.gym_id) {
          try {
            const { error: createError } = await supabase
              .from('users')
              .insert({
                id: user.id,
                email: user.email,
                first_name: user.user_metadata.first_name || '',
                last_name: user.user_metadata.last_name || '',
                role: user.user_metadata.role || 'parent',
                gym_id: user.user_metadata.gym_id,
              });
            
            if (!createError) {
              console.log('User record created successfully from metadata');
              // Retry fetching user data
              const { data: retryUserData } = await supabase
                .from('users')
                .select('gym_id, role, first_name, last_name')
                .eq('id', user.id)
                .maybeSingle();
              
              if (retryUserData) {
                // Refetch users with the retrieved gym_id
                const { data: gymUsers, error: gymUsersError } = await supabase
                  .from('users')
                  .select('id, first_name, last_name, role, email, avatar_url')
                  .eq('gym_id', retryUserData.gym_id);

                if (!gymUsersError && gymUsers) {
                  const categorizedUsers = gymUsers.reduce(
                    (acc, user) => {
                      const fullUser = {
                        ...user,
                        name: `${user.first_name} ${user.last_name}`,
                        avatar_url: user.avatar_url && !user.avatar_url.startsWith('http')
                          ? supabase.storage.from('avatars').getPublicUrl(user.avatar_url).data.publicUrl
                          : user.avatar_url
                      };

                      if (user.role === 'staff') acc.Staff.push(fullUser);
                      else if (user.role === 'parent') acc.Parent.push(fullUser);
                      else if (user.role === 'admin') acc.Admin.push(fullUser);

                      return acc;
                    },
                    { Staff: [] as User[], Parent: [] as User[], Admin: [] as User[] }
                  );

                  setAvailableUsers(categorizedUsers);
                }
                return;
              }
            }
          } catch (createUserError) {
            console.error('Failed to create user from metadata:', createUserError);
          }
        }
        
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('ERROR: No gym_id found in user data:', currentUserData);
        }
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers('User account setup incomplete. Please contact support.');
        return;
      }

      console.log('DEBUG: Current user query result:', { currentUserData, currentUserError });
      console.log('DEBUG: Current user gym_id type and value:', typeof currentUserData?.gym_id, currentUserData?.gym_id);

      if (currentUserError) {
        console.error('ERROR: Failed to get current user data:', currentUserError);
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers(`Failed to get user data: ${currentUserError.message}`);
        return;
      }

      if (!currentUserData?.gym_id) {
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('ERROR: No gym_id found in user data:', currentUserData);
        }
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers('No gym ID found for current user');
        return;
      }

      console.log('DEBUG: Fetching users for gym_id:', currentUserData.gym_id);
      console.log('DEBUG: Specifically looking for staff with role=staff and gym_id=', currentUserData.gym_id);

      // Fetch all users in the gym
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id, email, avatar_url')
        .eq('gym_id', currentUserData.gym_id)
        .neq('id', user.id);

      console.log('DEBUG: Users query result:', { 
        usersData, 
        usersError, 
        totalCount: usersData?.length || 0,
        staffCount: usersData?.filter(u => u.role === 'staff')?.length || 0,
        parentCount: usersData?.filter(u => u.role === 'parent')?.length || 0
      });

      // Also specifically test for staff members
      const { data: staffData, error: staffError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id, email, avatar_url')
        .eq('gym_id', currentUserData.gym_id)
        .eq('role', 'staff');

      console.log('DEBUG: Staff-specific query result:', { 
        staffData, 
        staffError, 
        staffCount: staffData?.length || 0 
      });
        
      if (usersError) {
        console.error('Users fetch error:', usersError);
        setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
        setErrorUsers(`Failed to load users: ${usersError.message}`);
      } else {
        console.log('DEBUG: Total users loaded:', usersData?.length || 0);
        const categorizedUsers = (usersData || []).reduce((acc, u) => {
          if (!u || !u.id || !u.role || !u.first_name || !u.last_name) {
            console.warn('Invalid user data:', u);
            return acc;
          }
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for messages:', currentUserError);
        }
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
          gym_id,
          media_type,
          media_url,
          media_filename,
          media_size,
          thumbnail_url
        `)
        .eq('gym_id', currentUserData.gym_id)
        .order('created_at', { ascending: false });

      if (messagesError) {
        console.error('Messages fetch error:', messagesError);
        throw messagesError;
      }

      // Fetch sender information for all messages with null safety
      const formattedMessages = [];
      if (messagesData && Array.isArray(messagesData)) {
        for (const msg of messagesData) {
          if (!msg || !msg.id || !msg.sender_id) {
            console.warn('Invalid message data:', msg);
            continue;
          }

          const { data: senderData } = await supabase
            .from('users')
            .select('first_name, last_name')
            .eq('id', msg.sender_id)
            .single();

          let recipientData = null;
          if (msg.recipient_id) {
            const { data } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', msg.recipient_id)
              .single();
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
      
      // Calculate unread count for individual and group messages with null safety
      const unread = formattedMessages.filter(msg => 
        msg && !msg.read && (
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for groups:', currentUserError);
        }
        return;
      }

      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select(`
          *,
          group_members (
            user_id,
            users (id, first_name, last_name, role, email, avatar_url)
          )
        `)
        .eq('gym_id', currentUserData.gym_id);

      if (groupsError) {
        console.error('Groups fetch error:', groupsError);
        throw groupsError;
      }

      console.log('Groups fetched:', groupsData);

      const groupsWithMembers = groupsData?.map(group => {
        if (!group || !group.id) {
          console.warn('Invalid group data:', group);
          return null;
        }
        return {
          ...group,
          members: group.group_members?.map((gm: any) => {
            if (!gm?.users || !gm.users.id) {
              console.warn('Invalid group member data:', gm);
              return null;
            }
            return {
              ...gm.users,
              name: `${gm.users.first_name || ''} ${gm.users.last_name || ''}`.trim() || 'Unknown User'
            };
          }).filter(Boolean) || []
        };
      }).filter(Boolean) || [];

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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for markAllAsRead:', currentUserError);
        }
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for sendMessage:', currentUserError);
        }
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
      const newMessage: Message = {
        ...data,
        sender_name: currentUser?.name || 'You',
        recipient_name: allUsers.find(u => u.id === recipientId)?.name || 'Unknown User',
        media_type: data.media_type as ('image' | 'video') | undefined,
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for sendGroupMessage:', currentUserError);
        }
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

      const newMessage: Message = {
        ...data,
        sender_name: currentUser?.name || 'You',
        media_type: data.media_type as ('image' | 'video') | undefined,
      };

      setMessages(prev => [newMessage, ...prev]);
    } catch (err) {
      console.error('Error sending group message:', err);
      setError('Failed to send group message');
      throw err;
    }
  };

  const sendMediaMessage = async (data: MediaMessageData): Promise<void> => {
    if (!user?.id) throw new Error('User not authenticated');

    try {
      // Get current user's gym_id
      const { data: currentUserData, error: currentUserError } = await supabase
        .from('users')
        .select('gym_id')
        .eq('id', user.id)
        .single();

      if (currentUserError || !currentUserData?.gym_id) {
        throw new Error('Failed to get gym information');
      }

      const messageData = {
        sender_id: user.id,
        recipient_id: data.recipientId,
        group_id: data.groupId,
        content: '', // Empty content for media messages
        gym_id: currentUserData.gym_id,
        thread_id: data.threadId,
        media_type: data.mediaType,
        media_url: data.mediaUrl,
        media_filename: data.mediaFilename,
        media_size: data.mediaSize,
        thumbnail_url: data.thumbnailUrl
      };

      const { data: insertedMessage, error } = await supabase
        .from('messages')
        .insert([messageData])
        .select()
        .single();

      if (error) throw error;

      // Get recipient name if it's a direct message
      let recipientName: string | undefined;
      if (data.recipientId) {
        const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
        recipientName = allUsers.find(u => u.id === data.recipientId)?.name;
      }

      const newMessage: Message = {
        ...insertedMessage,
        sender_name: currentUser?.name || 'You',
        recipient_name: recipientName,
        media_type: insertedMessage.media_type as ('image' | 'video') | undefined,
      };

      // Add to local state immediately so sender sees their own message
      setMessages(prev => [newMessage, ...prev]);
    } catch (err) {
      console.error('Error sending media message:', err);
      setError('Failed to send media message');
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
        const isWithinGracePeriod = userCreationTimeRef.current && 
          (Date.now() - userCreationTimeRef.current) < 10000;
        
        if (!isWithinGracePeriod) {
          console.error('Failed to get user gym_id for createGroup:', currentUserError);
        }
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

      if (groupError) {
        // Check for specific RLS recursion or permission errors
        if (groupError.message?.includes('infinite recursion') || 
            groupError.message?.includes('permission denied') ||
            groupError.code === 'PGRST116' ||
            groupError.code === '42501') {
          console.error('Group creation failed due to RLS recursion or permission issue:', groupError);
          throw new Error('Group creation failed due to permission issue. Please contact support.');
        }
        throw groupError;
      }

      // Add members to the group (including creator)
      const memberInserts = [...memberIds, user?.id].map(userId => ({
        group_id: groupData.id,
        user_id: userId
      }));

      const { error: membersError } = await supabase
        .from('group_members')
        .insert(memberInserts);

      if (membersError) {
        // Check for specific RLS recursion or permission errors in group members
        if (membersError.message?.includes('infinite recursion') || 
            membersError.message?.includes('permission denied') ||
            membersError.code === 'PGRST116' ||
            membersError.code === '42501') {
          console.error('Group member addition failed due to RLS recursion or permission issue:', membersError);
          throw new Error('Failed to add group members due to permission issue. Please contact support.');
        }
        throw membersError;
      }

      await fetchGroups();
    } catch (err: any) {
      console.error('Error creating group:', err);
      
      // Enhanced error handling for different error types
      if (err?.message?.includes('infinite recursion') || 
          err?.message?.includes('permission denied') ||
          err?.code === 'PGRST116' ||
          err?.code === '42501') {
        throw new Error('Group creation failed due to permission issue. Please contact support.');
      }
      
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

  const updateGroup = async (groupId: string, name: string) => {
    try {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('groups')
        .update({ name })
        .eq('id', groupId)
        .eq('creator_id', user.id); // Only allow creator to update

      if (error) throw error;

      // Update local state
      setGroups(prev => prev.map(g => 
        g.id === groupId ? { ...g, name } : g
      ));
      
      await fetchGroups();
    } catch (err) {
      console.error('Error updating group:', err);
      throw err;
    }
  };

  const deleteGroup = async (groupId: string) => {
    try {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      // First delete all group members
      const { error: membersError } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId);

      if (membersError) throw membersError;

      // Then delete all messages in the group
      const { error: messagesError } = await supabase
        .from('messages')
        .delete()
        .eq('group_id', groupId);

      if (messagesError) throw messagesError;

      // Finally delete the group
      const { error: groupError } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId)
        .eq('creator_id', user.id); // Only allow creator to delete

      if (groupError) throw groupError;

      // Remove from local state
      setGroups(prev => prev.filter(g => g.id !== groupId));
      setMessages(prev => prev.filter(msg => msg.group_id !== groupId));
      
      // Clear selection if this group was selected
      if (selectedGroupId === groupId) {
        setSelectedGroupId(null);
      }
      
      await fetchGroups();
    } catch (err) {
      console.error('Error deleting group:', err);
      throw err;
    }
  };

  const refreshGroups = async () => {
    await fetchGroups();
  };

  const getThreadMessages = (threadId: string): Message[] => {
    return messages
      .filter(msg => msg.thread_id === threadId && !msg.group_id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  };

  const getGroupMessages = (groupId: string): Message[] => {
    return messages
      .filter(msg => msg.group_id === groupId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  };

  const findExistingThread = (userId1: string, userId2: string): string | null => {
    const existingMessage = messages.find(msg => 
      !msg.group_id && (
        (msg.sender_id === userId1 && msg.recipient_id === userId2) ||
        (msg.sender_id === userId2 && msg.recipient_id === userId1)
      )
    );
    return existingMessage ? existingMessage.thread_id : null;
  };

  const getUserThreads = (): { [threadId: string]: Message[] } => {
    const threads: { [threadId: string]: Message[] } = {};
    
    messages
      .filter(msg => !msg.group_id && (msg.sender_id === user?.id || msg.recipient_id === user?.id))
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
    
    messages
      .filter(msg => msg.group_id)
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

  // Filter users based on search term
  const filteredUsers: CategorizedUsers = {
    Staff: availableUsers.Staff.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase())),
    Parent: availableUsers.Parent.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase())),
    Admin: availableUsers.Admin.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase())),
  };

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
      sendMediaMessage,
      getThreadMessages,
      getGroupMessages,
      getUserThreads,
      getGroupThreads,
      findExistingThread,
      createGroup,
      updateGroup,
      addGroupMember,
      removeGroupMember,
      deleteGroup,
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