import { Navigate } from 'react-router-dom';
import { useMedFlow } from '@/context/MedFlowContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { state } = useMedFlow();

  if (!state.session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
