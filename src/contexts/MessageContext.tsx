
import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Message {
  id: string;
  sender: string;
  recipient: string;
  content: string;
  read: boolean;
  timestamp: string;
}

interface MessageContextType {
  messages: Message[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  sendMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load messages from localStorage on initial load
  useEffect(() => {
    const storedMessages = localStorage.getItem('messages');
    if (storedMessages) {
      const parsedMessages = JSON.parse(storedMessages);
      setMessages(parsedMessages);
      setUnreadCount(parsedMessages.filter((msg: Message) => !msg.read).length);
    } else {
      // Add some sample messages for demonstration
      const initialMessages: Message[] = [
        {
          id: '1',
          sender: 'System',
          recipient: 'user',
          content: 'Welcome to SparkMotion! We\'re excited to have you on board.',
          read: false,
          timestamp: new Date().toISOString(),
        },
        {
          id: '2',
          sender: 'Coach Sarah',
          recipient: 'user',
          content: 'Please update the student list for the upcoming tournament.',
          read: false,
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
      ];
      setMessages(initialMessages);
      setUnreadCount(initialMessages.length);
      localStorage.setItem('messages', JSON.stringify(initialMessages));
    }
  }, []);

  // Save messages to localStorage when updated
  useEffect(() => {
    localStorage.setItem('messages', JSON.stringify(messages));
  }, [messages]);

  const markAsRead = (id: string) => {
    setMessages(prev => 
      prev.map(msg => 
        msg.id === id ? { ...msg, read: true } : msg
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setMessages(prev => 
      prev.map(msg => ({ ...msg, read: true }))
    );
    setUnreadCount(0);
  };

  const sendMessage = (messageData: Omit<Message, 'id' | 'timestamp'>) => {
    const newMessage: Message = {
      ...messageData,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, newMessage]);
    if (!newMessage.read) {
      setUnreadCount(prev => prev + 1);
    }
  };

  return (
    <MessageContext.Provider value={{ 
      messages, 
      unreadCount, 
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
