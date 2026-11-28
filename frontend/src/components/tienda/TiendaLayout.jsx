import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  MdSearch, MdShoppingCart, MdPerson, MdMenu, MdClose,
  MdStore, MdKeyboardArrowDown, MdFavorite, MdLogout,
  MdChevronRight, MdEmail, MdPhone, MdLocationOn,
  MdLayers, MdPersonOutline, MdHeadsetMic, MdGavel, MdSchedule,
} from 'react-icons/md';
import { useCart }         from '../../context/CartContext';
import { useCartModal }    from '../../context/CartModalContext';
import { useClienteAuth }  from '../../context/ClienteAuthContext';
import { useStoreConfig }  from '../../context/ThemeContext';
import { ProductModalProvider } from '../../context/ProductModalContext';
import { REDES_CATALOG }   from '../../utils/redesSociales';
import { BENEFICIO_ICONS } from '../../utils/beneficios';
import { imgUrl }          from '../../utils/imgUrl';
import ProductDetailModal  from './ProductDetailModal';
import CartCheckoutModal   from './CartCheckoutModal';
import SmartSearch         from './SmartSearch';
import { ScrollProgressBar } from '../ui/MotionPrimitives';
import tiendaApi           from '../../services/tiendaApi';

export default function TiendaLayout() {
  const { totalItems }                = useCart();
  const { openCartModal }             = useCartModal();
  const { cliente, logout }           = useClienteAuth();
  const {
    storeConfig, colorPrimario, redesSociales, footerDescripcion,
    beneficios, beneficiosActivo, politicas,
  } = useStoreConfig();
  const navigate                      = useNavigate();
  const [busqueda, setBusqueda]       = useState('');
  const [categorias, setCategorias]   = useState([]);
  const [menuOpen, setMenuOpen]       = useState(false);
  const [userMenu, setUserMenu]       = useState(false);
  const [politicaActiva, setPoliticaActiva] = useState(null);
  const userRef                       = useRef(null);

  useEffect(() => {
    tiendaApi.get('/categorias').then(r => setCategorias(r.data.data || []));
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (busqueda.trim()) {
      navigate(`/tienda/catalogo?busqueda=${encodeURIComponent(busqueda.trim())}`);
      setBusqueda('');
    }
  };

  // Aplanar árbol de categorías (principales + subcategorías) para soportar selección personalizada
  const allCatsFlat = [];
  const flattenCats = (list) => {
    (list || []).forEach(c => {
      allCatsFlat.push(c);
      if (c.hijos?.length) flattenCats(c.hijos);
    });
  };
  flattenCats(categorias);

  let navIds = [];
  try {
    const raw = storeConfig?.tienda_nav_categorias;
    navIds = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
  } catch { navIds = []; }

  const topCats = navIds
    .map(id => allCatsFlat.find(c => Number(c.id) === Number(id)))
    .filter(Boolean)
    .slice(0, 7);

  return (
    <ProductModalProvider>
    <div className="min-h-screen flex flex-col bg-gray-50 overflow-x-hidden w-full">
      <ScrollProgressBar color={colorPrimario || '#4f46e5'} />
      {/* ── Top Bar ────────────────────────────────── */}
      <header className="bg-white shadow-sm relative z-40">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-3 py-3">
            {/* Logo */}
            <Link to="/tienda" className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <MdStore className="text-white text-lg sm:text-xl" />
              </div>
              <span className="font-bold text-base sm:text-lg lg:text-xl text-gray-800 truncate max-w-[175px] sm:max-w-[220px] lg:max-w-none">
                {storeConfig?.tienda_nombre || 'TiendaOnline'}
              </span>
            </Link>

            {/* Smart Search */}
            <SmartSearch categorias={allCatsFlat} />

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Cart */}
              <button type="button" onClick={() => openCartModal(1)}
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition">
                <MdShoppingCart className="text-2xl" />
                {totalItems > 0 && (
                  <span
                    key={totalItems}
                    className="animate-badge-pop absolute -top-0.5 -right-0.5 bg-indigo-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center shadow-sm"
                  >
                    {totalItems > 99 ? '99+' : totalItems}
                  </span>
                )}
              </button>

              {/* User (solo tablet/desktop; en móvil va dentro del menú hamburguesa) */}
              {cliente ? (
                <div className="relative hidden md:block" ref={userRef}>
                  <button onClick={() => setUserMenu(v => !v)}
                    className="flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-2 sm:px-3 rounded-xl hover:bg-indigo-50 transition">
                    <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center justify-center">
                      <span className="text-indigo-700 text-xs font-bold">
                        {cliente.nombres?.[0]?.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[80px] truncate">
                      {cliente.nombres}
                    </span>
                    <MdKeyboardArrowDown className="text-gray-500 text-sm" />
                  </button>
                  {userMenu && (
                    <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                      <Link to="/tienda/mi-cuenta"
                        onClick={() => setUserMenu(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600">
                        <MdPerson /> Mi Cuenta
                      </Link>
                      <button onClick={() => { logout(); setUserMenu(false); navigate('/tienda'); }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                        <MdLogout /> Cerrar sesión
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/tienda/login"
                  className="hidden md:flex items-center justify-center gap-1.5 h-10 px-4 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition">
                  <MdPerson className="text-lg" />
                  <span>Ingresar</span>
                </Link>
              )}

              {/* Mobile menu */}
              <button onClick={() => setMenuOpen(v => !v)}
                className="md:hidden w-9 h-9 flex items-center justify-center text-gray-600 rounded-xl hover:bg-gray-100 transition">
                {menuOpen ? <MdClose className="text-2xl" /> : <MdMenu className="text-2xl" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Category Nav (Desktop Premium) ──────── */}
        <nav className="hidden md:block bg-gradient-to-r from-indigo-800 via-indigo-700 to-indigo-800 border-y border-white/10 shadow-sm relative">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
            <div className="flex items-center justify-center gap-1.5 py-1.5 overflow-x-auto scrollbar-hide">
              <NavLink
                to="/tienda/catalogo"
                end
                className={({ isActive }) =>
                  `group relative flex-shrink-0 px-4 py-1.5 rounded-full text-sm transition-all duration-300 whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-indigo-800 font-semibold shadow-sm scale-[1.02]'
                      : 'text-white/85 font-medium hover:text-white hover:bg-white/15 hover:-translate-y-0.5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>Todo</span>
                    {!isActive && (
                      <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 w-0 group-hover:w-3/5 bg-white/80 rounded-full transition-all duration-300" />
                    )}
                  </>
                )}
              </NavLink>
              {topCats.map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/tienda/catalogo/${cat.slug}`}
                  className={({ isActive }) =>
                    `group relative flex-shrink-0 px-4 py-1.5 rounded-full text-sm transition-all duration-300 whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-indigo-800 font-semibold shadow-sm scale-[1.02]'
                        : 'text-white/85 font-medium hover:text-white hover:bg-white/15 hover:-translate-y-0.5'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{cat.nombre}</span>
                      {!isActive && (
                        <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 w-0 group-hover:w-3/5 bg-white/80 rounded-full transition-all duration-300" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        </nav>

        {/* ── Mobile Menu Drawer ─────────────────── */}
        {menuOpen && (
          <nav className="md:hidden bg-white border-t border-slate-100 shadow-xl animate-fade-in">
            <div className="px-4 py-3 space-y-0.5 max-h-[calc(100dvh-114px)] overflow-y-auto">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Categorías
              </p>
              <NavLink
                to="/tienda/catalogo"
                end
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2 rounded-xl text-sm transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <span>Todo el catálogo</span>
                <MdChevronRight className="text-slate-400 text-lg" />
              </NavLink>
              {topCats.map(cat => (
                <NavLink
                  key={cat.id}
                  to={`/tienda/catalogo/${cat.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2 rounded-xl text-sm transition ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  <span>{cat.nombre}</span>
                  <MdChevronRight className="text-slate-400 text-lg" />
                </NavLink>
              ))}

              {/* Usuario al final del menú móvil */}
              <div className="pt-3 mt-2 border-t border-slate-100">
                {cliente ? (
                  <div className="space-y-1.5">
                    <Link
                      to="/tienda/mi-cuenta"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 text-slate-800 text-sm font-semibold hover:bg-indigo-50 hover:text-indigo-700 transition"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {cliente.nombres?.[0]?.toUpperCase()}
                        </span>
                        <span className="truncate">Mi Cuenta ({cliente.nombres})</span>
                      </span>
                      <MdChevronRight className="text-slate-400 text-lg flex-shrink-0" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => { logout(); setMenuOpen(false); navigate('/tienda'); }}
                      className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition"
                    >
                      <MdLogout /> Cerrar sesión
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/tienda/login"
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition shadow-sm"
                  >
                    <MdPerson className="text-lg" />
                    <span>Ingresar / Mi Cuenta</span>
                  </Link>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* ── Main Content ─────────────────────────────── */}
      <main className="flex-1 min-w-0 w-full">
        <Outlet />
      </main>

      {/* ── Footer Premium Dinámico ───────────────────── */}
      {(() => {
        const accent = colorPrimario || '#d4a338';
        return (
          <footer
            className="relative mt-16 overflow-hidden text-slate-300"
            style={{
              background: `radial-gradient(ellipse 65% 50% at 15% 15%, ${accent}14 0%, transparent 65%), radial-gradient(ellipse 55% 45% at 88% 85%, ${accent}10 0%, transparent 65%), linear-gradient(180deg, #070c18 0%, #0a1222 52%, #050912 100%)`,
            }}
          >
            {/* Línea superior sutil */}
            <div
              className="h-px w-full opacity-70"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${accent}88 50%, transparent 100%)`,
              }}
            />

            {/* Detalle geométrico metálico esquina superior derecha */}
            <div
              className="pointer-events-none hidden sm:block absolute -right-14 top-7 w-52 h-6 rotate-45"
              style={{
                background: `linear-gradient(90deg, ${accent}33, ${accent}ee, ${accent}99)`,
                boxShadow: `0 4px 24px ${accent}44`,
                borderTop: '1px solid rgba(255,255,255,0.35)',
                borderBottom: `1px solid ${accent}66`,
              }}
            />

            <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-6 lg:pt-11 lg:pb-8 space-y-7 lg:space-y-9">
              {/* Bloque superior: Marca + Divisor degradado + Beneficios dinámicos */}
              <div className="flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-10">
                {/* Marca y descripción */}
                <div className="lg:w-[34%] space-y-3.5">
                  <Link to="/tienda" className="inline-flex items-center gap-3.5 group">
                    {storeConfig?.tienda_logo ? (
                      <div
                        className="p-[1.5px] rounded-2xl transition-transform duration-300 group-hover:scale-105"
                        style={{
                          background: `linear-gradient(135deg, ${accent}, ${accent}44)`,
                          boxShadow: `0 8px 24px -6px ${accent}44`,
                        }}
                      >
                        <img
                          src={imgUrl(storeConfig.tienda_logo)}
                          alt={storeConfig?.tienda_nombre || 'Tienda'}
                          className="w-12 h-12 rounded-[14px] object-cover bg-[#080f1d]"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                        style={{
                          background: `linear-gradient(135deg, ${accent}, ${accent}bb)`,
                          boxShadow: `0 8px 24px -4px ${accent}55, inset 0 1px 1px rgba(255,255,255,0.4)`,
                        }}
                      >
                        <MdStore className="text-slate-950 text-2xl" />
                      </div>
                    )}
                    <div>
                      <span className="block text-white font-extrabold text-xl sm:text-2xl tracking-tight leading-none">
                        {storeConfig?.tienda_nombre || 'TiendaOnline'}
                      </span>
                      <span
                        className="block h-[2px] w-14 mt-1.5 rounded-full"
                        style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
                      />
                    </div>
                  </Link>

                  <p className="text-[13.5px] text-slate-300/85 leading-relaxed max-w-sm">
                    {footerDescripcion || 'Tu tienda de confianza. Encuentra los mejores productos seleccionados con atención rápida y segura.'}
                  </p>
                </div>

                {/* Separador vertical degradado */}
                {beneficiosActivo && beneficios.length > 0 && (
                  <div
                    className="hidden lg:block w-px h-24 flex-shrink-0"
                    style={{
                      background: `linear-gradient(180deg, transparent 0%, ${accent}aa 50%, transparent 100%)`,
                    }}
                  />
                )}

                {/* Beneficios dinámicos de la segunda sección */}
                {beneficiosActivo && beneficios.length > 0 && (
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
                    {beneficios.map((b, idx) => {
                      const iconMeta = BENEFICIO_ICONS[b.icon] || BENEFICIO_ICONS.shipping;
                      const IconComp = iconMeta.Icon;
                      return (
                        <div
                          key={`${b.icon}-${b.label}-${idx}`}
                          className="group flex flex-col items-center text-center gap-2.5"
                        >
                          {/* Marco metálico con borde degradado */}
                          <div
                            className="p-[1.5px] rounded-2xl transition-all duration-300 group-hover:-translate-y-1"
                            style={{
                              background: `linear-gradient(145deg, ${accent}ee, ${accent}33 55%, ${accent}cc)`,
                              boxShadow: `0 10px 24px -10px ${accent}55`,
                            }}
                          >
                            <div
                              className="w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] flex items-center justify-center relative overflow-hidden"
                              style={{
                                background: 'linear-gradient(180deg, #0d172b 0%, #070d19 100%)',
                              }}
                            >
                              <div
                                className="absolute inset-x-2 top-0 h-px opacity-30"
                                style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
                              />
                              <IconComp
                                className="text-2xl sm:text-[26px] transition-transform duration-300 group-hover:scale-110"
                                style={{
                                  color: accent,
                                  filter: `drop-shadow(0 0 8px ${accent}55)`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="space-y-0.5 max-w-[140px]">
                            <p className="text-xs sm:text-[13px] font-semibold text-white/95 leading-snug">
                              {b.label}
                            </p>
                            {b.sub && (
                              <p className="text-[11px] text-slate-400 leading-tight line-clamp-1">
                                {b.sub}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bloque central: Panel Glassmorphism con borde degradado y divisores suaves */}
              <div
                className="p-[1px] rounded-2xl"
                style={{
                  background: `linear-gradient(135deg, ${accent}55 0%, rgba(255,255,255,0.08) 45%, ${accent}44 100%)`,
                  boxShadow: '0 24px 48px -24px rgba(0, 0, 0, 0.9)',
                }}
              >
                <div
                  className="rounded-[15px] backdrop-blur-xl px-4 sm:px-6 lg:px-9 py-4 sm:py-6 lg:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-0 items-stretch"
                  style={{
                    background: 'linear-gradient(180deg, rgba(13, 22, 40, 0.92) 0%, rgba(8, 14, 26, 0.96) 100%)',
                  }}
                >
                  {/* Categorías (2 columnas) */}
                  <div className="md:col-span-5 md:pr-5 lg:pr-7 pb-4 border-b border-white/10 md:pb-0 md:border-b-0">
                    <div className="flex items-center justify-center md:justify-start gap-2.5 mb-3 md:mb-4">
                      <MdLayers
                        className="text-[20px] md:text-[22px] flex-shrink-0"
                        style={{ color: accent, filter: `drop-shadow(0 0 6px ${accent}44)` }}
                      />
                      <h4 className="text-white font-bold text-[14px] md:text-[15px] tracking-wide">Categorías</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-2 text-[13px] sm:text-[13.5px] max-w-[310px] mx-auto md:max-w-none md:mx-0">
                      <Link
                        to="/tienda/catalogo"
                        className="group flex items-center gap-1.5 text-slate-300/90 hover:text-white transition truncate"
                      >
                        <MdChevronRight
                          className="text-base flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          style={{ color: accent }}
                        />
                        <span className="truncate">Todo el catálogo</span>
                      </Link>
                      {topCats.slice(0, 5).map(c => (
                        <Link
                          key={c.id}
                          to={`/tienda/catalogo/${c.slug}`}
                          className="group flex items-center gap-1.5 text-slate-300/90 hover:text-white transition truncate"
                        >
                          <MdChevronRight
                            className="text-base flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            style={{ color: accent }}
                          />
                          <span className="truncate">{c.nombre}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Mi cuenta (con divisor vertical degradado) */}
                  <div className="md:col-span-3 md:px-5 lg:px-7 pb-4 border-b border-white/10 md:pb-0 md:border-b-0 relative">
                    <div
                      className="hidden md:block absolute left-0 top-1 bottom-1 w-px"
                      style={{
                        background: `linear-gradient(180deg, transparent 0%, ${accent}88 50%, transparent 100%)`,
                      }}
                    />
                    <div className="flex items-center justify-center md:justify-start gap-2.5 mb-3 md:mb-4">
                      <MdPersonOutline
                        className="text-[20px] md:text-[22px] flex-shrink-0"
                        style={{ color: accent, filter: `drop-shadow(0 0 6px ${accent}44)` }}
                      />
                      <h4 className="text-white font-bold text-[14px] md:text-[15px] tracking-wide">Mi cuenta</h4>
                    </div>
                    <div className="flex flex-wrap items-center justify-center md:flex-col md:items-start gap-x-5 gap-y-2 md:gap-y-2.5 text-[13px] md:text-[13.5px]">
                      <Link
                        to="/tienda/mi-cuenta"
                        className="group flex items-center gap-1.5 text-slate-300/90 hover:text-white transition"
                      >
                        <MdChevronRight
                          className="text-base flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          style={{ color: accent }}
                        />
                        <span>Mis pedidos</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openCartModal(1)}
                        className="group flex items-center gap-1.5 text-slate-300/90 hover:text-white transition text-left"
                      >
                        <MdChevronRight
                          className="text-base flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          style={{ color: accent }}
                        />
                        <span>Carrito</span>
                      </button>
                      <Link
                        to="/tienda/login"
                        className="group flex items-center gap-1.5 text-slate-300/90 hover:text-white transition"
                      >
                        <MdChevronRight
                          className="text-base flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          style={{ color: accent }}
                        />
                        <span>{cliente ? 'Mi perfil' : 'Iniciar sesión'}</span>
                      </Link>
                    </div>
                  </div>

                  {/* Contacto (con divisor vertical degradado) */}
                  <div className="md:col-span-4 md:pl-7 relative">
                    <div
                      className="hidden md:block absolute left-0 top-1 bottom-1 w-px"
                      style={{
                        background: `linear-gradient(180deg, transparent 0%, ${accent}88 50%, transparent 100%)`,
                      }}
                    />
                    <div className="flex items-center justify-center md:justify-start gap-2.5 mb-3 md:mb-4">
                      <MdHeadsetMic
                        className="text-[20px] md:text-[22px] flex-shrink-0"
                        style={{ color: accent, filter: `drop-shadow(0 0 6px ${accent}44)` }}
                      />
                      <h4 className="text-white font-bold text-[14px] md:text-[15px] tracking-wide">Contacto</h4>
                    </div>
                    <div className="flex flex-wrap items-center justify-center md:flex-col md:items-start gap-x-5 gap-y-2.5 md:gap-y-3 text-[13px] md:text-[13.5px] text-slate-300/90">
                      {storeConfig?.tienda_email && (
                        <a
                          href={`mailto:${storeConfig.tienda_email}`}
                          className="flex items-center justify-center md:justify-start gap-2.5 hover:text-white transition break-all w-full md:w-auto"
                        >
                          <MdEmail className="text-[16px] md:text-[17px] flex-shrink-0" style={{ color: accent }} />
                          <span>{storeConfig.tienda_email}</span>
                        </a>
                      )}
                      {storeConfig?.tienda_telefono && (
                        <a
                          href={`tel:${storeConfig.tienda_telefono.replace(/[^\d+]/g, '')}`}
                          className="flex items-center gap-2.5 hover:text-white transition"
                        >
                          <MdPhone className="text-[16px] md:text-[17px] flex-shrink-0" style={{ color: accent }} />
                          <span>{storeConfig.tienda_telefono}</span>
                        </a>
                      )}
                      {storeConfig?.tienda_pais && (
                        <p className="flex items-center gap-2.5">
                          <MdLocationOn className="text-[16px] md:text-[17px] flex-shrink-0" style={{ color: accent }} />
                          <span>{storeConfig.tienda_pais}</span>
                        </p>
                      )}
                      {storeConfig?.tienda_horario && (
                        <p className="flex items-center justify-center md:justify-start gap-2.5 w-full md:w-auto">
                          <MdSchedule className="text-[16px] md:text-[17px] flex-shrink-0" style={{ color: accent }} />
                          <span>{storeConfig.tienda_horario}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Línea horizontal luminosa con color del tema */}
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
              <div
                className="h-[1.5px] w-full"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${accent}cc 25%, ${accent} 50%, ${accent}cc 75%, transparent 100%)`,
                  boxShadow: `0 0 16px ${accent}66`,
                }}
              />
            </div>

            {/* Barra inferior: Políticas centradas + Copyright / Crédito / Redes */}
            {(() => {
              const politicasVisibles = (politicas || []).filter((p) => p.activo);
              return (
                <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-5 space-y-4">
                  {politicasVisibles.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-2.5 gap-y-2 text-xs pb-4 border-b border-white/[0.08]">
                      {politicasVisibles.map((pol, i) => (
                        <span key={pol.id} className="inline-flex items-center gap-2.5">
                          {i > 0 && <span className="hidden sm:inline text-slate-600 select-none">•</span>}
                          <button
                            type="button"
                            onClick={() => setPoliticaActiva(pol)}
                            className="text-slate-400 hover:text-white transition underline-offset-4 hover:underline"
                          >
                            {pol.titulo}
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-3 text-xs text-slate-400">
                    <p className="text-center md:text-left tracking-wide">
                      © {new Date().getFullYear()} {storeConfig?.tienda_nombre || 'TiendaOnline'} — Todos los derechos reservados.
                    </p>

                    <p className="text-center tracking-wide text-slate-400">
                      Hecho por{' '}
                      <a
                        href="https://jhesrkadeveloper.vercel.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold hover:underline underline-offset-4 transition-opacity hover:opacity-90"
                        style={{ color: accent }}
                      >
                        Jhesrka Developer
                      </a>
                    </p>

                    <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5">
                      {redesSociales.length > 0 && (
                        <>
                          <span className="text-slate-400 mr-1">Síguenos en:</span>
                          {redesSociales.map((r, i) => {
                            const meta = REDES_CATALOG[r.red] || REDES_CATALOG.web;
                            const IconComp = meta.Icon;
                            const href = /^https?:\/\//i.test(r.url) ? r.url : `https://${r.url}`;
                            return (
                              <a
                                key={`${r.red}-${i}`}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={meta.label}
                                aria-label={meta.label}
                                className="p-[1px] rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:scale-105"
                                style={{
                                  background: `linear-gradient(145deg, ${accent}cc, ${accent}33, ${accent}aa)`,
                                  boxShadow: `0 4px 14px -4px ${accent}44`,
                                }}
                              >
                                <span className="w-9 h-9 rounded-[11px] bg-[#091121] text-slate-200 hover:text-white flex items-center justify-center">
                                  <IconComp className="text-[17px]" />
                                </span>
                              </a>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </footer>
        );
      })()}

      {/* ── Modal Lector de Políticas Legales ─────────────── */}
      {politicaActiva && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={politicaActiva.titulo}
          onClick={() => setPoliticaActiva(null)}
          className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-modal-pop"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: `${colorPrimario || '#4f46e5'}18`,
                    color: colorPrimario || '#4f46e5',
                  }}
                >
                  <MdGavel className="text-lg" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                    {politicaActiva.titulo}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {storeConfig?.tienda_nombre || 'TiendaOnline'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPoliticaActiva(null)}
                aria-label="Cerrar política"
                className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition flex-shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {politicaActiva.contenido}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/60 flex justify-end">
              <button
                type="button"
                onClick={() => setPoliticaActiva(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
      <ProductDetailModal />
      <CartCheckoutModal />
    </div>
    </ProductModalProvider>
  );
}
