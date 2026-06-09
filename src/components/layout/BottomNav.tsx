import { LayoutDashboard, Stethoscope, Users, ShieldCheck } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useMedFlow } from '@/context/MedFlowContext';

const PUBLIC_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'intake', label: 'Intake', icon: Stethoscope, path: '/intake' },
  { id: 'queue', label: 'Queue', icon: Users, path: '/queue' },
] as const;

// Only visible to a logged-in staff member
const ADMIN_ITEM = { id: 'admin', label: 'Admin', icon: ShieldCheck, path: '/admin' } as const;

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useMedFlow();

  const items = state.session ? [...PUBLIC_ITEMS, ADMIN_ITEM] : PUBLIC_ITEMS;

  return (
    <nav className="fixed bottom-0 z-50 flex w-full items-center justify-around rounded-t-xl border-t border-outline-variant bg-surface px-4 py-2 shadow-md">
      {items.map(({ id, label, icon: Icon, path }) => {
        const isActive = location.pathname === path;
        return (
          <button
            key={id}
            onClick={() => navigate(path)}
            className={cn(
              'relative flex flex-col items-center justify-center py-1 transition-transform active:scale-90',
              isActive
                ? 'rounded-full bg-secondary-container px-4 text-on-secondary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="font-mono text-xs">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
