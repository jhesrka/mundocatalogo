import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdEdit, MdSearch, MdBusiness, MdPhone, MdEmail,
  MdClose, MdShoppingBag, MdAttachMoney, MdRefresh,
  MdChevronLeft, MdChevronRight, MdPerson,
} from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const PAGE_SIZE = 10;

export default function ProveedoresPage() {
  const { fmt } = useStoreConfig();
  const [proveedores, setProveedores] = useState([]);
  const [pagination, setPagination]   = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading]         = useState(true);
  const [saving, setSaving]           = useState(false);
  const [filters, setFilters]         = useState({ busqueda: '', page: 1, limit: PAGE_SIZE });
  const [modal, setModal]             = useState(false);
  const [editing, setEditing]         = useState(null);
  const [form, setForm]               = useState({
    nombre: '', ruc_nit: '', email: '', telefono: '', direccion: '', contacto_nombre: '', notas: '',
  });

  const cargar = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters);
      const { data } = await api.get(`/proveedores?${params}`);
      setProveedores(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar proveedores'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, [filters.page, filters.busqueda]);

  const abrirModal = (prov = null) => {
    setEditing(prov);
    setForm(prov
      ? { nombre: prov.nombre, ruc_nit: prov.ruc_nit || '', email: prov.email || '',
          telefono: prov.telefono || '', direccion: prov.direccion || '',
          contacto_nombre: prov.contacto_nombre || '', notas: prov.notas || '' }
      : { nombre: '', ruc_nit: '', email: '', telefono: '', direccion: '', contacto_nombre: '', notas: '' }
    );
    setModal(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/proveedores/${editing.id}`, form);
        toast.success('Proveedor actualizado');
      } else {
        await api.post('/proveedores', form);
        toast.success('Proveedor creado');
      }
      setModal(false);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const totalProveedores = Number(pagination.total) || 0;
  const currentPage = Number(pagination.page) || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const showingFrom = totalProveedores === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalProveedores);

  const ordenesVista = proveedores.reduce((acc, p) => acc + Number(p.total_compras || 0), 0);
  const compradoVista = proveedores.reduce((acc, p) => acc + parseFloat(p.total_comprado || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdBusiness className="text-xl" />
            </span>
            <span>Proveedores</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Directorio de proveedores, contactos comerciales y volumen de compras.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargar}
            title="Actualizar proveedores"
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5"
          >
            <MdRefresh className="text-lg" />
          </button>
          <button onClick={() => abrirModal()} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
            <MdAdd className="text-xl" /> Nuevo Proveedor
          </button>
        </div>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdBusiness className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Proveedores registrados</p>
            <p className="text-xl font-extrabold text-slate-800">{totalProveedores}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdShoppingBag className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Órdenes (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{ordenesVista}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdAttachMoney className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total comprado (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{fmt(compradoVista)}</p>
          </div>
        </div>
      </div>

      {/* Buscador */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            className="input pl-10 pr-9 w-full"
            placeholder="Buscar por nombre, RUC o email..."
            value={filters.busqueda}
            onChange={e => setFilters(p => ({ ...p, busqueda: e.target.value, page: 1 }))}
          />
          {filters.busqueda && (
            <button
              type="button"
              onClick={() => setFilters(p => ({ ...p, busqueda: '', page: 1 }))}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <MdClose className="text-base" />
            </button>
          )}
        </div>
      </div>

      {/* Listado + Paginación */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center items-center py-20 gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400">Cargando proveedores...</p>
        </div>
      ) : proveedores.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm text-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <MdBusiness className="text-3xl" />
          </div>
          <p className="font-semibold text-slate-700">
            No hay proveedores{filters.busqueda ? ' que coincidan con tu búsqueda' : ' registrados'}
          </p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            {filters.busqueda
              ? 'Intenta con otro término o limpia el buscador.'
              : 'Registra tu primer proveedor para gestionar compras y reposiciones.'}
          </p>
          {filters.busqueda ? (
            <button
              type="button"
              onClick={() => setFilters(p => ({ ...p, busqueda: '', page: 1 }))}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Limpiar búsqueda
            </button>
          ) : (
            <button
              type="button"
              onClick={() => abrirModal()}
              className="btn-primary inline-flex items-center gap-1.5 text-sm px-4 py-2"
            >
              <MdAdd /> Agregar proveedor
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {proveedores.map(p => (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-xs">
                        <MdBusiness className="text-xl" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-800 truncate">{p.nombre}</h3>
                        <p className="text-xs font-mono text-slate-400">{p.codigo || 'Sin código'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => abrirModal(p)}
                      title="Editar proveedor"
                      className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition flex-shrink-0"
                    >
                      <MdEdit className="text-base" />
                    </button>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    {p.ruc_nit && (
                      <p className="flex items-center justify-between bg-slate-50 rounded-lg px-2.5 py-1.5">
                        <span className="text-slate-400">RUC/NIT</span>
                        <span className="font-mono font-semibold text-slate-700">{p.ruc_nit}</span>
                      </p>
                    )}
                    {p.email && (
                      <p className="flex items-center gap-2 truncate">
                        <MdEmail className="text-indigo-500 text-sm flex-shrink-0" />
                        <span className="truncate">{p.email}</span>
                      </p>
                    )}
                    {p.telefono && (
                      <p className="flex items-center gap-2">
                        <MdPhone className="text-emerald-500 text-sm flex-shrink-0" />
                        <span>{p.telefono}</span>
                      </p>
                    )}
                    {p.contacto_nombre && (
                      <p className="flex items-center gap-2">
                        <MdPerson className="text-amber-500 text-sm flex-shrink-0" />
                        <span>{p.contacto_nombre}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                  <div className="bg-slate-50/80 rounded-xl p-2.5 text-center">
                    <p className="text-lg font-extrabold text-indigo-700">{p.total_compras || 0}</p>
                    <p className="text-[11px] text-slate-400">Órdenes</p>
                  </div>
                  <div className="bg-slate-50/80 rounded-xl p-2.5 text-center">
                    <p className="text-sm font-extrabold text-emerald-700 mt-0.5">{fmt(p.total_comprado)}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Total comprado</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Paginación (10 por página) */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
              <span className="font-semibold text-slate-700">{totalProveedores}</span> proveedores
            </p>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  <MdChevronLeft className="text-base" /> Anterior
                </button>

                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFilters(p => ({ ...p, page: n }))}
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
                  disabled={currentPage >= totalPages}
                  onClick={() => setFilters(p => ({ ...p, page: Math.min(totalPages, p.page + 1) }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  Siguiente <MdChevronRight className="text-base" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div
          onClick={() => setModal(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdBusiness className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">{editing ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h2>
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
            <form onSubmit={guardar} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Nombre / Empresa <span className="text-red-500">*</span></label>
                <input
                  className="input w-full"
                  required
                  value={form.nombre}
                  onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">RUC / NIT</label>
                  <input
                    className="input w-full"
                    value={form.ruc_nit}
                    onChange={e => setForm(p => ({ ...p, ruc_nit: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Teléfono</label>
                  <input
                    className="input w-full"
                    value={form.telefono}
                    onChange={e => setForm(p => ({ ...p, telefono: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Email</label>
                  <input
                    type="email"
                    className="input w-full"
                    value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Persona de contacto</label>
                  <input
                    className="input w-full"
                    value={form.contacto_nombre}
                    onChange={e => setForm(p => ({ ...p, contacto_nombre: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Dirección</label>
                  <input
                    className="input w-full"
                    value={form.direccion}
                    onChange={e => setForm(p => ({ ...p, direccion: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Notas</label>
                  <textarea
                    className="input w-full h-20 resize-none"
                    value={form.notas}
                    onChange={e => setForm(p => ({ ...p, notas: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="btn-primary px-5 py-2.5 text-sm gap-2">
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
