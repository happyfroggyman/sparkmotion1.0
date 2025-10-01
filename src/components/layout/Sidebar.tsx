
// ZNE - 08/30/2025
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AIChatbox } from '@/components/chat/AIChatbox';
import { useResponsiveBreakpoints } from '@/hooks/useResponsiveBreakpoints';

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
}

export function Sidebar({ expanded, setExpanded }: SidebarProps) {
  const [showChatbox, setShowChatbox] = useState(false);
  const { breakpoint, isMobile, isTablet, isDesktop } = useResponsiveBreakpoints();
  const location = useLocation();
  // read scheme class from documentElement to ensure correct scheme styles
  const colorSchemeClass = typeof window !== 'undefined' ? Array.from(document.documentElement.classList).find((c) => c.endsWith('-scheme')) ?? '' : '';
  
  // Auto-collapse on tablet by default
  useEffect(() => {
    if (isTablet && expanded) {
      setExpanded(false);
    }
  }, [isTablet, expanded, setExpanded]);
  
  const toggleSidebar = () => setExpanded(!expanded);
  const toggleChatbox = () => setShowChatbox(!showChatbox);
  
  // Responsive width values
  const getWidths = () => {
    if (isMobile) {
      return { expanded: window.innerWidth, collapsed: 0 };
    } else if (isTablet) {
      return { expanded: 200, collapsed: 60 };
    } else {
      return { expanded: 230, collapsed: 72 };
    }
  };
  
  const { expanded: expandedWidth, collapsed: collapsedWidth } = getWidths();
  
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
          "fixed top-4 z-30",
          isMobile ? "left-4" : "hidden",
          expanded && isMobile && "left-4"
        )}
      >
        {expanded ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>
      
      <aside 
        className={cn(
          "bg-sidebar text-sidebar-foreground fixed inset-y-0 left-0 z-20 flex flex-col transition-all duration-300 rounded-b-md",
          "sidebar-responsive",
          `${colorSchemeClass}`
        )}
        style={{
          width: expanded ? `${expandedWidth}px` : `${collapsedWidth}px`,
          transform: isMobile && !expanded ? 'translateX(-100%)' : 'none',
        }}
      >
        <div className={cn(
          "flex items-center h-16 px-4",
          expanded ? "justify-between" : "justify-center"
        )}>
          {expanded && (
            <h1 className={cn(
              "font-bold transition-all duration-300",
              isTablet ? "text-lg" : "text-xl"
            )}>SparkMotion</h1>
          )}
          
          {/* Desktop/Tablet toggle button */}
          {!isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="hover:bg-sidebar-accent/10 transition-colors"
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
                  <li key={item.name} className="py-1">
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => cn(
                      "flex items-center rounded-lg transition-all duration-200",
                      isActive 
                        ? "bg-sidebar-accent/20 text-sidebar-accent scale-110" 
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/10 hover:text-sidebar-foreground hover:scale-110",
                      expanded ? "py-3 px-3" : "py-2 px-2 justify-center",
                      isTablet && !expanded ? "mx-1" : ""
                    )}
                  >
                    <item.icon className={cn(
                      "shrink-0 transition-all duration-200",
                      isTablet && !expanded ? "h-4 w-4" : "h-5 w-5"
                    )} />
                    {expanded && (
                      <span className={cn(
                        "ml-3 font-medium transition-all duration-200",
                        isTablet ? "text-sm" : "text-base"
                      )}>{item.name}</span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {showChatbox && <AIChatbox onClose={toggleChatbox} />}
    </>
  );
}
