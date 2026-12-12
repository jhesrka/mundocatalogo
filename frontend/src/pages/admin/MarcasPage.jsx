import { useEffect, useState } from 'react';
import {
  MdAdd, MdEdit, MdDelete, MdSearch, MdBrandingWatermark,
  MdClose, MdCheckCircle, MdCancel, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const EMPTY = { nombre: '', slug: '', descripcion: '', activo: 1 };
const PAGE_SIZE = 6;

export default function MarcasPage() {
  const [marcas, setMarcas]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [busqueda, setBusqueda]   = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todas'); // 'todas' | 'activas' | 'inactivas'
  const [page, setPage]           = useState(1);
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(EMPTY);
  const [editId, setEditId]       = useState(null);
  const [saving, setSaving]       = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/marcas');
      setMarcas(data.data || data || []);
    } catch { toast.error('Error al cargar marcas'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const openNew = () => { setForm(EMPTY); setEditId(null); setModal(true); };
  const openEdit = (m) => {
    setForm({ nombre: m.nombre, slug: m.slug || '', descripcion: m.descripcion || '', activo: m.activo ?? 1 });
    setEditId(m.id);
    setModal(true);
  };

  const handleSlug = (nombre) => {
    const slug = nombre.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    setForm(f => ({ ...f, nombre, slug }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) { toast.error('El nombre es requerido'); return; }
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/marcas/${editId}`, form);
        toast.success('Marca actualizada');
      } else {
        await api.post('/marcas', form);
        toast.success('Marca creada');
      }
      setModal(false);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, nombre) => {
    if (!window.confirm(`¿Eliminar la marca "${nombre}"?`)) return;
    try {
      await api.delete(`/marcas/${id}`);
      toast.success('Marca eliminada');
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se puede eliminar');
    }
  };

  const totalMarcas = marcas.length;
  const activasCount = marcas.filter(m => Number(m.activo) === 1).length;
  const inactivasCount = totalMarcas - activasCount;

  const filtradas = marcas.filter((m) => {
    const matchText =
      m.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
      m.slug?.toLowerCase().includes(busqueda.toLowerCase());
    if (!matchText) return false;
    if (estadoFiltro === 'activas') return Number(m.activo) === 1;
    if (estadoFiltro === 'inactivas') return Number(m.activo) !== 1;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtradas.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginadas = filtradas.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = filtradas.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, filtradas.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdBrandingWatermark className="text-xl" />
            </span>
            <span>Marcas</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Administra el catálogo de fabricantes y marcas visibles en tu tienda.
          </p>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nueva Marca
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdBrandingWatermark className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total de marcas</p>
            <p className="text-xl font-extrabold text-slate-800">{totalMarcas}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Activas</p>
            <p className="text-xl font-extrabold text-slate-800">{activasCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center flex-shrink-0">
            <MdCancel className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Inactivas</p>
            <p className="text-xl font-extrabold text-slate-800">{inactivasCount}</p>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda + Filtros rápidos */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar marca por nombre o slug..."
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPage(1); }}
            className="input pl-10 pr-9 w-full"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => { setBusqueda(''); setPage(1); }}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
            >
              <MdClose className="text-base" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl self-start sm:self-auto">
          {[
            { id: 'todas', label: `Todas (${totalMarcas})` },
            { id: 'activas', label: `Activas (${activasCount})` },
            { id: 'inactivas', label: `Inactivas (${inactivasCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setEstadoFiltro(f.id); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                estadoFiltro === f.id
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla + Paginación */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Cargando marcas...</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="text-center py-16 px-4 text-slate-400">
            <MdBrandingWatermark className="text-5xl mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">
              No hay marcas{busqueda ? ' que coincidan con tu búsqueda' : ' registradas'}
            </p>
            {(busqueda || estadoFiltro !== 'todas') && (
              <button
                type="button"
                onClick={() => { setBusqueda(''); setEstadoFiltro('todas'); setPage(1); }}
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
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Marca</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Slug</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Descripción</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginadas.map((m) => (
                    <tr key={m.id} className="group hover:bg-slate-50/80 transition-colors">
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-xs">
                            {m.nombre?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold text-slate-800 truncate">{m.nombre}</span>
                            <span className="md:hidden text-[11px] font-mono text-slate-400">{m.slug || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell">
                        <code className="text-xs font-mono bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-lg text-slate-600">
                          {m.slug || '—'}
                        </code>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell max-w-xs">
                        <span className="text-sm text-slate-500 line-clamp-1">
                          {m.descripcion || <span className="text-slate-300">Sin descripción</span>}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-4">
                        {Number(m.activo) === 1 ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Activa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            Inactiva
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => openEdit(m)}
                            title="Editar marca"
                            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-xl transition"
                          >
                            <MdEdit className="text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m.id, m.nombre)}
                            title="Eliminar marca"
                            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-xl transition"
                          >
                            <MdDelete className="text-base" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer de Paginación (6 por página) */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{filtradas.length}</span> marcas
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
                  <MdBrandingWatermark className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">
                  {editId ? 'Editar Marca' : 'Nueva Marca'}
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
                <label className="label">Nombre *</label>
                <input
                  className="input w-full"
                  value={form.nombre}
                  onChange={e => handleSlug(e.target.value)}
                  placeholder="Ej. Samsung"
                  required
                />
              </div>
              <div>
                <label className="label">Slug</label>
                <input
                  className="input w-full font-mono text-sm"
                  value={form.slug}
                  onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                  placeholder="samsung"
                />
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea
                  className="input w-full resize-none"
                  rows={3}
                  value={form.descripcion}
                  onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                  placeholder="Descripción opcional..."
                />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="activo"
                  checked={!!form.activo}
                  onChange={e => setForm(f => ({ ...f, activo: e.target.checked ? 1 : 0 }))}
                  className="w-4 h-4 accent-indigo-600"
                />
                <label htmlFor="activo" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Marca activa en la tienda
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium">
                  Cancelar
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 btn-primary justify-center py-2.5 text-sm gap-2">
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : editId ? 'Actualizar' : 'Crear Marca'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
