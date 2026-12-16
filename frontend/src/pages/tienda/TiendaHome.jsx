import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MdArrowForward, MdLocalOffer, MdStar, MdShoppingCart,
  MdCategory, MdFlashOn, MdVerified, MdChevronLeft, MdChevronRight,
  MdLocalShipping, MdSecurity, MdLoop, MdHeadset, MdCheck,
} from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useCart } from '../../context/CartContext';
import { imgUrl } from '../../utils/imgUrl';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import { buildHeroGradient } from '../../utils/theme';
import { BENEFICIO_ICONS, BENEFICIO_COLORS } from '../../utils/beneficios';
import { Reveal, StaggerItem } from '../../components/ui/MotionPrimitives';
import { HomeSkeleton } from '../../components/ui/StoreLoaders';

/* ── helpers ── */
function PrecioTag({ precio, oferta, size = 'md' }) {
  const { fmt } = useStoreConfig();
  const base = size === 'lg' ? 'text-3xl' : 'text-lg';
  if (oferta && parseFloat(oferta) < parseFloat(precio)) {
    const pct = Math.round((1 - oferta / precio) * 100);
    return (
      <div className="flex items-end gap-2 flex-wrap">
        <span className={`${base} font-extrabold text-white`}>{fmt(oferta)}</span>
        <span className="text-base text-white/60 line-through">{fmt(precio)}</span>
        <span className="text-sm bg-red-500 text-white font-bold px-2 py-0.5 rounded-full">-{pct}%</span>
      </div>
    );
  }
  return <span className={`${base} font-extrabold text-white`}>{fmt(precio)}</span>;
}

function ProductCard({ p }) {
  const { fmt, colorPrimario } = useStoreConfig();
  const { openProductModal } = useProductModal();
  const { agregar } = useCart();
  const [added, setAdded] = useState(false);
  const img = imgUrl(p.imagen_principal);
  const agotado = Number(p.stock_total ?? 1) <= 0;
  const accent = colorPrimario || '#4f46e5';

  const handleAdd = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (agotado) return;
    agregar({
      producto_id:     p.id,
      variante_id:     null,
      nombre:          p.nombre,
      imagen:          p.imagen_principal,
      precio_unitario: parseFloat(p.precio_oferta || p.precio_venta),
      sku:             p.slug,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 950);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => openProductModal(p.slug)}
      onKeyDown={(e) => e.key === 'Enter' && openProductModal(p.slug)}
      style={{ '--card-accent': accent }}
      className="group relative cursor-pointer bg-white rounded-2xl overflow-hidden border border-slate-100/90 shadow-sm hover:shadow-[0_20px_42px_-16px_rgba(15,23,42,0.22)] hover:border-indigo-200/80 hover:-translate-y-1.5 transition-all duration-300 ease-out flex flex-col">
      {/* Acento superior en hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-30"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <div className="hover-sheen relative overflow-hidden bg-gray-50 aspect-square">
        <img src={img} alt={p.nombre} loading="lazy" decoding="async"
          className={`w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-500 ease-out ${agotado ? 'opacity-65' : ''}`} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <span className="pointer-events-none hidden md:inline-flex items-center gap-1 absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 text-slate-800 backdrop-blur-md shadow-sm opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          Vista rápida <MdArrowForward className="text-xs" />
        </span>
        {agotado ? (
          <span className="absolute top-2 left-2 bg-slate-800/90 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
            Agotado
          </span>
        ) : Number(p.precio_venta) > 0 && p.precio_oferta && parseFloat(p.precio_oferta) < parseFloat(p.precio_venta) ? (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            OFERTA
          </span>
        ) : null}
        {p.destacado ? (
          <span className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
            <MdStar className="text-xs" /> TOP
          </span>
        ) : null}
        {!agotado && Number(p.precio_venta) > 0 && (
          <button onClick={handleAdd}
            aria-label="Agregar al carrito"
            className={`absolute bottom-2 right-2 p-2 sm:p-2.5 text-white rounded-xl opacity-100 translate-y-0 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 hover:scale-110 transition-all duration-300 shadow-lg z-30 ${
              added ? 'bg-emerald-600 animate-badge-pop !opacity-100 !translate-y-0' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}>
            {added ? <MdCheck className="text-lg" /> : <MdShoppingCart className="text-lg" />}
          </button>
        )}
      </div>
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        {p.categoria && <span className="text-[11px] sm:text-xs text-indigo-500 font-medium mb-1">{p.categoria}</span>}
        <h3 className="text-[13px] sm:text-sm font-semibold text-gray-800 group-hover:text-indigo-700 transition-colors mb-2 line-clamp-2 flex-1">{p.nombre}</h3>
        {Number(p.precio_venta) > 0 && (
          <div className="flex items-end gap-1.5 sm:gap-2 flex-wrap">
            {p.precio_oferta && parseFloat(p.precio_oferta) < parseFloat(p.precio_venta) ? (
              <>
                <span className="text-sm sm:text-base font-extrabold text-indigo-600">
                  {fmt(p.precio_oferta)}
                </span>
                <span className="text-[11px] sm:text-xs text-gray-400 line-through">
                  {fmt(p.precio_venta)}
                </span>
              </>
            ) : (
              <span className="text-sm sm:text-base font-extrabold text-indigo-600">
                {fmt(p.precio_venta)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Carrusel Hero PREMIUM ── */
function OfertasCarrusel({ ofertas }) {
  const { fmt, colorPrimario, colorBoton, heroBgTipo, heroBgColor, heroBgImagen } = useStoreConfig();
  const { openProductModal } = useProductModal();
  const [idx, setIdx]         = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const { agregar } = useCart();
  const DURATION = 5500;
  const accent = colorPrimario || '#10b981';

  const goTo = useCallback((next) => {
    setIdx(next);
    setProgress(0);
  }, []);

  const goPrev = useCallback(() =>
    goTo((idx - 1 + ofertas.length) % ofertas.length), [idx, ofertas.length, goTo]);
  const goNext = useCallback(() =>
    goTo((idx + 1) % ofertas.length), [idx, ofertas.length, goTo]);

  useEffect(() => {
    if (idx >= ofertas.length) setIdx(0);
  }, [ofertas.length, idx]);

  useEffect(() => {
    if (!playing || ofertas.length <= 1) return;
    setProgress(0);
    const start = Date.now();
    const frame = () => {
      const pct = Math.min(((Date.now() - start) / DURATION) * 100, 100);
      setProgress(pct);
      if (pct < 100) { rafRef.current = requestAnimationFrame(frame); }
      else goNext();
    };
    const rafRef = { current: requestAnimationFrame(frame) };
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, idx, ofertas.length, goNext]);

  if (!ofertas.length) return null;

  const p       = ofertas[idx] || ofertas[0];
  const img     = imgUrl(p.imagen_principal);
  const tieneOferta = p.precio_oferta && parseFloat(p.precio_oferta) < parseFloat(p.precio_venta);
  const pct     = tieneOferta ? Math.round((1 - p.precio_oferta / p.precio_venta) * 100) : 0;
  const ahorro  = tieneOferta ? parseFloat(p.precio_venta) - parseFloat(p.precio_oferta) : 0;
  const agotado = Number(p.stock_total ?? 1) <= 0;

  const usarImagenFondo = heroBgTipo === 'imagen' && Boolean(heroBgImagen);
  const bgColor = heroBgColor || '#090d16';
  const btnAccent = colorBoton || accent;

  return (
    <section
      style={usarImagenFondo ? { backgroundColor: bgColor } : {
        backgroundColor: bgColor,
        backgroundImage: buildHeroGradient(bgColor, accent),
      }}
      className="relative overflow-hidden group border-b border-white/10"
      onMouseEnter={() => setPlaying(false)}
      onMouseLeave={() => setPlaying(true)}>

      {usarImagenFondo && (
        <>
          <img
            src={imgUrl(heroBgImagen)}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/50 backdrop-blur-[2px] pointer-events-none" />
          <div
            className="absolute inset-0 opacity-35 pointer-events-none"
            style={{ background: `radial-gradient(circle at 78% 42%, ${accent}55 0%, transparent 55%)` }}
          />
        </>
      )}

      <div className="relative max-w-[1600px] mx-auto px-4 sm:px-12 md:px-14 lg:px-20 pt-6 pb-14 md:py-12 lg:py-10 min-h-[calc(100dvh-114px)] md:min-h-[calc(100dvh-154px)] flex items-center">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 items-center gap-5 sm:gap-8 lg:gap-12">

          {/* ── Info izquierda (abajo en móvil, izquierda en escritorio) ── */}
          <div key={`info-${idx}`} className="order-2 md:order-1 md:col-span-7 text-white text-center md:text-left space-y-2.5 sm:space-y-4">
            <div className="animate-hero-item flex flex-wrap items-center justify-center md:justify-start gap-2" style={{ animationDelay: '0ms' }}>
              {p.categoria && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-widest border backdrop-blur-md shadow-xs"
                  style={{
                    background: `${accent}26`,
                    borderColor: `${accent}66`,
                    color: '#fff',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent }} />
                  {p.categoria}
                </span>
              )}
              {pct > 0 && (
                <span className="px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-rose-500 text-white shadow-md">
                  -{pct}% OFF
                </span>
              )}
              {agotado && (
                <span className="px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-slate-800/90 text-slate-200 border border-white/15">
                  Agotado
                </span>
              )}
            </div>

            <h2 className="animate-hero-item text-[26px] sm:text-3xl md:text-3xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] lg:leading-[1.08] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]" style={{ animationDelay: '75ms' }}>
              {p.nombre}
            </h2>

            {p.descripcion_corta && (
              <p className="animate-hero-item text-slate-200/90 text-xs sm:text-sm lg:text-base max-w-xl mx-auto md:mx-0 line-clamp-2 leading-relaxed" style={{ animationDelay: '150ms' }}>
                {p.descripcion_corta}
              </p>
            )}

            {Number(p.precio_venta) > 0 && (
              <div className="animate-hero-item flex flex-wrap items-baseline justify-center md:justify-start gap-2.5 sm:gap-3.5 pt-0.5 sm:pt-1" style={{ animationDelay: '215ms' }}>
                <span
                  className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
                  style={{ color: '#ffffff', textShadow: `0 0 28px ${accent}66` }}
                >
                  {fmt(tieneOferta ? p.precio_oferta : p.precio_venta)}
                </span>
                {tieneOferta && (
                  <>
                    <span className="text-sm sm:text-lg text-slate-400 line-through">
                      {fmt(p.precio_venta)}
                    </span>
                    <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 backdrop-blur-sm">
                      Ahorras {fmt(ahorro)}
                    </span>
                  </>
                )}
              </div>
            )}

            <div className="animate-hero-item flex flex-wrap gap-2.5 sm:gap-3 justify-center md:justify-start pt-1.5 sm:pt-2" style={{ animationDelay: '285ms' }}>
              <button
                type="button"
                onClick={() => openProductModal(p.slug)}
                style={{
                  background: `linear-gradient(135deg, ${btnAccent}, ${accent})`,
                  boxShadow: `0 10px 28px -4px ${btnAccent}80`,
                }}
                className="group/btn hover-sheen inline-flex items-center gap-1.5 sm:gap-2 text-white font-bold px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:brightness-110 hover:-translate-y-0.5 hover:shadow-2xl transition-all duration-300 text-xs sm:text-base border border-white/25"
              >
                <span>Ver producto</span>
                <MdArrowForward className="transition-transform duration-300 group-hover/btn:translate-x-1" />
              </button>
              <Link
                to="/tienda/catalogo"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 transition"
              >
                <span>Ver todos los productos</span>
                <MdArrowForward className="text-base" />
              </Link>
              {Number(p.precio_venta) > 0 && (
                <button
                  type="button"
                  disabled={agotado}
                  onClick={() => !agotado && agregar({
                    producto_id: p.id, variante_id: null, nombre: p.nombre,
                    imagen: p.imagen_principal,
                    precio_unitario: parseFloat(tieneOferta ? p.precio_oferta : p.precio_venta), sku: p.slug,
                  })}
                  className="group/cartbtn inline-flex items-center gap-1.5 sm:gap-2 font-semibold px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl border border-white/25 bg-slate-900/50 hover:bg-white/15 hover:border-white/55 hover:-translate-y-0.5 text-white backdrop-blur-md transition-all duration-300 text-xs sm:text-base disabled:opacity-45 disabled:cursor-not-allowed shadow-lg"
                >
                  <MdShoppingCart className="transition-transform duration-300 group-hover/cartbtn:scale-110" /> {agotado ? 'Agotado' : 'Añadir al carrito'}
                </button>
              )}
            </div>
          </div>

          {/* ── Escenario producto lujo oscuro (arriba en móvil, derecha en escritorio) ── */}
          <div key={`img-${idx}`} className="animate-hero-item order-1 md:order-2 md:col-span-5 flex justify-center" style={{ animationDelay: '90ms' }}>
            <div
              onClick={() => openProductModal(p.slug)}
              className="group/card animate-hero-float relative cursor-pointer w-48 h-48 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-[350px] lg:h-[350px] rounded-[28px] p-2 sm:p-2.5 bg-gradient-to-br from-white/20 via-white/5 to-transparent backdrop-blur-xl border border-white/20 hover:border-white/40 shadow-[0_30px_80px_rgba(0,0,0,0.65)] transition-all duration-500 hover:scale-[1.03]"
            >
              {/* Halo circular suave del color del tema */}
              <div
                className="pointer-events-none absolute -inset-6 rounded-full blur-3xl opacity-35 group-hover/card:opacity-65 group-hover/card:scale-105 transition-all duration-500"
                style={{ background: accent }}
              />

              {/* Contenedor oscuro ahumado (sin cuadro blanco plano) */}
              <div className="hover-sheen relative z-10 w-full h-full rounded-[22px] overflow-hidden bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/95 border border-white/10 flex items-center justify-center">
                <div
                  className="pointer-events-none absolute inset-0 opacity-25 group-hover/card:opacity-45 transition-opacity duration-500"
                  style={{ background: `radial-gradient(circle at 50% 35%, ${accent}66 0%, transparent 68%)` }}
                />
                <img
                  src={img}
                  alt={p.nombre}
                  loading="lazy"
                  decoding="async"
                  className="relative z-10 w-full h-full object-cover group-hover/card:scale-[1.06] transition-transform duration-700"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent z-20" />
                <div className="hidden sm:flex items-center justify-between absolute inset-x-3 bottom-3 z-30">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-black/50 group-hover/card:bg-black/75 text-white/90 border border-white/15 group-hover/card:border-white/35 backdrop-blur-md transition-colors">
                    {p.marca || p.categoria || 'Destacado'}
                  </span>
                  <span
                    className="w-7 h-7 rounded-full text-white flex items-center justify-center shadow-md transition-transform duration-300 group-hover/card:translate-x-1 group-hover/card:scale-110"
                    style={{ background: btnAccent }}
                  >
                    <MdArrowForward className="text-sm" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Controles prev/next ── */}
      {ofertas.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Anterior"
            className="hidden sm:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-white hover:text-slate-900 border border-white/20 text-white backdrop-blur-md transition-all opacity-80 group-hover:opacity-100 z-10 shadow-lg"
          >
            <MdChevronLeft size={22} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Siguiente"
            className="hidden sm:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-white hover:text-slate-900 border border-white/20 text-white backdrop-blur-md transition-all opacity-80 group-hover:opacity-100 z-10 shadow-lg"
          >
            <MdChevronRight size={22} />
          </button>

          {/* ── Dots + progreso en píldora glass ── */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/15 z-10">
            {ofertas.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ir al producto ${i + 1}`}
                className={`h-1.5 rounded-full transition-all overflow-hidden relative ${
                  i === idx ? 'w-8 bg-white/30' : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              >
                {i === idx && (
                  <span
                    className="absolute inset-0 bg-white rounded-full origin-left"
                    style={{ transform: `scaleX(${progress / 100})` }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* ── Contador ── */}
          <div className="absolute top-4 right-4 bg-black/35 backdrop-blur-md border border-white/20 text-white/90 text-[11px] font-bold px-3 py-1 rounded-full shadow-sm">
            {String(idx + 1).padStart(2, '0')} / {String(ofertas.length).padStart(2, '0')}
          </div>
        </>
      )}
    </section>
  );
}

/* ══════════════════════════════════════════════════
   PÁGINA PRINCIPAL
══════════════════════════════════════════════════ */
export default function TiendaHome() {
  const { beneficiosActivo, beneficios, storeConfig, colorPrimario } = useStoreConfig();
  const [ofertas,     setOfertas]     = useState([]);
  const [destacados,  setDestacados]  = useState([]);
  const [categorias,  setCategorias]  = useState([]);
  const [recientes,   setRecientes]   = useState([]);
  const [loading,     setLoading]     = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      tiendaApi.get('/ofertas'),
      tiendaApi.get('/destacados'),
      tiendaApi.get('/categorias'),
      tiendaApi.get('/productos?limit=4&orden=reciente'),
    ]).then(([o, d, c, r]) => {
      setOfertas(o.data.data   || []);
      setDestacados(d.data.data || []);
      const tree = c.data.data || [];
      const flat = [];
      tree.forEach((cat) => {
        flat.push(cat);
        if (Array.isArray(cat.hijos)) cat.hijos.forEach((h) => flat.push(h));
      });
      setCategorias(flat);
      setRecientes(r.data.data  || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <HomeSkeleton />;

  const navIds = (() => {
    try {
      const raw = storeConfig?.tienda_nav_categorias;
      const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch { return []; }
  })();

  const homeCats = (navIds.length > 0
    ? navIds.map((id) => categorias.find((c) => Number(c.id) === id)).filter(Boolean)
    : categorias.filter((x) => !x.parent_id)
  ).slice(0, 7);

  return (
    <div>
      {/* ── Hero ── */}
      {ofertas.length > 0 ? (
        <OfertasCarrusel ofertas={ofertas} />
      ) : (
        <section className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/20 rounded-full px-4 py-1.5 text-sm mb-6">
              <MdFlashOn className="text-yellow-300" /> Miles de productos al mejor precio
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight">
              Todo lo que necesitas,<br />
              <span className="text-yellow-300">en un solo lugar</span>
            </h1>
            <p className="text-indigo-100 text-lg mb-8 max-w-xl mx-auto">
              Electrónica, abarrotes, moda, pastelería y mucho más.
            </p>
            <Link to="/tienda/catalogo"
              className="inline-flex items-center gap-2 bg-white text-indigo-700 font-bold px-8 py-3.5 rounded-2xl hover:bg-indigo-50 transition shadow-lg">
              Ver catálogo <MdArrowForward />
            </Link>
          </div>
        </section>
      )}

      {/* ── Beneficios (Carrusel Marquee Premium) ── */}
      {beneficiosActivo && beneficios.length > 0 && (() => {
        const repeatCount = Math.max(2, Math.ceil(10 / beneficios.length));
        const baseItems = Array.from({ length: repeatCount }, () => beneficios).flat();
        const durationSec = Math.max(26, baseItems.length * 3.2);
        return (
          <section className="bg-white border-b border-slate-100 shadow-sm relative overflow-hidden w-full">
            <style>{`
              @keyframes beneficiosMarquee {
                0%   { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .beneficios-track {
                display: flex;
                width: max-content;
                animation: beneficiosMarquee ${durationSec}s linear infinite;
              }
              .beneficios-wrap:hover .beneficios-track {
                animation-play-state: paused;
              }
            `}</style>
            <div className="beneficios-wrap relative max-w-[1600px] mx-auto py-4 overflow-hidden">
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-white to-transparent z-10" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-white to-transparent z-10" />
              <div className="beneficios-track">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-4 pr-4" aria-hidden={dup === 1}>
                    {baseItems.map((b, i) => {
                      const IconComp = (BENEFICIO_ICONS[b.icon] || BENEFICIO_ICONS.shipping).Icon;
                      const colMeta = BENEFICIO_COLORS.find((c) => c.id === b.color);
                      const bgTint = colMeta?.bg || 'bg-indigo-50';
                      return (
                        <div
                          key={`${dup}-${i}-${b.label}`}
                          className="group/ben relative overflow-hidden flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-50/85 border border-slate-100 hover:border-slate-300/90 hover:bg-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex-shrink-0"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 inset-x-4 h-[2px] rounded-full opacity-0 group-hover/ben:opacity-100 transition-opacity duration-300"
                            style={{ background: colorPrimario || '#4f46e5' }}
                          />
                          <div className={`w-10 h-10 rounded-xl ${bgTint} flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover/ben:scale-110 group-hover/ben:rotate-6`}>
                            <IconComp className={`text-xl ${b.color || 'text-indigo-500'}`} />
                          </div>
                          <div className="whitespace-nowrap">
                            <p className="font-semibold text-slate-800 text-sm leading-tight">{b.label}</p>
                            {b.sub && <p className="text-xs text-slate-400 leading-tight mt-0.5">{b.sub}</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">

        {/* ── Categorías (Estilo Boutique Claro con Color del Tema) ── */}
        {homeCats.length > 0 && (
          <section className="py-8 sm:py-10 lg:py-12">
            <Reveal variant="fadeUp" className="flex items-end justify-between mb-5 sm:mb-7 gap-3 sm:gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-1 h-3.5 rounded-full bg-indigo-600 inline-block" />
                  <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    Colecciones seleccionadas
                  </p>
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Explora por{' '}
                  <span className="relative inline-block text-indigo-600">
                    categoría
                    <svg
                      viewBox="0 0 120 12"
                      fill="none"
                      aria-hidden="true"
                      className="w-full h-2.5 -mt-1 text-indigo-600"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M2 8.5C35 2.5 82 2.5 118 7.5"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>
              </div>
              <Link to="/tienda/catalogo"
                className="group/all text-xs sm:text-sm text-slate-700 hover:text-indigo-600 font-semibold inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-200 bg-white hover:border-indigo-300 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex-shrink-0">
                <span>Ver todo</span>
                <MdArrowForward className="text-indigo-600 transition-transform duration-300 group-hover/all:translate-x-1" />
              </Link>
            </Reveal>

            <div className="grid grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-4">
              {homeCats.map((cat, idx) => {
                const count = Number(cat.total_productos || 0);
                const isLastOdd = homeCats.length % 2 === 1 && idx === homeCats.length - 1;
                const mobileTabletSpanClass = isLastOdd ? 'col-span-2' : '';
                const spanClass = homeCats.length >= 7
                  ? (idx < 3 ? 'lg:col-span-4' : 'lg:col-span-3')
                  : homeCats.length === 5
                  ? (idx < 2 ? 'lg:col-span-6' : 'lg:col-span-4')
                  : homeCats.length === 6
                  ? 'lg:col-span-4'
                  : 'lg:col-span-3';
                const themeHex = colorPrimario || '#059669';

                return (
                  <StaggerItem key={cat.id} index={idx} variant="fadeScale" className={`${mobileTabletSpanClass} ${spanClass}`}>
                    <Link
                      to={`/tienda/catalogo/${cat.slug}`}
                      className="group relative h-full min-h-[84px] sm:min-h-[112px] lg:min-h-[120px] bg-gradient-to-br from-white via-white to-slate-50/70 rounded-2xl sm:rounded-3xl px-3 py-3.5 sm:px-5 sm:py-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 border border-slate-200/70 shadow-[0_10px_28px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_22px_46px_-12px_rgba(15,23,42,0.16)] hover:border-indigo-300/90 hover:-translate-y-1.5 transition-all duration-300 overflow-hidden"
                    >
                      {/* Acento superior en hover */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 inset-x-6 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ background: `linear-gradient(90deg, transparent, ${themeHex}, transparent)` }}
                      />

                      {/* Spotlight ambiental reactivo en esquina */}
                      <div
                        className="pointer-events-none absolute -right-6 -bottom-6 w-32 h-32 rounded-full blur-2xl opacity-15 group-hover:opacity-40 group-hover:scale-125 transition-all duration-500"
                        style={{ background: themeHex }}
                      />

                      {/* Doble ola decorativa inferior derecha en color del tema */}
                      <svg
                        viewBox="0 0 200 76"
                        fill="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0 bottom-0 w-36 sm:w-40 h-14 opacity-90 group-hover:opacity-100 transition-all duration-500 group-hover:scale-110 group-hover:translate-x-0.5 origin-bottom-right"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <linearGradient id={`catWaveSoft-${cat.id}`} x1="0" y1="1" x2="1" y2="0">
                            <stop offset="0%" stopColor={themeHex} stopOpacity="0.06" />
                            <stop offset="100%" stopColor={themeHex} stopOpacity="0.28" />
                          </linearGradient>
                          <linearGradient id={`catWave-${cat.id}`} x1="0" y1="1" x2="1" y2="0">
                            <stop offset="0%" stopColor={themeHex} stopOpacity="0.22" />
                            <stop offset="100%" stopColor={themeHex} stopOpacity="0.78" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 76 C65 72 125 46 200 0 L200 76 Z"
                          fill={`url(#catWaveSoft-${cat.id})`}
                        />
                        <path
                          d="M35 76 C95 70 145 50 200 14 L200 76 Z"
                          fill={`url(#catWave-${cat.id})`}
                        />
                      </svg>

                      <div className="relative z-10 flex items-center gap-2 sm:gap-3.5 min-w-0">
                        {cat.imagen_url && (
                          <div className="w-9 h-9 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 shadow-xs flex-shrink-0">
                            <img
                              src={imgUrl(cat.imagen_url)}
                              alt={cat.nombre}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover group-hover:scale-110 group-hover:rotate-1 transition-transform duration-500"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-[13.5px] sm:text-base lg:text-lg font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors truncate tracking-tight">
                            {cat.nombre}
                          </h3>
                          <span className="inline-flex items-center gap-1 sm:gap-1.5 mt-1.5 sm:mt-2 px-2 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold bg-indigo-50/90 group-hover:bg-indigo-100/90 text-indigo-700 border border-indigo-100 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 group-hover:scale-125 transition-transform" />
                            {count} {count === 1 ? 'producto' : 'productos'}
                          </span>
                        </div>
                      </div>

                      <span className="relative z-10 hidden sm:flex w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-indigo-600 text-white items-center justify-center flex-shrink-0 shadow-md ring-2 sm:ring-4 ring-indigo-50 group-hover:ring-indigo-200/80 group-hover:scale-110 transition-all duration-300 overflow-hidden">
                        <MdArrowForward className="text-sm sm:text-base transition-transform duration-300 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </StaggerItem>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Destacados ── */}
        {destacados.length > 0 && (
          <section className="py-6 sm:py-8">
            <Reveal variant="fadeUp" className="flex items-center justify-between mb-5 sm:mb-6">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 flex items-center gap-2">
                <MdStar className="text-yellow-500" /> Productos Destacados
              </h2>
              <Link to="/tienda/catalogo?destacado=1"
                className="text-xs sm:text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                Ver todo <MdArrowForward />
              </Link>
            </Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {destacados.slice(0, 4).map((p, idx) => (
                <StaggerItem key={p.id} index={idx} variant="fadeScale">
                  <ProductCard p={p} />
                </StaggerItem>
              ))}
            </div>
          </section>
        )}

        {/* ── Banner promo Premium ── */}
        <section className="py-8">
          <Reveal variant="clipReveal" duration={620}>
            <div
              style={{
                backgroundColor: colorPrimario || '#4f46e5',
                backgroundImage: buildHeroGradient(colorPrimario || '#4f46e5', colorPrimario || '#10b981'),
              }}
              className="group relative rounded-3xl p-7 sm:p-10 md:p-12 border border-white/15 shadow-2xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8"
            >
              {/* Luces ambientales y anillos decorativos reactivos */}
              <div
                className="pointer-events-none absolute -left-16 -bottom-20 w-72 h-72 rounded-full blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-500"
                style={{ background: colorPrimario || '#10b981' }}
              />
              <div className="pointer-events-none absolute right-10 -top-24 w-72 h-72 rounded-full border border-white/10 group-hover:scale-110 transition-transform duration-700" />
              <div className="pointer-events-none absolute -right-12 -bottom-24 w-80 h-80 rounded-full border border-white/10 bg-white/[0.03] group-hover:scale-110 transition-transform duration-700" />

              {/* Izquierda: copy editorial */}
              <div className="relative z-10 text-white text-center md:text-left max-w-xl space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-white/10 border border-white/20 backdrop-blur-md text-white/95">
                  <MdVerified className="text-emerald-300 text-sm" /> Garantía de calidad
                </span>
                <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Ofertas especiales de temporada
                </h3>
                <p className="text-white/75 text-sm sm:text-base leading-relaxed">
                  Descuentos de hasta 50% en productos seleccionados por tiempo limitado.
                </p>
              </div>

              {/* Derecha: tarjeta glassmorphic + CTA */}
              <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4 flex-shrink-0">
                <div className="hover-sheen px-5 py-3 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md text-center transition-all duration-300 group-hover:scale-105 group-hover:-rotate-1 group-hover:border-white/40">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-white/70">
                    Ahorra hasta
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    -50%
                  </span>
                </div>

                <Link
                  to="/tienda/catalogo?destacado=1"
                  className="group/cta hover-sheen inline-flex items-center gap-2 bg-white text-slate-900 font-bold px-7 py-4 rounded-2xl hover:bg-slate-50 hover:-translate-y-0.5 hover:shadow-2xl transition-all duration-300 shadow-xl text-sm sm:text-base"
                >
                  <MdLocalOffer className="text-indigo-600 text-lg transition-transform duration-300 group-hover/cta:rotate-12" />
                  <span>Ver ofertas</span>
                  <MdArrowForward className="transition-transform duration-300 group-hover/cta:translate-x-1" />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ── Recientes ── */}
        {recientes.length > 0 && (
          <section className="py-6 sm:py-8 pb-12 sm:pb-16">
            <Reveal variant="fadeUp" className="flex items-center justify-between mb-5 sm:mb-6">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">
                🆕 Recién llegados
              </h2>
              <Link to="/tienda/catalogo?orden=reciente"
                className="text-xs sm:text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                Ver todo <MdArrowForward />
              </Link>
            </Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {recientes.slice(0, 4).map((p, idx) => (
                <StaggerItem key={p.id} index={idx} variant="fadeScale">
                  <ProductCard p={p} />
                </StaggerItem>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
