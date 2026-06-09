import { ClipboardPlus, Bell, LogIn, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMedFlow } from '@/context/MedFlowContext';

interface HeaderProps {
  title?: string;
  showNotifications?: boolean;
}

export function Header({ title = 'Emergency Department', showNotifications = true }: HeaderProps) {
  const { state, logout } = useMedFlow();
  const navigate = useNavigate();
  const session = state.session;
  const initials = session?.fullName
    ? session.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  const alertCount = state.alerts.filter((a) => a.severity === 'critical').length;

  function handleLogout() {
    logout();
    navigate('/queue');
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-outline-variant bg-surface px-4">
      <div className="flex items-center gap-2">
        <ClipboardPlus className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold text-primary">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        {showNotifications && (
          <button className="relative rounded-full p-2 transition-colors hover:bg-surface-container-high">
            <Bell className="h-5 w-5 text-on-surface-variant" />
            {alertCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-error" />
            )}
          </button>
        )}

        {session ? (
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold leading-tight text-on-surface">{session.fullName}</p>
              <p className="font-mono text-[10px] leading-tight text-on-surface-variant">{session.department}</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-xs font-bold text-on-primary">
              {initials}
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-error"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90"
          >
            <LogIn className="h-4 w-4" />
            Staff Login
          </button>
        )}
      </div>
    </header>
  );
}
