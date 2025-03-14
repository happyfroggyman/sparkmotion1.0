
import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  UserCog,
  Graduation
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { AIChatbox } from '@/components/chat/AIChatbox';
import { useAuth } from '@/contexts/AuthContext';
import { AuthPortalType } from '@/types/auth';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Students', href: '/students', icon: Users },
  { name: 'Progress', href: '/progress', icon: Star },
  { name: 'Inventory', href: '/inventory', icon: ShoppingCart },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Support', href: '/support', icon: MessageSquare },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const [expanded, setExpanded] = useState(true);
  const [showChatbox, setShowChatbox] = useState(false);
  const isMobile = useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  
  const toggleSidebar = () => setExpanded(!expanded);
  const toggleChatbox = () => setShowChatbox(!showChatbox);
  
  // On mobile, always start with sidebar collapsed
  const showSidebar = isMobile ? expanded : true;
  const sidebarWidth = expanded ? 'w-64' : 'w-20';

  const handleSwitchPortal = (portalType: AuthPortalType) => {
    navigate('/', { state: { switchPortal: true, portalType } });
  };
  
  return (
    <>
      {/* Mobile overlay */}
      {isMobile && expanded && (
        <div 
          className="fixed inset-0 bg-black/50 z-20" 
          onClick={toggleSidebar}
        />
      )}
    
      {/* Toggle button for mobile */}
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
      
      {/* Sidebar */}
      <aside 
        className={cn(
          "gym-gradient-bg fixed inset-y-0 left-0 z-20 flex flex-col transition-all duration-300",
          isMobile && !expanded && "-translate-x-full",
          isMobile ? "w-64" : sidebarWidth
        )}
      >
        <div className="flex items-center justify-between h-16 px-6 text-white">
          <h1 className={cn(
            "text-xl font-bold transition-opacity duration-200",
            !expanded && !isMobile && "opacity-0"
          )}>
            SparkMotion
          </h1>
          
          {!isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="text-white hover:bg-white/10"
            >
              {expanded ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          )}
        </div>
        
        <nav className="flex-1 px-3 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              
              return (
                <li key={item.name}>
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => cn(
                      "flex items-center py-3 px-3 rounded-lg transition-colors",
                      isActive 
                        ? "bg-white/20 text-white" 
                        : "text-white/80 hover:bg-white/10 hover:text-white",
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
        
        <div className="mt-auto p-4 space-y-2">
          {/* Portal switching buttons */}
          <div className="space-y-2 mb-4">
            <h3 className={cn(
              "text-xs font-semibold text-white/60 mb-2 px-2",
              !expanded && !isMobile && "sr-only"
            )}>
              Switch Portal
            </h3>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "w-full bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white justify-start",
                !expanded && !isMobile && "justify-center px-2"
              )}
              onClick={() => handleSwitchPortal('staff')}
            >
              <UserCog className="h-5 w-5 shrink-0" />
              {(expanded || isMobile) && <span className="ml-2">Staff Portal</span>}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "w-full bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white justify-start",
                !expanded && !isMobile && "justify-center px-2"
              )}
              onClick={() => handleSwitchPortal('parent')}
            >
              <Graduation className="h-5 w-5 shrink-0" />
              {(expanded || isMobile) && <span className="ml-2">Parent Portal</span>}
            </Button>
          </div>
          
          <Button
            variant="outline"
            className={cn(
              "w-full bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white",
              !expanded && !isMobile && "p-2"
            )}
            onClick={toggleChatbox}
          >
            <MessageSquare className="h-5 w-5 shrink-0" />
            {(expanded || isMobile) && <span className="ml-2">AI Assistant</span>}
          </Button>
        </div>
      </aside>

      {/* AI Chatbox floating in corner */}
      {showChatbox && <AIChatbox onClose={toggleChatbox} />}
    </>
  );
}
