import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdSearch, MdVisibility, MdClose, MdNote,
  MdHistory, MdReceipt, MdSend, MdRefresh, MdShoppingBag,
  MdCheckCircle, MdPendingActions, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const fmtDT = (d) => d
  ? new Date(d).toLocaleString('es-PE', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })
  : '—';

const ESTADOS_PEDIDO = [
  { value:'borrador',   label:'Borrador',   cls:'bg-slate-100 text-slate-700 border-slate-200' },
  { value:'confirmado', label:'Confirmado', cls:'bg-blue-50 text-blue-700 border-blue-200/70' },
  { value:'en_proceso', label:'En proceso', cls:'bg-amber-50 text-amber-700 border-amber-200/70' },
  { value:'enviado',    label:'Enviado',    cls:'bg-purple-50 text-purple-700 border-purple-200/70' },
  { value:'entregado',  label:'Entregado',  cls:'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
  { value:'cancelado',  label:'Cancelado',  cls:'bg-rose-50 text-rose-700 border-rose-200/70' },
  { value:'devuelto',   label:'Devuelto',   cls:'bg-orange-50 text-orange-700 border-orange-200/70' },
];
const ESTADOS_PAGO = [
  { value:'pendiente', label:'Pendiente', cls:'bg-amber-50 text-amber-700 border-amber-200/70' },
  { value:'parcial',   label:'Parcial',   cls:'bg-blue-50 text-blue-700 border-blue-200/70' },
  { value:'pagado',    label:'Pagado',    cls:'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
  { value:'anulado',   label:'Anulado',   cls:'bg-rose-50 text-rose-700 border-rose-200/70' },
];

const estadoCls   = (v) => ESTADOS_PEDIDO.find(e => e.value === v)?.cls ?? 'bg-slate-100 text-slate-600 border-slate-200';
const pagoCls     = (v) => ESTADOS_PAGO.find(e => e.value === v)?.cls   ?? 'bg-slate-100 text-slate-600 border-slate-200';
const estadoLabel = (v) => ESTADOS_PEDIDO.find(e => e.value === v)?.label ?? v;
const pagoLabel   = (v) => ESTADOS_PAGO.find(e => e.value === v)?.label   ?? v;

const NOTA_CLS = {
  interna: 'bg-indigo-50/70 border-indigo-200 text-indigo-900',
  cliente: 'bg-emerald-50/70 border-emerald-200 text-emerald-900',
  sistema: 'bg-slate-50 border-slate-200 text-slate-600',
};

const PAGE_SIZE = 10;

export default function PedidosPage() {
  const { fmt, impuestoNombre } = useStoreConfig();
  const [pedidos,      setPedidos]      = useState([]);
  const [pagination,   setPagination]   = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading,      setLoading]      = useState(true);
  const [filters,      setFilters]      = useState({ page: 1, limit: PAGE_SIZE, estado: '', busqueda: '' });
  const [detalle,      setDetalle]      = useState(null);
  const [activeTab,    setActiveTab]    = useState('detalle');
  const [notas,        setNotas]        = useState([]);
  const [historial,    setHistorial]    = useState([]);
  const [loadingPanel, setLoadingPanel] = useState(false);
  const [nuevoEstado,  setNuevoEstado]  = useState('');
  const [nuevoPago,    setNuevoPago]    = useState('');
  const [obsEstado,    setObsEstado]    = useState('');
  const [savingEstado, setSavingEstado] = useState(false);
  const [textoNota,    setTextoNota]    = useState('');
  const [tipoNota,     setTipoNota]     = useState('interna');
  const [savingNota,   setSavingNota]   = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({
        page: filters.page, limit: filters.limit,
        ...(filters.estado   && { estado:   filters.estado }),
        ...(filters.busqueda && { busqueda: filters.busqueda }),
      });
      const { data } = await api.get(`/pedidos?${p}`);
      setPedidos(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar pedidos'); }
    finally   { setLoading(false); }
  }, [filters]);

  useEffect(() => { cargar(); }, [cargar]);

  const verDetalle = async (id) => {
    setLoadingPanel(true);
    setActiveTab('detalle');
    setNotas([]);
    setHistorial([]);
    try {
      const { data } = await api.get(`/pedidos/${id}`);
      setDetalle(data.data);
      setNuevoEstado(data.data.estado);
      setNuevoPago(data.data.estado_pago);
      setObsEstado('');
    } catch { toast.error('Error al cargar pedido'); }
    finally { setLoadingPanel(false); }
  };

  useEffect(() => {
    if (!detalle) return;
    if (activeTab === 'notas' && notas.length === 0) {
      api.get(`/pedidos/${detalle.id}/notas`).then(r => setNotas(r.data.data || [])).catch(() => {});
    }
    if (activeTab === 'historial' && historial.length === 0) {
      api.get(`/pedidos/${detalle.id}/historial`).then(r => setHistorial(r.data.data || [])).catch(() => {});
    }
  }, [activeTab, detalle]);

  const guardarEstado = async () => {
    if (!detalle) return;
    const cambioEstado = nuevoEstado !== detalle.estado;
    const cambioPago   = nuevoPago   !== detalle.estado_pago;
    if (!cambioEstado && !cambioPago) return toast('Sin cambios');
    setSavingEstado(true);
    try {
      await api.patch(`/pedidos/${detalle.id}/estado`, {
        ...(cambioEstado && { estado:      nuevoEstado }),
        ...(cambioPago   && { estado_pago: nuevoPago }),
        observacion: obsEstado || null,
      });
      toast.success('Estado actualizado');
      setObsEstado('');
      setHistorial([]);
      await verDetalle(detalle.id);
      cargar();
    } catch { toast.error('Error al actualizar estado'); }
    finally { setSavingEstado(false); }
  };

  const agregarNota = async () => {
    if (!textoNota.trim()) return;
    setSavingNota(true);
    try {
      await api.post(`/pedidos/${detalle.id}/notas`, { contenido: textoNota, tipo: tipoNota });
      toast.success('Nota agregada');
      setTextoNota('');
      const r = await api.get(`/pedidos/${detalle.id}/notas`);
      setNotas(r.data.data || []);
    } catch { toast.error('Error al agregar nota'); }
    finally { setSavingNota(false); }
  };

  const TABS = [
    { key:'detalle',   label:'Detalle',   Icon:MdReceipt  },
    { key:'estado',    label:'Estado',    Icon:MdRefresh  },
    { key:'notas',     label:'Notas',     Icon:MdNote     },
    { key:'historial', label:'Historial', Icon:MdHistory  },
  ];

  const totalPedidos = Number(pagination.total) || 0;
  const currentPage = Number(pagination.page) || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const showingFrom = totalPedidos === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalPedidos);

  const pagadosCount = pedidos.filter((p) => p.estado_pago === 'pagado').length;
  const pendientesCount = pedidos.filter((p) => p.estado_pago === 'pendiente').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdShoppingBag className="text-xl" />
            </span>
            <span>Ventas / Pedidos</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Gestiona pedidos, estados de entrega, pagos y seguimiento CRM.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargar}
            title="Actualizar pedidos"
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5"
          >
            <MdRefresh className="text-lg" />
          </button>
          <Link to="/admin/pedidos/nuevo" className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
            <MdAdd className="text-xl" /> Nueva Venta
          </Link>
        </div>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdShoppingBag className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total de pedidos</p>
            <p className="text-xl font-extrabold text-slate-800">{totalPedidos}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Pagados (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{pagadosCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdPendingActions className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Pago pendiente (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{pendientesCount}</p>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda y filtro */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            className="input pl-10 pr-9 w-full"
            placeholder="Buscar por número de pedido..."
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

        <select
          className="select sm:w-48 text-sm"
          value={filters.estado}
          onChange={e => setFilters(p => ({ ...p, estado: e.target.value, page: 1 }))}
        >
          <option value="">Todos los estados</option>
          {ESTADOS_PEDIDO.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
        </select>
      </div>

      {/* Grid Lista + Detalle */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">

        {/* Lista */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-20 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando pedidos...</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pedido</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                      <th className="px-3 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pedidos.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-14 text-slate-400">
                          No hay pedidos registrados
                        </td>
                      </tr>
                    ) : pedidos.map(p => {
                      const selected = detalle?.id === p.id;
                      return (
                        <tr
                          key={p.id}
                          onClick={() => verDetalle(p.id)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-indigo-50/80' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-mono font-bold text-xs text-indigo-700">{p.numero}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{p.created_at?.slice(0,10)}</p>
                            <p className="text-xs text-slate-600 font-medium truncate max-w-[140px]">
                              {p.cliente_nombre || 'Sin cliente'}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 font-bold text-slate-800 whitespace-nowrap">
                            {fmt(p.total)}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex flex-col items-start gap-1">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${estadoCls(p.estado)}`}>
                                {estadoLabel(p.estado)}
                              </span>
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium border ${pagoCls(p.estado_pago)}`}>
                                {pagoLabel(p.estado_pago)}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <span className={`inline-flex w-8 h-8 rounded-xl items-center justify-center transition ${
                              selected ? 'bg-indigo-600 text-white' : 'text-indigo-500 hover:bg-indigo-50'
                            }`}>
                              <MdVisibility className="text-base" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Footer Paginación (10 por página) */}
              <div className="px-4 py-3.5 bg-slate-50/60 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                  <span className="font-semibold text-slate-700">{totalPedidos}</span>
                </p>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 disabled:pointer-events-none transition"
                    >
                      <MdChevronLeft className="text-base" />
                    </button>

                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(pg => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setFilters(p => ({ ...p, page: pg }))}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                          pg === currentPage
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
                        }`}
                      >
                        {pg}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setFilters(p => ({ ...p, page: Math.min(totalPages, p.page + 1) }))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 disabled:pointer-events-none transition"
                    >
                      <MdChevronRight className="text-base" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Panel detalle */}
        <div className="xl:col-span-3">
          {loadingPanel && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center h-64 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando detalle del pedido...</p>
            </div>
          )}

          {!loadingPanel && !detalle && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center h-64 text-slate-400 gap-2.5 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                <MdReceipt className="text-2xl text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600">Selecciona un pedido</p>
                <p className="text-xs text-slate-400 mt-0.5">Haz clic en cualquier fila de la izquierda para ver productos, estado y notas.</p>
              </div>
            </div>
          )}

          {!loadingPanel && detalle && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5 animate-fade-in">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-lg font-mono text-indigo-700">{detalle.numero}</h3>
                  <p className="text-slate-400 text-xs mt-0.5">{fmtDT(detalle.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetalle(null)}
                  aria-label="Cerrar detalle"
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
                >
                  <MdClose className="text-base" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 bg-slate-100/80 p-1 rounded-xl overflow-x-auto">
                {TABS.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                      activeTab === key
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="text-base" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Tab: Detalle */}
              {activeTab === 'detalle' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50/80 border border-slate-100 rounded-2xl p-4">
                    <div><p className="text-slate-400 text-xs">Cliente</p><p className="font-semibold text-slate-800">{detalle.cliente_nombre || 'Sin cliente'}</p></div>
                    <div><p className="text-slate-400 text-xs">Email</p><p className="text-slate-700 break-all">{detalle.email || '—'}</p></div>
                    <div><p className="text-slate-400 text-xs">Teléfono</p><p className="text-slate-700">{detalle.telefono || '—'}</p></div>
                    <div><p className="text-slate-400 text-xs">Método de pago</p><p className="capitalize text-slate-700">{detalle.metodo_pago}</p></div>
                    <div><p className="text-slate-400 text-xs">Vendedor</p><p className="text-slate-700">{detalle.vendedor || '—'}</p></div>
                    <div>
                      <p className="text-slate-400 text-xs mb-1">Estado</p>
                      <div className="flex flex-wrap gap-1.5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${estadoCls(detalle.estado)}`}>{estadoLabel(detalle.estado)}</span>
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${pagoCls(detalle.estado_pago)}`}>{pagoLabel(detalle.estado_pago)}</span>
                      </div>
                    </div>
                  </div>
                  {detalle.notas && (
                    <div className="bg-amber-50 rounded-xl px-4 py-2.5 text-sm text-amber-800 border border-amber-200">
                      <span className="font-semibold">Nota:</span> {detalle.notas}
                    </div>
                  )}
                  <div className="space-y-2">
                    <p className="font-semibold text-sm text-slate-700">Productos ({detalle.items?.length || 0})</p>
                    {detalle.items?.map((item, i) => (
                      <div key={i} className="flex justify-between items-center text-sm bg-slate-50/80 border border-slate-100 rounded-xl px-3.5 py-2.5">
                        <div className="flex-1 min-w-0 pr-3">
                          <p className="font-medium text-slate-800 truncate">{item.nombre_producto}</p>
                          <p className="text-slate-400 text-xs">{item.cantidad} × {fmt(item.precio_unitario)}</p>
                        </div>
                        <p className="font-bold text-slate-800 flex-shrink-0">{fmt(item.subtotal)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-100 pt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{fmt(detalle.subtotal)}</span></div>
                    {parseFloat(detalle.descuento_monto) > 0 && <div className="flex justify-between text-rose-500"><span>Descuento</span><span>−{fmt(detalle.descuento_monto)}</span></div>}
                    {parseFloat(detalle.impuesto_monto)  > 0 && <div className="flex justify-between text-slate-500"><span>{impuestoNombre}</span><span>{fmt(detalle.impuesto_monto)}</span></div>}
                    {parseFloat(detalle.costo_envio)     > 0 && <div className="flex justify-between text-slate-500"><span>Envío</span><span>{fmt(detalle.costo_envio)}</span></div>}
                    <div className="flex justify-between font-bold text-base border-t border-slate-100 pt-2.5">
                      <span className="text-slate-800">TOTAL</span>
                      <span className="text-indigo-700">{fmt(detalle.total)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Estado */}
              {activeTab === 'estado' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Estado del pedido</label>
                      <select className="select w-full" value={nuevoEstado} onChange={e => setNuevoEstado(e.target.value)}>
                        {ESTADOS_PEDIDO.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Estado de pago</label>
                      <select className="select w-full" value={nuevoPago} onChange={e => setNuevoPago(e.target.value)}>
                        {ESTADOS_PAGO.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Observación (opcional)</label>
                    <textarea
                      className="input w-full resize-none"
                      rows={3}
                      placeholder="Motivo del cambio..."
                      value={obsEstado}
                      onChange={e => setObsEstado(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={guardarEstado}
                    disabled={savingEstado}
                    className="btn-primary w-full justify-center py-2.5 gap-2 disabled:opacity-60"
                  >
                    {savingEstado ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : 'Guardar cambios de estado'}
                  </button>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Acciones rápidas</p>
                    <div className="flex flex-wrap gap-2">
                      {detalle.estado !== 'entregado' && detalle.estado !== 'cancelado' && (
                        <button
                          type="button"
                          onClick={() => { setNuevoEstado('entregado'); setNuevoPago('pagado'); }}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                        >
                          ✓ Entregado + Pagado
                        </button>
                      )}
                      {detalle.estado !== 'cancelado' && (
                        <button
                          type="button"
                          onClick={() => setNuevoEstado('cancelado')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
                        >
                          ✕ Cancelar
                        </button>
                      )}
                      {detalle.estado_pago !== 'pagado' && (
                        <button
                          type="button"
                          onClick={() => setNuevoPago('pagado')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                        >
                          $ Marcar pagado
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Notas */}
              {activeTab === 'notas' && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <select className="select text-xs w-36" value={tipoNota} onChange={e => setTipoNota(e.target.value)}>
                      <option value="interna">Nota interna</option>
                      <option value="cliente">Para cliente</option>
                      <option value="sistema">Sistema</option>
                    </select>
                    <textarea
                      className="input w-full resize-none"
                      rows={3}
                      placeholder="Escribe una nota..."
                      value={textoNota}
                      onChange={e => setTextoNota(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={agregarNota}
                      disabled={savingNota || !textoNota.trim()}
                      className="btn-primary flex items-center gap-2 disabled:opacity-60"
                    >
                      {savingNota ? <ButtonSpinner className="w-4 h-4" /> : <MdSend className="text-sm" />}
                      <span>{savingNota ? 'Guardando...' : 'Agregar nota'}</span>
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notas.length === 0 ? (
                      <p className="text-slate-400 text-sm text-center py-6">Sin notas aún</p>
                    ) : notas.map(n => (
                      <div key={n.id} className={`rounded-xl border px-3.5 py-2.5 text-sm ${NOTA_CLS[n.tipo] ?? NOTA_CLS.interna}`}>
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-semibold text-xs capitalize">{n.tipo}</span>
                          <span className="text-[10px] opacity-60">{fmtDT(n.created_at)}</span>
                        </div>
                        <p className="leading-snug">{n.contenido}</p>
                        {n.usuario_nombre && <p className="text-[10px] mt-1 opacity-60">— {n.usuario_nombre}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab: Historial */}
              {activeTab === 'historial' && (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {historial.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-6">Sin cambios registrados</p>
                  ) : historial.map((h, i) => (
                    <div key={h.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full bg-indigo-500 mt-1 flex-shrink-0" />
                        {i < historial.length - 1 && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                      </div>
                      <div className="pb-3 flex-1 min-w-0">
                        <p className="text-xs text-slate-400">{fmtDT(h.created_at)} · {h.usuario_nombre || 'Sistema'}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {h.estado_antes !== h.estado_despues && (
                            <span className="text-xs">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold border ${estadoCls(h.estado_antes)}`}>{estadoLabel(h.estado_antes)}</span>
                              {' → '}
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold border ${estadoCls(h.estado_despues)}`}>{estadoLabel(h.estado_despues)}</span>
                            </span>
                          )}
                          {h.pago_antes !== h.pago_despues && (
                            <span className="text-xs">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${pagoCls(h.pago_antes)}`}>{pagoLabel(h.pago_antes)}</span>
                              {' → '}
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${pagoCls(h.pago_despues)}`}>{pagoLabel(h.pago_despues)}</span>
                            </span>
                          )}
                        </div>
                        {h.observacion && <p className="text-xs text-slate-500 mt-1 italic">"{h.observacion}"</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
