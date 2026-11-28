import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { FinancialReports } from '../types/operations';

export const ReportsView: React.FC = () => {
  const { token } = useAuth();
  const [reports, setReports] = useState<FinancialReports | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) return;
    const fetchReports = async () => {
      try {
        setLoading(true);
        const data = await apiClient.get<FinancialReports>('/operations/reports/financial', token);
        setReports(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [token]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs font-bold text-on-surface-variant bg-surface-container-lowest rounded-3xl shadow-cloud-ambient">
        Generando consolidado financiero en tiempo real...
      </div>
    );
  }

  if (!reports) {
    return (
      <div className="p-8 text-center text-xs text-on-surface-variant bg-surface-container-lowest rounded-3xl">
        No se pudo cargar el informe financiero.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div>
        <span className="text-xs font-bold text-primary uppercase tracking-wider">
          Inteligencia Comercial y Rentabilidad
        </span>
        <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
          Informe Financiero y Ventas
        </h1>
        <p className="text-xs text-on-surface-variant font-medium mt-0.5">
          Sede Chapinero • Análisis de ingresos brutos, márgenes, rotación y cartera de fiado
        </p>
      </div>

      {/* Tarjetas KPI Superiores */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase">Ventas Totales (Brutas)</span>
          <div className="text-2xl font-black text-on-surface mt-2">
            ${reports.totalRevenue.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-on-surface-variant mt-1">{reports.totalSalesCount} transacciones POS</p>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase">Ganancia Bruta Estimada</span>
          <div className="text-2xl font-black text-success mt-2">
            ${reports.grossProfit.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-on-surface-variant mt-1">Margen global: {reports.profitMarginPercentage}</p>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase">Costo de Mercancía (CMV)</span>
          <div className="text-2xl font-black text-on-surface mt-2">
            ${reports.totalCostOfGoodsSold.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-on-surface-variant mt-1">Inversión en productos vendidos</p>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase">Cartera Fiado Pendiente</span>
          <div className="text-2xl font-black text-warning mt-2">
            ${reports.totalFiadoDebt.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-on-surface-variant mt-1">{reports.debtors.length} clientes con saldo activo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top 5 Productos Más Vendidos */}
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <h3 className="text-xs font-bold text-on-surface uppercase mb-4 flex items-center justify-between">
            <span>Top Productos Más Vendidos</span>
            <span className="material-symbols-outlined text-primary text-[18px]">trending_up</span>
          </h3>
          {reports.topProducts.length === 0 ? (
            <p className="text-xs text-on-surface-variant">No hay suficientes ventas registradas para el ranking.</p>
          ) : (
            <div className="flex flex-col divide-y divide-surface-container">
              {reports.topProducts.map((p, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-[11px]">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-extrabold text-on-surface">{p.name}</div>
                      <div className="text-[10px] text-on-surface-variant">{p.quantity} unidades despachadas</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-on-surface">${p.revenue.toLocaleString('es-CO')}</div>
                    <div className="text-[10px] text-success font-bold">+${p.margin.toLocaleString('es-CO')} utilidad</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cartera de Fiados y Límites de Crédito */}
        <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
          <h3 className="text-xs font-bold text-on-surface uppercase mb-4 flex items-center justify-between">
            <span>Cartera de Crédito Fiado Activa</span>
            <span className="material-symbols-outlined text-warning text-[18px]">account_balance_wallet</span>
          </h3>
          {reports.debtors.length === 0 ? (
            <p className="text-xs text-on-surface-variant">No hay deudas de fiado pendientes de cobro.</p>
          ) : (
            <div className="flex flex-col divide-y divide-surface-container">
              {reports.debtors.map((d) => (
                <div key={d.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-extrabold text-on-surface">{d.name}</div>
                    <div className="text-[10px] text-on-surface-variant">
                      Doc: {d.document || 'Sin documento'} • Cupo: ${d.creditLimit.toLocaleString('es-CO')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-danger text-sm">${d.currentDebt.toLocaleString('es-CO')}</div>
                    <div className="text-[10px] text-on-surface-variant">
                      Disponible: ${(d.creditLimit - d.currentDebt).toLocaleString('es-CO')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
