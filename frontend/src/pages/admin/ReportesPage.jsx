import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Line, PieChart, Pie, Cell, ComposedChart, Legend,
} from 'recharts';
import {
  MdRefresh, MdBarChart, MdTrendingUp, MdPieChart, MdDownload,
  MdTableChart, MdAttachMoney, MdShoppingCart, MdReceipt, MdInventory,
} from 'react-icons/md';
import { exportarCSV } from '../../utils/exportCsv';
import { useStoreConfig } from '../../context/ThemeContext';

const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#f43f5e', '#0ea5e9', '#8b5cf6', '#14b8a6'];

const fmtFechaCorta = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d).slice(0, 10);
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
};

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid #f1f5f9',
  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
  fontSize: '12px',
};

function BtnExport({ onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title="Exportar CSV"
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
                 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80
                 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
    >
      <MdDownload className="text-sm" />
      CSV
    </button>
  );
}

export default function ReportesPage() {
  const { fmt, simbolo } = useStoreConfig();
  const [masVendidos, setMasVendidos] = useState([]);
  const [ventasDia, setVentasDia]     = useState([]);
  const [categorias, setCategorias]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [periodo, setPeriodo]         = useState('30');

  // ── Exportar CSV ──────────────────────────────────────────────────
  const exportVentas = () => exportarCSV(
    ventasDia,
    ['fecha', 'total_ventas', 'num_pedidos'],
    ['Fecha', `Total ventas (${simbolo})`, 'Núm. pedidos'],
    `ventas_por_dia_${periodo}d`
  );

  const exportCategorias = () => exportarCSV(
    categorias,
    ['categoria', 'total_ventas', 'num_pedidos'],
    ['Categoría', `Total ventas (${simbolo})`, 'Núm. pedidos'],
    `ventas_por_categoria_${periodo}d`
  );

  const exportMasVendidos = () => exportarCSV(
    masVendidos,
    ['nombre', 'codigo', 'categoria', 'total_vendido', 'total_ingresos'],
    ['Producto', 'Código', 'Categoría', 'Unidades vendidas', `Ingresos (${simbolo})`],
    `productos_mas_vendidos_${periodo}d`
  );

  const cargar = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [r1, r2, r3] = await Promise.all([
        api.get('/productos/mas-vendidos?limit=10'),
        api.get(`/dashboard/ventas-por-dia?dias=${periodo}`),
        api.get('/dashboard/ventas-por-categoria'),
      ]);
      setMasVendidos(r1.data.data || []);
      setVentasDia(r2.data.data || []);
      setCategorias(r3.data.data || []);
    } catch {
      toast.error('Error al cargar reportes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { cargar(false); }, [periodo]);

  const totalVentasPeriodo = ventasDia.reduce((acc, d) => acc + Number(d.total_ventas || 0), 0);
  const totalPedidosPeriodo = ventasDia.reduce((acc, d) => acc + Number(d.num_pedidos || 0), 0);
  const ticketPromedio = totalPedidosPeriodo > 0 ? totalVentasPeriodo / totalPedidosPeriodo : 0;
  const totalUnidadesTop = masVendidos.reduce((acc, p) => acc + Number(p.total_vendido || 0), 0);
  const totalCatVentas = categorias.reduce((acc, c) => acc + Number(c.total_ventas || 0), 0);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reportes y Analíticas</h1>
          <p className="text-slate-500 text-sm">Análisis de ventas, productos y rendimiento</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 shadow-sm"
            value={periodo}
            onChange={e => setPeriodo(e.target.value)}
          >
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
          </select>
          <button
            onClick={() => cargar(true)}
            disabled={refreshing}
            title="Recargar datos"
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shadow-sm disabled:opacity-60"
          >
            <MdRefresh className={`text-lg ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
          <button
            onClick={() => { exportVentas(); exportCategorias(); exportMasVendidos(); }}
            disabled={loading || (ventasDia.length === 0 && categorias.length === 0 && masVendidos.length === 0)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
                       bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm
                       disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <MdTableChart className="text-base" />
            Exportar todo
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-100" />
            ))}
          </div>
          <div className="h-80 bg-white rounded-2xl border border-slate-100" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 bg-white rounded-2xl border border-slate-100" />
            <div className="h-80 bg-white rounded-2xl border border-slate-100" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* ── Resumen del período ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                <MdAttachMoney className="text-2xl text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ventas ({periodo}d)</p>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums truncate">{fmt(totalVentasPeriodo)}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center flex-shrink-0">
                <MdShoppingCart className="text-xl text-sky-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pedidos ({periodo}d)</p>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums">{totalPedidosPeriodo}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                <MdReceipt className="text-xl text-amber-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ticket Promedio</p>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums truncate">{fmt(ticketPromedio)}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0">
                <MdInventory className="text-xl text-violet-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Unidades Top 10</p>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums">{totalUnidadesTop}</p>
              </div>
            </div>
          </div>

          {/* ── Evolución de Ventas ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <MdTrendingUp className="text-emerald-600 text-lg" />
                </span>
                <div>
                  <h3 className="font-bold text-slate-800">Evolución de Ventas</h3>
                  <p className="text-xs text-slate-400">Ingresos diarios vs. número de pedidos</p>
                </div>
              </div>
              <BtnExport onClick={exportVentas} disabled={ventasDia.length === 0} />
            </div>
            {ventasDia.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-slate-300">
                <MdTrendingUp className="text-4xl mb-2" />
                <p className="text-sm text-slate-400">Sin datos en el período seleccionado</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={ventasDia} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="fecha"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                    tickFormatter={fmtFechaCorta}
                  />
                  <YAxis
                    yAxisId="ventas"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `${simbolo}${v}`}
                  />
                  <YAxis
                    yAxisId="pedidos"
                    orientation="right"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v, name) => name === `Ventas (${simbolo})` ? [fmt(v), name] : [v, name]}
                    labelFormatter={l => `Fecha: ${fmtFechaCorta(l)}`}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar
                    yAxisId="pedidos"
                    dataKey="num_pedidos"
                    fill="#10b981"
                    opacity={0.35}
                    barSize={36}
                    name="Pedidos"
                    radius={[6, 6, 0, 0]}
                  />
                  <Line
                    yAxisId="ventas"
                    type="monotone"
                    dataKey="total_ventas"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    name={`Ventas (${simbolo})`}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ── Ventas por categoría ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                      <MdPieChart className="text-amber-500 text-lg" />
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-800">Ventas por Categoría</h3>
                      <p className="text-xs text-slate-400">Distribución de ingresos</p>
                    </div>
                  </div>
                  <BtnExport onClick={exportCategorias} disabled={categorias.length === 0} />
                </div>
                {categorias.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-14 text-slate-300">
                    <MdPieChart className="text-4xl mb-2" />
                    <p className="text-sm text-slate-400">Sin datos</p>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={categorias}
                          dataKey="total_ventas"
                          nameKey="categoria"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={82}
                          paddingAngle={2}
                        >
                          {categorias.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={v => fmt(v)} contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                      {categorias.slice(0, 6).map((c, i) => {
                        const pct = totalCatVentas > 0
                          ? Math.round((Number(c.total_ventas || 0) / totalCatVentas) * 100)
                          : 0;
                        return (
                          <div key={i} className="flex items-center justify-between text-sm gap-2">
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ background: COLORS[i % COLORS.length] }}
                              />
                              <span className="text-slate-600 truncate font-medium">{c.categoria}</span>
                            </span>
                            <div className="flex items-center gap-3 flex-shrink-0 tabular-nums">
                              <span className="text-xs text-slate-400">{pct}%</span>
                              <span className="font-bold text-slate-800">{fmt(c.total_ventas)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* ── Productos más vendidos ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                      <MdBarChart className="text-emerald-600 text-lg" />
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-800">Productos Más Vendidos</h3>
                      <p className="text-xs text-slate-400">Ranking por unidades vendidas</p>
                    </div>
                  </div>
                  <BtnExport onClick={exportMasVendidos} disabled={masVendidos.length === 0} />
                </div>
                {masVendidos.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-14 text-slate-300">
                    <MdBarChart className="text-4xl mb-2" />
                    <p className="text-sm text-slate-400">Sin datos de ventas aún</p>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart
                        data={masVendidos.slice(0, 6)}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: '#94a3b8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          dataKey="nombre"
                          type="category"
                          width={140}
                          tick={{ fontSize: 11, fill: '#475569' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={v => (v && v.length > 20 ? `${v.slice(0, 19)}…` : v)}
                        />
                        <Tooltip formatter={v => [v, 'Unidades vendidas']} contentStyle={tooltipStyle} />
                        <Bar dataKey="total_vendido" fill="#10b981" barSize={18} radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                      {masVendidos.slice(0, 6).map((p, i) => (
                        <div key={i} className="flex items-center justify-between text-sm bg-slate-50/80 rounded-xl px-3 py-2 gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0">
                              {i + 1}
                            </span>
                            <span className="font-medium text-slate-700 truncate">{p.nombre}</span>
                          </div>
                          <div className="text-right flex-shrink-0 tabular-nums">
                            <p className="font-bold text-emerald-700 text-xs">{p.total_vendido} uds</p>
                            <p className="text-[11px] text-slate-400">{fmt(p.total_ingresos)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
