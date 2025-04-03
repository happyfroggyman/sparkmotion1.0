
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
    <div className={cn("min-h-screen bg-background flex", `layout-${density}`)}>
      {!isParentPortal && (
        <Sidebar 
          expanded={sidebarExpanded} 
          setExpanded={setSidebarExpanded} 
          isMobile={isMobile}
        />
      )}
      
      <div className={cn(
        "flex flex-col flex-1 transition-all duration-300",
        !isParentPortal && !isMobile && sidebarExpanded ? "lg:ml-64" : "lg:ml-20",
        isParentPortal && "lg:ml-0", // No sidebar margin for parent portal
      )}>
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
    </div>
  );
}
