import { useEffect, useState } from 'react';
import {
  MdAdd, MdEdit, MdDelete, MdLocalOffer, MdSearch, MdContentCopy,
  MdClose, MdCheckCircle, MdSchedule, MdCancel,
  MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const EMPTY = {
  codigo: '', tipo: 'porcentaje', valor: '', descripcion: '',
  minimo_compra: '', maximo_descuento: '', usos_maximos: '',
  fecha_inicio: '', fecha_fin: '', activo: 1,
};

const PAGE_SIZE = 10;

function genCodigo() {
  return 'CUP-' + Math.random().toString(36).toUpperCase().slice(2, 8);
}

export default function CuponesPage() {
  const { simbolo } = useStoreConfig();
  const [cupones, setCupones]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [busqueda, setBusqueda]   = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todos');
  const [page, setPage]           = useState(1);
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(EMPTY);
  const [editId, setEditId]       = useState(null);
  const [saving, setSaving]       = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/cupones');
      setCupones(data.data || []);
    } catch { toast.error('Error al cargar cupones'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const openNew  = () => { setForm({ ...EMPTY, codigo: genCodigo() }); setEditId(null); setModal(true); };
  const openEdit = (c) => {
    setForm({
      codigo: c.codigo, tipo: c.tipo, valor: c.valor, descripcion: c.descripcion || '',
      minimo_compra: c.minimo_compra || '', maximo_descuento: c.maximo_descuento || '',
      usos_maximos: c.usos_maximos || '', activo: c.activo ?? 1,
      fecha_inicio: c.fecha_inicio ? c.fecha_inicio.slice(0, 10) : '',
      fecha_fin:    c.fecha_fin    ? c.fecha_fin.slice(0, 10)    : '',
    });
    setEditId(c.id);
    setModal(true);
  };

  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.codigo || !form.valor) { toast.error('Código y valor son requeridos'); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        valor:            parseFloat(form.valor),
        minimo_compra:    form.minimo_compra    ? parseFloat(form.minimo_compra)    : null,
        maximo_descuento: form.maximo_descuento ? parseFloat(form.maximo_descuento) : null,
        usos_maximos:     form.usos_maximos     ? parseInt(form.usos_maximos)       : null,
        fecha_inicio:     form.fecha_inicio || null,
        fecha_fin:        form.fecha_fin    || null,
      };
      if (editId) {
        await api.put(`/cupones/${editId}`, payload);
        toast.success('Cupón actualizado');
      } else {
        await api.post('/cupones', payload);
        toast.success('Cupón creado');
      }
      setModal(false);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, codigo) => {
    if (!window.confirm(`¿Eliminar el cupón "${codigo}"?`)) return;
    try {
      await api.delete(`/cupones/${id}`);
      toast.success('Cupón eliminado');
      cargar();
    } catch { toast.error('Error al eliminar'); }
  };

  const copiar = (codigo) => {
    navigator.clipboard.writeText(codigo);
    toast.success(`Código "${codigo}" copiado`);
  };

  const ahora = new Date();
  const estado = (c) => {
    if (!c.activo) return { id: 'inactivo', label: 'Inactivo', cls: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
    if (c.fecha_fin && new Date(c.fecha_fin) < ahora) return { id: 'expirado', label: 'Expirado', cls: 'bg-rose-50 text-rose-700 border-rose-200/70', dot: 'bg-rose-500' };
    if (c.fecha_inicio && new Date(c.fecha_inicio) > ahora) return { id: 'programado', label: 'Programado', cls: 'bg-amber-50 text-amber-700 border-amber-200/70', dot: 'bg-amber-500' };
    return { id: 'activo', label: 'Activo', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', dot: 'bg-emerald-500' };
  };

  const activosCount = cupones.filter(c => estado(c).id === 'activo').length;
  const expiradosCount = cupones.filter(c => estado(c).id === 'expirado').length;
  const programadosCount = cupones.filter(c => estado(c).id === 'programado').length;

  const filtrados = cupones.filter(c => {
    const matchText =
      c.codigo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.descripcion?.toLowerCase().includes(busqueda.toLowerCase());
    if (!matchText) return false;
    if (estadoFiltro !== 'todos' && estado(c).id !== estadoFiltro) return false;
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
              <MdLocalOffer className="text-xl" />
            </span>
            <span>Cupones de Descuento</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Crea códigos promocionales, porcentajes de descuento, vigencias y límites de uso.
          </p>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nuevo Cupón
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdSchedule className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Programados</p>
            <p className="text-xl font-extrabold text-slate-800">{programadosCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
            <MdCancel className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Expirados</p>
            <p className="text-xl font-extrabold text-slate-800">{expiradosCount}</p>
          </div>
        </div>
      </div>

      {/* Buscador + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar código o descripción..."
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPage(1); }}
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
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'activo', label: 'Activos' },
            { id: 'programado', label: 'Programados' },
            { id: 'expirado', label: 'Expirados' },
            { id: 'inactivo', label: 'Inactivos' },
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
            <p className="text-xs text-slate-400">Cargando cupones...</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <MdLocalOffer className="text-3xl" />
            </div>
            <p className="font-semibold text-slate-700">
              No hay cupones{busqueda || estadoFiltro !== 'todos' ? ' con ese filtro' : ' creados'}
            </p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              {busqueda || estadoFiltro !== 'todos'
                ? 'Prueba cambiando los filtros de búsqueda.'
                : 'Crea tu primer cupón para impulsar las ventas de tu tienda.'}
            </p>
            {busqueda || estadoFiltro !== 'todos' ? (
              <button
                type="button"
                onClick={() => { setBusqueda(''); setEstadoFiltro('todos'); setPage(1); }}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Restablecer filtros
              </button>
            ) : (
              <button
                type="button"
                onClick={openNew}
                className="btn-primary inline-flex items-center gap-1.5 text-sm px-4 py-2"
              >
                <MdAdd /> Crear primer cupón
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/90 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Código</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Descuento</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Uso</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Vigencia</th>
                    <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginados.map(c => {
                    const est = estado(c);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3 sm:px-6 py-4">
                          <div className="flex items-center gap-2">
                            <code className="bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold px-2.5 py-1 rounded-lg text-xs tracking-wider">
                              {c.codigo}
                            </code>
                            <button
                              type="button"
                              onClick={() => copiar(c.codigo)}
                              title="Copiar código"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                            >
                              <MdContentCopy className="text-sm" />
                            </button>
                          </div>
                          {c.descripcion && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{c.descripcion}</p>}
                        </td>
                        <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                          <span className="font-bold text-slate-800">
                            {c.tipo === 'porcentaje' ? `${c.valor}%` : `${simbolo} ${Number(c.valor).toFixed(2)}`}
                          </span>
                          {c.minimo_compra && (
                            <p className="text-xs text-slate-400">Mín. {simbolo} {c.minimo_compra}</p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 hidden sm:table-cell whitespace-nowrap">
                          <span className="font-semibold text-slate-800">{c.usos_actuales ?? 0}</span>
                          <span className="text-slate-400"> / {c.usos_maximos ?? '∞'}</span>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500 hidden md:table-cell whitespace-nowrap">
                          {c.fecha_inicio ? new Date(c.fecha_inicio).toLocaleDateString('es-PE') : '—'}
                          {c.fecha_fin ? ` → ${new Date(c.fecha_fin).toLocaleDateString('es-PE')}` : ''}
                        </td>
                        <td className="px-3 sm:px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${est.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                            {est.label}
                          </span>
                        </td>
                        <td className="px-3 sm:px-6 py-4">
                          <div className="flex gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              title="Editar cupón"
                              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-xl transition"
                            >
                              <MdEdit className="text-base" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(c.id, c.codigo)}
                              title="Eliminar cupón"
                              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-xl transition"
                            >
                              <MdDelete className="text-base" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer de Paginación (10 por página) */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{filtrados.length}</span> cupones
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
            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdLocalOffer className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">
                  {editId ? 'Editar Cupón' : 'Nuevo Cupón de Descuento'}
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

            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="label">Código del cupón *</label>
                  <div className="flex gap-2">
                    <input
                      className="input flex-1 font-mono tracking-wider uppercase"
                      value={form.codigo}
                      onChange={e => upd('codigo', e.target.value.toUpperCase())}
                      placeholder="CUP-ABC123"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => upd('codigo', genCodigo())}
                      className="px-3.5 py-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition text-xs font-semibold"
                    >
                      Generar
                    </button>
                  </div>
                </div>
                <div>
                  <label className="label">Tipo de descuento</label>
                  <select className="select w-full" value={form.tipo} onChange={e => upd('tipo', e.target.value)}>
                    <option value="porcentaje">Porcentaje (%)</option>
                    <option value="monto_fijo">Monto fijo ({simbolo})</option>
                  </select>
                </div>
                <div>
                  <label className="label">Valor * {form.tipo === 'porcentaje' ? '(%)' : `(${simbolo})`}</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input w-full"
                    value={form.valor}
                    onChange={e => upd('valor', e.target.value)}
                    placeholder={form.tipo === 'porcentaje' ? '10' : '20.00'}
                    required
                  />
                </div>
                <div>
                  <label className="label">Compra mínima ({simbolo})</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input w-full"
                    value={form.minimo_compra}
                    onChange={e => upd('minimo_compra', e.target.value)}
                    placeholder="Opcional"
                  />
                </div>
                <div>
                  <label className="label">Descuento máximo ({simbolo})</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input w-full"
                    value={form.maximo_descuento}
                    onChange={e => upd('maximo_descuento', e.target.value)}
                    placeholder="Opcional"
                  />
                </div>
                <div>
                  <label className="label">Fecha inicio</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.fecha_inicio}
                    onChange={e => upd('fecha_inicio', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Fecha fin</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.fecha_fin}
                    onChange={e => upd('fecha_fin', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Usos máximos</label>
                  <input
                    type="number"
                    className="input w-full"
                    value={form.usos_maximos}
                    onChange={e => upd('usos_maximos', e.target.value)}
                    placeholder="Sin límite"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Descripción interna</label>
                  <input
                    className="input w-full"
                    value={form.descripcion}
                    onChange={e => upd('descripcion', e.target.value)}
                    placeholder="Ej. Cupón para clientes nuevos"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="cactivo"
                  checked={!!form.activo}
                  onChange={e => upd('activo', e.target.checked ? 1 : 0)}
                  className="w-4 h-4 accent-indigo-600"
                />
                <label htmlFor="cactivo" className="text-sm font-medium text-slate-700 cursor-pointer">Cupón activo</label>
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
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : editId ? 'Actualizar' : 'Crear Cupón'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
