import { NavLink, useLocation } from 'react-router-dom';
import { Clock, CheckSquare, Activity, Timer, MoreHorizontal } from 'lucide-react';
import { cn } from '../../lib/utils';

const MOBILE_NAV_ITEMS = [
  { name: 'Today', path: '/', icon: Clock },
  { name: 'Tasks', path: '/tasks', icon: CheckSquare },
  { name: 'Habits', path: '/habits', icon: Activity },
  { name: 'Focus', path: '/focus', icon: Timer },
  { name: 'More', path: '/settings', icon: MoreHorizontal },
];

export function MobileNav() {
  const location = useLocation();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex h-[64px] items-center justify-around bg-[var(--surface)] border-t border-[var(--border)]">
      {MOBILE_NAV_ITEMS.map((item) => {
        const isActive = item.path === '/'
          ? location.pathname === '/'
          : location.pathname.startsWith(item.path);
        
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={cn(
              'flex flex-col items-center justify-center gap-1 w-14 h-full',
              isActive
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-tertiary)]'
            )}
          >
            <item.icon size={20} />
            <span className="text-[10px]">{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
