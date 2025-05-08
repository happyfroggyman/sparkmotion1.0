
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Flame } from 'lucide-react';
import { AIChatbox } from './AIChatbox';
import { cn } from '@/lib/utils';

export function FloatingChatButton() {
  const [showChatbox, setShowChatbox] = useState(false);
  
  const toggleChatbox = () => setShowChatbox(!showChatbox);
  
  return (
    <>
      <Button
        onClick={toggleChatbox}
        className={cn(
          "fixed bottom-6 right-6 z-50 rounded-full shadow-lg size-12", 
          "bg-primary hover:bg-primary/90 transition-transform hover:scale-110",
          "flex items-center justify-center"
        )}
      >
        <Flame className="h-5 w-5 text-white" /> 
      </Button>
      
      {showChatbox && <AIChatbox onClose={toggleChatbox} />}
    </>
  );
}
