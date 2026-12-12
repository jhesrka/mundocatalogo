import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MdLogout, MdNotifications, MdSearch, MdClose,
  MdInventory, MdShoppingBag, MdPerson, MdArrowForward,
  MdHistory, MdDashboard, MdCategory, MdBrandingWatermark,
  MdTune, MdBarChart, MdSettings, MdLocalOffer, MdWarningAmber, MdCheckCircle,
  MdMenu, MdNotificationsActive, MdVolumeUp, MdVolumeOff,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useStoreConfig } from '../../context/ThemeContext';
import { useStockAlert } from '../../context/StockAlertContext';
import { useOrderAlert } from '../../context/OrderAlertContext';
import api from '../../services/api';
import { imgUrl } from '../../utils/imgUrl';
import { ButtonSpinner } from '../ui/StoreLoaders';

const ADMIN_ROUTES = [
  { label: 'Dashboard',      sub: 'Resumen general',         path: '/admin',               Icon: MdDashboard },
  { label: 'Productos',      sub: 'Catálogo de productos',   path: '/admin/productos',     Icon: MdInventory },
  { label: 'Nuevo Producto', sub: 'Crear producto',          path: '/admin/productos/nuevo', Icon: MdInventory },
  { label: 'Categorías',     sub: 'Árbol y subcategorías',   path: '/admin/categorias',    Icon: MdCategory },
  { label: 'Marcas',         sub: 'Fabricantes y marcas',    path: '/admin/marcas',        Icon: MdBrandingWatermark },
  { label: 'Atributos',      sub: 'Colores, tallas, RAM',    path: '/admin/atributos',     Icon: MdTune },
  { label: 'Inventario',     sub: 'Movimientos y stock',     path: '/admin/inventario',    Icon: MdInventory },
  { label: 'Ventas / Pedidos', sub: 'Gestión de pedidos',    path: '/admin/pedidos',       Icon: MdShoppingBag },
  { label: 'Clientes',       sub: 'Directorio CRM',          path: '/admin/clientes',      Icon: MdPerson },
  { label: 'Cupones',        sub: 'Descuentos y promos',     path: '/admin/cupones',       Icon: MdLocalOffer },
  { label: 'Reportes',       sub: 'Analítica y métricas',    path: '/admin/reportes',      Icon: MdBarChart },
  { label: 'Configuración',  sub: 'Tema, tienda y políticas', path: '/admin/configuracion', Icon: MdSettings },
];

const RECENT_KEY = 'admin_global_recent_searches';

function loadRecent() {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function saveRecent(term) {
  const clean = term.trim();
  if (!clean) return loadRecent();
  const next = [clean, ...loadRecent().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 4);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

function Highlight({ text, query }) {
  if (!text || !query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  return String(text).split(regex).map((part, i) =>
    regex.test(part)
      ? <mark key={i} className="bg-indigo-100 text-indigo-800 rounded px-0.5 font-semibold">{part}</mark>
      : part
  );
}

export default function TopBar({ onMenuClick }) {
  const { usuario, logout } = useAuth();
  const { fmt } = useStoreConfig();
  const { count: stockBajoCount = 0 } = useStockAlert() || {};
  const {
    pendingCount = 0,
    pushSupported,
    pushSubscribed,
    pushLoading,
    enablePush,
    soundMuted,
    toggleSound,
  } = useOrderAlert() || {};
  const totalNotifCount = stockBajoCount + pendingCount;
  const navigate = useNavigate();

  const [query, setQuery]         = useState('');
  const [open, setOpen]           = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos]     = useState([]);
  const [clientes, setClientes]   = useState([]);
  const [recent, setRecent]       = useState(() => loadRecent());
  const [activeIdx, setActiveIdx] = useState(-1);

  const boxRef = useRef(null);
  const notifRef = useRef(null);
  const inputRef = useRef(null);

  // Atajo global Ctrl+K / Cmd+K
  useEffect(() => {
    const onGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const onOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Búsqueda simultánea en Productos, Pedidos y Clientes con debounce + cancelación
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setProductos([]);
      setPedidos([]);
      setClientes([]);
      setLoading(false);
      setActiveIdx(-1);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const [rProd, rPed, rCli] = await Promise.allSettled([
          api.get('/productos', { params: { busqueda: q, limit: 4 }, signal: controller.signal }),
          api.get('/pedidos',   { params: { busqueda: q, limit: 4 }, signal: controller.signal }),
          api.get('/clientes',  { params: { busqueda: q, limit: 4 }, signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;
        setProductos(rProd.status === 'fulfilled' ? (rProd.value.data?.data || []) : []);
        setPedidos(rPed.status === 'fulfilled' ? (rPed.value.data?.data || []) : []);
        setClientes(rCli.status === 'fulfilled' ? (rCli.value.data?.data || []) : []);
        setActiveIdx(-1);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const matchedRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return ADMIN_ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.sub.toLowerCase().includes(q)
    ).slice(0, 3);
  }, [query]);

  // Lista plana navegable por teclado
  const flatItems = useMemo(() => {
    const items = [];
    matchedRoutes.forEach((r) => items.push({ type: 'route', path: r.path, label: r.label }));
    productos.forEach((p) => items.push({ type: 'producto', path: `/admin/productos/${p.id}/editar`, label: p.nombre }));
    pedidos.forEach((p) => items.push({ type: 'pedido', path: '/admin/pedidos', label: p.numero }));
    clientes.forEach((c) => items.push({ type: 'cliente', path: '/admin/clientes', label: `${c.nombres || ''} ${c.apellidos || ''}`.trim() }));
    return items;
  }, [matchedRoutes, productos, pedidos, clientes]);

  const goToResult = (path, labelForRecent) => {
    if (query.trim().length >= 2 || labelForRecent) {
      setRecent(saveRecent(labelForRecent || query));
    }
    setOpen(false);
    navigate(path);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open || flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[activeIdx >= 0 ? activeIdx : 0];
      if (target) goToResult(target.path, query.trim());
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/admin/login');
  };

  const trimmed = query.trim();
  const showDropdown = open && (trimmed.length >= 2 || recent.length > 0);
  const totalResults = flatItems.length;

  let cursorIdx = -1;

  return (
    <header
      className="px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4 flex-shrink-0 border-b shadow-sm relative z-40"
      style={{
        background: 'linear-gradient(90deg, rgb(var(--color-primary-950)) 0%, var(--sidebar-from) 60%, rgb(var(--color-primary-900)) 100%)',
        borderColor: 'rgb(var(--color-primary-400) / 0.16)',
      }}
    >
      {/* Botón menú móvil/tablet */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Abrir menú"
        className="lg:hidden p-2 -ml-1 rounded-xl text-white/85 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
      >
        <MdMenu className="text-xl" />
      </button>

      {/* Buscador Global Premium */}
      <div ref={boxRef} className="relative flex-1 min-w-0 max-w-xl">
        <div className="relative">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/70 text-xl pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar productos, pedidos, clientes..."
            className="w-full pl-10 pr-10 sm:pr-20 py-2 rounded-xl border border-white/15 text-sm bg-white/10 text-white placeholder-white/60 backdrop-blur-sm
                       focus:outline-none focus:bg-white/15 focus:ring-2 focus:ring-white/30 focus:border-white/35 transition-all"
          />

          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {loading && <ButtonSpinner className="w-4 h-4 text-white/80" />}
            {query ? (
              <button
                type="button"
                onClick={() => { setQuery(''); setProductos([]); setPedidos([]); setClientes([]); inputRef.current?.focus(); }}
                aria-label="Limpiar búsqueda"
                className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/15 transition"
              >
                <MdClose className="text-base" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/15 text-white/80 border border-white/20 select-none">
                Ctrl K
              </kbd>
            )}
          </div>
        </div>

        {/* Dropdown de resultados */}
        {showDropdown && (
          <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:left-0 sm:right-0 sm:top-auto mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden z-50 animate-modal-pop">
            {trimmed.length < 2 ? (
              <div className="p-3">
                <div className="flex items-center justify-between px-2 pb-2">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MdHistory className="text-sm" /> Búsquedas recientes
                  </span>
                  <button
                    type="button"
                    onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY); } catch {} }}
                    className="text-[11px] text-slate-400 hover:text-red-500 transition"
                  >
                    Limpiar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {recent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => { setQuery(term); inputRef.current?.focus(); }}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-medium text-slate-600 transition"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : loading && totalResults === 0 ? (
              <div className="p-6 flex items-center justify-center gap-2.5 text-sm text-slate-500">
                <ButtonSpinner className="w-4 h-4 text-indigo-600" />
                <span>Buscando en catálogo, pedidos y clientes...</span>
              </div>
            ) : totalResults === 0 ? (
              <div className="p-6 text-center">
                <MdSearch className="text-3xl text-slate-300 mx-auto mb-1" />
                <p className="text-sm font-medium text-slate-600">Sin resultados para “{trimmed}”</p>
                <p className="text-xs text-slate-400 mt-0.5">Prueba con nombre, código, número de pedido o correo</p>
              </div>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto divide-y divide-slate-100">
                {/* Secciones rápidas */}
                {matchedRoutes.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Accesos rápidos
                    </p>
                    {matchedRoutes.map((r) => {
                      cursorIdx += 1;
                      const isActive = cursorIdx === activeIdx;
                      const IconComp = r.Icon;
                      return (
                        <button
                          key={r.path}
                          type="button"
                          onClick={() => goToResult(r.path)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition ${
                            isActive ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                              <IconComp className="text-base" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold truncate">
                                <Highlight text={r.label} query={trimmed} />
                              </span>
                              <span className="block text-[11px] text-slate-400">{r.sub}</span>
                            </span>
                          </span>
                          <MdArrowForward className="text-slate-400 text-sm flex-shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Productos */}
                {productos.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Productos ({productos.length})
                    </p>
                    {productos.map((p) => {
                      cursorIdx += 1;
                      const isActive = cursorIdx === activeIdx;
                      const stock = Number(p.stock_total ?? 0);
                      return (
                        <button
                          key={`prod-${p.id}`}
                          type="button"
                          onClick={() => goToResult(`/admin/productos/${p.id}/editar`, p.nombre)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition ${
                            isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center flex-shrink-0">
                              {p.imagen_principal ? (
                                <img src={imgUrl(p.imagen_principal)} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <MdInventory className="text-slate-400 text-base" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800 truncate">
                                <Highlight text={p.nombre} query={trimmed} />
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                <span className="font-mono">{p.codigo}</span> · Stock: {stock}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-indigo-600 flex-shrink-0">
                            {fmt(p.precio_venta)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Pedidos */}
                {pedidos.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Pedidos ({pedidos.length})
                    </p>
                    {pedidos.map((ped) => {
                      cursorIdx += 1;
                      const isActive = cursorIdx === activeIdx;
                      return (
                        <button
                          key={`ped-${ped.id}`}
                          type="button"
                          onClick={() => goToResult('/admin/pedidos', ped.numero)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition ${
                            isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                              <MdShoppingBag className="text-base" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800 font-mono truncate">
                                <Highlight text={ped.numero} query={trimmed} />
                              </p>
                              <p className="text-[11px] text-slate-400 capitalize truncate">
                                {ped.estado} {ped.cliente_nombre ? `· ${ped.cliente_nombre}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-700 flex-shrink-0">
                            {fmt(ped.total)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Clientes */}
                {clientes.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Clientes ({clientes.length})
                    </p>
                    {clientes.map((c) => {
                      cursorIdx += 1;
                      const isActive = cursorIdx === activeIdx;
                      const fullName = `${c.nombres || ''} ${c.apellidos || ''}`.trim();
                      return (
                        <button
                          key={`cli-${c.id}`}
                          type="button"
                          onClick={() => goToResult('/admin/clientes', fullName)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition ${
                            isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {fullName?.[0]?.toUpperCase() || 'C'}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800 truncate">
                                <Highlight text={fullName} query={trimmed} />
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                <Highlight text={c.email || c.telefono || 'Sin correo'} query={trimmed} />
                              </p>
                            </div>
                          </div>
                          <MdArrowForward className="text-slate-400 text-sm flex-shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="px-3.5 py-2 bg-slate-50 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>↑↓ navegar · Enter abrir</span>
                  <span>Esc cerrar</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Acciones del usuario */}
      <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            title={totalNotifCount > 0 ? `${totalNotifCount} notificaciones` : 'Notificaciones'}
            className="relative p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <MdNotifications className="text-xl" />
            {totalNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white/25">
                {totalNotifCount > 99 ? '99+' : totalNotifCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto mt-2 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden z-50 animate-modal-pop">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Notificaciones
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleSound}
                    title={soundMuted ? 'Activar sonido de pedidos' : 'Silenciar sonido de pedidos'}
                    className="p-1 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                  >
                    {soundMuted ? <MdVolumeOff className="text-base" /> : <MdVolumeUp className="text-base" />}
                  </button>
                  {totalNotifCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                      {totalNotifCount} alerta{totalNotifCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 space-y-2.5">
                {pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => { setNotifOpen(false); navigate('/admin/pedidos'); }}
                    className="w-full flex items-start gap-3 p-3 rounded-xl bg-indigo-50/80 hover:bg-indigo-50 border border-indigo-200/70 text-left transition group"
                  >
                    <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                      <MdShoppingBag className="text-lg" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800">Pedidos pendientes por atender</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tienes {pendingCount} pedido{pendingCount !== 1 ? 's' : ''} esperando confirmación.
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 mt-1.5 group-hover:translate-x-0.5 transition-transform">
                        Atender pedidos <MdArrowForward className="text-xs" />
                      </span>
                    </div>
                  </button>
                )}

                {stockBajoCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => { setNotifOpen(false); navigate('/admin/inventario'); }}
                    className="w-full flex items-start gap-3 p-3 rounded-xl bg-amber-50/70 hover:bg-amber-50 border border-amber-200/70 text-left transition group"
                  >
                    <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                      <MdWarningAmber className="text-lg" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800">Stock bajo o agotado</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {stockBajoCount} producto{stockBajoCount !== 1 ? 's' : ''} requiere{stockBajoCount === 1 ? '' : 'n'} reposición.
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 mt-1.5 group-hover:translate-x-0.5 transition-transform">
                        Revisar inventario <MdArrowForward className="text-xs" />
                      </span>
                    </div>
                  </button>
                ) : pendingCount === 0 && (
                  <div className="py-4 text-center">
                    <MdCheckCircle className="text-3xl text-emerald-500 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700">Todo está al día</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Sin pedidos pendientes ni stock crítico</p>
                  </div>
                )}

                {pushSupported && !pushSubscribed && (
                  <button
                    type="button"
                    disabled={pushLoading}
                    onClick={enablePush}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition"
                  >
                    <MdNotificationsActive className="text-base" />
                    {pushLoading ? 'Activando...' : 'Activar alertas en segundo plano'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-white/15">
          <div className="w-9 h-9 bg-white/20 border border-white/25 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-xs">
            {usuario?.nombre?.charAt(0).toUpperCase()}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-white leading-tight">{usuario?.nombre}</p>
            <p className="text-xs text-white/70 capitalize">{usuario?.rol}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-white/75 hover:text-white hover:bg-white/15 transition-colors"
            title="Cerrar sesión"
          >
            <MdLogout className="text-lg" />
          </button>
        </div>
      </div>
    </header>
  );
}
