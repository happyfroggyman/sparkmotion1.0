
import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const isMobile = useIsMobile();
  
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <Header sidebarExpanded={sidebarExpanded && !isMobile} />
      <main className={cn(
        "pt-16 min-h-screen transition-all duration-300",
        sidebarExpanded && !isMobile ? "lg:pl-64" : "lg:pl-20",
        "px-4 pb-4 md:px-6 md:pb-6 lg:px-8 lg:pb-8",
      )}>
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
