
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  read: boolean;
  created_at: string;
  sender_name?: string;
}

interface MessageContextType {
  messages: Message[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  sendMessage: (recipientId: string, content: string) => Promise<void>;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      if (!user?.id) return;

      setLoading(true);
      setError(null);

      try {
        // Fetch messages where user is recipient
        const { data: messagesData, error: fetchError } = await supabase
          .from('messages')
          .select(`
            id,
            sender_id,
            recipient_id,
            content,
            read,
            created_at
          `)
          .eq('recipient_id', user.id)
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;

        // Fetch sender information separately to avoid join issues
        const formattedMessages = [];
        if (messagesData) {
          for (const msg of messagesData) {
            const { data: senderData } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', msg.sender_id)
              .single();

            formattedMessages.push({
              ...msg,
              sender_name: senderData ? `${senderData.first_name} ${senderData.last_name}` : 'Unknown User',
            });
          }
        }

        setMessages(formattedMessages);
        setUnreadCount(formattedMessages.filter(m => !m.read).length);
      } catch (err) {
        console.error('Error fetching messages:', err);
        setError('Failed to load messages');
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();

    // Set up real-time subscription for new messages
    const subscription = supabase
      .channel('message_changes')
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'messages',
          filter: `recipient_id=eq.${user?.id}`
        },
        () => {
          fetchMessages();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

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

    const unreadMessages = messages.filter(m => !m.read);
    if (unreadMessages.length === 0) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .in('id', unreadMessages.map(m => m.id))
        .eq('recipient_id', user.id);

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

  const sendMessage = async (recipientId: string, content: string) => {
    if (!user?.id || !content.trim()) return;

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          recipient_id: recipientId,
          content: content.trim(),
          gym_id: user.user_metadata?.gym_id,
        });

      if (error) throw error;
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
      throw err;
    }
  };

  return (
    <MessageContext.Provider value={{ 
      messages, 
      unreadCount, 
      loading,
      error,
      markAsRead, 
      markAllAsRead, 
      sendMessage 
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
