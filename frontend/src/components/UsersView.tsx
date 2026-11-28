import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { SystemUser } from '../types/auth';

export const UsersView: React.FC = () => {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal Nuevo Usuario
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [roleId, setRoleId] = useState<'ADMINISTRADOR' | 'CAJERO' | 'ALMACENISTA'>('CAJERO');
  const [posPin, setPosPin] = useState<string>('1234');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await apiClient.get<SystemUser[]>('/auth/users', token);
      setUsers(data);
    } catch (err: any) {
      console.error('Error al cargar usuarios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      setSubmitting(true);
      setError(null);
      await apiClient.post(
        '/auth/users',
        {
          email,
          username,
          fullName,
          password,
          roleId,
          posPin: posPin || undefined,
        },
        token,
      );

      setIsModalOpen(false);
      setEmail('');
      setUsername('');
      setFullName('');
      setPassword('');
      setPosPin('1234');
      await loadUsers();
    } catch (err: any) {
      setError(err.message || 'Error al crear usuario');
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
            Crea cajeros, almacenistas o administradores con contraseña y PIN de terminal POS
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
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
            Usuarios Activos en el Sistema ({users.length})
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

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-on-surface flex items-center gap-1 justify-end">
                      <span className="material-symbols-outlined text-[15px] text-primary">pin</span>
                      {u.hasPinConfigured ? 'PIN Activo' : 'Sin PIN'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant">
                      Creado: {new Date(u.createdAt).toLocaleDateString('es-CO')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Nuevo Usuario */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-3xl p-6 shadow-cloud-ambient border border-surface-container/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-on-surface">Registrar Nuevo Usuario</h3>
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
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                    PIN Terminal (4 dígitos)
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="1234"
                    value={posPin}
                    onChange={(e) => setPosPin(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 text-center tracking-widest font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase mb-1">
                  Rol y Nivel de Acceso
                </label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="CAJERO">Cajero / Operador POS (Ventas, Caja y Clientes)</option>
                  <option value="ALMACENISTA">Almacenista (Catálogo, Inventario y Compras)</option>
                  <option value="ADMINISTRADOR">Administrador General (Control Total)</option>
                </select>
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
                  {submitting ? 'Creando...' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
