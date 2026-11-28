import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';

export interface CustomerItem {
  id: string;
  document_number: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  credit_limit: number;
  current_debt: number;
  is_active: boolean;
  created_at: string;
}

export const CustomersView: React.FC = () => {
  const { token } = useAuth();
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  // Modal Nuevo / Editar Cliente
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [documentNumber, setDocumentNumber] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [creditLimit, setCreditLimit] = useState<string>('50000');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await apiClient.get<CustomerItem[]>('/pos/customers', token);
      setCustomers(data);
    } catch (err: any) {
      console.error('Error al cargar clientes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [token]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setDocumentNumber('');
    setFullName('');
    setPhone('');
    setAddress('');
    setCreditLimit('');
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (c: CustomerItem) => {
    setEditingCustomer(c);
    setDocumentNumber(c.document_number);
    setFullName(c.full_name);
    setPhone(c.phone || '');
    setAddress(c.address || '');
    setCreditLimit(String(Number(c.credit_limit || 0)));
    setError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setSubmitting(true);
      setError(null);
      const payload = {
        documentNumber,
        fullName,
        phone: phone || undefined,
        address: address || undefined,
        creditLimit: Number(creditLimit) || 0,
      };

      if (editingCustomer) {
        await apiClient.patch(`/pos/customers/${editingCustomer.id}`, payload, token);
      } else {
        await apiClient.post('/pos/customers', payload, token);
      }

      setIsModalOpen(false);
      await loadCustomers();
    } catch (err: any) {
      setError(err.message || 'Error al guardar cliente');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.full_name.toLowerCase().includes(search.toLowerCase()) ||
      c.document_number.includes(search) ||
      (c.phone && c.phone.includes(search)),
  );

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Cartera y Fidelización de Vecinos
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Gestión de Clientes y Fiados
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Registro de vecinos, cupos máximos de crédito y control de saldos pendientes
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Registrar Nuevo Cliente</span>
        </button>
      </div>

      {/* Buscador y Resumen */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-3xl shadow-cloud-ambient border border-surface-container/30">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            placeholder="Buscar por nombre, documento o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <span className="text-xs font-bold text-on-surface-variant px-2">
          Total: {filteredCustomers.length} clientes
        </span>
      </div>

      {/* Lista de Clientes */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando cartera de clientes...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            No se encontraron clientes registrados.
          </div>
        ) : (
          <div className="divide-y divide-surface-container">
            {filteredCustomers.map((c) => {
              const currentDebt = Number(c.current_debt || 0);
              const creditLimitVal = Number(c.credit_limit || 0);
              const availableCredit = Math.max(0, creditLimitVal - currentDebt);

              return (
                <div key={c.id} className="p-5 flex items-center justify-between hover:bg-surface-container-low/40 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-surface-container text-primary font-bold flex items-center justify-center text-base">
                      {c.full_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-on-surface">{c.full_name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono">
                          Doc: {c.document_number}
                        </span>
                      </div>
                      <span className="text-xs text-on-surface-variant flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">call</span>
                          <span>{c.phone || 'Sin teléfono'}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">location_on</span>
                          <span>{c.address || 'Sin dirección'}</span>
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs">
                        <span className="text-on-surface-variant">Deuda actual: </span>
                        <span className={`font-black ${currentDebt > 0 ? 'text-warning' : 'text-on-surface'}`}>
                          ${currentDebt.toLocaleString('es-CO')}
                        </span>
                      </div>
                      <div className="text-[10px] text-on-surface-variant">
                        Cupo: ${creditLimitVal.toLocaleString('es-CO')} (Disp: ${availableCredit.toLocaleString('es-CO')})
                      </div>
                    </div>
                    <button
                      onClick={() => openEditModal(c)}
                      className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-[11px] font-bold transition-all flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      <span>Editar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Nuevo Cliente */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-on-surface">
                {editingCustomer ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Número de Documento / Cédula
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ej. 1018492019"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Teléfono Celular
                  </label>
                  <input
                    type="tel"
                    placeholder="3101234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. Doña Gladys Martínez"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Dirección de Residencia / Negocio
                </label>
                <input
                  type="text"
                  placeholder="ej. Calle 64 # 11-20 Apto 201"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Cupo Límite de Crédito Fiado ($ COP)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="ej. 50000"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-on-surface-variant hover:bg-surface-container-low"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-50"
                >
                  {submitting ? 'Guardando...' : 'Guardar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
