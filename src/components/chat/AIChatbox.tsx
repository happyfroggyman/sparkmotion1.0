
import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, X } from "lucide-react";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  Dialog, 
  DialogContent, 
  DialogTitle,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import { 
  Drawer, 
  DrawerContent 
} from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from "@/hooks/use-toast";

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIChatboxProps {
  onClose?: () => void;
}

export function AIChatbox({ onClose }: AIChatboxProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-message",
      role: "assistant",
      content: "Hi! I'm Sparky, your SparkMotion assistant. How can I help you today?",
      timestamp: new Date(),
    }
  ]);
  const [userInput, setUserInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { profile } = useAuth();
  const isMobile = useIsMobile();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    const userMessage = userInput.trim();
    setUserInput("");

    // Create user message
    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };

    setMessages(prevMessages => [...prevMessages, newUserMessage]);
    setIsLoading(true);

    try {
      // Determine user role and gym ID
      const userRole = profile?.role || 'staff';
      const gymId = profile?.gym_id || '';

      if (!gymId) {
        console.warn("No gym_id found for user, using default value");
      }

      // Call our Supabase edge function
      const { data, error } = await supabase.functions.invoke('deepseek-assistant', {
        body: {
          userInput: userMessage,
          userRole,
          gymId
        }
      });

      if (error) {
        console.error("Error from deepseek-assistant function:", error);
        throw new Error(error.message || 'Failed to get response from assistant');
      }

      if (!data) {
        throw new Error("No data received from assistant");
      }

      if (data.error) {
        console.error("DeepSeek API error:", data.error);
        throw new Error(data.error);
      }

      // Create assistant message
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data?.response || "Sorry, I couldn't process your request at the moment.",
        timestamp: new Date(),
      };

      setMessages(prevMessages => [...prevMessages, assistantMessage]);
    } catch (error: any) {
      console.error('Error calling assistant API:', error);
      
      // Create error message
      const errorMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "I'm having trouble connecting to my systems. Please try again later.",
        timestamp: new Date(),
      };
      
      setMessages(prevMessages => [...prevMessages, errorMessage]);
      
      // Show toast with technical error for debugging
      toast({
        title: "Assistant Error",
        description: `${error.message || "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const chatContent = (
    <>
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-xl font-semibold">Sparky Assistant</h2>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-card">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              <div className="whitespace-pre-wrap">{message.content}</div>
              <div
                className={`text-xs mt-1 ${
                  message.role === "user"
                    ? "text-primary-foreground/70"
                    : "text-muted-foreground"
                }`}
              >
                {message.timestamp.toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t p-4 bg-background">
        <div className="flex space-x-2">
          <Textarea
            placeholder="Ask Sparky anything..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            className="flex-1 resize-none"
            rows={2}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            disabled={isLoading}
          />
          <Button type="submit" disabled={isLoading || !userInput.trim()}>
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
        {isLoading && (
          <div className="text-sm text-muted-foreground mt-2">
            Sparky is thinking...
          </div>
        )}
      </form>
    </>
  );

  // Render differently based on device type
  if (isMobile) {
    return (
      <Drawer open={true} onOpenChange={(open) => !open && onClose && onClose()}>
        <DrawerContent className="h-[80vh] max-h-[80vh] flex flex-col">
          <DialogTitle className="sr-only">Chat with Sparky Assistant</DialogTitle>
          <DialogDescription className="sr-only">
            Ask questions and get assistance from Sparky, your SparkMotion virtual assistant.
          </DialogDescription>
          {chatContent}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose && onClose()}>
      <DialogContent className="max-w-md h-[600px] flex flex-col p-0" hideCloseButton>
        <DialogTitle className="sr-only">Chat with Sparky Assistant</DialogTitle>
        <DialogDescription className="sr-only">
          Ask questions and get assistance from Sparky, your SparkMotion virtual assistant.
        </DialogDescription>
        {chatContent}
      </DialogContent>
    </Dialog>
  );
}
