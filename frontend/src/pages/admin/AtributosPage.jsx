import { useEffect, useState } from 'react';
import {
  MdAdd, MdTune, MdExpandMore, MdExpandLess, MdColorLens,
  MdCheckBox, MdTextFields, MdTag, MdSearch, MdClose,
  MdChevronLeft, MdChevronRight, MdUnfoldMore, MdUnfoldLess,
  MdLabel, MdCheckCircle, MdDelete,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const PAGE_SIZE = 6;

const TIPO_META = {
  color:   { label: 'Color',   Icon: MdColorLens,  bg: 'bg-rose-50',    text: 'text-rose-600',    badge: 'bg-rose-50 text-rose-700 border-rose-100' },
  texto:   { label: 'Texto',   Icon: MdTextFields, bg: 'bg-indigo-50',  text: 'text-indigo-600',  badge: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  numero:  { label: 'Número',  Icon: MdTag,        bg: 'bg-amber-50',   text: 'text-amber-600',   badge: 'bg-amber-50 text-amber-700 border-amber-100' },
  boolean: { label: 'Sí/No',   Icon: MdCheckBox,   bg: 'bg-emerald-50', text: 'text-emerald-600', badge: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
};

export default function AtributosPage() {
  const [atributos, setAtributos] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [busqueda, setBusqueda]   = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos'); // 'todos' | 'texto' | 'color' | 'numero' | 'boolean'
  const [page, setPage]           = useState(1);
  const [expanded, setExpanded]   = useState({});
  const [modalAtrib, setModalAtrib] = useState(false);
  const [modalValor, setModalValor] = useState(null); // atributo_id
  const [formAtrib, setFormAtrib]   = useState({ nombre: '', tipo: 'texto' });
  const [formValor, setFormValor]   = useState({ valor: '', codigo_hex: '', orden: 0 });
  const [saving, setSaving]         = useState(false);

  const eliminarAtributo = async (a, e) => {
    e.stopPropagation();
    if (!window.confirm(`¿Eliminar el atributo "${a.nombre}" y todos sus valores?`)) return;
    try {
      await api.delete(`/atributos/${a.id}`);
      toast.success('Atributo eliminado');
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al eliminar atributo');
    }
  };

  const cargar = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/atributos');
      const raw = data?.data;
      if (Array.isArray(raw)) {
        setAtributos(raw);
      } else {
        const attrs = raw?.atributos || [];
        const vals = raw?.valores || [];
        setAtributos(
          attrs.map((a) => ({
            ...a,
            valores: vals.filter((v) => v.atributo_id === a.id),
          }))
        );
      }
    } catch { toast.error('Error al cargar atributos'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const toggleExpand = (id) => setExpanded(e => ({ ...e, [id]: !e[id] }));

  const handleCreateAtrib = async (e) => {
    e.preventDefault();
    if (!formAtrib.nombre) { toast.error('Nombre requerido'); return; }
    setSaving(true);
    try {
      await api.post('/atributos', formAtrib);
      toast.success('Atributo creado');
      setModalAtrib(false);
      setFormAtrib({ nombre: '', tipo: 'texto' });
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear');
    } finally { setSaving(false); }
  };

  const handleCreateValor = async (e) => {
    e.preventDefault();
    if (!formValor.valor) { toast.error('Valor requerido'); return; }
    setSaving(true);
    try {
      await api.post(`/atributos/${modalValor}/valores`, formValor);
      toast.success('Valor agregado');
      setModalValor(null);
      setFormValor({ valor: '', codigo_hex: '', orden: 0 });
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al agregar');
    } finally { setSaving(false); }
  };

  const totalAtributos = atributos.length;
  const totalValores = atributos.reduce((acc, a) => acc + (a.valores?.length || 0), 0);
  const conValoresCount = atributos.filter((a) => (a.valores?.length || 0) > 0).length;

  const filtrados = atributos.filter((a) => {
    const q = busqueda.trim().toLowerCase();
    const matchText = !q ||
      a.nombre?.toLowerCase().includes(q) ||
      (a.valores || []).some((v) => v.valor?.toLowerCase().includes(q));
    if (!matchText) return false;
    if (tipoFiltro !== 'todos' && a.tipo !== tipoFiltro) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginados = filtrados.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = filtrados.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, filtrados.length);

  const allExpanded = paginados.length > 0 && paginados.every((a) => expanded[a.id]);
  const toggleAll = () => {
    const next = { ...expanded };
    paginados.forEach((a) => { next[a.id] = !allExpanded; });
    setExpanded(next);
  };

  const atribSeleccionado = atributos.find(a => a.id === modalValor);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdTune className="text-xl" />
            </span>
            <span>Atributos de Productos</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Gestiona colores, tallas, RAM y otros atributos para variantes de productos.
          </p>
        </div>
        <button onClick={() => setModalAtrib(true)} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nuevo Atributo
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdTune className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total atributos</p>
            <p className="text-xl font-extrabold text-slate-800">{totalAtributos}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdLabel className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Valores registrados</p>
            <p className="text-xl font-extrabold text-slate-800">{totalValores}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Con valores activos</p>
            <p className="text-xl font-extrabold text-slate-800">{conValoresCount}</p>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar atributo o valor..."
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
          {paginados.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition"
            >
              {allExpanded ? <MdUnfoldLess className="text-base" /> : <MdUnfoldMore className="text-base" />}
              <span>{allExpanded ? 'Contraer' : 'Expandir'}</span>
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'texto', label: 'Texto' },
              { id: 'color', label: 'Color' },
              { id: 'numero', label: 'Número' },
              { id: 'boolean', label: 'Sí/No' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setTipoFiltro(f.id); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  tipoFiltro === f.id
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

      {/* Lista de atributos + Paginación */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Cargando atributos...</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="text-center py-16 px-4 text-slate-400">
            <MdTune className="text-5xl mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">
              No hay atributos{busqueda ? ' que coincidan con tu búsqueda' : ' registrados'}
            </p>
            {(busqueda || tipoFiltro !== 'todos') && (
              <button
                type="button"
                onClick={() => { setBusqueda(''); setTipoFiltro('todos'); setPage(1); }}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Restablecer filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {paginados.map(a => {
                const meta = TIPO_META[a.tipo] || TIPO_META.texto;
                const IconComp = meta.Icon;
                const valCount = a.valores?.length || 0;
                const isOpen = Boolean(expanded[a.id]) || (busqueda.trim().length > 0 && (a.valores || []).some(v => v.valor?.toLowerCase().includes(busqueda.trim().toLowerCase())));

                return (
                  <div key={a.id} className="transition-colors">
                    <div
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 py-4 cursor-pointer hover:bg-slate-50/80 transition"
                      onClick={() => toggleExpand(a.id)}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-11 h-11 rounded-xl ${meta.bg} ${meta.text} flex items-center justify-center flex-shrink-0`}>
                          <IconComp className="text-xl" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-slate-800 truncate">{a.nombre}</p>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.badge}`}>
                              {meta.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {valCount} {valCount === 1 ? 'valor registrado' : 'valores registrados'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 ml-auto">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setModalValor(a.id); setFormValor({ valor: '', codigo_hex: '', orden: 0 }); }}
                          className="inline-flex items-center gap-1 text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 px-3 py-1.5 rounded-xl hover:bg-indigo-100 transition font-semibold"
                        >
                          <MdAdd className="text-sm" /> Valor
                        </button>
                        <button
                          type="button"
                          onClick={e => eliminarAtributo(a, e)}
                          title="Eliminar atributo"
                          className="w-8 h-8 rounded-xl bg-red-50 text-red-500 border border-red-100 hover:bg-red-100 transition flex items-center justify-center"
                        >
                          <MdDelete className="text-base" />
                        </button>
                        <span className="w-8 h-8 rounded-xl bg-slate-100/80 text-slate-500 flex items-center justify-center">
                          {isOpen ? <MdExpandLess className="text-lg" /> : <MdExpandMore className="text-lg" />}
                        </span>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50/50 px-4 sm:px-6 py-4">
                        {!valCount ? (
                          <p className="text-sm text-slate-400 italic">Sin valores — agrega el primero con el botón "+ Valor"</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {a.valores.map(v => (
                              <div
                                key={v.id}
                                className="flex items-center gap-2 bg-white border border-slate-200/80 shadow-2xs rounded-xl px-3 py-1.5"
                              >
                                {v.codigo_hex && (
                                  <span
                                    className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0"
                                    style={{ backgroundColor: v.codigo_hex }}
                                  />
                                )}
                                <span className="text-sm font-medium text-slate-700">{v.valor}</span>
                                {v.codigo_hex && (
                                  <span className="text-[11px] font-mono text-slate-400">{v.codigo_hex}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer de Paginación (6 por página) */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{filtrados.length}</span> atributos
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

      {/* Modal nuevo atributo */}
      {modalAtrib && (
        <div
          onClick={() => setModalAtrib(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdTune className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">Nuevo Atributo</h2>
              </div>
              <button
                type="button"
                onClick={() => setModalAtrib(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <form onSubmit={handleCreateAtrib} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Nombre *</label>
                <input
                  className="input w-full"
                  value={formAtrib.nombre}
                  onChange={e => setFormAtrib(f => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej. Color, Talla, RAM"
                  required
                />
              </div>
              <div>
                <label className="label">Tipo</label>
                <select
                  className="select w-full"
                  value={formAtrib.tipo}
                  onChange={e => setFormAtrib(f => ({ ...f, tipo: e.target.value }))}
                >
                  <option value="texto">Texto (Talla, Modelo…)</option>
                  <option value="color">Color (con código hex)</option>
                  <option value="numero">Número (RAM, Almacenamiento…)</option>
                  <option value="boolean">Sí/No</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAtrib(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn-primary justify-center py-2.5 text-sm gap-2"
                >
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Creando...</span></> : 'Crear Atributo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal nuevo valor */}
      {modalValor && (
        <div
          onClick={() => setModalValor(null)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                  <MdLabel className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800 truncate">
                  Valor para <span className="text-indigo-600">{atribSeleccionado?.nombre}</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalValor(null)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition flex-shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <form onSubmit={handleCreateValor} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Valor *</label>
                <input
                  className="input w-full"
                  value={formValor.valor}
                  onChange={e => setFormValor(f => ({ ...f, valor: e.target.value }))}
                  placeholder={atribSeleccionado?.tipo === 'color' ? 'Ej. Rojo, Azul, Negro' : 'Ej. S, M, L, XL'}
                  required
                />
              </div>
              {atribSeleccionado?.tipo === 'color' && (
                <div>
                  <label className="label flex items-center gap-1">
                    <MdColorLens className="text-indigo-500" /> Código HEX
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={formValor.codigo_hex || '#6366f1'}
                      onChange={e => setFormValor(f => ({ ...f, codigo_hex: e.target.value }))}
                      className="w-12 h-10 rounded-lg border border-slate-200 cursor-pointer p-1"
                    />
                    <input
                      className="input flex-1 font-mono text-sm"
                      value={formValor.codigo_hex}
                      onChange={e => setFormValor(f => ({ ...f, codigo_hex: e.target.value }))}
                      placeholder="#FF0000"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="label">Orden</label>
                <input
                  type="number"
                  className="input w-full"
                  value={formValor.orden}
                  onChange={e => setFormValor(f => ({ ...f, orden: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalValor(null)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn-primary justify-center py-2.5 text-sm gap-2"
                >
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : 'Agregar Valor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
