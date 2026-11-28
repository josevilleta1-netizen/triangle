import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { PinLockModal } from './components/PinLockModal';
import { Shell } from './components/Shell';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { PosTerminalView } from './components/PosTerminalView';
import { CashRegisterView } from './components/CashRegisterView';
import { ReportsView } from './components/ReportsView';
import { PurchasesView } from './components/PurchasesView';
import { EmployeesView } from './components/EmployeesView';
import { PqrsView } from './components/PqrsView';
import { UsersView } from './components/UsersView';
import { CustomersView } from './components/CustomersView';

function AppContent() {
  const { isAuthenticated, isLoading, isTerminalLocked } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center font-extrabold text-2xl animate-pulse">
            ▲
          </div>
          <span className="text-xs font-bold text-on-surface-variant">Cargando TRIANGLE...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <>
      {isTerminalLocked && <PinLockModal />}
      <Shell currentView={currentView} onNavigate={setCurrentView}>
        {currentView === 'dashboard' && <DashboardView onNavigate={setCurrentView} />}
        {currentView === 'inventory' && <InventoryView />}
        {currentView === 'pos' && <PosTerminalView />}
        {currentView === 'customers' && <CustomersView />}
        {currentView === 'cash' && <CashRegisterView />}
        {currentView === 'reports' && <ReportsView />}
        {currentView === 'purchases' && <PurchasesView />}
        {currentView === 'users' && <UsersView />}
        {currentView === 'employees' && <EmployeesView />}
        {currentView === 'pqrs' && <PqrsView />}
      </Shell>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
