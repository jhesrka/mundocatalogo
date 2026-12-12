import { useEffect, useState } from 'react';
import {
  MdAdd, MdEdit, MdPeople, MdAdminPanelSettings, MdLock,
  MdSearch, MdClose, MdCheckCircle, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const ROLES = ['admin', 'supervisor', 'vendedor', 'almacen'];
const ROL_COLOR = {
  admin:      'bg-purple-50 text-purple-700 border-purple-200/70',
  supervisor: 'bg-blue-50 text-blue-700 border-blue-200/70',
  vendedor:   'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  almacen:    'bg-amber-50 text-amber-700 border-amber-200/70',
};
const EMPTY = { nombre: '', email: '', password: '', rol: 'vendedor', activo: 1 };
const PAGE_SIZE = 10;

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [rolFiltro, setRolFiltro] = useState('todos');
  const [page, setPage]         = useState(1);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(EMPTY);
  const [editId, setEditId]     = useState(null);
  const [saving, setSaving]     = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/usuarios');
      setUsuarios(data.data || []);
    } catch { toast.error('Error al cargar usuarios'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const openNew  = () => { setForm(EMPTY); setEditId(null); setModal(true); };
  const openEdit = (u) => {
    setForm({ nombre: u.nombre, email: u.email, password: '', rol: u.rol, activo: u.activo ?? 1 });
    setEditId(u.id);
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.nombre || !form.email) { toast.error('Nombre y email son requeridos'); return; }
    if (!editId && !form.password)   { toast.error('La contraseña es requerida'); return; }
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/usuarios/${editId}`, { nombre: form.nombre, rol: form.rol, activo: form.activo });
        toast.success('Usuario actualizado');
      } else {
        await api.post('/usuarios', form);
        toast.success('Usuario creado');
      }
      setModal(false);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const totalUsuarios = usuarios.length;
  const activosCount = usuarios.filter(u => Number(u.activo) === 1).length;
  const adminsCount = usuarios.filter(u => u.rol === 'admin').length;

  const q = busqueda.trim().toLowerCase();
  const filtrados = usuarios.filter((u) => {
    const matchText = !q ||
      u.nombre?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q);
    if (!matchText) return false;
    if (rolFiltro !== 'todos' && u.rol !== rolFiltro) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginados = filtrados.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = filtrados.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, filtrados.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdAdminPanelSettings className="text-xl" />
            </span>
            <span>Usuarios del Sistema</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Administra accesos, roles y permisos del equipo administrativo.
          </p>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nuevo Usuario
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdPeople className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total usuarios</p>
            <p className="text-xl font-extrabold text-slate-800">{totalUsuarios}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Activos</p>
            <p className="text-xl font-extrabold text-slate-800">{activosCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
            <MdAdminPanelSettings className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Administradores</p>
            <p className="text-xl font-extrabold text-slate-800">{adminsCount}</p>
          </div>
        </div>
      </div>

      {/* Buscador + Filtro por rol */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar por nombre o email..."
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPage(1); }}
            className="input pl-10 pr-9 w-full"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => { setBusqueda(''); setPage(1); }}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <MdClose className="text-base" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl self-start lg:self-auto">
          {['todos', ...ROLES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { setRolFiltro(r); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                rolFiltro === r
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {r === 'todos' ? 'Todos' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla + Paginación */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Cargando usuarios...</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="text-center py-16 px-4 text-slate-400">
            <MdPeople className="text-5xl mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No se encontraron usuarios</p>
            {(busqueda || rolFiltro !== 'todos') && (
              <button
                type="button"
                onClick={() => { setBusqueda(''); setRolFiltro('todos'); setPage(1); }}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Restablecer filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/90 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Usuario</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Email</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Rol</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Último acceso</th>
                    <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginados.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0 shadow-xs">
                            {u.nombre?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold text-slate-800 truncate">{u.nombre}</span>
                            <span className="sm:hidden text-xs text-slate-400 truncate block">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-slate-600 hidden sm:table-cell">{u.email}</td>
                      <td className="px-3 sm:px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border capitalize ${ROL_COLOR[u.rol] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {u.rol}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-4">
                        {u.activo ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            Inactivo
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-slate-400 hidden md:table-cell">
                        {u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleDateString('es-PE') : 'Nunca'}
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          title="Editar usuario"
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-xl transition"
                        >
                          <MdEdit className="text-base" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer de Paginación (10 por página) */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{filtrados.length}</span> usuarios
              </p>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    <MdChevronLeft className="text-base" /> Anterior
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                        n === currentPage
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    Siguiente <MdChevronRight className="text-base" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div
          onClick={() => setModal(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdAdminPanelSettings className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">
                  {editId ? 'Editar Usuario' : 'Nuevo Usuario'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModal(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Nombre completo *</label>
                <input
                  className="input w-full"
                  value={form.nombre}
                  onChange={e => upd('nombre', e.target.value)}
                  placeholder="Nombre del usuario"
                  required
                />
              </div>
              {!editId && (
                <div>
                  <label className="label">Email *</label>
                  <input
                    type="email"
                    className="input w-full"
                    value={form.email}
                    onChange={e => upd('email', e.target.value)}
                    placeholder="correo@empresa.com"
                    required
                  />
                </div>
              )}
              {!editId && (
                <div>
                  <label className="label flex items-center gap-1"><MdLock className="text-sm" /> Contraseña *</label>
                  <input
                    type="password"
                    className="input w-full"
                    value={form.password}
                    onChange={e => upd('password', e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                  />
                </div>
              )}
              <div>
                <label className="label">Rol</label>
                <select className="select w-full capitalize" value={form.rol} onChange={e => upd('rol', e.target.value)}>
                  {ROLES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="uactivo"
                  checked={!!form.activo}
                  onChange={e => upd('activo', e.target.checked ? 1 : 0)}
                  className="w-4 h-4 accent-indigo-600"
                />
                <label htmlFor="uactivo" className="text-sm font-medium text-slate-700 cursor-pointer">Usuario activo</label>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn-primary justify-center py-2.5 text-sm gap-2"
                >
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : editId ? 'Actualizar' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
