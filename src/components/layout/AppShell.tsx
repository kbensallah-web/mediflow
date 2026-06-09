import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';

export function AppShell() {
  return (
    <div className="min-h-screen pb-24">
      <Header />
      <Outlet />
      <BottomNav />
    </div>
  );
}
