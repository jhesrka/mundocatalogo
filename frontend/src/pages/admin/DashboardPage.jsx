import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  MdShoppingCart, MdAttachMoney, MdInventory, MdPeople,
  MdWarning, MdTrendingUp, MdRefresh, MdCheckCircle,
  MdCreditCard, MdArrowForward, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import { useStoreConfig } from '../../context/ThemeContext';

/* ── helpers ── */
const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#f43f5e', '#0ea5e9', '#8b5cf6', '#14b8a6'];

const PAGE_SIZE = 10;

const fmtFecha = (d) =>
  d ? new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

const fmtFechaCorta = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d).slice(0, 10);
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
};

const safe = (settled, fallback = []) =>
  settled?.status === 'fulfilled' ? settled.value.data.data ?? fallback : fallback;

const ESTADO_CLS = {
  borrador:   'bg-slate-100 text-slate-700',
  confirmado: 'bg-blue-50 text-blue-700',
  en_proceso: 'bg-indigo-50 text-indigo-700',
  enviado:    'bg-cyan-50 text-cyan-700',
  entregado:  'bg-emerald-50 text-emerald-700',
  cancelado:  'bg-red-50 text-red-700',
  devuelto:   'bg-orange-50 text-orange-700',
};

const PAGO_CLS = {
  pendiente: 'bg-amber-50 text-amber-700',
  pagado:    'bg-emerald-50 text-emerald-700',
  parcial:   'bg-blue-50 text-blue-700',
  anulado:   'bg-red-50 text-red-700',
};

/* ── KPI Card limpia y consistente ── */
function KpiCard({ label, value, sub, icon: Icon, iconBg, iconColor, accentBorder, to }) {
  const content = (
    <div className={`bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all h-full flex flex-col justify-between ${accentBorder || ''}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 leading-tight">
          {label}
        </span>
        <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`text-lg ${iconColor}`} />
        </div>
      </div>
      <div className="mt-2.5">
        <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums whitespace-nowrap truncate leading-tight">
          {value ?? 0}
        </p>
        <p className="text-xs text-slate-400 mt-1 truncate">{sub}</p>
      </div>
    </div>
  );

  return to ? (
    <Link to={to} className="block focus:outline-none focus:ring-2 focus:ring-emerald-500/30 rounded-2xl">
      {content}
    </Link>
  ) : content;
}

/* ── Paginación compacta para tarjetas ── */
function MiniPagination({ page, total, onChange }) {
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs text-slate-500">
      <span>Página {page} de {totalPages}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          aria-label="Anterior"
        >
          <MdChevronLeft className="text-base" />
        </button>
        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          aria-label="Siguiente"
        >
          <MdChevronRight className="text-base" />
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { fmt, simbolo, moneda } = useStoreConfig();
  const [resumen,      setResumen]      = useState(null);
  const [ventasDia,    setVentasDia]    = useState([]);
  const [categorias,   setCategorias]   = useState([]);
  const [topClientes,  setTopClientes]  = useState([]);
  const [ultimosPed,   setUltimosPed]   = useState([]);
  const [bajoStock,    setBajoStock]    = useState([]);
  const [productosTop, setProductosTop] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  const [pedPage, setPedPage] = useState(1);
  const [stockPage, setStockPage] = useState(1);

  const ahora = new Date();
  const hora  = ahora.getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const fechaStr = ahora.toLocaleDateString('es-PE',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const cargar = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [r1, r2, r3, r4, r5, r6, r7] = await Promise.allSettled([
        api.get('/dashboard/resumen'),
        api.get('/dashboard/ventas-por-dia?dias=30'),
        api.get('/dashboard/ventas-por-categoria'),
        api.get('/dashboard/top-clientes'),
        api.get('/dashboard/ultimos-pedidos'),
        api.get('/dashboard/bajo-stock'),
        api.get('/dashboard/productos-top'),
      ]);

      if (r1.status === 'fulfilled') setResumen(r1.value.data.data);
      else toast.error('Error al cargar resumen');

      setVentasDia(safe(r2));
      setCategorias(safe(r3));
      setTopClientes(safe(r4));
      setUltimosPed(safe(r5));
      setBajoStock(safe(r6));
      setProductosTop(safe(r7));
      setPedPage(1);
      setStockPage(1);
    } catch {
      toast.error('Error inesperado');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { cargar(false); }, []);

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-56 bg-slate-200 rounded-lg" />
          <div className="h-7 w-40 bg-slate-200 rounded-lg" />
        </div>
        <div className="h-9 w-28 bg-slate-200 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 bg-white rounded-2xl border border-slate-100 p-4" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-72 bg-white rounded-2xl border border-slate-100 lg:col-span-2" />
        <div className="h-72 bg-white rounded-2xl border border-slate-100" />
      </div>
    </div>
  );

  const kpis = [
    {
      label: 'Ventas Hoy',
      value: fmt(resumen?.ventas_hoy?.total),
      sub:   `${resumen?.ventas_hoy?.pedidos || 0} pedidos hoy`,
      icon:  MdAttachMoney,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      to: '/admin/pedidos',
    },
    {
      label: 'Ventas del Mes',
      value: fmt(resumen?.ventas_mes?.total),
      sub:   `${resumen?.ventas_mes?.pedidos || 0} pedidos este mes`,
      icon:  MdTrendingUp,
      iconBg: 'bg-teal-50',
      iconColor: 'text-teal-600',
      to: '/admin/reportes',
    },
    {
      label: 'Productos',
      value: resumen?.total_productos ?? 0,
      sub:   'en catálogo activo',
      icon:  MdInventory,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      to: '/admin/productos',
    },
    {
      label: 'Clientes',
      value: resumen?.total_clientes ?? 0,
      sub:   'registrados activos',
      icon:  MdPeople,
      iconBg: 'bg-sky-50',
      iconColor: 'text-sky-600',
      to: '/admin/clientes',
    },
    {
      label: 'Bajo Stock',
      value: resumen?.bajo_stock ?? 0,
      sub:   'productos críticos',
      icon:  MdWarning,
      iconBg: resumen?.bajo_stock > 0 ? 'bg-red-50' : 'bg-slate-100',
      iconColor: resumen?.bajo_stock > 0 ? 'text-red-600' : 'text-slate-500',
      accentBorder: resumen?.bajo_stock > 0 ? 'border-red-100' : '',
      to: '/admin/inventario',
    },
    {
      label: 'Pagos Pendientes',
      value: resumen?.pedidos_pendientes ?? 0,
      sub:   'pedidos por cobrar',
      icon:  MdCreditCard,
      iconBg: resumen?.pedidos_pendientes > 0 ? 'bg-violet-50' : 'bg-slate-100',
      iconColor: resumen?.pedidos_pendientes > 0 ? 'text-violet-600' : 'text-slate-500',
      to: '/admin/pedidos',
    },
  ];

  const pedSlice = ultimosPed.slice((pedPage - 1) * PAGE_SIZE, pedPage * PAGE_SIZE);
  const stockSlice = bajoStock.slice((stockPage - 1) * PAGE_SIZE, stockPage * PAGE_SIZE);
  const totalCatVentas = categorias.reduce((acc, c) => acc + Number(c.total_ventas || 0), 0);

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-slate-400 text-xs font-medium capitalize">{saludo} — {fechaStr}</p>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5 tracking-tight">Dashboard</h1>
        </div>
        <button
          onClick={() => cargar(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl
                     text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shadow-sm text-sm font-medium disabled:opacity-60"
        >
          <MdRefresh className={`text-base ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* ── Gráficas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Área ventas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4 gap-2">
            <div>
              <h3 className="font-bold text-slate-800">Ventas — últimos 30 días</h3>
              <p className="text-xs text-slate-400 mt-0.5">Total en {moneda} ({simbolo})</p>
            </div>
            {ventasDia.length > 0 && (
              <span className="text-xs bg-emerald-50 text-emerald-700 font-semibold px-3 py-1 rounded-full">
                {ventasDia.length} {ventasDia.length === 1 ? 'día con venta' : 'días con venta'}
              </span>
            )}
          </div>
          {ventasDia.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-52 text-slate-300">
              <MdTrendingUp className="text-5xl mb-2" />
              <p className="text-sm text-slate-400">Sin ventas en los últimos 30 días</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={ventasDia} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  tickFormatter={fmtFechaCorta}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${simbolo}${v}`}
                />
                <Tooltip
                  formatter={v => [fmt(v), 'Ventas']}
                  labelFormatter={l => `Fecha: ${fmtFechaCorta(l)}`}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #f1f5f9',
                    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total_ventas"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#gVentas)"
                  dot={{ r: 4, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#059669' }}
                  name="Ventas"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie categorías */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col">
          <div className="mb-2">
            <h3 className="font-bold text-slate-800">Por Categoría</h3>
            <p className="text-xs text-slate-400">Ventas del mes</p>
          </div>
          {categorias.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 py-10 text-slate-300">
              <div className="w-16 h-16 rounded-full border-4 border-dashed border-slate-200 flex items-center justify-center mb-3">
                <MdInventory className="text-2xl text-slate-300" />
              </div>
              <p className="text-sm text-slate-400">Sin datos de ventas</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={165}>
                <PieChart>
                  <Pie
                    data={categorias}
                    dataKey="total_ventas"
                    nameKey="categoria"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={40}
                    paddingAngle={2}
                  >
                    {categorias.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    formatter={v => fmt(v)}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #f1f5f9',
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {categorias.slice(0, 5).map((c, i) => {
                  const pct = totalCatVentas > 0
                    ? Math.round((Number(c.total_ventas || 0) / totalCatVentas) * 100)
                    : 0;
                  return (
                    <div key={c.categoria} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                      <span className="flex-1 text-slate-600 truncate font-medium">{c.categoria}</span>
                      <span className="text-[11px] text-slate-400 tabular-nums">{pct}%</span>
                      <span className="font-bold text-slate-800 tabular-nums">{fmt(c.total_ventas)}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Últimos pedidos + Bajo stock ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

        {/* Últimos pedidos */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 xl:col-span-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <span className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <MdShoppingCart className="text-emerald-600 text-base" />
                </span>
                Últimos pedidos
              </h3>
              <Link
                to="/admin/pedidos"
                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
              >
                Ver todos <MdArrowForward />
              </Link>
            </div>
            {ultimosPed.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-300">
                <MdShoppingCart className="text-4xl mb-2" />
                <p className="text-sm text-slate-400">Sin pedidos registrados aún</p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      {['Pedido', 'Cliente', 'Estado', 'Pago', 'Total', 'Fecha'].map(h => (
                        <th key={h} className={`pb-2.5 font-semibold ${h === 'Total' || h === 'Fecha' ? 'text-right' : 'text-left'}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {pedSlice.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 font-mono text-xs font-bold text-emerald-700 pr-2 whitespace-nowrap">
                          {p.numero || `#${String(p.id).padStart(4, '0')}`}
                        </td>
                        <td className="py-3 text-slate-700 max-w-[120px] truncate pr-2 font-medium">{p.cliente}</td>
                        <td className="py-3 pr-2">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${ESTADO_CLS[p.estado] || 'bg-slate-100 text-slate-600'}`}>
                            {p.estado}
                          </span>
                        </td>
                        <td className="py-3 pr-2">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${PAGO_CLS[p.estado_pago] || 'bg-slate-100 text-slate-600'}`}>
                            {p.estado_pago}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold text-slate-800 text-sm tabular-nums whitespace-nowrap">
                          {fmt(p.total)}
                        </td>
                        <td className="py-3 text-right text-xs text-slate-400 whitespace-nowrap pl-2">
                          {fmtFecha(p.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <MiniPagination page={pedPage} total={ultimosPed.length} onChange={setPedPage} />
        </div>

        {/* Bajo stock */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 xl:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <span className="w-8 h-8 bg-red-50 rounded-xl flex items-center justify-center">
                  <MdWarning className="text-red-500 text-base" />
                </span>
                Bajo Stock
              </h3>
              <Link
                to="/admin/inventario"
                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
              >
                Inventario <MdArrowForward />
              </Link>
            </div>
            {bajoStock.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mb-3">
                  <MdCheckCircle className="text-3xl text-emerald-500" />
                </div>
                <p className="text-sm font-semibold text-slate-700">Stock en buen nivel</p>
                <p className="text-xs text-slate-400 mt-1">Ningún producto crítico</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {stockSlice.map(item => {
                  const pct = item.stock_minimo > 0
                    ? Math.min((item.stock_actual / item.stock_minimo) * 100, 100)
                    : 0;
                  const color = item.stock_actual === 0 ? 'bg-red-500' : 'bg-amber-400';
                  return (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 truncate">{item.nombre}</span>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex-shrink-0 tabular-nums ${
                          item.stock_actual === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {item.stock_actual === 0 ? 'Agotado' : `${item.stock_actual} uds`}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] text-slate-400">Mínimo: {item.stock_minimo}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <MiniPagination page={stockPage} total={bajoStock.length} onChange={setStockPage} />
        </div>
      </div>

      {/* ── Top Productos + Top Clientes ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Top productos */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <span className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center">
                <MdTrendingUp className="text-emerald-600 text-base" />
              </span>
              Más vendidos — 30 días
            </h3>
            <Link
              to="/admin/productos"
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
            >
              Catálogo <MdArrowForward />
            </Link>
          </div>
          {productosTop.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-300">
              <MdInventory className="text-4xl mb-2" />
              <p className="text-sm text-slate-400">Sin ventas en este período</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {productosTop.slice(0, 10).map((p, i) => {
                const maxU = productosTop[0]?.unidades_vendidas || 1;
                const badgeCls =
                  i === 0 ? 'bg-amber-100 text-amber-700' :
                  i === 1 ? 'bg-slate-100 text-slate-700' :
                  i === 2 ? 'bg-orange-100 text-orange-700' :
                  'bg-slate-50 text-slate-500';
                return (
                  <div key={p.id} className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${badgeCls}`}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-700 truncate">{p.nombre}</p>
                        <span className="text-xs font-bold text-emerald-600 tabular-nums flex-shrink-0">
                          {fmt(p.ingresos)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${(p.unidades_vendidas / maxU) * 100}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums flex-shrink-0">
                          {p.unidades_vendidas} uds
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top clientes */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <span className="w-8 h-8 bg-sky-50 rounded-xl flex items-center justify-center">
                <MdPeople className="text-sky-600 text-base" />
              </span>
              Top Clientes
            </h3>
            <Link
              to="/admin/clientes"
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
            >
              Ver clientes <MdArrowForward />
            </Link>
          </div>
          {topClientes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-300">
              <MdPeople className="text-4xl mb-2" />
              <p className="text-sm text-slate-400">Sin clientes con compras aún</p>
            </div>
          ) : (
            <div className="space-y-2">
              {topClientes.slice(0, 10).map((c, i) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    i === 0 ? 'bg-amber-100 text-amber-700' :
                    i === 1 ? 'bg-slate-100 text-slate-600' :
                    i === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-emerald-50 text-emerald-600'
                  }`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-700 truncate">{c.nombre}</p>
                    <p className="text-xs text-slate-400 truncate">{c.email}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-emerald-600 tabular-nums">{fmt(c.total_gastado)}</p>
                    <p className="text-xs text-slate-400">{c.total_pedidos} pedidos</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
