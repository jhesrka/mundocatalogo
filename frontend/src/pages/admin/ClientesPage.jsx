import { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdEdit, MdSearch, MdPerson,
  MdClose, MdShoppingCart, MdAttachMoney, MdTrendingUp,
  MdStar, MdRefresh, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const fmtDT = (d) => d ? new Date(d).toLocaleDateString('es-PE', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const avatar = (c) => (c.nombres?.[0] ?? '?').toUpperCase();
const avatarGrad = (i) => {
  const g = ['from-indigo-500 to-purple-500','from-emerald-500 to-teal-500','from-amber-500 to-orange-500','from-pink-500 to-rose-500','from-cyan-500 to-blue-500'];
  return g[i % g.length];
};

const ESTADO_PED = {
  confirmado: 'bg-blue-50 text-blue-700 border-blue-200/70',
  en_proceso: 'bg-amber-50 text-amber-700 border-amber-200/70',
  enviado:    'bg-purple-50 text-purple-700 border-purple-200/70',
  entregado:  'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  cancelado:  'bg-rose-50 text-rose-700 border-rose-200/70',
  devuelto:   'bg-orange-50 text-orange-700 border-orange-200/70',
  borrador:   'bg-slate-100 text-slate-600 border-slate-200',
};

const FORM_EMPTY = {
  nombres:'', apellidos:'', email:'', telefono:'',
  tipo:'persona', ruc_nit_dni:'', razon_social:'', direccion:'', ciudad:'',
};

const PAGE_SIZE = 10;

export default function ClientesPage() {
  const { fmt } = useStoreConfig();
  const [clientes,    setClientes]    = useState([]);
  const [pagination,  setPagination]  = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading,     setLoading]     = useState(true);
  const [filters,     setFilters]     = useState({ busqueda:'', page: 1, limit: PAGE_SIZE, orden:'reciente' });

  // Modal crear/editar
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(FORM_EMPTY);
  const [saving,  setSaving]  = useState(false);

  // Panel perfil
  const [perfil,        setPerfil]        = useState(null);
  const [loadingPerfil, setLoadingPerfil] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...filters });
      const { data } = await api.get(`/clientes?${params}`);
      setClientes(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar clientes'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { cargar(); }, [cargar]);

  const verPerfil = async (id) => {
    setLoadingPerfil(true);
    try {
      const { data } = await api.get(`/clientes/${id}`);
      setPerfil(data.data);
    } catch { toast.error('Error al cargar perfil'); }
    finally { setLoadingPerfil(false); }
  };

  const abrirModal = (cli = null) => {
    setEditing(cli);
    setForm(cli ? { ...FORM_EMPTY, ...cli } : FORM_EMPTY);
    setModal(true);
  };

  const guardar = async (e) => {
    e?.preventDefault();
    if (!form.nombres.trim()) return toast.error('Nombre requerido');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/clientes/${editing.id}`, form);
        toast.success('Cliente actualizado');
      } else {
        await api.post('/clientes', form);
        toast.success('Cliente creado');
      }
      setModal(false);
      cargar();
      if (perfil?.id === editing?.id) verPerfil(editing.id);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  };

  const totalClientes = Number(pagination.total) || 0;
  const currentPage = Number(pagination.page) || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const showingFrom = totalClientes === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalClientes);

  const conComprasCount = clientes.filter((c) => Number(c.total_pedidos || 0) > 0).length;
  const ingresoVista = clientes.reduce((acc, c) => acc + parseFloat(c.total_gastado || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdPerson className="text-xl" />
            </span>
            <span>Clientes</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Directorio CRM, historial de compras y métricas por cliente.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargar}
            title="Actualizar clientes"
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5"
          >
            <MdRefresh className="text-lg" />
          </button>
          <button
            type="button"
            onClick={() => abrirModal()}
            className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm"
          >
            <MdAdd className="text-xl" /> Nuevo cliente
          </button>
        </div>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdPerson className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Clientes registrados</p>
            <p className="text-xl font-extrabold text-slate-800">{totalClientes}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdShoppingCart className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Con compras (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{conComprasCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdAttachMoney className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Facturado (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{fmt(ingresoVista)}</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            className="input pl-10 pr-9 w-full"
            placeholder="Buscar por nombre, email o documento..."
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
          value={filters.orden}
          onChange={e => setFilters(p => ({ ...p, orden: e.target.value, page: 1 }))}
        >
          <option value="reciente">Más recientes</option>
          <option value="mas_compras">Más compras</option>
          <option value="mas_gastado">Mayor gasto total</option>
          <option value="ticket_mayor">Mayor ticket</option>
        </select>
      </div>

      {/* Grid Lista + Perfil */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">

        {/* Lista */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-20 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando clientes...</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cliente</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pedidos</th>
                      <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                      <th className="px-3 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {clientes.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-14 text-slate-400">
                          No hay clientes registrados
                        </td>
                      </tr>
                    ) : clientes.map((c, idx) => {
                      const selected = perfil?.id === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => verPerfil(c.id)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-indigo-50/80' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(idx)} flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-xs`}>
                                {avatar(c)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-800 text-xs truncate max-w-[140px]">
                                  {c.nombres} {c.apellidos}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate max-w-[140px]">
                                  {c.email || '—'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span className="font-semibold text-slate-700">{c.total_pedidos ?? 0}</span>
                            {parseInt(c.total_pedidos) > 5 && <MdStar className="inline text-amber-400 text-xs ml-0.5" />}
                          </td>
                          <td className="px-3 py-3.5 font-bold text-indigo-700 text-xs whitespace-nowrap">
                            {fmt(c.total_gastado)}
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={e => { e.stopPropagation(); abrirModal(c); }}
                              title="Editar cliente"
                              className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                            >
                              <MdEdit className="text-sm" />
                            </button>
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
                  <span className="font-semibold text-slate-700">{totalClientes}</span>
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

        {/* Panel perfil */}
        <div className="xl:col-span-3">
          {loadingPerfil && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center h-64 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Cargando perfil del cliente...</p>
            </div>
          )}

          {!loadingPerfil && !perfil && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center h-64 text-slate-400 gap-2.5 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                <MdPerson className="text-2xl text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600">Selecciona un cliente</p>
                <p className="text-xs text-slate-400 mt-0.5">Haz clic en cualquier cliente para ver su historial, ticket promedio y productos favoritos.</p>
              </div>
            </div>
          )}

          {!loadingPerfil && perfil && (
            <div className="space-y-4 animate-fade-in">
              {/* Header perfil */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">
                <div className="flex flex-wrap sm:flex-nowrap items-start gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${avatarGrad(0)} flex items-center justify-center text-white font-extrabold text-2xl flex-shrink-0 shadow-sm`}>
                    {avatar(perfil)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg text-slate-800 truncate">{perfil.nombres} {perfil.apellidos}</h3>
                    <p className="text-slate-500 text-sm break-all">{perfil.email || '—'}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {perfil.telefono && <span className="text-xs bg-slate-100 px-2.5 py-0.5 rounded-full text-slate-600">{perfil.telefono}</span>}
                      {perfil.ciudad && <span className="text-xs bg-slate-100 px-2.5 py-0.5 rounded-full text-slate-600">{perfil.ciudad}</span>}
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${perfil.tipo === 'empresa' ? 'bg-blue-50 text-blue-700 border border-blue-200/70' : 'bg-slate-100 text-slate-600'}`}>
                        {perfil.tipo === 'empresa' ? 'Empresa' : 'Persona'}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => abrirModal(perfil)} className="btn-secondary btn-sm flex-shrink-0 flex items-center gap-1">
                    <MdEdit className="text-sm" /> Editar
                  </button>
                </div>

                {/* KPIs cliente */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100">
                  <div className="bg-slate-50/80 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center text-indigo-600 mb-1">
                      <MdShoppingCart className="text-lg" />
                    </div>
                    <p className="text-xl font-extrabold text-slate-800">{perfil.total_pedidos ?? 0}</p>
                    <p className="text-[11px] text-slate-400">Pedidos</p>
                  </div>
                  <div className="bg-slate-50/80 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center text-emerald-600 mb-1">
                      <MdAttachMoney className="text-lg" />
                    </div>
                    <p className="text-lg font-extrabold text-slate-800">{fmt(perfil.total_gastado)}</p>
                    <p className="text-[11px] text-slate-400">Total gastado</p>
                  </div>
                  <div className="bg-slate-50/80 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center text-amber-600 mb-1">
                      <MdTrendingUp className="text-lg" />
                    </div>
                    <p className="text-lg font-extrabold text-slate-800">{fmt(perfil.ticket_promedio)}</p>
                    <p className="text-[11px] text-slate-400">Ticket prom.</p>
                  </div>
                </div>
                {perfil.ultimo_pedido && (
                  <p className="text-xs text-slate-400 text-center mt-3">Último pedido: {fmtDT(perfil.ultimo_pedido)}</p>
                )}
              </div>

              {/* Productos favoritos */}
              {perfil.topProductos?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                  <h4 className="font-semibold text-slate-700 text-sm mb-3 flex items-center gap-1.5">
                    <MdStar className="text-amber-400 text-base" /> Productos más comprados
                  </h4>
                  <div className="space-y-2">
                    {perfil.topProductos.map((p, i) => (
                      <div key={i} className="flex items-center justify-between text-sm bg-slate-50/80 rounded-xl px-3 py-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0">{i+1}</span>
                          <span className="text-slate-700 font-medium line-clamp-1">{p.nombre_producto}</span>
                        </div>
                        <div className="text-right flex-shrink-0 ml-2">
                          <span className="font-bold text-indigo-700">{p.veces}×</span>
                          <span className="text-slate-400 text-xs ml-1.5">{fmt(p.subtotal)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Historial de pedidos */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h4 className="font-semibold text-slate-700 text-sm mb-3">Historial de pedidos</h4>
                {!perfil.pedidos?.length ? (
                  <p className="text-slate-400 text-sm text-center py-4">Sin pedidos</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {perfil.pedidos.map(p => (
                      <div key={p.id} className="flex items-center justify-between text-sm bg-slate-50/80 border border-slate-100 rounded-xl px-3.5 py-2.5">
                        <div>
                          <p className="font-mono font-bold text-xs text-indigo-700">{p.numero}</p>
                          <p className="text-[11px] text-slate-400">{fmtDT(p.created_at)}</p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${ESTADO_PED[p.estado] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                            {p.estado}
                          </span>
                          <span className="font-bold text-sm text-slate-800">{fmt(p.total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal crear/editar */}
      {modal && (
        <div
          onClick={() => setModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MdPerson className="text-lg" />
                </span>
                <h2 className="font-bold text-base text-slate-800">{editing ? 'Editar cliente' : 'Nuevo cliente'}</h2>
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
            <form onSubmit={guardar} className="p-6 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Nombres *</label>
                  <input className="input w-full" value={form.nombres} required onChange={e => setForm(p => ({ ...p, nombres: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Apellidos</label>
                  <input className="input w-full" value={form.apellidos} onChange={e => setForm(p => ({ ...p, apellidos: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input w-full" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Teléfono</label>
                  <input className="input w-full" value={form.telefono} onChange={e => setForm(p => ({ ...p, telefono: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Tipo</label>
                  <select className="select w-full" value={form.tipo} onChange={e => setForm(p => ({ ...p, tipo: e.target.value }))}>
                    <option value="persona">Persona</option>
                    <option value="empresa">Empresa</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">DNI / RUC</label>
                  <input className="input w-full" value={form.ruc_nit_dni} onChange={e => setForm(p => ({ ...p, ruc_nit_dni: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Ciudad</label>
                  <input className="input w-full" value={form.ciudad} onChange={e => setForm(p => ({ ...p, ciudad: e.target.value }))} />
                </div>
              </div>
              {form.tipo === 'empresa' && (
                <div>
                  <label className="label">Razón social</label>
                  <input className="input w-full" value={form.razon_social} onChange={e => setForm(p => ({ ...p, razon_social: e.target.value }))} />
                </div>
              )}
              <div>
                <label className="label">Dirección</label>
                <input className="input w-full" value={form.direccion} onChange={e => setForm(p => ({ ...p, direccion: e.target.value }))} />
              </div>
              <div className="pt-3 flex justify-end gap-3">
                <button type="button" onClick={() => setModal(false)} className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition text-sm font-medium">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="btn-primary px-5 py-2.5 text-sm gap-2 disabled:opacity-60">
                  {saving ? <><ButtonSpinner className="w-4 h-4" /><span>Guardando...</span></> : editing ? 'Actualizar' : 'Crear cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
