import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { FinancialReports } from '../types/operations';
import { ActiveCashSession } from '../types/cash';
import { InventoryAlerts } from '../types/catalog';

export const DashboardView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { user, token } = useAuth();
  const [financials, setFinancials] = useState<FinancialReports | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveCashSession | null>(null);
  const [alerts, setAlerts] = useState<InventoryAlerts | null>(null);
  const [, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) return;
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [finData, cashData, alertData] = await Promise.all([
          apiClient.get<FinancialReports>('/operations/reports/financial', token).catch(() => null),
          apiClient.get<ActiveCashSession | null>('/cash/active-session', token).catch(() => null),
          apiClient.get<InventoryAlerts>('/catalog/inventory/alerts', token).catch(() => null),
        ]);
        setFinancials(finData);
        setActiveSession(cashData);
        setAlerts(alertData);
      } catch (err) {
        console.error('Error fetching dashboard real metrics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [token]);

  const totalSalesRevenue = financials?.totalRevenue ?? 0;
  const totalSalesCount = financials?.totalSalesCount ?? 0;
  const totalFiadoDebt = financials?.totalFiadoDebt ?? 0;
  const debtorCount = financials?.debtors?.length ?? 0;
  const expiringBatchCount = alerts?.expiringBatches?.length ?? 0;
  const lowStockCount = alerts?.lowStockProducts?.length ?? 0;

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto">
      <div>
        <span className="text-xs font-bold text-primary uppercase tracking-wider">
          Resumen Operativo en Tiempo Real
        </span>
        <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
          ¡Hola, {user?.fullName || user?.username}!
        </h1>
        <p className="text-xs text-on-surface-variant font-medium mt-0.5">
          Rol activo: <span className="font-bold text-on-surface">{user?.roleName || user?.role}</span>
        </p>
      </div>

      {/* KPI Cards Dinámicas y Conectadas a Datos Reales */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient flex flex-col justify-between border border-surface-container/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant uppercase">Ventas Brutas</span>
            <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">payments</span>
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-on-surface tracking-tight">
              ${totalSalesRevenue.toLocaleString('es-CO')}
            </span>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {totalSalesCount} transacciones registradas
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient flex flex-col justify-between border border-surface-container/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant uppercase">Estado de Caja</span>
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                activeSession ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">point_of_sale</span>
            </span>
          </div>
          <div className="mt-4">
            <span
              className={`text-xl font-extrabold ${
                activeSession ? 'text-success' : 'text-warning'
              }`}
            >
              {activeSession ? 'Turno Abierto' : 'Turno Cerrado'}
            </span>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {activeSession
                ? `Caja: ${activeSession.cashRegister?.name || 'Principal'}`
                : 'Requiere apertura de caja'}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient flex flex-col justify-between border border-surface-container/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant uppercase">Alertas Inventario</span>
            <span className="w-8 h-8 rounded-full bg-danger/10 text-danger flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">warning</span>
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-danger tracking-tight">
              {expiringBatchCount + lowStockCount}
            </span>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {expiringBatchCount} vencimientos • {lowStockCount} bajo stock
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient flex flex-col justify-between border border-surface-container/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant uppercase">Crédito Fiado Activo</span>
            <span className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-on-surface tracking-tight">
              ${totalFiadoDebt.toLocaleString('es-CO')}
            </span>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {debtorCount} clientes con saldo pendiente
            </p>
          </div>
        </div>
      </section>

      {/* Accesos Rápidos de Flujo de Trabajo */}
      <section className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
        <h2 className="text-sm font-bold text-on-surface mb-4">Accesos Rápidos Operativos</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => onNavigate('pos')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              point_of_sale
            </span>
            <span className="text-xs font-bold text-on-surface">Punto de Venta (F2)</span>
            <span className="text-[10px] text-on-surface-variant">Atención al cliente y facturación</span>
          </button>

          <button
            onClick={() => onNavigate('inventory')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              inventory_2
            </span>
            <span className="text-xs font-bold text-on-surface">Catálogo de Productos</span>
            <span className="text-[10px] text-on-surface-variant">Control de stock y vencimientos</span>
          </button>

          <button
            onClick={() => onNavigate('cash')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              payments
            </span>
            <span className="text-xs font-bold text-on-surface">Apertura / Cierre de Caja</span>
            <span className="text-[10px] text-on-surface-variant">Arqueo ciego y turnos</span>
          </button>

          <button
            onClick={() => onNavigate('reports')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              monitoring
            </span>
            <span className="text-xs font-bold text-on-surface">Reportes Financieros</span>
            <span className="text-[10px] text-on-surface-variant">Ventas, ganancias y márgenes</span>
          </button>
        </div>
      </section>
    </div>
  );
};
