import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { ActiveCashSession, CashRegister, CashCloseResult } from '../types/cash';

export const CashRegisterView: React.FC = () => {
  const { token } = useAuth();
  const [activeSession, setActiveSession] = useState<ActiveCashSession | null>(null);
  const [registers, setRegisters] = useState<CashRegister[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Apertura
  const [isOpenModalActive, setIsOpenModalActive] = useState<boolean>(false);
  const [selectedRegisterId, setSelectedRegisterId] = useState<string>('');
  const [initialBase, setInitialBase] = useState<number>(50000);
  const [openNotes, setOpenNotes] = useState<string>('');
  const [openError, setOpenError] = useState<string | null>(null);
  const [openSubmitting, setOpenSubmitting] = useState<boolean>(false);

  // Modal Movimiento Manual
  const [isMovementModalActive, setIsMovementModalActive] = useState<boolean>(false);
  const [movType, setMovType] = useState<
    'INGRESO_MANUAL' | 'EGRESO_MANUAL' | 'PAGO_SERVICIO' | 'RETIRO_SEGURIDAD'
  >('EGRESO_MANUAL');
  const [movAmount, setMovAmount] = useState<number>(0);
  const [movReason, setMovReason] = useState<string>('');
  const [movError, setMovError] = useState<string | null>(null);
  const [movSubmitting, setMovSubmitting] = useState<boolean>(false);

  // Modal Cierre con Arqueo Ciego
  const [isCloseModalActive, setIsCloseModalActive] = useState<boolean>(false);
  const [countedCash, setCountedCash] = useState<number>(0);
  const [closeNotes, setCloseNotes] = useState<string>('');
  const [closeError, setCloseError] = useState<string | null>(null);
  const [closeSubmitting, setCloseSubmitting] = useState<boolean>(false);

  // Acta de Cierre Final
  const [closeReport, setCloseReport] = useState<CashCloseResult | null>(null);

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [sessionData, regsData] = await Promise.all([
        apiClient.get<ActiveCashSession | null>('/cash/active-session', token).catch(() => null),
        apiClient.get<CashRegister[]>('/cash/registers', token),
      ]);
      setActiveSession(sessionData);
      setRegisters(regsData);
      if (regsData.length > 0 && !selectedRegisterId) {
        setSelectedRegisterId(regsData[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Manejador: Apertura de Caja
  const handleOpenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedRegisterId) return;
    try {
      setOpenSubmitting(true);
      setOpenError(null);
      await apiClient.post(
        '/cash/open',
        {
          cashRegisterId: selectedRegisterId,
          initialCashAmount: Number(initialBase),
          notes: openNotes,
        },
        token,
      );
      setIsOpenModalActive(false);
      setOpenNotes('');
      await loadData();
    } catch (err: any) {
      setOpenError(err.message || 'Error al abrir la caja');
    } finally {
      setOpenSubmitting(false);
    }
  };

  // Manejador: Movimiento Manual de Efectivo
  const handleMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeSession) return;
    try {
      setMovSubmitting(true);
      setMovError(null);
      await apiClient.post(
        '/cash/movements',
        {
          cashSessionId: activeSession.id,
          movementType: movType,
          amount: Number(movAmount),
          reason: movReason,
        },
        token,
      );
      setIsMovementModalActive(false);
      setMovAmount(0);
      setMovReason('');
      await loadData();
    } catch (err: any) {
      setMovError(err.message || 'Error al registrar el movimiento');
    } finally {
      setMovSubmitting(false);
    }
  };

  // Manejador: Cierre de Caja con Arqueo Ciego
  const handleCloseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeSession) return;
    try {
      setCloseSubmitting(true);
      setCloseError(null);
      const result = await apiClient.post<CashCloseResult>(
        `/cash/sessions/${activeSession.id}/close`,
        {
          finalCashCounted: Number(countedCash),
          notes: closeNotes,
        },
        token,
      );
      setIsCloseModalActive(false);
      setCloseReport(result);
      setActiveSession(null);
      setCountedCash(0);
      setCloseNotes('');
    } catch (err: any) {
      setCloseError(err.message || 'Error al cerrar la sesión de caja');
    } finally {
      setCloseSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Control de Efectivo y Turnos
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Gestión de Caja Registradora
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Sede Chapinero • Flujo financiero en tiempo real y arqueo ciego anti-fraude
          </p>
        </div>

        {/* Acciones Principales */}
        <div className="flex items-center gap-3">
          {!activeSession ? (
            <button
              onClick={() => setIsOpenModalActive(true)}
              className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">lock_open</span>
              <span>Abrir Turno de Caja</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMovementModalActive(true)}
                className="px-4 py-2.5 rounded-2xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold transition-all border border-surface-container flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">currency_exchange</span>
                <span>Ingreso / Retiro Manual</span>
              </button>
              <button
                onClick={() => setIsCloseModalActive(true)}
                className="px-5 py-2.5 rounded-full bg-danger text-white text-xs font-bold shadow-md shadow-danger/20 hover:bg-danger/90 transition-all flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">lock</span>
                <span>Cerrar Turno (Arqueo)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs font-bold text-on-surface-variant bg-surface-container-lowest rounded-3xl shadow-cloud-ambient">
          Consultando estado de caja...
        </div>
      ) : !activeSession ? (
        /* Estado de Caja Cerrada */
        <div className="bg-surface-container-lowest p-12 rounded-3xl shadow-cloud-ambient border border-surface-container/30 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-3xl bg-warning/10 text-warning flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[36px]">point_of_sale</span>
          </div>
          <h2 className="text-xl font-extrabold text-on-surface">No tienes ningún turno de caja abierto</h2>
          <p className="text-xs text-on-surface-variant max-w-md mt-1 mb-6">
            Para registrar ventas en efectivo y procesar cobros en el terminal POS, debes iniciar un turno indicando la base de efectivo inicial en gaveta.
          </p>
          <button
            onClick={() => setIsOpenModalActive(true)}
            className="px-6 py-3 rounded-full bg-primary-container text-on-primary font-bold text-xs shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">lock_open</span>
            <span>Iniciar Apertura de Caja Ahora</span>
          </button>
        </div>
      ) : (
        /* Panel de Caja Abierta */
        <div className="flex flex-col gap-6">
          {/* Tarjetas KPI de Estado de Caja */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">Base Inicial</span>
              <div className="text-2xl font-black text-on-surface mt-2">
                ${activeSession.initialCash.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-on-surface-variant mt-1">Registrada en apertura</p>
            </div>

            <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">Efectivo en Gaveta</span>
              <div className="text-2xl font-black text-success mt-2">
                ${activeSession.currentCashInDrawer.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-on-surface-variant mt-1">Base + Ventas - Egresos</p>
            </div>

            <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">Ventas Electrónicas</span>
              <div className="text-2xl font-black text-primary mt-2">
                ${activeSession.totalElectronic.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-on-surface-variant mt-1">Nequi, Daviplata, Tarjetas, Fiado</p>
            </div>

            <div className="bg-surface-container-lowest p-5 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">Total Transacciones</span>
              <div className="text-2xl font-black text-on-surface mt-2">
                {activeSession.totalTransactions}
              </div>
              <p className="text-[10px] text-on-surface-variant mt-1">
                Volumen: ${activeSession.totalSalesVolume.toLocaleString('es-CO')}
              </p>
            </div>
          </div>

          {/* Información del Turno y Desglose Electrónico */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <h3 className="text-xs font-bold text-on-surface uppercase mb-3">Información del Turno</h3>
              <div className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Caja:</span>
                  <span className="font-extrabold text-on-surface">{activeSession.cashRegister.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Sede:</span>
                  <span className="font-medium text-on-surface">{activeSession.cashRegister.branch}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Cajero Operador:</span>
                  <span className="font-extrabold text-primary">{activeSession.cashier.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Apertura:</span>
                  <span className="font-medium text-on-surface">
                    {new Date(activeSession.openingTime).toLocaleTimeString('es-CO')}
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-2 bg-surface-container-lowest p-6 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
              <h3 className="text-xs font-bold text-on-surface uppercase mb-3">
                Desglose por Métodos de Pago Electrónicos & Crédito
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(activeSession.electronicBreakdown).map(([method, amount]) => (
                  <div key={method} className="p-3 rounded-2xl bg-surface-container-low border border-surface-container">
                    <span className="text-[10px] font-bold text-on-surface-variant block uppercase">
                      {method.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-extrabold text-on-surface mt-1 block">
                      ${amount.toLocaleString('es-CO')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Movimientos de Efectivo en la Sesión */}
          <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
            <div className="p-4 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-xs font-bold text-on-surface uppercase">
                Movimientos de Efectivo Registrados ({activeSession.movements.length})
              </h3>
            </div>
            {activeSession.movements.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant">
                No hay movimientos de efectivo manuales o ventas aún en este turno.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-container-low border-b border-surface-container text-on-surface-variant uppercase font-bold text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Hora</th>
                      <th className="py-3 px-4">Tipo Movimiento</th>
                      <th className="py-3 px-4">Motivo / Concepto</th>
                      <th className="py-3 px-4">Usuario</th>
                      <th className="py-3 px-4 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {activeSession.movements.map((mov) => {
                      const isEntry = ['VENTA_EFECTIVO', 'INGRESO_MANUAL'].includes(mov.type);
                      return (
                        <tr key={mov.id} className="hover:bg-surface-container-low/40">
                          <td className="py-3 px-4 font-mono text-[11px]">
                            {new Date(mov.createdAt).toLocaleTimeString('es-CO')}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isEntry ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                              }`}
                            >
                              {mov.type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-on-surface font-medium">{mov.reason}</td>
                          <td className="py-3 px-4 text-on-surface-variant">{mov.user}</td>
                          <td
                            className={`py-3 px-4 text-right font-black ${
                              isEntry ? 'text-success' : 'text-danger'
                            }`}
                          >
                            {isEntry ? '+' : '-'} ${mov.amount.toLocaleString('es-CO')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Apertura de Caja */}
      {isOpenModalActive && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <h2 className="text-lg font-extrabold text-on-surface">Apertura de Turno de Caja</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Ingresa el fondo o base en efectivo con el que se inicia la gaveta.
            </p>

            {openError && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {openError}
              </div>
            )}

            <form onSubmit={handleOpenSubmit} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Caja Registradora
                </label>
                <select
                  value={selectedRegisterId}
                  onChange={(e) => setSelectedRegisterId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold focus:outline-none"
                >
                  {registers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.branch_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Base Inicial en Efectivo (COP)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  required
                  value={initialBase}
                  onChange={(e) => setInitialBase(parseFloat(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-base text-on-surface font-black focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Notas de Apertura (Opcional)
                </label>
                <input
                  type="text"
                  value={openNotes}
                  onChange={(e) => setOpenNotes(e.target.value)}
                  placeholder="ej. Turno mañana, billetes de baja denominación..."
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setIsOpenModalActive(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={openSubmitting || initialBase < 0}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {openSubmitting ? 'Abriendo...' : 'Confirmar Apertura'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ingreso / Egreso Manual de Efectivo */}
      {isMovementModalActive && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <h2 className="text-lg font-extrabold text-on-surface">Movimiento Manual de Efectivo</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Registra entradas o salidas justificadas de efectivo en la gaveta.
            </p>

            {movError && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {movError}
              </div>
            )}

            <form onSubmit={handleMovementSubmit} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Tipo de Operación
                </label>
                <select
                  value={movType}
                  onChange={(e: any) => setMovType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold focus:outline-none"
                >
                  <option value="EGRESO_MANUAL">Egreso Manual (Compra menor, aseo, varios)</option>
                  <option value="RETIRO_SEGURIDAD">Retiro de Seguridad (Descargue de caja)</option>
                  <option value="PAGO_SERVICIO">Pago de Factura de Servicio Público</option>
                  <option value="INGRESO_MANUAL">Ingreso Manual (Inyección de sencillo / cambio)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Monto (COP)
                </label>
                <input
                  type="number"
                  min="100"
                  step="100"
                  required
                  value={movAmount}
                  onChange={(e) => setMovAmount(parseFloat(e.target.value) || 0)}
                  placeholder="ej. 20000"
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-base text-on-surface font-black focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Motivo / Justificación
                </label>
                <input
                  type="text"
                  required
                  value={movReason}
                  onChange={(e) => setMovReason(e.target.value)}
                  placeholder="ej. Pago recibo Codensa o compra de bolsas plásticas..."
                  className="w-full px-3 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setIsMovementModalActive(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={movSubmitting || movAmount <= 0 || !movReason}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {movSubmitting ? 'Registrando...' : 'Confirmar Operación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cierre de Turno con Arqueo Ciego */}
      {isCloseModalActive && activeSession && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <div className="w-10 h-10 rounded-2xl bg-danger/10 text-danger flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[24px]">lock</span>
            </div>
            <h2 className="text-lg font-extrabold text-on-surface">Cierre de Caja (Arqueo Ciego)</h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Por protocolo de seguridad y auditoría, ingresa el <strong>total físico de efectivo contado en gaveta</strong> (monedas y billetes). El sistema comparará tu conteo contra las operaciones registradas para detectar discrepancias.
            </p>

            {closeError && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {closeError}
              </div>
            )}

            <form onSubmit={handleCloseSubmit} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Efectivo Físico Contado en Gaveta (COP)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  autoFocus
                  value={countedCash}
                  onChange={(e) => setCountedCash(parseFloat(e.target.value) || 0)}
                  placeholder="Total dinero físico..."
                  className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-surface-container text-xl text-on-surface font-black focus:outline-none focus:ring-2 focus:ring-primary/40 text-center"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1.5">
                  Observaciones de Cierre (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Novedades durante el turno, faltantes justificados, etc..."
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setIsCloseModalActive(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={closeSubmitting || countedCash < 0}
                  className="px-6 py-3 rounded-full bg-danger text-white text-xs font-bold shadow-md shadow-danger/20 hover:bg-danger/90 transition-all disabled:opacity-40"
                >
                  {closeSubmitting ? 'Cerrando y Auditando...' : 'Finalizar y Cerrar Caja'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Acta de Cierre Final (Reporte Arqueo Ciego) */}
      {closeReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div>
                <span className="text-[10px] font-bold text-primary uppercase">Auditoría de Turno</span>
                <h2 className="text-lg font-extrabold text-on-surface">Acta de Cierre de Caja</h2>
              </div>
              <button
                onClick={() => setCloseReport(null)}
                className="w-7 h-7 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            <div className="my-4 p-4 rounded-2xl bg-surface-container-low border border-surface-container text-xs flex flex-col gap-2">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Caja:</span>
                <span className="font-extrabold text-on-surface">{closeReport.cashRegister}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Cajero:</span>
                <span className="font-extrabold text-on-surface">{closeReport.cashier}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Apertura:</span>
                <span>{new Date(closeReport.openingTime).toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Cierre:</span>
                <span>{new Date(closeReport.closingTime).toLocaleString('es-CO')}</span>
              </div>
            </div>

            {/* Comparación de Arqueo */}
            <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container flex flex-col gap-3">
              <h3 className="text-xs font-bold text-on-surface uppercase">Balance de Efectivo</h3>
              <div className="flex justify-between text-xs">
                <span>Base Inicial:</span>
                <span className="font-bold">${closeReport.initialCash.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Ventas en Efectivo (+):</span>
                <span className="font-bold text-success">+${closeReport.cashSalesTotal.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Ingresos Manuales (+):</span>
                <span className="font-bold text-success">+${closeReport.manualCashIn.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Egresos / Retiros (-):</span>
                <span className="font-bold text-danger">-${closeReport.manualCashOut.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-surface-container">
                <span className="font-extrabold">Efectivo Teórico Esperado:</span>
                <span className="font-black text-on-surface">${closeReport.expectedCash.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-extrabold">Efectivo Físico Contado (Ciego):</span>
                <span className="font-black text-primary">${closeReport.countedCash.toLocaleString('es-CO')}</span>
              </div>

              {/* Resultado de Discrepancia */}
              <div
                className={`p-3 rounded-xl flex items-center justify-between font-black text-sm mt-1 ${
                  closeReport.discrepancyStatus === 'EXACTO'
                    ? 'bg-success/15 text-success'
                    : closeReport.discrepancyStatus === 'SOBRANTE'
                    ? 'bg-warning/15 text-warning'
                    : 'bg-danger/15 text-danger'
                }`}
              >
                <span>Diferencia ({closeReport.discrepancyStatus}):</span>
                <span>
                  {closeReport.discrepancy >= 0 ? '+' : ''}${closeReport.discrepancy.toLocaleString('es-CO')}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setCloseReport(null)}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary/90 transition-all"
              >
                Entendido y Finalizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
