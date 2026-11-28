import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { FinancialReports } from '../types/operations';
import { ActiveCashSession } from '../types/cash';
import { InventoryAlerts, Product } from '../types/catalog';

export const DashboardView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { user, token } = useAuth();
  const [financials, setFinancials] = useState<FinancialReports | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveCashSession | null>(null);
  const [alerts, setAlerts] = useState<InventoryAlerts | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) return;
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [finData, cashData, alertData, prodsData, salesData] = await Promise.all([
          apiClient.get<FinancialReports>('/operations/reports/financial', token).catch(() => null),
          apiClient.get<ActiveCashSession | null>('/cash/active-session', token).catch(() => null),
          apiClient.get<InventoryAlerts>('/catalog/inventory/alerts', token).catch(() => null),
          apiClient.get<Product[]>('/catalog/products', token).catch(() => []),
          apiClient.get<any[]>('/pos/sales/recent?limit=5', token).catch(() => []),
        ]);
        setFinancials(finData);
        setActiveSession(cashData);
        setAlerts(alertData);
        setProducts(prodsData);
        setRecentSales(salesData);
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
  const grossProfit = financials?.grossProfit ?? 0;
  const profitMargin = financials?.profitMarginPercentage ?? '0.00%';
  const totalFiadoDebt = financials?.totalFiadoDebt ?? 0;
  const debtorCount = financials?.debtors?.length ?? 0;
  const expiringBatchCount = alerts?.expiringBatches?.length ?? 0;
  const lowStockCount = alerts?.lowStockProducts?.length ?? 0;
  const totalProductsInCatalog = products.length;

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto">
      {/* Encabezado Principal de Bienvenida */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Consola de Control Central
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            ¡Hola, {user?.fullName || user?.username}!
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Rol actual: <span className="font-bold text-on-surface">{user?.roleName || user?.role}</span> • Sede Chapinero (Bogotá D.C.)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('pos')}
            className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">point_of_sale</span>
            <span>Nueva Venta (F2)</span>
          </button>
        </div>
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
              {totalSalesCount} transacciones liquidadas
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient flex flex-col justify-between border border-surface-container/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface-variant uppercase">Utilidad Estimada</span>
            <span className="w-8 h-8 rounded-full bg-success/10 text-success flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">trending_up</span>
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-success tracking-tight">
              ${grossProfit.toLocaleString('es-CO')}
            </span>
            <p className="text-[11px] text-on-surface-variant mt-1">
              Margen de rentabilidad: {profitMargin}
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
                : 'Requiere apertura en Caja y Turnos'}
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

      {/* Grid de Estado Operativo: Catálogo vs Ventas Recientes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Resumen del Catálogo e Inventario */}
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-on-surface uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">inventory_2</span>
              <span>Salud del Inventario</span>
            </h3>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-[11px] text-primary font-bold hover:underline"
            >
              Ver Catálogo →
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="p-3 bg-surface-container-low rounded-2xl text-center">
              <span className="text-xs text-on-surface-variant">Productos</span>
              <div className="text-xl font-black text-on-surface mt-1">{totalProductsInCatalog}</div>
            </div>
            <div className="p-3 bg-surface-container-low rounded-2xl text-center">
              <span className="text-xs text-on-surface-variant">Bajo Stock</span>
              <div className={`text-xl font-black mt-1 ${lowStockCount > 0 ? 'text-warning' : 'text-on-surface'}`}>
                {lowStockCount}
              </div>
            </div>
            <div className="p-3 bg-surface-container-low rounded-2xl text-center">
              <span className="text-xs text-on-surface-variant">Por Vencer</span>
              <div className={`text-xl font-black mt-1 ${expiringBatchCount > 0 ? 'text-danger' : 'text-on-surface'}`}>
                {expiringBatchCount}
              </div>
            </div>
          </div>

          {totalProductsInCatalog === 0 ? (
            <div className="p-4 rounded-2xl bg-surface-container-low text-center text-xs text-on-surface-variant">
              El inventario está en cero. Registra tus categorías y productos para comenzar a operar.
            </div>
          ) : (
            <p className="text-xs text-on-surface-variant">
              Catálogo activo con control de costos, precios e impuestos reglamentarios colombianos.
            </p>
          )}
        </div>

        {/* Últimas Ventas en Mostrador */}
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-on-surface uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">receipt_long</span>
              <span>Últimas Ventas Registradas</span>
            </h3>
            <button
              onClick={() => onNavigate('reports')}
              className="text-[11px] text-primary font-bold hover:underline"
            >
              Reporte Completo →
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface-container-low text-center text-xs text-on-surface-variant">
              Aún no se han efectuado ventas en el sistema.
            </div>
          ) : (
            <div className="divide-y divide-surface-container">
              {recentSales.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-on-surface">Ticket #{s.sale_number || s.id.slice(0, 8)}</span>
                    <span className="text-[10px] text-on-surface-variant ml-2">
                      {s.customers?.full_name || 'Consumidor Final'}
                    </span>
                  </div>
                  <span className="font-black text-on-surface">
                    ${Number(s.total ?? s.total_amount ?? 0).toLocaleString('es-CO')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
            <span className="text-[10px] text-on-surface-variant">Crear productos, categorías y stock</span>
          </button>

          <button
            onClick={() => onNavigate('customers')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              groups
            </span>
            <span className="text-xs font-bold text-on-surface">Clientes y Fiados</span>
            <span className="text-[10px] text-on-surface-variant">Crédito vecinal y gestión de cobro</span>
          </button>

          <button
            onClick={() => onNavigate('users')}
            className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container flex flex-col gap-2 text-left transition-all group"
          >
            <span className="material-symbols-outlined text-[24px] text-primary group-hover:scale-110 transition-transform">
              manage_accounts
            </span>
            <span className="text-xs font-bold text-on-surface">Usuarios y Roles</span>
            <span className="text-[10px] text-on-surface-variant">Cajeros, almacenistas y PIN</span>
          </button>
        </div>
      </section>
    </div>
  );
};
