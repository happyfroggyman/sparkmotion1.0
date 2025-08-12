
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Send, Flame, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { virtualAssistantService } from '@/services/VirtualAssistantService';
import { toast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function AIChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { profile, user } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load previous chat messages from Supabase
  useEffect(() => {
    const loadChatHistory = async () => {
      if (!user) return;

      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('chat_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (error) {
          console.error('Error loading chat history:', error);
          toast({
            title: "Error Loading Chat History",
            description: "Could not load your previous messages. Starting a new conversation.",
            variant: "destructive",
          });
        }

        if (data && data.length > 0) {
          // Transform the data to match our ChatMessage interface
          const chatHistory = data.map(log => ({
            id: log.id,
            role: log.sender as 'user' | 'assistant',
            content: log.message,
            timestamp: new Date(log.created_at),
          }));
          setMessages(chatHistory);
        } else {
          // Add welcome message if no history exists (only once)
          const welcomeMessage = {
            id: 'welcome-1',
            role: 'assistant' as const,
            content: 'Hello! I\'m Sparky, your friendly SparkMotion AI assistant! 🔥 I\'m here to help you navigate and master all your gym management features.\n\nFeel free to chat with me casually or ask about specific features:\n\n💬 Try casual greetings like "How are you?" or "What\'s up?"\n📋 Ask feature questions like:\n• "How do I schedule a class?"\n• "Where do I find the Retention Rate widget?"\n• "Help me with payroll management"\n• "How do I set up the POS system?"\n\nWhat would you like to chat about today?',
            timestamp: new Date(),
          };
          
          setMessages([welcomeMessage]);
          
          // Save welcome message to chat logs only if user exists and no error occurred
          if (user && !error) {
            await saveChatMessage(welcomeMessage);
          }
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      } finally {
        setIsLoading(false);
        setIsInitialLoad(false);
      }
    };

    loadChatHistory();
  }, [user]);

  useEffect(() => {
    if (!isInitialLoad) {
      scrollToBottom();
    }
  }, [messages, isInitialLoad]);

  // Save message to Supabase
  const saveChatMessage = async (message: ChatMessage) => {
    if (!user) return;
    
    try {
      await supabase.from('chat_logs').insert({
        user_id: user.id,
        sender: message.role, 
        message: message.content,
        created_at: message.timestamp.toISOString()
      });
    } catch (error) {
      console.error('Error saving chat message:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    
    // Save user message to database
    await saveChatMessage(userMessage);
    
    try {
      // Determine user role and gym ID
      const userRole = profile?.role || 'staff';
      const gymId = profile?.gym_id || '';

      if (!gymId) {
        console.warn("No gym_id found for user, using default value");
      }

      // Process the message with our enhanced virtual assistant service
      const response = await virtualAssistantService.processInput(
        userMessage.content,
        userRole,
        gymId
      );

      // Create assistant message
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response || "I'm sorry, I couldn't process your request at the moment.",
        timestamp: new Date(),
      };

      setMessages(prevMessages => [...prevMessages, assistantMessage]);
      
      // Save assistant message to database
      await saveChatMessage(assistantMessage);
    } catch (error: any) {
      console.error('Error processing message:', error);
      
      // Create error message
      const errorMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "I'm having trouble connecting to my systems right now. This might be due to high demand or a temporary service issue. Please try asking your question again, or try rephrasing it for better results.",
        timestamp: new Date(),
      };
      
      setMessages(prevMessages => [...prevMessages, errorMessage]);
      
      // Save error message to database
      await saveChatMessage(errorMessage);
      
      // Show toast with more helpful error information
      toast({
        title: "Connection Issue",
        description: "Please try your question again. If the problem persists, try rephrasing your request.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Card className="flex flex-col h-[600px] max-h-[80vh]">
      <CardHeader className="flex-none">
        <CardTitle className="text-xl flex items-center">
          <Flame className="h-5 w-5 mr-2 text-red-500" />
          Sparky
        </CardTitle>
        <CardDescription>
          Your friendly SparkMotion assistant! Chat casually or get detailed, step-by-step guidance for all features. I provide complete instructions with specific navigation paths and security warnings for sensitive actions.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm",
                message.role === 'user'
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              <div className="flex items-center gap-2">
                {message.role === 'assistant' ? (
                  <Flame className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
                <span className="font-semibold">
                  {message.role === 'user' ? 'You' : 'Sparky'}
                </span>
              </div>
              <div className="whitespace-pre-wrap">{message.content}</div>
              <div className="text-xs opacity-70">
                {message.timestamp.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm bg-muted">
              <div className="flex gap-1 items-center">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse"></div>
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '300ms' }}></div>
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '600ms' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </CardContent>
      <CardFooter className="flex-none p-4 border-t">
        <div className="flex w-full items-center gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Say hi or ask: 'How do I schedule a class?' or 'Where is the Retention Rate widget?' or 'Help me with payroll management'"
            className="min-h-10 flex-1 resize-none"
            disabled={isLoading}
            rows={2}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={isLoading || !input.trim()}
            onClick={handleSendMessage}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
        {isLoading && (
          <div className="text-sm text-muted-foreground mt-2">
            Sparky is analyzing your question and preparing detailed guidance...
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
