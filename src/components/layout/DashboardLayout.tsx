
import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLayout } from '@/contexts/LayoutContext';
import { useLocation } from 'react-router-dom';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const isMobile = useIsMobile();
  const { density } = useLayout();
  const location = useLocation();
  
  // Check if we're on the parent portal page
  const isParentPortal = location.pathname === '/parent-portal';
  
  return (
    <div className={cn("min-h-screen bg-background", `layout-${density}`)}>
      {!isParentPortal && <Sidebar />}
      <Header sidebarExpanded={!isParentPortal && sidebarExpanded && !isMobile} />
      <main className={cn(
        "pt-16 min-h-screen transition-all duration-300",
        !isParentPortal && sidebarExpanded && !isMobile ? "lg:pl-64" : "lg:pl-20",
        isParentPortal && "lg:pl-0", // No sidebar padding for parent portal
        {
          "px-2 pb-2 md:px-3 md:pb-3 lg:px-4 lg:pb-4": density === "compact",
          "px-3 pb-3 md:px-4 md:pb-4 lg:px-6 lg:pb-6": density === "comfortable", 
          "px-4 pb-4 md:px-6 md:pb-6 lg:px-8 lg:pb-8": density === "expanded",
        }
      )}>
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
