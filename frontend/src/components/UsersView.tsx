import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { SystemUser } from '../types/auth';
import { Employee } from '../types/operations';

export const UsersView: React.FC = () => {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Crear / Editar Usuario
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [roleId, setRoleId] = useState<'ADMINISTRADOR' | 'CAJERO' | 'ALMACENISTA'>('CAJERO');
  const [posPin, setPosPin] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [usersData, empData] = await Promise.all([
        apiClient.get<SystemUser[]>('/auth/users', token),
        apiClient.get<Employee[]>('/operations/employees', token).catch(() => []),
      ]);
      setUsers(usersData);
      setEmployees(empData);
    } catch (err: any) {
      console.error('Error al cargar usuarios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const openCreateModal = () => {
    setEditingUser(null);
    setSelectedEmployeeId('');
    setEmail('');
    setUsername('');
    setFullName('');
    setPassword('');
    setRoleId('CAJERO');
    setPosPin('');
    setIsActive(true);
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (u: SystemUser) => {
    setEditingUser(u);
    setSelectedEmployeeId('');
    setEmail(u.email);
    setUsername(u.username);
    setFullName(u.fullName);
    setPassword('');
    setRoleId(u.role);
    setPosPin('');
    setIsActive(u.isActive);
    setError(null);
    setIsModalOpen(true);
  };

  const handleEmployeeSelect = (empId: string) => {
    setSelectedEmployeeId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setFullName(emp.full_name);
      if (!username) {
        const suggested = emp.full_name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .split(' ')
          .slice(0, 2)
          .join('.');
        setUsername(suggested);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setSubmitting(true);
      setError(null);

      if (editingUser) {
        await apiClient.patch(
          `/auth/users/${editingUser.id}`,
          {
            email,
            username,
            fullName,
            roleId,
            isActive,
            ...(password.trim() ? { password } : {}),
            ...(posPin.trim() ? { posPin } : {}),
          },
          token,
        );
      } else {
        await apiClient.post(
          '/auth/users',
          {
            email,
            username,
            fullName,
            password,
            roleId,
            posPin: posPin.trim() || undefined,
          },
          token,
        );
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al guardar usuario');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Control de Accesos y Seguridad
          </span>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            Gestión de Usuarios y Roles
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Crea o edita cajeros, almacenistas y administradores (puedes vincularlos desde el personal registrado)
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-xs font-bold shadow-cloud-hover hover:bg-primary transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Crear Nuevo Usuario</span>
        </button>
      </div>

      {/* Listado de Usuarios */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-cloud-ambient border border-surface-container/30 overflow-hidden">
        <div className="p-4 border-b border-surface-container flex items-center justify-between">
          <h3 className="text-xs font-bold text-on-surface uppercase">
            Usuarios en el Sistema ({users.length})
          </h3>
          <span className="text-xs text-on-surface-variant font-medium">
            Sesión iniciada como: <span className="font-bold text-on-surface">{currentUser?.username}</span>
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-on-surface-variant">
            Cargando directorio de usuarios...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">
            No hay usuarios registrados en el sistema.
          </div>
        ) : (
          <div className="divide-y divide-surface-container">
            {users.map((u) => (
              <div key={u.id} className="p-5 flex items-center justify-between hover:bg-surface-container-low/40 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-surface-container text-primary font-bold flex items-center justify-center text-base">
                    {u.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-on-surface">{u.fullName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                        {u.roleName}
                      </span>
                      {!u.isActive && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-danger/10 text-danger font-bold">
                          Inactivo
                        </span>
                      )}
                      {u.id === currentUser?.id && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-success/10 text-success font-bold">
                          Tu cuenta
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      @{u.username} • {u.email}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-on-surface flex items-center gap-1 justify-end">
                      <span className="material-symbols-outlined text-[15px] text-primary">pin</span>
                      {u.hasPinConfigured ? 'PIN Activo' : 'Sin PIN'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant">
                      Creado: {new Date(u.createdAt).toLocaleDateString('es-CO')}
                    </span>
                  </div>
                  <button
                    onClick={() => openEditModal(u)}
                    className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-[11px] font-bold transition-all flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">edit</span>
                    <span>Editar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Usuario */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-on-surface">
                {editingUser ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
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
              {!editingUser && employees.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-primary uppercase mb-1">
                    Vincular desde Personal Registrado (Opcional)
                  </label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => handleEmployeeSelect(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="">-- Seleccionar colaborador o ingresar manualmente --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.position})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. Carlos Mendoza"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Usuario
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="cajero1"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="cajero@triangle.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    {editingUser ? 'Nueva Contraseña (opcional)' : 'Contraseña'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    {editingUser ? 'Nuevo PIN (4 dígitos, opcional)' : 'PIN Terminal (4 dígitos)'}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="1234"
                    value={posPin}
                    onChange={(e) => setPosPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 text-center tracking-widest font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    Rol y Nivel de Acceso
                  </label>
                  <select
                    value={roleId}
                    onChange={(e) => setRoleId(e.target.value as any)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="CAJERO">Cajero / Operador POS</option>
                    <option value="ALMACENISTA">Almacenista / Inventario</option>
                    <option value="ADMINISTRADOR">Administrador General</option>
                  </select>
                </div>

                {editingUser && (
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                      Estado de Cuenta
                    </label>
                    <select
                      value={isActive ? 'true' : 'false'}
                      onChange={(e) => setIsActive(e.target.value === 'true')}
                      className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="true">Activo</option>
                      <option value="false">Inactivo (Bloqueado)</option>
                    </select>
                  </div>
                )}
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
                  {submitting ? 'Guardando...' : editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
