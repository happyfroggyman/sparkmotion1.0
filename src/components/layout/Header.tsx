
import { UserMenu } from '@/components/auth/UserMenu';

interface HeaderProps {
  sidebarExpanded?: boolean;
}

export function Header({ sidebarExpanded }: HeaderProps) {
  return (
    <header className="flex items-center justify-between h-16 px-6 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div></div>
      <UserMenu />
    </header>
  );
}
