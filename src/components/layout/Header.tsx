
import { UserMenu } from '@/components/auth/UserMenu';

export function Header() {
  return (
    <header className="flex items-center justify-between h-16 px-6 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div></div>
      <UserMenu />
    </header>
  );
}
