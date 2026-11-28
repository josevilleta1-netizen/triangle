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
  const { user, isAuthenticated, isLoading, isTerminalLocked } = useAuth();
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

  if (!isAuthenticated || !user) {
    return <LoginPage />;
  }

  const role = user.role;

  // Segmentación estricta de permisos por rol de usuario
  const isAuthorized = (view: string): boolean => {
    switch (view) {
      case 'dashboard':
        return true;
      case 'pos':
      case 'customers':
      case 'cash':
      case 'pqrs':
        return role === 'ADMINISTRADOR' || role === 'CAJERO';
      case 'inventory':
      case 'purchases':
        return role === 'ADMINISTRADOR' || role === 'ALMACENISTA';
      case 'reports':
      case 'users':
      case 'employees':
        return role === 'ADMINISTRADOR';
      default:
        return false;
    }
  };

  return (
    <>
      {isTerminalLocked && <PinLockModal />}
      <Shell currentView={currentView} onNavigate={setCurrentView}>
        {currentView === 'dashboard' && <DashboardView onNavigate={setCurrentView} />}
        {currentView === 'pos' && (isAuthorized('pos') ? <PosTerminalView /> : <UnauthorizedView />)}
        {currentView === 'inventory' && (isAuthorized('inventory') ? <InventoryView /> : <UnauthorizedView />)}
        {currentView === 'customers' && (isAuthorized('customers') ? <CustomersView /> : <UnauthorizedView />)}
        {currentView === 'cash' && (isAuthorized('cash') ? <CashRegisterView /> : <UnauthorizedView />)}
        {currentView === 'reports' && (isAuthorized('reports') ? <ReportsView /> : <UnauthorizedView />)}
        {currentView === 'purchases' && (isAuthorized('purchases') ? <PurchasesView /> : <UnauthorizedView />)}
        {currentView === 'users' && (isAuthorized('users') ? <UsersView /> : <UnauthorizedView />)}
        {currentView === 'employees' && (isAuthorized('employees') ? <EmployeesView /> : <UnauthorizedView />)}
        {currentView === 'pqrs' && (isAuthorized('pqrs') ? <PqrsView /> : <UnauthorizedView />)}
      </Shell>
    </>
  );
}

function UnauthorizedView() {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 max-w-xl mx-auto mt-10">
      <div className="w-14 h-14 rounded-full bg-danger/10 text-danger flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-[28px]">lock_person</span>
      </div>
      <h2 className="text-lg font-extrabold text-on-surface">Módulo No Autorizado</h2>
      <p className="text-xs text-on-surface-variant font-medium mt-1">
        Tu rol de usuario no tiene los privilegios necesarios para acceder a este módulo.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
