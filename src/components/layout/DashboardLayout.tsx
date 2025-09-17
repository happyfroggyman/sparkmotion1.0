
// ZNE - 08/30/2025
import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '@/lib/utils';
import { useResponsiveBreakpoints } from '@/hooks/useResponsiveBreakpoints';
import { useLayout } from '@/contexts/LayoutContext';
import { useLocation } from 'react-router-dom';
import { FloatingChatButton } from '@/components/chat/FloatingChatButton';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

// Sidebar state local storage key
const SIDEBAR_STATE_KEY = 'sparkmotion-sidebar-expanded';

// Define sidebar widths to match those in Sidebar.tsx
const EXPANDED_SIDEBAR_WIDTH = 230;
const COLLAPSED_SIDEBAR_WIDTH = 72;

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { isMobile, isTablet, isDesktop } = useResponsiveBreakpoints();
  const { density } = useLayout();
  const location = useLocation();
  
  // Check if we're on the parent portal page
  const isParentPortal = location.pathname === '/parent-portal';
  
  // Initialize sidebar state with responsive defaults
  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    const savedState = localStorage.getItem(SIDEBAR_STATE_KEY);
    if (savedState !== null) {
      return JSON.parse(savedState);
    }
    // Default to collapsed on tablet, expanded on desktop
    return !isTablet;
  });
  
  // Persist sidebar state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(SIDEBAR_STATE_KEY, JSON.stringify(sidebarExpanded));
  }, [sidebarExpanded]);
  
  // Auto-collapse on tablet, respect user preference on desktop
  useEffect(() => {
    if (isTablet && sidebarExpanded) {
      setSidebarExpanded(false);
    } else if (isDesktop && !sidebarExpanded) {
      const saved = localStorage.getItem(SIDEBAR_STATE_KEY);
      if (saved === null || JSON.parse(saved)) {
        setSidebarExpanded(true);
      }
    }
  }, [isTablet, isDesktop, sidebarExpanded]);
  
  // Calculate responsive sidebar widths
  const getWidths = () => {
    if (isTablet) {
      return { expanded: 200, collapsed: 60 };
    }
    return { expanded: EXPANDED_SIDEBAR_WIDTH, collapsed: COLLAPSED_SIDEBAR_WIDTH };
  };
  
  const { expanded: expandedWidth, collapsed: collapsedWidth } = getWidths();
  
  return (
    <div className={cn("min-h-screen bg-background flex", `layout-${density}`)}>
      {!isParentPortal && (
        <Sidebar 
          expanded={sidebarExpanded} 
          setExpanded={setSidebarExpanded}
        />
      )}
      
      <div className={cn(
        "flex flex-col flex-1 transition-all duration-300",
      )}
      style={{
        marginLeft: !isParentPortal && !isMobile 
          ? (sidebarExpanded ? `${expandedWidth}px` : `${collapsedWidth}px`) 
          : '0px',
      }}>
        <Header sidebarExpanded={!isParentPortal && sidebarExpanded && !isMobile} />
        
        <main className={cn(
          "pt-16 min-h-screen flex-1",
          // Content padding based on density
          {
            "px-4 pb-4 md:px-6 md:pb-6 lg:px-8 lg:pb-8": density === "expanded",
            "px-3 pb-3 md:px-5 md:pb-5 lg:px-6 lg:pb-6": density === "comfortable",
            "px-2 pb-2 md:px-4 md:pb-4 lg:px-5 lg:pb-5": density === "compact",
          }
        )}>
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
      
      {/* Add floating chat button */}
      <FloatingChatButton />
    </div>
  );
}
