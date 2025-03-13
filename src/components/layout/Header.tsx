
import { UserMenu } from '@/components/auth/UserMenu';
import { MessageMenu } from '@/components/messaging/MessageMenu';

interface HeaderProps {
  sidebarExpanded?: boolean;
}

export function Header({ sidebarExpanded }: HeaderProps) {
  return (
    <header className="flex items-center justify-between h-16 px-6 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div></div>
      <div className="flex items-center space-x-2">
        <MessageMenu />
        <UserMenu />
      </div>
    </header>
  );
}
