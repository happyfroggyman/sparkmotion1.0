
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { v4 as uuidv4 } from 'uuid';

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  read: boolean;
  created_at: string;
  thread_id: string;
  parent_id: string | null;
  sender_name?: string;
  recipient_name?: string;
}

export interface User {
  id: string;
  name: string;
  role: string;
}

interface CategorizedUsers {
  Staff: User[];
  Parent: User[];
  Admin: User[];
}

interface MessageContextType {
  messages: Message[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  selectedThreadId: string | null;
  setSelectedThreadId: (threadId: string | null) => void;
  availableUsers: CategorizedUsers;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  loadingUsers: boolean;
  errorUsers: string | null;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  sendMessage: (recipientId: string, content: string, threadId?: string) => Promise<void>;
  getThreadMessages: (threadId: string) => Message[];
  getUserThreads: () => { [threadId: string]: Message[] };
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [availableUsers, setAvailableUsers] = useState<CategorizedUsers>({ Staff: [], Parent: [], Admin: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [errorUsers, setErrorUsers] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      console.log('fetchData called with user:', { 
        id: user?.id, 
        gymId: user?.user_metadata?.gym_id,
        userExists: !!user 
      });

      if (!user?.id || !user.user_metadata?.gym_id) {
        console.log('User or gym_id not available, stopping fetch');
        setLoadingUsers(false);
        return;
      }

      console.log('Starting user fetch process...');
      setLoadingUsers(true);
      setErrorUsers(null);
      setLoading(true);
      setError(null);

      try {
        // Fetch available users from the public users table
        console.log('Querying users table for gym_id:', user.user_metadata.gym_id);
        console.log('Excluding current user_id:', user.id);
        
        const { data: usersData, error: usersError } = await supabase
          .from('users')
          .select('id, first_name, last_name, role, gym_id')
          .eq('gym_id', user.user_metadata.gym_id)
          .neq('id', user.id);

        console.log('Query response - data:', usersData, 'error:', usersError);
        
        if (usersError) {
          console.error('Error fetching users:', usersError);
          console.error('Error details:', usersError.message, usersError.code, usersError.details);
          setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
          setErrorUsers(`Failed to load users: ${usersError.message}`);
        } else {
          console.log('Success! Fetched users data:', usersData);
          console.log('Number of users found:', usersData?.length || 0);
          console.log('Current user gym_id:', user.user_metadata.gym_id);
          console.log('Current user id:', user.id);
          
          if (!usersData || usersData.length === 0) {
            console.log('No users found for this gym - setting empty arrays');
            setAvailableUsers({ Staff: [], Parent: [], Admin: [] });
          } else {
            const categorizedUsers = (usersData || []).reduce((acc, u) => {
              const category = u.role.charAt(0).toUpperCase() + u.role.slice(1) as keyof CategorizedUsers;
              console.log(`Processing user: ${u.first_name} ${u.last_name} (${u.role}) -> ${category}, gym_id: ${u.gym_id}`);
              
              // Double check gym_id matches
              if (u.gym_id === user.user_metadata.gym_id) {
                if (!acc[category]) acc[category] = [];
                acc[category].push({
                  id: u.id,
                  name: `${u.first_name} ${u.last_name}`,
                  role: u.role,
                });
                console.log(`Added ${u.first_name} ${u.last_name} to ${category} category`);
              } else {
                console.log(`Skipping user ${u.first_name} ${u.last_name} - gym_id mismatch: ${u.gym_id} vs ${user.user_metadata.gym_id}`);
              }
              
              return acc;
            }, { Staff: [], Parent: [], Admin: [] } as CategorizedUsers);
            
            console.log('Final categorized users:', categorizedUsers);
            console.log('Staff count:', categorizedUsers.Staff.length);
            console.log('Parent count:', categorizedUsers.Parent.length);
            console.log('Admin count:', categorizedUsers.Admin.length);
            setAvailableUsers(categorizedUsers);
          }
        }
        setLoadingUsers(false);

        // Fetch messages where user is either sender or recipient
        const { data: messagesData, error: messagesError } = await supabase
          .from('messages')
          .select(`
            id,
            sender_id,
            recipient_id,
            content,
            read,
            created_at,
            thread_id,
            parent_id
          `)
          .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
          .order('created_at', { ascending: false });

        if (messagesError) throw messagesError;

        // Fetch sender and recipient information separately
        const formattedMessages = [];
        if (messagesData) {
          for (const msg of messagesData) {
            // Get sender info
            const { data: senderData } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', msg.sender_id)
              .single();

            // Get recipient info
            const { data: recipientData } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', msg.recipient_id)
              .single();

            formattedMessages.push({
              ...msg,
              sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}` : 'Unknown User',
              recipient_name: recipientData ? `${recipientData.first_name} ${recipientData.last_name}` : 'Unknown User',
            });
          }
        }

        setMessages(formattedMessages);
        setUnreadCount(formattedMessages.filter(m => !m.read && m.recipient_id === user.id).length);
      } catch (err) {
        console.error('Error fetching messages:', err);
        setError('Failed to load messages');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Set up real-time subscription
    const subscription = supabase
      .channel('message_changes')
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'messages',
          filter: `or(sender_id.eq.${user?.id},recipient_id.eq.${user?.id})`
        },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id, user?.user_metadata?.gym_id]);

  const markAsRead = async (id: string) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .eq('id', id)
        .eq('recipient_id', user.id);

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

    const unreadMessages = messages.filter(m => !m.read && m.recipient_id === user.id);
    if (unreadMessages.length === 0) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .in('id', unreadMessages.map(m => m.id))
        .eq('recipient_id', user.id);

      if (error) throw error;

      setMessages(prev => 
        prev.map(msg => 
          msg.recipient_id === user.id ? { ...msg, read: true } : msg
        )
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all messages as read:', err);
      setError('Failed to mark all messages as read');
    }
  };

  const sendMessage = async (recipientId: string, content: string, threadId?: string) => {
    if (!user?.id || !content.trim()) return;

    try {
      const messageData = {
        sender_id: user.id,
        recipient_id: recipientId,
        content: content.trim(),
        gym_id: user.user_metadata?.gym_id,
        thread_id: threadId || uuidv4(),
      };

      const { data, error } = await supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;

      // Add sender info to the new message
      const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
      const newMessage = {
        ...data,
        sender_name: `${user.user_metadata?.first_name || ''} ${user.user_metadata?.last_name || ''}`.trim(),
        recipient_name: allUsers.find(u => u.id === recipientId)?.name || 'Unknown User',
      };

      setMessages(prev => [newMessage, ...prev]);
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
      throw err;
    }
  };

  const getThreadMessages = (threadId: string): Message[] => {
    return messages
      .filter(msg => msg.thread_id === threadId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  };

  const getUserThreads = (): { [threadId: string]: Message[] } => {
    const threads: { [threadId: string]: Message[] } = {};
    
    messages.forEach(msg => {
      if (!threads[msg.thread_id]) {
        threads[msg.thread_id] = [];
      }
      threads[msg.thread_id].push(msg);
    });

    // Sort messages within each thread by timestamp
    Object.keys(threads).forEach(threadId => {
      threads[threadId].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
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
      unreadCount, 
      loading,
      error,
      selectedThreadId,
      setSelectedThreadId,
      availableUsers: filteredUsers,
      searchTerm,
      setSearchTerm,
      loadingUsers,
      errorUsers,
      markAsRead, 
      markAllAsRead, 
      sendMessage,
      getThreadMessages,
      getUserThreads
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
