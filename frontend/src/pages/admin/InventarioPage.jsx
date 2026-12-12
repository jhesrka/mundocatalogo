import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdWarning, MdAdd, MdRemove, MdSync, MdSearch, MdClose,
  MdArrowUpward, MdArrowDownward, MdSwapVert, MdInventory,
  MdRefresh, MdHistory, MdCheckCircle, MdWarningAmber,
  MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { imgUrl } from '../../utils/imgUrl';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const TIPO_CONFIG = {
  entrada:    { label: 'Entrada',    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', icon: MdArrowUpward },
  salida:     { label: 'Salida',     cls: 'bg-rose-50 text-rose-700 border-rose-200/70',         icon: MdArrowDownward },
  ajuste:     { label: 'Ajuste',     cls: 'bg-amber-50 text-amber-700 border-amber-200/70',      icon: MdSwapVert },
  devolucion: { label: 'Devolución', cls: 'bg-blue-50 text-blue-700 border-blue-200/70',         icon: MdRefresh },
  compra:     { label: 'Compra',     cls: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',   icon: MdArrowUpward },
};

const PAGE_SIZE = 10;

export default function InventarioPage() {
  const [items, setItems]         = useState([]);
  const [alertas, setAlertas]     = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [tab, setTab]             = useState('inventario');
  const [modal, setModal]         = useState(null);
  const [movForm, setMovForm]     = useState({ inventario_id: '', tipo: 'entrada', cantidad: '', observacion: '' });
  const [filters, setFilters]     = useState({ page: 1, limit: PAGE_SIZE, busqueda: '' });

  // Historial
  const [historial, setHistorial]           = useState([]);
  const [histPagination, setHistPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [histLoading, setHistLoading]       = useState(false);
  const [histFilters, setHistFilters]       = useState({ page: 1, limit: PAGE_SIZE, tipo: '', busqueda: '' });

  // ── Inventario ────────────────────────────────────────
  const cargar = async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get(`/inventario?page=${filters.page}&limit=${filters.limit}`),
        api.get('/inventario/alertas'),
      ]);
      setItems(r1.data.data || []);
      setPagination(r1.data.pagination || { total: 0, page: 1, totalPages: 1 });
      setAlertas(r2.data.data || []);
    } catch { toast.error('Error al cargar inventario'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, [filters.page]);

  // ── Historial ─────────────────────────────────────────
  const cargarHistorial = async () => {
    setHistLoading(true);
    try {
      const params = new URLSearchParams({
        page:  histFilters.page,
        limit: histFilters.limit,
      });
      if (histFilters.tipo)     params.set('tipo',     histFilters.tipo);
      if (histFilters.busqueda) params.set('busqueda', histFilters.busqueda);
      const { data } = await api.get(`/inventario/historial?${params}`);
      setHistorial(data.data || []);
      setHistPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar historial'); }
    finally { setHistLoading(false); }
  };

  useEffect(() => {
    if (tab === 'historial') cargarHistorial();
  }, [tab, histFilters.page, histFilters.tipo, histFilters.busqueda]);

  // ── Movimiento ────────────────────────────────────────
  const abrirMovimiento = (item, tipo) => {
    setMovForm({ inventario_id: item.id, tipo, cantidad: '', observacion: '' });
    setModal(item);
  };

  const registrarMovimiento = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/inventario/movimiento', movForm);
      toast.success('Movimiento registrado');
      setModal(null);
      cargar();
      if (tab === 'historial') cargarHistorial();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally { setSaving(false); }
  };

  const StockBadge = ({ stock, min }) => {
    const s = parseFloat(stock);
    const m = parseFloat(min);
    if (s <= 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Sin stock
        </span>
      );
    }
    if (s <= m) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Bajo ({s})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        {s}
      </span>
    );
  };

  const TABS = [
    { key: 'inventario', label: 'Inventario',               badge: null },
    { key: 'alertas',    label: 'Alertas de stock',         badge: alertas.length },
    { key: 'historial',  label: 'Historial de movimientos', badge: null },
  ];

  const qInv = filters.busqueda.trim().toLowerCase();
  const visibleItems = qInv
    ? items.filter((i) =>
        i.producto?.toLowerCase().includes(qInv) ||
        i.codigo?.toLowerCase().includes(qInv) ||
        i.almacen_nombre?.toLowerCase().includes(qInv)
      )
    : items;

  const totalInv = Number(pagination.total) || items.length;
  const invPage = Number(pagination.page) || 1;
  const invTotalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const invFrom = totalInv === 0 ? 0 : (invPage - 1) * PAGE_SIZE + 1;
  const invTo = Math.min(invPage * PAGE_SIZE, totalInv);

  const totalHist = Number(histPagination.total) || historial.length;
  const histPage = Number(histPagination.page) || 1;
  const histTotalPages = Math.max(1, Number(histPagination.totalPages) || 1);
  const histFrom = totalHist === 0 ? 0 : (histPage - 1) * PAGE_SIZE + 1;
  const histTo = Math.min(histPage * PAGE_SIZE, totalHist);

  const saludableCount = items.filter((i) => parseFloat(i.stock_actual) > parseFloat(i.stock_minimo)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdInventory className="text-xl" />
            </span>
            <span>Inventario</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Control de stock, alertas de reposición y movimientos de almacén.
          </p>
        </div>

        {alertas.length > 0 && (
          <button
            type="button"
            onClick={() => setTab('alertas')}
            className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-xl px-4 py-2 transition"
          >
            <MdWarning className="text-amber-500 text-lg" />
            <span className="text-amber-800 text-sm font-semibold">
              {alertas.length} producto{alertas.length !== 1 ? 's' : ''} con bajo stock
            </span>
          </button>
        )}
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdInventory className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Registros en almacén</p>
            <p className="text-xl font-extrabold text-slate-800">{totalInv}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Stock saludable (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{saludableCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdWarningAmber className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Alertas de stock</p>
            <p className="text-xl font-extrabold text-slate-800">{alertas.length}</p>
          </div>
        </div>
      </div>

      {/* Tabs + Filtro rápido */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 bg-slate-100/80 p-1 rounded-xl self-start">
          {TABS.map(({ key, label, badge }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === key
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {key === 'historial' && <MdHistory className="text-base" />}
              <span>{label}</span>
              {badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white leading-none">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'inventario' && (
          <div className="relative flex-1 w-full lg:max-w-sm">
            <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
            <input
              type="text"
              placeholder="Filtrar en esta página por producto o código..."
              value={filters.busqueda}
              onChange={(e) => setFilters((p) => ({ ...p, busqueda: e.target.value }))}
              className="input pl-10 pr-8 w-full text-sm"
            />
            {filters.busqueda && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, busqueda: '' }))}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <MdClose className="text-base" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Tab: Alertas ── */}
      {tab === 'alertas' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50/90 border-b border-slate-100">
                <tr>
                  <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Producto</th>
                  <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Código</th>
                  <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Almacén</th>
                  <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Stock Actual</th>
                  <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Stock Mínimo</th>
                  <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alertas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-14 text-slate-400">
                      <MdCheckCircle className="text-4xl text-emerald-500 mx-auto mb-2" />
                      <p className="font-medium text-slate-600">Todos los productos tienen stock suficiente</p>
                    </td>
                  </tr>
                ) : alertas.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 sm:px-6 py-4 font-semibold text-slate-800">{a.producto}</td>
                    <td className="px-3 sm:px-6 py-4 hidden sm:table-cell">
                      <code className="text-xs font-mono bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-lg text-slate-600">
                        {a.codigo}
                      </code>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-500 hidden md:table-cell">{a.almacen}</td>
                    <td className="px-3 sm:px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        {a.stock_actual}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-500 hidden sm:table-cell">{a.stock_minimo}</td>
                    <td className="px-3 sm:px-6 py-4 text-right">
                      <button onClick={() => abrirMovimiento(a, 'entrada')} className="btn-success btn-sm inline-flex items-center gap-1 whitespace-nowrap">
                        <MdAdd /> Reponer stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab: Inventario ── */}
      {tab === 'inventario' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-20 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando inventario...</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50/90 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Producto</th>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Código</th>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Almacén</th>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Stock</th>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Mínimo</th>
                      <th className="text-left px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden xl:table-cell">Ubicación</th>
                      <th className="text-right px-3 sm:px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-14 text-slate-400">
                          Sin registros de inventario
                        </td>
                      </tr>
                    ) : visibleItems.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3 sm:px-6 py-3.5">
                          <div>
                            <p className="font-semibold text-slate-800">{inv.producto}</p>
                            {inv.sku_variante && <p className="text-xs text-slate-400 font-mono">{inv.sku_variante}</p>}
                          </div>
                        </td>
                        <td className="px-3 sm:px-6 py-3.5 hidden md:table-cell">
                          <code className="text-xs font-mono bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-lg text-slate-600">
                            {inv.codigo}
                          </code>
                        </td>
                        <td className="px-3 sm:px-6 py-3.5 text-sm text-slate-500 hidden lg:table-cell">{inv.almacen_nombre}</td>
                        <td className="px-3 sm:px-6 py-3.5">
                          <StockBadge stock={inv.stock_actual} min={inv.stock_minimo} />
                        </td>
                        <td className="px-3 sm:px-6 py-3.5 text-sm text-slate-500 hidden sm:table-cell">{inv.stock_minimo}</td>
                        <td className="px-3 sm:px-6 py-3.5 text-sm text-slate-400 hidden xl:table-cell">{inv.ubicacion || '—'}</td>
                        <td className="px-3 sm:px-6 py-3.5">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              type="button"
                              onClick={() => abrirMovimiento(inv, 'entrada')}
                              title="Entrada de stock"
                              className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 border border-transparent hover:border-emerald-100 transition"
                            >
                              <MdAdd className="text-base" />
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirMovimiento(inv, 'salida')}
                              title="Salida de stock"
                              className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition"
                            >
                              <MdRemove className="text-base" />
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirMovimiento(inv, 'ajuste')}
                              title="Ajuste de inventario"
                              className="p-2 rounded-xl text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-100 transition"
                            >
                              <MdSync className="text-base" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer Paginación (10 por página) */}
              <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Mostrando <span className="font-semibold text-slate-700">{invFrom}–{invTo}</span> de{' '}
                  <span className="font-semibold text-slate-700">{totalInv}</span> registros
                </p>

                {invTotalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      disabled={invPage <= 1}
                      onClick={() => setFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                    >
                      <MdChevronLeft className="text-base" /> Anterior
                    </button>

                    {Array.from({ length: Math.min(invTotalPages, 7) }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setFilters(p => ({ ...p, page: n }))}
                        className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                          n === invPage
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200'
                        }`}
                      >
                        {n}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={invPage >= invTotalPages}
                      onClick={() => setFilters(p => ({ ...p, page: Math.min(invTotalPages, p.page + 1) }))}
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
      )}

      {/* ── Tab: Historial ── */}
      {tab === 'historial' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
              <input
                className="input pl-10 pr-9 w-full"
                placeholder="Buscar producto o código..."
                value={histFilters.busqueda}
                onChange={e => setHistFilters(p => ({ ...p, busqueda: e.target.value, page: 1 }))}
              />
              {histFilters.busqueda && (
                <button
                  type="button"
                  onClick={() => setHistFilters(p => ({ ...p, busqueda: '', page: 1 }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <MdClose className="text-base" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                className="select sm:w-44 text-sm"
                value={histFilters.tipo}
                onChange={e => setHistFilters(p => ({ ...p, tipo: e.target.value, page: 1 }))}
              >
                <option value="">Todos los tipos</option>
                {Object.entries(TIPO_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <button onClick={cargarHistorial} className="btn-secondary flex items-center gap-1.5 text-sm">
                <MdRefresh /> Actualizar
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {histLoading ? (
              <div className="flex flex-col justify-center items-center py-20 gap-3">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-slate-400">Cargando movimientos...</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50/90 border-b border-slate-100">
                      <tr>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Fecha</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Producto</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tipo</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cantidad</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Stock antes → después</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Almacén</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden xl:table-cell">Referencia</th>
                        <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Usuario</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {historial.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-14 text-slate-400">No hay movimientos registrados</td>
                        </tr>
                      ) : historial.map(mov => {
                        const tc = TIPO_CONFIG[mov.tipo] || { label: mov.tipo, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
                        const Icon = tc.icon;
                        const esEntrada = ['entrada', 'compra', 'devolucion'].includes(mov.tipo);
                        return (
                          <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-6 py-3.5 whitespace-nowrap">
                              <p className="text-sm font-medium text-slate-800">
                                {new Date(mov.created_at).toLocaleDateString('es-PE')}
                              </p>
                              <p className="text-xs text-slate-400">
                                {new Date(mov.created_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </td>
                            <td className="px-6 py-3.5">
                              <div className="flex items-center gap-2.5">
                                {mov.imagen_principal && (
                                  <img src={imgUrl(mov.imagen_principal)} alt="" className="w-9 h-9 rounded-lg object-cover border border-slate-200/70 flex-shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-sm text-slate-800 truncate">{mov.producto_nombre}</p>
                                  <code className="text-[11px] font-mono text-slate-400">{mov.producto_codigo}</code>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-3.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border w-fit ${tc.cls}`}>
                                {Icon && <Icon className="text-xs" />}
                                {tc.label}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 whitespace-nowrap">
                              <span className={`font-bold text-sm ${esEntrada ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {esEntrada ? '+' : mov.tipo === 'ajuste' ? '=' : '-'}{mov.cantidad}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 hidden md:table-cell whitespace-nowrap">
                              <span className="text-sm text-slate-500">{mov.stock_anterior}</span>
                              <span className="text-slate-400 mx-1">→</span>
                              <span className={`font-semibold text-sm ${parseFloat(mov.stock_nuevo) <= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {mov.stock_nuevo}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 text-slate-500 text-sm hidden lg:table-cell">{mov.almacen_nombre}</td>
                            <td className="px-6 py-3.5 hidden xl:table-cell">
                              {mov.referencia_tipo ? (
                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded capitalize">
                                  {mov.referencia_tipo} #{mov.referencia_id}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  {mov.observacion?.slice(0, 30) || '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-3.5 text-slate-500 text-sm hidden lg:table-cell">{mov.usuario_nombre || 'Sistema'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Paginación Historial (10 por página) */}
                <div className="px-4 sm:px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    Mostrando <span className="font-semibold text-slate-700">{histFrom}–{histTo}</span> de{' '}
                    <span className="font-semibold text-slate-700">{totalHist}</span> movimientos
                  </p>

                  {histTotalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        disabled={histPage <= 1}
                        onClick={() => setHistFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                      >
                        <MdChevronLeft className="text-base" /> Anterior
                      </button>

                      {Array.from({ length: Math.min(histTotalPages, 7) }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setHistFilters(p => ({ ...p, page: n }))}
                          className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                            n === histPage
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200'
                          }`}
                        >
                          {n}
                        </button>
                      ))}

                      <button
                        type="button"
                        disabled={histPage >= histTotalPages}
                        onClick={() => setHistFilters(p => ({ ...p, page: Math.min(histTotalPages, p.page + 1) }))}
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
        </div>
      )}

      {/* Modal movimiento */}
      {modal && (
        <div
          onClick={() => setModal(null)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-sm max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-800">Registrar Movimiento</h2>
                <p className="text-xs text-slate-500 truncate">{modal.producto}</p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition flex-shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <form onSubmit={registrarMovimiento} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="label">Tipo de movimiento</label>
                <select
                  className="select w-full"
                  value={movForm.tipo}
                  onChange={e => setMovForm(p => ({ ...p, tipo: e.target.value }))}
                >
                  <option value="entrada">Entrada de stock</option>
                  <option value="salida">Salida de stock</option>
                  <option value="ajuste">Ajuste de inventario</option>
                  <option value="devolucion">Devolución</option>
                </select>
              </div>
              <div>
                <label className="label">
                  {movForm.tipo === 'ajuste' ? 'Nuevo stock total' : 'Cantidad'} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className="input w-full"
                  required
                  value={movForm.cantidad}
                  onChange={e => setMovForm(p => ({ ...p, cantidad: e.target.value }))}
                  placeholder={movForm.tipo === 'ajuste' ? 'Ej. 50' : 'Ej. 10'}
                />
                {movForm.tipo === 'ajuste' && (
                  <p className="text-xs text-slate-400 mt-1">
                    Stock actual: <strong>{modal.stock_actual}</strong> → será reemplazado
                  </p>
                )}
              </div>
              <div>
                <label className="label">Observación / Motivo</label>
                <textarea
                  className="input w-full h-20 resize-none"
                  placeholder="Ej. Compra a proveedor, corrección de conteo..."
                  value={movForm.observacion}
                  onChange={e => setMovForm(p => ({ ...p, observacion: e.target.value }))}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn-primary justify-center py-2.5 text-sm gap-2"
                >
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
