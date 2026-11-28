import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { CustomerRequest } from '../types/operations';

export const PqrsView: React.FC = () => {
  const { token, user } = useAuth();
  const [requests, setRequests] = useState<CustomerRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Nueva Solicitud
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerContact, setCustomerContact] = useState<string>('');
  const [requestType, setRequestType] = useState<'PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA'>('PETICION');
  const [description, setDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modal Resolver Solicitud
  const [selectedRequest, setSelectedRequest] = useState<CustomerRequest | null>(null);
  const [resolveStatus, setResolveStatus] = useState<'RECIBIDA' | 'EN_GESTION' | 'RESUELTA' | 'CERRADA'>('RESUELTA');
  const [resolutionNotes, setResolutionNotes] = useState<string>('');

  const canResolve = user?.role === 'ADMINISTRADOR';

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await apiClient.get<CustomerRequest[]>('/operations/pqrs', token);
      setRequests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setSubmitting(true);
      setError(null);
      await apiClient.post(
        '/operations/pqrs',
        {
          customerName,
          customerContact,
          requestType,
          description,
        },
        token,
      );

      setIsModalOpen(false);
      setCustomerName('');
      setCustomerContact('');
      setDescription('');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al radicar solicitud');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedRequest) return;

    try {
      setSubmitting(true);
      await apiClient.patch(
        `/operations/pqrs/${selectedRequest.id}`,
        {
          status: resolveStatus,
          resolutionNotes,
        },
        token,
      );

      setSelectedRequest(null);
      setResolutionNotes('');
      await loadData();
    } catch (err: any) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Atención al Vecino y Fidelización
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Gestión de PQRS
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Sede Chapinero • Radicado y seguimiento de Peticiones, Quejas, Reclamos y Sugerencias
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add_comment</span>
          <span>Radicar Nueva PQRS</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        <div className="p-4 border-b border-surface-container flex items-center justify-between">
          <h3 className="text-xs font-bold text-on-surface uppercase">
            Casos Registrados ({requests.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando solicitudes de clientes...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            No hay solicitudes o quejas registradas actualmente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low border-b border-surface-container text-on-surface-variant uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Radicado</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Cliente / Contacto</th>
                  <th className="py-3 px-4">Descripción del Caso</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Atendido Por</th>
                  {canResolve && <th className="py-3 px-4 text-right">Acción</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-[11px] text-primary">
                      {r.ticket_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-[10px] font-bold text-on-surface">
                        {r.request_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-on-surface">
                      {r.customer_name}
                      <span className="block text-[10px] font-normal text-on-surface-variant">
                        {r.customer_contact}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-on-surface max-w-xs">
                      <p className="line-clamp-2">{r.description}</p>
                      {r.resolution_notes && (
                        <p className="text-[10px] text-success font-semibold mt-0.5 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">check_circle</span>
                          <span>{r.resolution_notes}</span>
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          r.status === 'RECIBIDA'
                            ? 'bg-warning/15 text-warning'
                            : r.status === 'EN_GESTION'
                            ? 'bg-primary/15 text-primary'
                            : 'bg-success/15 text-success'
                        }`}
                      >
                        {r.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant">{r.users.full_name}</td>
                    {canResolve && (
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedRequest(r);
                            setResolveStatus(r.status);
                            setResolutionNotes(r.resolution_notes || '');
                          }}
                          className="px-3 py-1 rounded-xl bg-surface-container-low hover:bg-surface-container text-[11px] font-bold text-on-surface transition-all"
                        >
                          Gestionar
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Radicar Solicitud */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <h2 className="text-lg font-extrabold text-on-surface">Radicar Solicitud PQRS</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Registra la petición o sugerencia del cliente para brindarle oportuna respuesta.
            </p>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                    Tipo de Solicitud
                  </label>
                  <select
                    value={requestType}
                    onChange={(e: any) => setRequestType(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                  >
                    <option value="PETICION">Petición (Producto nuevo)</option>
                    <option value="SUGERENCIA">Sugerencia de mejora</option>
                    <option value="QUEJA">Queja de atención</option>
                    <option value="RECLAMO">Reclamo por producto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="ej. Don Germán"
                    className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Teléfono / Contacto
                </label>
                <input
                  type="text"
                  required
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="ej. 3125849102 o Cra 13 # 65-10"
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Detalle del Requerimiento
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalla lo que solicita o comenta el cliente del barrio..."
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || !customerName || !description}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {submitting ? 'Radicando...' : 'Radicar Caso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gestionar Solicitud */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <h2 className="text-lg font-extrabold text-on-surface">Gestionar Caso {selectedRequest.ticket_code}</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Cliente: <strong>{selectedRequest.customer_name}</strong> ({selectedRequest.request_type})
            </p>

            <form onSubmit={handleResolveSubmit} className="mt-4 flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Nuevo Estado
                </label>
                <select
                  value={resolveStatus}
                  onChange={(e: any) => setResolveStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                >
                  <option value="RECIBIDA">RECIBIDA</option>
                  <option value="EN_GESTION">EN GESTIÓN</option>
                  <option value="RESUELTA">RESUELTA</option>
                  <option value="CERRADA">CERRADA</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Notas de Resolución / Respuesta
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Indica la acción tomada (ej. Se incluyó el producto en el nuevo pedido de Diana)..."
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all"
                >
                  {submitting ? 'Actualizando...' : 'Guardar Estado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
