import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthForm } from '@/components/AuthForm';
import { useMedFlow } from '@/context/MedFlowContext';

export function AuthPage() {
  const { login, state } = useMedFlow();
  const navigate = useNavigate();

  useEffect(() => {
    if (state.session) {
      const timer = setTimeout(() => navigate('/admin'), 1000);
      return () => clearTimeout(timer);
    }
  }, [state.session, navigate]);

  return <AuthForm onSubmit={login} />;
}
