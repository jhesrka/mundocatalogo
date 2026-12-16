import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdEdit, MdDelete, MdExpandMore, MdExpandLess,
  MdCategory, MdSearch, MdClose, MdAccountTree, MdLayers,
  MdChevronLeft, MdChevronRight, MdUnfoldMore, MdUnfoldLess,
} from 'react-icons/md';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const PAGE_SIZE = 10;

function matchTree(node, query, estadoFiltro) {
  const q = query.trim().toLowerCase();
  const selfMatchText = !q ||
    node.nombre?.toLowerCase().includes(q) ||
    node.descripcion?.toLowerCase().includes(q);
  const selfMatchStatus =
    estadoFiltro === 'todas' ||
    (estadoFiltro === 'activas' && Number(node.activo) === 1) ||
    (estadoFiltro === 'inactivas' && Number(node.activo) !== 1);

  const filteredChildren = (node.children || [])
    .map((ch) => matchTree(ch, query, estadoFiltro))
    .filter(Boolean);

  if ((selfMatchText && selfMatchStatus) || filteredChildren.length > 0) {
    return {
      ...node,
      children: filteredChildren,
      _forceExpand: Boolean(q) && filteredChildren.length > 0,
    };
  }
  return null;
}

export default function CategoriasPage() {
  const [arbol, setArbol]       = useState([]);
  const [flat, setFlat]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todas'); // 'todas' | 'activas' | 'inactivas'
  const [page, setPage]         = useState(1);
  const [modal, setModal]       = useState(false);
  const [editing, setEditing]   = useState(null);
  const [form, setForm]         = useState({ nombre: '', descripcion: '', parent_id: '', orden: 0 });
  const [expanded, setExpanded] = useState({});

  const cargar = async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([api.get('/categorias/arbol'), api.get('/categorias')]);
      setArbol(r1.data.data || []);
      setFlat(r2.data.data || []);
    } catch {
      toast.error('Error al cargar categorías');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const abrirModal = (cat = null) => {
    setEditing(cat);
    setForm(cat
      ? { nombre: cat.nombre, descripcion: cat.descripcion || '', parent_id: cat.parent_id || '', orden: cat.orden || 0 }
      : { nombre: '', descripcion: '', parent_id: '', orden: 0 }
    );
    setModal(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categorias/${editing.id}`, { ...form, activo: editing.activo });
        toast.success('Categoría actualizada');
      } else {
        await api.post('/categorias', form);
        toast.success('Categoría creada');
      }
      setModal(false);
      cargar();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (id, nombre) => {
    if (!window.confirm(`¿Desactivar la categoría "${nombre}"?`)) return;
    try {
      await api.delete(`/categorias/${id}`);
      toast.success('Categoría desactivada');
      cargar();
    } catch {
      toast.error('Error al desactivar');
    }
  };

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

  const totalCategorias = flat.filter(c => Number(c.activo) === 1).length;
  const principalesCount = arbol.length;
  const subcategoriasCount = Math.max(0, totalCategorias - principalesCount);

  const arbolFiltrado = arbol
    .map((node) => matchTree(node, busqueda, estadoFiltro))
    .filter(Boolean);

  const totalPages = Math.max(1, Math.ceil(arbolFiltrado.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginadas = arbolFiltrado.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = arbolFiltrado.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, arbolFiltrado.length);

  const hasExpandable = paginadas.some((c) => c.children?.length > 0);
  const allExpanded = hasExpandable && paginadas
    .filter((c) => c.children?.length > 0)
    .every((c) => expanded[c.id]);

  const toggleAll = () => {
    const next = { ...expanded };
    paginadas.forEach((c) => {
      if (c.children?.length > 0) next[c.id] = !allExpanded;
    });
    setExpanded(next);
  };

  const CatRow = ({ cat, nivel = 0, parentName = '' }) => {
    const isOpen = cat._forceExpand || Boolean(expanded[cat.id]);
    const hasKids = cat.children?.length > 0;
    const tipoPadre = cat.parent_nombre || parentName;
    return (
      <>
        <tr className="group hover:bg-slate-50/80 transition-colors">
          <td className="px-3 sm:px-6 py-3.5">
            <div className="flex items-center gap-2.5" style={{ paddingLeft: `${nivel * 26}px` }}>
              {hasKids ? (
                <button
                  type="button"
                  onClick={() => toggle(cat.id)}
                  aria-label={isOpen ? 'Contraer subcategorías' : 'Expandir subcategorías'}
                  className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 flex items-center justify-center transition flex-shrink-0"
                >
                  {isOpen ? <MdExpandLess className="text-base" /> : <MdExpandMore className="text-base" />}
                </button>
              ) : nivel > 0 ? (
                <span className="text-slate-300 text-sm select-none flex-shrink-0">↳</span>
              ) : (
                <span className="w-6 flex-shrink-0" />
              )}

              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                  nivel === 0
                    ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-xs'
                    : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                }`}
              >
                {cat.nombre?.[0]?.toUpperCase()}
              </div>

              <div className="min-w-0">
                <span className={`block truncate ${nivel === 0 ? 'font-semibold text-slate-800' : 'font-medium text-slate-600 text-sm'}`}>
                  {cat.nombre}
                </span>
                {hasKids && (
                  <span className="text-[11px] text-slate-400">
                    {cat.children.length} subcategoría{cat.children.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>
          </td>
          <td className="px-3 sm:px-6 py-3.5 hidden md:table-cell max-w-xs">
            <span className="text-sm text-slate-500 line-clamp-1">
              {cat.descripcion || <span className="text-slate-300">Sin descripción</span>}
            </span>
          </td>
          <td className="px-3 sm:px-6 py-3.5 hidden sm:table-cell">
            {tipoPadre || nivel > 0 ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200/70">
                Subcategoría{tipoPadre ? ` · ${tipoPadre}` : ''}
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                Principal
              </span>
            )}
          </td>
          <td className="px-3 sm:px-6 py-3.5">
            {cat.activo ? (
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
          <td className="px-3 sm:px-6 py-3.5">
            <div className="flex items-center gap-1.5 justify-end">
              <button
                type="button"
                onClick={() => abrirModal(cat)}
                title="Editar categoría"
                className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-xl transition"
              >
                <MdEdit className="text-base" />
              </button>
              <button
                type="button"
                onClick={() => eliminar(cat.id, cat.nombre)}
                title="Desactivar categoría"
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-xl transition"
              >
                <MdDelete className="text-base" />
              </button>
            </div>
          </td>
        </tr>
        {isOpen && cat.children?.map(child => (
          <CatRow key={child.id} cat={child} nivel={nivel + 1} parentName={cat.nombre} />
        ))}
      </>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdCategory className="text-xl" />
            </span>
            <span>Categorías</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Organiza tus productos por categorías principales y subcategorías.
          </p>
        </div>
        <button onClick={() => abrirModal()} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nueva Categoría
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdCategory className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total categorías</p>
            <p className="text-xl font-extrabold text-slate-800">{totalCategorias}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdLayers className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Principales</p>
            <p className="text-xl font-extrabold text-slate-800">{principalesCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdAccountTree className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Subcategorías</p>
            <p className="text-xl font-extrabold text-slate-800">{subcategoriasCount}</p>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 w-full lg:max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar categoría o subcategoría..."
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

        <div className="flex flex-wrap items-center gap-2">
          {hasExpandable && (
            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition"
            >
              {allExpanded ? <MdUnfoldLess className="text-base" /> : <MdUnfoldMore className="text-base" />}
              <span>{allExpanded ? 'Contraer' : 'Expandir'}</span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            {[
              { id: 'todas', label: 'Todas' },
              { id: 'activas', label: 'Activas' },
              { id: 'inactivas', label: 'Inactivas' },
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
      </div>

      {/* Tabla + Paginación (10 por página) */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Cargando categorías...</p>
          </div>
        ) : arbolFiltrado.length === 0 ? (
          <div className="text-center py-16 px-4 text-slate-400">
            <MdCategory className="text-5xl mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">
              No hay categorías{busqueda ? ' que coincidan con tu búsqueda' : ' registradas'}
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
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Nombre</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Descripción</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Tipo</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginadas.map(cat => <CatRow key={cat.id} cat={cat} />)}
                </tbody>
              </table>
            </div>

            {/* Footer de Paginación (10 por página) */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{arbolFiltrado.length}</span> categorías principales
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
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdCategory className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">
                  {editing ? 'Editar Categoría' : 'Nueva Categoría'}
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

            <form onSubmit={guardar} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Nombre <span className="text-red-500">*</span></label>
                <input
                  className="input w-full"
                  value={form.nombre}
                  required
                  placeholder="Ej. Electrónica"
                  onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea
                  className="input w-full h-20 resize-none"
                  value={form.descripcion}
                  placeholder="Descripción breve de la categoría..."
                  onChange={e => setForm(p => ({ ...p, descripcion: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Categoría padre</label>
                <select
                  className="select w-full"
                  value={form.parent_id}
                  onChange={e => setForm(p => ({ ...p, parent_id: e.target.value }))}
                >
                  <option value="">Ninguna (categoría principal)</option>
                  {flat.filter(c => c.id !== editing?.id).map(c => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Orden</label>
                <input
                  type="number"
                  className="input w-full"
                  value={form.orden}
                  onChange={e => setForm(p => ({ ...p, orden: e.target.value }))}
                />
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
