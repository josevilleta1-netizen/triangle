import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { Employee } from '../types/operations';

export const EmployeesView: React.FC = () => {
  const { token } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Nuevo / Editar Empleado
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [docNumber, setDocNumber] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [position, setPosition] = useState<string>('Cajero de Mostrador');
  const [phone, setPhone] = useState<string>('');
  const [hireDate, setHireDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [emergencyContact, setEmergencyContact] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await apiClient.get<Employee[]>('/operations/employees', token);
      setEmployees(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const openCreateModal = () => {
    setEditingEmployee(null);
    setDocNumber('');
    setFullName('');
    setPosition('Cajero de Mostrador');
    setPhone('');
    setHireDate(new Date().toISOString().slice(0, 10));
    setEmergencyContact('');
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setDocNumber(emp.document_number);
    setFullName(emp.full_name);
    setPosition(emp.position);
    setPhone(emp.phone);
    setHireDate(new Date(emp.hire_date).toISOString().slice(0, 10));
    setEmergencyContact(emp.emergency_contact || '');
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
        documentNumber: docNumber,
        fullName,
        position,
        phone,
        hireDate,
        emergencyContact,
      };
      if (editingEmployee) {
        await apiClient.patch(`/operations/employees/${editingEmployee.id}`, payload, token);
      } else {
        await apiClient.post('/operations/employees', payload, token);
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al guardar empleado');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Talento Humano y Operación
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Personal y Empleados
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Sede Chapinero • Registro de colaboradores, cargos y contactos de emergencia
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Registrar Colaborador</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        <div className="p-4 border-b border-surface-container flex items-center justify-between">
          <h3 className="text-xs font-bold text-on-surface uppercase">
            Colaboradores Activos ({employees.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando nómina de colaboradores...
          </div>
        ) : employees.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            No hay empleados registrados actualmente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low border-b border-surface-container text-on-surface-variant uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4">Nombre Completo</th>
                  <th className="py-3 px-4">Cargo</th>
                  <th className="py-3 px-4">Teléfono</th>
                  <th className="py-3 px-4">Fecha Ingreso</th>
                  <th className="py-3 px-4">Contacto Emergencia</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-[11px] text-on-surface">
                      {emp.document_number}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-on-surface">{emp.full_name}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-[10px]">
                        {emp.position}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant font-medium">{emp.phone}</td>
                    <td className="py-3.5 px-4 text-on-surface-variant">
                      {new Date(emp.hire_date).toLocaleDateString('es-CO')}
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant">
                      {emp.emergency_contact || 'No especificado'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openEditModal(emp)}
                        className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-[11px] font-bold transition-all inline-flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[14px]">edit</span>
                        <span>Editar</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Registrar Empleado */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-cloud-ambient p-6 border border-surface-container/30">
            <h2 className="text-lg font-extrabold text-on-surface">
              {editingEmployee ? 'Editar Colaborador' : 'Nuevo Colaborador'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Ingresa los datos del empleado para gestión de turnos y RRHH.
            </p>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-danger/10 text-danger text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Número de Cédula / Documento
                </label>
                <input
                  type="text"
                  required
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  placeholder="ej. 1018492043"
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ej. Andrés Felipe Moreno"
                  className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                    Cargo
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                  >
                    <option value="Cajero de Mostrador">Cajero de Mostrador</option>
                    <option value="Encargado de Bodega">Encargado de Bodega</option>
                    <option value="Administrador de Tienda">Administrador de Tienda</option>
                    <option value="Auxiliar de Aseo y Góndolas">Auxiliar de Aseo y Góndolas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="ej. 3154829103"
                    className="w-full px-3 py-2 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase mb-1">
                  Contacto de Emergencia (Nombre y Teléfono)
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="ej. Mamá - Rosa Pérez: 3209841234"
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
                  disabled={submitting || !docNumber || !fullName}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all disabled:opacity-40"
                >
                  {submitting ? 'Guardando...' : 'Registrar Colaborador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
