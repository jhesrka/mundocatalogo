import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdVisibility, MdSearch, MdShoppingBag,
  MdClose, MdCheckCircle, MdInventory, MdRefresh,
  MdPendingActions, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const ESTADO_MAP = {
  borrador:         { label: 'Borrador',       cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  enviada:          { label: 'Enviada',        cls: 'bg-blue-50 text-blue-700 border-blue-200/70' },
  recibida_parcial: { label: 'Recib. parcial', cls: 'bg-amber-50 text-amber-700 border-amber-200/70' },
  recibida:         { label: 'Recibida',       cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
  cancelada:        { label: 'Cancelada',      cls: 'bg-rose-50 text-rose-700 border-rose-200/70' },
};
const estadoBadge = (e) => {
  const { label, cls } = ESTADO_MAP[e] || { label: e, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {label}
    </span>
  );
};

const PAGE_SIZE = 10;

export default function ComprasPage() {
  const { fmt } = useStoreConfig();
  const [compras, setCompras]         = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [pagination, setPagination]   = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading]         = useState(true);
  const [filters, setFilters]         = useState({ page: 1, limit: PAGE_SIZE, estado: '' });
  const [detalle, setDetalle]         = useState(null);

  const [modalNueva, setModalNueva]   = useState(false);
  const [form, setForm]               = useState({ proveedor_id: '', notas: '', fecha_esperada: '', items: [] });
  const [busqProd, setBusqProd]       = useState('');
  const [resProd, setResProd]         = useState([]);
  const [savingNueva, setSavingNueva] = useState(false);

  const [modalRecep, setModalRecep]   = useState(false);
  const [recepciones, setRecepciones] = useState([]);
  const [saving, setSaving]           = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters);
      const { data } = await api.get(`/compras?${params}`);
      setCompras(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar compras'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, [filters.page, filters.estado]);
  useEffect(() => {
    api.get('/proveedores?limit=200').then(({ data }) => setProveedores(data.data || [])).catch(() => {});
  }, []);

  const buscarProductos = async (q) => {
    if (q.length < 2) { setResProd([]); return; }
    const { data } = await api.get(`/productos?busqueda=${q}&limit=10`);
    setResProd(data.data || []);
  };
  const agregarItem = (prod) => {
    if (form.items.find(i => i.producto_id === prod.id)) return toast.error('Ya está en la lista');
    setForm(p => ({ ...p, items: [...p.items, {
      producto_id: prod.id, nombre_producto: prod.nombre, codigo: prod.codigo,
      cantidad_pedida: 1, precio_unitario: parseFloat(prod.precio_costo || prod.precio_venta || 0),
    }]}));
    setBusqProd(''); setResProd([]);
  };
  const updateItem = (idx, k, v) => setForm(p => ({ ...p, items: p.items.map((it, i) => i === idx ? { ...it, [k]: v } : it) }));
  const quitarItem = (idx)        => setForm(p => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));
  const totalForm  = form.items.reduce((s, i) => s + parseFloat(i.precio_unitario || 0) * parseFloat(i.cantidad_pedida || 0), 0);

  const crearCompra = async (e) => {
    e.preventDefault();
    if (!form.items.length) { toast.error('Agrega al menos un producto'); return; }
    setSavingNueva(true);
    try {
      await api.post('/compras', form);
      toast.success('Orden de compra creada');
      setModalNueva(false);
      setForm({ proveedor_id: '', notas: '', fecha_esperada: '', items: [] });
      cargar();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
    finally { setSavingNueva(false); }
  };

  const verDetalle = async (id) => {
    try {
      const { data } = await api.get(`/compras/${id}`);
      setDetalle(data.data);
    } catch { toast.error('Error al cargar detalle'); }
  };

  const abrirRecepcion = () => {
    setRecepciones(detalle.items.map(item => ({
      item_id:           item.id,
      producto_nombre:   item.producto_nombre,
      codigo:            item.codigo,
      cantidad_pedida:   item.cantidad_pedida,
      ya_recibida:       item.cantidad_recibida || 0,
      pendiente:         item.cantidad_pedida - (item.cantidad_recibida || 0),
      cantidad_recibida: item.cantidad_pedida - (item.cantidad_recibida || 0),
      precio_unitario:   item.precio_unitario,
    })));
    setModalRecep(true);
  };

  const updRec = (idx, val) => setRecepciones(prev => prev.map((r, i) =>
    i === idx ? { ...r, cantidad_recibida: Math.max(0, Math.min(parseFloat(val) || 0, r.pendiente)) } : r
  ));

  const confirmarRecepcion = async () => {
    const payload = recepciones.filter(r => r.cantidad_recibida > 0)
      .map(r => ({ item_id: r.item_id, cantidad_recibida: r.cantidad_recibida }));
    if (!payload.length) { toast.error('Ingresa al menos una cantidad'); return; }
    setSaving(true);
    try {
      await api.post(`/compras/${detalle.id}/recibir`, { recepciones: payload });
      toast.success('Recepción registrada — stock actualizado');
      setModalRecep(false);
      await verDetalle(detalle.id);
      cargar();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const totalOrdenes = Number(pagination.total) || 0;
  const currentPage = Number(pagination.page) || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const showingFrom = totalOrdenes === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalOrdenes);

  const recibidasCount = compras.filter((c) => c.estado === 'recibida').length;
  const pendientesCount = compras.filter((c) => ['borrador', 'enviada', 'recibida_parcial'].includes(c.estado)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdShoppingBag className="text-xl" />
            </span>
            <span>Órdenes de Compra</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Administra reposiciones a proveedores y recepción de mercancía al inventario.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargar}
            title="Actualizar órdenes"
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5"
          >
            <MdRefresh className="text-lg" />
          </button>
          <button onClick={() => setModalNueva(true)} className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
            <MdAdd className="text-xl" /> Nueva Orden
          </button>
        </div>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdShoppingBag className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Órdenes registradas</p>
            <p className="text-xl font-extrabold text-slate-800">{totalOrdenes}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Recibidas (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{recibidasCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdPendingActions className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">En curso (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{pendientesCount}</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl">
          {[
            { id: '', label: 'Todas' },
            { id: 'enviada', label: 'Enviadas' },
            { id: 'recibida_parcial', label: 'Parcial' },
            { id: 'recibida', label: 'Recibidas' },
            { id: 'cancelada', label: 'Canceladas' },
          ].map((f) => (
            <button
              key={f.id || 'all'}
              type="button"
              onClick={() => setFilters(p => ({ ...p, estado: f.id, page: 1 }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filters.estado === f.id
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          className="select sm:w-48 text-sm"
          value={filters.estado}
          onChange={e => setFilters(p => ({ ...p, estado: e.target.value, page: 1 }))}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ESTADO_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {/* Grid Lista + Detalle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Lista */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-20 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando órdenes...</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-3 sm:px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Número</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Proveedor</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                      <th className="px-3 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {compras.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-14 text-slate-400">No hay órdenes registradas</td>
                      </tr>
                    ) : compras.map(c => {
                      const selected = detalle?.id === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => verDetalle(c.id)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-indigo-50/80' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-3 sm:px-5 py-3.5">
                            <p className="font-mono font-bold text-xs text-indigo-700">{c.numero}</p>
                            <p className="text-[11px] text-slate-400">{c.created_at?.slice(0,10)}</p>
                          </td>
                          <td className="px-3 py-3.5 text-sm text-slate-700 font-medium">{c.proveedor_nombre || '—'}</td>
                          <td className="px-3 py-3.5 font-bold text-slate-800 whitespace-nowrap">{fmt(c.total)}</td>
                          <td className="px-3 py-3.5">{estadoBadge(c.estado)}</td>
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
              <div className="px-5 py-3.5 bg-slate-50/60 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                  <span className="font-semibold text-slate-700">{totalOrdenes}</span>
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

        {/* Detalle */}
        {detalle ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-4 animate-fade-in">
            <div className="flex justify-between items-start gap-3">
              <div>
                <h3 className="font-bold text-lg font-mono text-indigo-700">{detalle.numero}</h3>
                <p className="text-slate-500 text-xs mt-0.5">{detalle.proveedor_nombre || 'Sin proveedor'} · {detalle.created_at?.slice(0,10)}</p>
              </div>
              {estadoBadge(detalle.estado)}
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {detalle.items?.map((item, i) => {
                const pct = Math.round(((item.cantidad_recibida || 0) / item.cantidad_pedida) * 100);
                return (
                  <div key={i} className="bg-slate-50/80 border border-slate-100 rounded-xl p-3 text-sm">
                    <div className="flex justify-between mb-1">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-slate-800 truncate">{item.producto_nombre}</p>
                        <p className="text-xs text-slate-400 font-mono">{item.codigo} · {fmt(item.precio_unitario)} c/u</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold">
                          <span className={item.cantidad_recibida >= item.cantidad_pedida ? 'text-emerald-600' : 'text-amber-600'}>
                            {item.cantidad_recibida || 0}
                          </span>
                          <span className="text-slate-400"> / {item.cantidad_pedida}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">unidades</p>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                      <div className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-emerald-500' : 'bg-amber-400'}`}
                           style={{ width: `${Math.min(pct,100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-between font-bold text-lg">
              <span className="text-slate-800">Total</span>
              <span className="text-indigo-700">{fmt(detalle.total)}</span>
            </div>
            {detalle.notas && <p className="text-xs text-slate-500 italic border-t border-slate-100 pt-2">{detalle.notas}</p>}

            {detalle.estado !== 'recibida' && detalle.estado !== 'cancelada' && (
              <button onClick={abrirRecepcion} className="btn-success w-full justify-center py-2.5">
                <MdInventory /> Registrar recepción de mercancía
              </button>
            )}
            {detalle.estado === 'recibida' && (
              <div className="flex items-center gap-2 justify-center text-emerald-600 font-semibold text-sm py-2 bg-emerald-50 rounded-xl">
                <MdCheckCircle className="text-xl" /> Orden completamente recibida
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-slate-400 h-64 gap-2.5 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
              <MdShoppingBag className="text-2xl text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600">Selecciona una orden</p>
              <p className="text-xs text-slate-400 mt-0.5">Aquí verás los productos, avance de recepción y total de la compra.</p>
            </div>
          </div>
        )}
      </div>

      {/* Modal Nueva Orden */}
      {modalNueva && (
        <div
          onClick={() => setModalNueva(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdShoppingBag className="text-lg" />
                </span>
                <h2 className="text-base font-bold text-slate-800">Nueva Orden de Compra</h2>
              </div>
              <button
                type="button"
                onClick={() => setModalNueva(false)}
                aria-label="Cerrar modal"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <form onSubmit={crearCompra} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Proveedor</label>
                  <select className="select w-full" value={form.proveedor_id}
                    onChange={e => setForm(p => ({ ...p, proveedor_id: e.target.value }))}>
                    <option value="">Seleccionar proveedor</option>
                    {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Fecha esperada de entrega</label>
                  <input type="date" className="input w-full" value={form.fecha_esperada}
                    onChange={e => setForm(p => ({ ...p, fecha_esperada: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Agregar productos</label>
                <div className="relative">
                  <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input className="input pl-10 w-full" placeholder="Buscar producto..."
                    value={busqProd}
                    onChange={e => { setBusqProd(e.target.value); buscarProductos(e.target.value); }} />
                  {resProd.length > 0 && (
                    <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto">
                      {resProd.map(p => (
                        <button key={p.id} type="button" onClick={() => agregarItem(p)}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 text-sm">
                          <span className="font-medium">{p.nombre}</span>
                          <span className="text-slate-400 ml-2 text-xs font-mono">{p.codigo}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {form.items.length > 0 && (
                <div className="space-y-2 max-h-52 overflow-y-auto border border-slate-100 rounded-xl p-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-50 rounded-xl p-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.nombre_producto}</p>
                        <p className="text-xs text-slate-400 font-mono">{item.codigo}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                        <input type="number" min="1" step="0.001" value={item.cantidad_pedida}
                          onChange={e => updateItem(idx, 'cantidad_pedida', e.target.value)}
                          className="input w-20 text-center text-sm" placeholder="Cant." />
                        <input type="number" step="0.01" value={item.precio_unitario}
                          onChange={e => updateItem(idx, 'precio_unitario', e.target.value)}
                          className="input w-24 sm:w-28 text-sm" placeholder="Precio" />
                        <span className="text-sm font-semibold min-w-[70px] text-right">{fmt(item.cantidad_pedida * item.precio_unitario)}</span>
                        <button type="button" onClick={() => quitarItem(idx)} className="text-rose-400 hover:text-rose-600 p-1"><MdClose /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {form.items.length > 0 && (
                <div className="flex justify-end font-bold text-lg border-t border-slate-100 pt-3">Total: {fmt(totalForm)}</div>
              )}
              <div>
                <label className="label">Notas</label>
                <textarea className="input w-full h-16 resize-none" value={form.notas}
                  onChange={e => setForm(p => ({ ...p, notas: e.target.value }))}
                  placeholder="Condiciones de pago, instrucciones..." />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setModalNueva(false)} className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium">Cancelar</button>
                <button type="submit" disabled={savingNueva} className="btn-primary px-5 py-2.5 text-sm gap-2">
                  {savingNueva ? <><ButtonSpinner className="w-4 h-4" /><span>Creando...</span></> : 'Crear Orden'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Recepción */}
      {modalRecep && (
        <div
          onClick={() => setModalRecep(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-slate-800">Registrar Recepción</h2>
                <p className="text-xs text-slate-400">El stock se actualizará automáticamente</p>
              </div>
              <button
                type="button"
                onClick={() => setModalRecep(false)}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                <MdClose className="text-lg" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="space-y-3">
                {recepciones.map((r, idx) => (
                  <div key={idx} className="bg-slate-50/80 border border-slate-100 rounded-2xl p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-semibold text-sm text-slate-800">{r.producto_nombre}</p>
                        <p className="text-xs text-slate-400 font-mono">{r.codigo} · {fmt(r.precio_unitario)} c/u</p>
                      </div>
                      <div className="text-right text-xs text-slate-500 space-y-0.5">
                        <p>Pedido: <strong>{r.cantidad_pedida}</strong></p>
                        <p>Ya recibido: <strong className="text-emerald-600">{r.ya_recibida}</strong></p>
                        <p>Pendiente: <strong className="text-amber-600">{r.pendiente}</strong></p>
                      </div>
                    </div>
                    {r.pendiente > 0 ? (
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <label className="text-sm font-medium text-slate-700 whitespace-nowrap">Recibir ahora:</label>
                        <input type="number" min="0" max={r.pendiente} step="1"
                          value={r.cantidad_recibida}
                          onChange={e => updRec(idx, e.target.value)}
                          className="input flex-1 min-w-[80px] text-center font-bold text-indigo-700" />
                        <span className="text-sm text-slate-400 whitespace-nowrap">de {r.pendiente}</span>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-600 flex items-center gap-1"><MdCheckCircle /> Completamente recibido</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setModalRecep(false)} className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium">Cancelar</button>
                <button type="button" onClick={confirmarRecepcion} disabled={saving} className="btn-success px-5 py-2.5 text-sm gap-2">
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Confirmando...</span></> : <><MdInventory /> Confirmar recepción</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
