import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MedFlowProvider } from '@/context/MedFlowContext';
import { useSimulation } from '@/hooks/useSimulation';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthPage } from '@/pages/AuthPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { QueuePage } from '@/pages/QueuePage';
import { AdminPage } from '@/pages/AdminPage';
import { IntakePage } from '@/pages/IntakePage';

function SimulationRunner() {
  useSimulation();
  return null;
}

export default function App() {
  return (
    <MedFlowProvider>
      <SimulationRunner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          {/* Public shell — no login required */}
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/queue" element={<QueuePage />} />
            <Route path="/intake" element={<IntakePage />} />
            {/* Admin command dashboard — requires staff login */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/queue" replace />} />
        </Routes>
      </BrowserRouter>
    </MedFlowProvider>
  );
}
