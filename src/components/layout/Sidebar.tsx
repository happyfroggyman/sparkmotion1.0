
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  Calendar, 
  Users, 
  BarChart3, 
  Settings, 
  Star, 
  ShoppingCart, 
  MessageSquare,
  Menu,
  X,
  Home,
  DollarSign,
  ClipboardList,
  Flame
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AIChatbox } from '@/components/chat/AIChatbox';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Classes', href: '/classes', icon: ClipboardList }, // Changed from 'Class Scheduling'
  { name: 'Students', href: '/students', icon: Users },
  { name: 'Staff', href: '/staff', icon: DollarSign },
  { name: 'Progress', href: '/progress', icon: Star },
  { name: 'Inventory', href: '/inventory', icon: ShoppingCart },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Support', href: '/support', icon: MessageSquare },
  { name: 'Settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  isMobile: boolean;
}

export function Sidebar({ expanded, setExpanded, isMobile }: SidebarProps) {
  const [showChatbox, setShowChatbox] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const location = useLocation();
  
  // Update zoom level on component mount and window resize
  useEffect(() => {
    const updateZoomLevel = () => {
      // devicePixelRatio is a good approximation of browser zoom
      const zoom = window.devicePixelRatio || 1;
      setZoomLevel(zoom);
    };

    updateZoomLevel();
    window.addEventListener('resize', updateZoomLevel);
    return () => window.removeEventListener('resize', updateZoomLevel);
  }, []);
  
  const toggleSidebar = () => setExpanded(!expanded);
  const toggleChatbox = () => setShowChatbox(!showChatbox);
  
  // Use custom width values instead of Tailwind classes
  const expandedWidth = 230;
  const collapsedWidth = 72;
  
  return (
    <>
      {isMobile && expanded && (
        <div 
          className="fixed inset-0 bg-black/50 z-20" 
          onClick={toggleSidebar}
        />
      )}
    
      {/* Mobile toggle button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleSidebar}
        className={cn(
          "fixed top-4 left-4 z-30 lg:hidden",
          expanded && "left-64"
        )}
      >
        {expanded ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>
      
      <aside 
        className="gym-gradient-bg fixed inset-y-0 left-0 z-20 flex flex-col transition-all duration-300 rounded-b-md"
        style={{
          width: isMobile ? `${expandedWidth}px` : (expanded ? `${expandedWidth}px` : `${collapsedWidth}px`),
          transform: isMobile && !expanded ? 'translateX(-100%)' : 'none',
          // Use CSS transform scale to counteract browser zoom while maintaining layout position
          // This ensures the sidebar maintains its visual size regardless of zoom level
          transformOrigin: 'top left'
        }}
      >
        <div className={cn(
          "flex items-center h-16 px-4 text-white",
          expanded || isMobile ? "justify-between" : "justify-center"
        )}>
          {(expanded || isMobile) && (
            <h1 className="text-xl font-bold">SparkMotion</h1>
          )}
          
          {/* Desktop toggle button - inside sidebar header */}
          {!isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="text-white hover:bg-white/10 transition-colors"
            >
              {expanded ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          )}
        </div>
        
        <nav className="flex-1 px-3 py-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              
              return (
                <li key={item.name} className="py-1"> {/* Added py-1 padding to each list item */}
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => cn(
                      "flex items-center py-3 px-3 rounded-lg transition-all duration-200",
                      isActive 
                        ? "bg-white/20 text-white scale-110" 
                        : "text-white/80 hover:bg-white/10 hover:text-white hover:scale-110",
                      !expanded && !isMobile && "justify-center"
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {(expanded || isMobile) && (
                      <span className="ml-3 font-medium">{item.name}</span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
        
        <div className="mt-auto p-3 pb-8"> {/* Increased padding, especially bottom padding */}
          <div className="overflow-hidden"> {/* Wrapper with overflow-hidden */}
            <Button
              variant="outline"
              className={cn(
                "w-full bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white transition-all duration-200",
                !expanded && !isMobile && "p-2",
                "hover:scale-110",
                "whitespace-nowrap overflow-hidden", /* Prevent text wrapping and clip overflow */
                "mb-4" /* Increased bottom margin to lift button away from sidebar edge */
              )}
              onClick={toggleChatbox}
            >
              <Flame className="h-5 w-5 shrink-0 text-red-500" />
              {(expanded || isMobile) && <span className="ml-2 truncate">Sparky</span>} {/* Added truncate class */}
            </Button>
          </div>
        </div>
      </aside>

      {showChatbox && <AIChatbox onClose={toggleChatbox} />}
    </>
  );
}
