import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MdClose, MdShoppingCart, MdStar, MdStarBorder, MdStarHalf,
  MdChevronLeft, MdChevronRight, MdCheck,
  MdRateReview, MdArrowForward, MdInfoOutline, MdZoomIn,
} from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useCart } from '../../context/CartContext';
import { useCartModal } from '../../context/CartModalContext';
import { useClienteAuth } from '../../context/ClienteAuthContext';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import { imgUrl } from '../../utils/imgUrl';
import { ProductModalSkeleton } from '../ui/StoreLoaders';
import { ImageLightbox } from '../ui/MotionPrimitives';

function Estrellas({ valor, max = 5, size = 'text-lg', interactive = false, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <span className={`inline-flex gap-px ${size}`}>
      {Array.from({ length: max }, (_, i) => i + 1).map(n => {
        const filled = interactive ? (hover || valor) >= n : valor >= n;
        const half   = !interactive && valor >= n - 0.5 && valor < n;
        const Icon   = filled ? MdStar : half ? MdStarHalf : MdStarBorder;
        return (
          <Icon
            key={n}
            className={filled || half ? 'text-amber-400' : 'text-gray-300'}
            style={interactive ? { cursor: 'pointer' } : {}}
            onMouseEnter={() => interactive && setHover(n)}
            onMouseLeave={() => interactive && setHover(0)}
            onClick={() => interactive && onChange?.(n)}
          />
        );
      })}
    </span>
  );
}

export default function ProductDetailModal() {
  const { productSlug, openProductModal, closeProductModal } = useProductModal();
  const { fmt } = useStoreConfig();
  const { agregar, totalItems, subtotal } = useCart();
  const { openCartModal } = useCartModal();
  const { cliente } = useClienteAuth();
  const navigate = useNavigate();

  const [prod, setProd]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [imgIdx, setImgIdx]     = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [varSel, setVarSel]     = useState(null);
  const [agregado, setAgregado] = useState(false);
  const [subPopup, setSubPopup] = useState(null); // null | 'info' | 'resenas'
  const [zoomOpen, setZoomOpen] = useState(false);

  const [valoraciones, setValoraciones] = useState([]);
  const [statsVal, setStatsVal]         = useState(null);
  const [miPuntuacion, setMiPuntuacion] = useState(0);
  const [miTitulo, setMiTitulo]         = useState('');
  const [miComentario, setMiComentario] = useState('');
  const [enviandoVal, setEnviandoVal]   = useState(false);
  const [valEnviada, setValEnviada]     = useState(false);

  useEffect(() => {
    if (!productSlug) return;
    setLoading(true);
    setProd(null);
    setImgIdx(0);
    setCantidad(1);
    setVarSel(null);
    setAgregado(false);
    setSubPopup(null);
    setZoomOpen(false);
    setValoraciones([]);
    setStatsVal(null);
    setValEnviada(false);

    tiendaApi.get(`/productos/${productSlug}`)
      .then(r => setProd(r.data.data))
      .catch(() => setProd(null))
      .finally(() => setLoading(false));
  }, [productSlug]);

  useEffect(() => {
    if (!prod?.id) return;
    tiendaApi.get(`/productos/${prod.id}/valoraciones`)
      .then(r => { setValoraciones(r.data.data || []); setStatsVal(r.data.stats || null); })
      .catch(() => {});
  }, [prod?.id]);

  useEffect(() => {
    if (!zoomOpen && !subPopup) return;
    const onKeyCapture = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (zoomOpen) setZoomOpen(false);
      else if (subPopup) setSubPopup(null);
    };
    window.addEventListener('keydown', onKeyCapture, true);
    return () => window.removeEventListener('keydown', onKeyCapture, true);
  }, [zoomOpen, subPopup]);

  if (!productSlug) return null;

  const enviarValoracion = async () => {
    if (!miPuntuacion || !prod?.id) return;
    setEnviandoVal(true);
    try {
      await tiendaApi.post('/valoraciones', {
        producto_id: prod.id,
        puntuacion: miPuntuacion,
        titulo: miTitulo,
        comentario: miComentario,
      });
      setValEnviada(true);
      setMiPuntuacion(0);
      setMiTitulo('');
      setMiComentario('');
    } catch (e) {
      alert(e?.response?.data?.message || 'Error al enviar valoración');
    } finally {
      setEnviandoVal(false);
    }
  };

  const imagenes = prod ? [
    ...(prod.imagen_principal ? [{ url: prod.imagen_principal }] : []),
    ...(prod.imagenes || []).map(i => ({ url: i.url, alt: i.alt_text })),
  ] : [];
  const currentImg = imagenes[imgIdx]?.url ? imgUrl(imagenes[imgIdx].url) : '/placeholder-product.svg';

  const atributos = {};
  (prod?.variantes || []).forEach(v => {
    let attrs = [];
    try { attrs = typeof v.atributos_json === 'string' ? JSON.parse(v.atributos_json) : (v.atributos_json || []); } catch {}
    attrs.filter(a => a && a.atributo).forEach(a => {
      if (!atributos[a.atributo]) atributos[a.atributo] = new Map();
      atributos[a.atributo].set(a.valor, a);
    });
  });

  const precioActivo = prod
    ? (varSel
      ? parseFloat(varSel.precio_venta || prod.precio_oferta || prod.precio_venta)
      : parseFloat(prod.precio_oferta || prod.precio_venta))
    : 0;
  const precioOriginal = prod ? parseFloat(prod.precio_venta) : 0;
  const descuento = prod && prod.precio_oferta && parseFloat(prod.precio_oferta) < precioOriginal
    ? Math.round((1 - prod.precio_oferta / precioOriginal) * 100)
    : null;
  const stockActual = prod
    ? (varSel ? parseInt(varSel.stock || 0) : parseInt(prod.stock_total || 0))
    : 0;

  const handleAgregar = () => {
    if (!prod) return;
    agregar({
      producto_id: prod.id,
      variante_id: varSel?.id || null,
      nombre: prod.nombre + (varSel ? ` (${varSel.sku || ''})` : ''),
      imagen: prod.imagen_principal,
      precio_unitario: precioActivo,
      sku: varSel?.sku || prod.slug,
      impuesto_pct: 0,
      cantidad,
    });
    setAgregado(true);
    setTimeout(() => setAgregado(false), 2000);
  };

  return (
    <>
    <div
      onClick={closeProductModal}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-modal-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop"
      >
        {/* Botón cerrar flotante */}
        <button
          type="button"
          onClick={closeProductModal}
          aria-label="Cerrar detalle"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/95 border border-gray-200 shadow-sm flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
        >
          <MdClose className="text-lg" />
        </button>

        <div className="overflow-y-auto flex-1">

        {loading ? (
          <ProductModalSkeleton />
        ) : !prod ? (
          <div className="text-center py-24 px-6">
            <p className="text-lg font-semibold text-gray-700 mb-2">No se pudo cargar el producto</p>
            <button onClick={closeProductModal} className="btn-primary mt-2">Cerrar</button>
          </div>
        ) : (
          <div className="p-4 sm:p-6 md:p-7 space-y-5 sm:space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-start">
              {/* ── Galería proporcionada ── */}
              <div className="md:col-span-5">
                <div
                  onClick={() => setZoomOpen(true)}
                  title="Clic para ampliar imagen"
                  className="relative cursor-zoom-in bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden h-56 sm:h-72 md:h-80 flex items-center justify-center p-3 sm:p-4 mb-3 group"
                >
                  <img
                    src={currentImg}
                    alt={prod.nombre}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/90 border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MdZoomIn className="text-lg" />
                  </span>
                  {imagenes.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setImgIdx(i => (i - 1 + imagenes.length) % imagenes.length); }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/85 rounded-full shadow hover:bg-white transition"
                      >
                        <MdChevronLeft className="text-xl" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setImgIdx(i => (i + 1) % imagenes.length); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/85 rounded-full shadow hover:bg-white transition"
                      >
                        <MdChevronRight className="text-xl" />
                      </button>
                    </>
                  )}
                  {descuento && (
                    <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                      -{descuento}% OFF
                    </span>
                  )}
                  {Boolean(prod.destacado) && (
                    <span className="absolute top-3 right-14 md:right-3 bg-yellow-400 text-yellow-900 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                      <MdStar className="text-sm" /> TOP
                    </span>
                  )}
                </div>

                {imagenes.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {imagenes.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImgIdx(i)}
                        className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                          i === imgIdx ? 'border-indigo-500' : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={imgUrl(img.url)} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Información y compra ── */}
              <div className="md:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {prod.categoria && (
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      {prod.categoria}
                    </span>
                  )}
                  {prod.marca && (
                    <span className="text-xs font-medium text-gray-500">• {prod.marca}</span>
                  )}
                </div>

                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{prod.nombre}</h2>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubPopup('resenas')}
                    className="inline-flex items-center gap-1.5 group text-left"
                    title="Ver y dejar reseñas"
                  >
                    <Estrellas valor={parseFloat(statsVal?.promedio || 0)} size="text-base" />
                    {parseInt(statsVal?.total || 0) > 0 ? (
                      <span className="text-xs font-semibold text-amber-600 group-hover:underline">
                        {Number(statsVal.promedio).toFixed(1)} ({statsVal.total} reseña{Number(statsVal.total) !== 1 ? 's' : ''})
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 group-hover:text-slate-600 group-hover:underline">
                        (0 reseñas)
                      </span>
                    )}
                  </button>
                  <span className="text-slate-300 text-xs">•</span>
                  <button
                    type="button"
                    onClick={() => setSubPopup('resenas')}
                    className="text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Escribir reseña
                  </button>
                </div>

                <div>
                  {stockActual > 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                      <MdCheck /> En stock ({stockActual} und.)
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-full">
                      Agotado
                    </span>
                  )}
                </div>

                {Number(precioActivo) > 0 && (
                  <div className="flex items-end gap-3 pt-1">
                    <span className="text-3xl md:text-4xl font-extrabold text-indigo-600">{fmt(precioActivo)}</span>
                    {descuento && (
                      <span className="text-lg text-gray-400 line-through mb-1">{fmt(precioOriginal)}</span>
                    )}
                  </div>
                )}

                <div className="text-gray-600 text-sm leading-relaxed">
                  {prod.descripcion_corta && <span>{prod.descripcion_corta} </span>}
                  <button
                    type="button"
                    onClick={() => setSubPopup('info')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline align-baseline"
                  >
                    Ver más información
                  </button>
                </div>

                {/* Variantes */}
                {Object.entries(atributos).map(([nombre, valMap]) => (
                  <div key={nombre} className="pt-1">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">{nombre}</p>
                    <div className="flex flex-wrap gap-2">
                      {[...valMap.values()].map(a => {
                        const matchVar = prod.variantes.find(v => {
                          let attrs = [];
                          try { attrs = typeof v.atributos_json === 'string' ? JSON.parse(v.atributos_json) : (v.atributos_json || []); } catch {}
                          return attrs.some(at => at.atributo === nombre && at.valor === a.valor);
                        });
                        const selected = varSel?.id === matchVar?.id;
                        return (
                          <button
                            key={a.valor}
                            type="button"
                            onClick={() => setVarSel(selected ? null : matchVar)}
                            className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-gray-200 hover:border-indigo-300 text-gray-700'
                            }`}
                          >
                            {a.codigo_hex && (
                              <span className="w-3.5 h-3.5 rounded-full border border-gray-300" style={{ background: a.codigo_hex }} />
                            )}
                            {a.valor}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Cantidad + Agregar */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 pt-2">
                  <div className="inline-flex items-center gap-2 sm:gap-3 bg-gray-100 rounded-xl px-2.5 sm:px-3 py-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setCantidad(c => Math.max(1, c - 1))}
                      className="w-6 sm:w-7 h-7 flex items-center justify-center text-gray-700 hover:text-indigo-600 font-bold text-lg"
                    >−</button>
                    <span className="font-bold text-sm sm:text-base w-5 sm:w-6 text-center">{cantidad}</span>
                    <button
                      type="button"
                      onClick={() => setCantidad(c => Math.min(Math.max(1, stockActual), c + 1))}
                      className="w-6 sm:w-7 h-7 flex items-center justify-center text-gray-700 hover:text-indigo-600 font-bold text-lg"
                    >+</button>
                  </div>

                  {Number(precioActivo) > 0 ? (
                    <button
                      type="button"
                      onClick={handleAgregar}
                      disabled={stockActual === 0}
                      className={`flex-1 min-w-[165px] py-3 sm:py-3.5 px-3 sm:px-6 text-xs sm:text-base font-bold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 ${
                        stockActual === 0
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none btn-store-outline'
                          : agregado
                          ? 'bg-emerald-600 text-white btn-store-outline'
                          : 'btn-store'
                      }`}
                    >
                      {stockActual === 0
                        ? 'Producto agotado'
                        : agregado
                        ? <><MdCheck className="text-xl" /> ¡Agregado!</>
                        : <><MdShoppingCart className="text-xl" /> Agregar al carrito</>}
                    </button>
                  ) : (
                    <span className="flex-1 py-3 px-4 rounded-xl bg-slate-100 text-slate-600 text-sm font-semibold text-center">
                      Precio disponible bajo consulta
                    </span>
                  )}
                </div>

              </div>
            </div>

            {/* ── Relacionados ── */}
            {prod.relacionados?.length > 0 && (
              <div className="border-t border-gray-100 pt-6">
                <h3 className="text-base font-bold text-gray-900 mb-3">También te puede interesar</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {prod.relacionados.map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => openProductModal(r.slug)}
                      className="group bg-gray-50 rounded-2xl overflow-hidden text-left hover:shadow-md transition"
                    >
                      <div className="aspect-square bg-gray-100 overflow-hidden">
                        <img
                          src={imgUrl(r.imagen_principal)}
                          alt={r.nombre}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-2.5">
                        <p className="text-xs font-medium text-gray-800 line-clamp-2">{r.nombre}</p>
                        {Number(r.precio_venta) > 0 && (
                          <p className="text-indigo-600 font-bold text-xs mt-1">{fmt(r.precio_oferta || r.precio_venta)}</p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        </div>

        {/* Barra inferior limpia cuando hay productos en el carrito */}
        {!loading && prod && totalItems > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/95 backdrop-blur px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <MdShoppingCart className="text-base" />
              </span>
              <span>
                <strong>{totalItems}</strong> {totalItems === 1 ? 'producto' : 'productos'} ·{' '}
                <strong className="text-indigo-600">{fmt(subtotal)}</strong>
              </span>
            </div>

            <div className="w-full sm:w-auto flex items-center gap-2.5">
              <button
                type="button"
                onClick={closeProductModal}
                className="btn-store-outline flex-1 sm:flex-initial justify-center px-3.5 sm:px-4 py-2 text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 transition"
              >
                Seguir comprando
              </button>
              <button
                type="button"
                onClick={() => { closeProductModal(); openCartModal(1); }}
                className="btn-store flex-1 sm:flex-initial justify-center px-3.5 sm:px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:shadow"
              >
                Finalizar compra <MdArrowForward />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>

      {/* Sub-popup discreto para Más información o Reseñas */}
      {subPopup && prod && (
        <div
          onClick={() => setSubPopup(null)}
          className="fixed inset-0 z-[60] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                {subPopup === 'info' ? (
                  <><MdInfoOutline className="text-indigo-600" /> Más información</>
                ) : (
                  <><MdRateReview className="text-amber-500" /> Reseñas ({statsVal?.total || valoraciones.length || 0})</>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setSubPopup(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <MdClose />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              {subPopup === 'info' ? (
                <>
                  <div className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {prod.descripcion || prod.descripcion_corta || 'Este producto no tiene descripción detallada.'}
                  </div>
                  {(prod.marca || prod.peso_kg) && (
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                      {prod.marca && (
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <span className="text-slate-400 block">Marca</span>
                          <span className="font-semibold text-slate-700">{prod.marca}</span>
                        </div>
                      )}
                      {prod.peso_kg && (
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <span className="text-slate-400 block">Peso</span>
                          <span className="font-semibold text-slate-700">{prod.peso_kg} kg</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {cliente ? (
                    valEnviada ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-700 font-medium">
                        ¡Gracias por tu reseña! Se publicará tras ser aprobada.
                      </div>
                    ) : (
                      <div className="bg-slate-50 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600">Tu calificación:</span>
                          <Estrellas valor={miPuntuacion} interactive onChange={setMiPuntuacion} />
                        </div>
                        <input
                          value={miTitulo}
                          onChange={e => setMiTitulo(e.target.value)}
                          placeholder="Título breve (opcional)"
                          className="input text-xs"
                        />
                        <textarea
                          value={miComentario}
                          onChange={e => setMiComentario(e.target.value)}
                          placeholder="Cuéntanos tu experiencia..."
                          className="input text-xs h-16 resize-none"
                        />
                        <button
                          type="button"
                          onClick={enviarValoracion}
                          disabled={!miPuntuacion || enviandoVal}
                          className="btn-store px-4 py-1.5 text-xs font-semibold"
                        >
                          {enviandoVal ? 'Enviando...' : 'Publicar reseña'}
                        </button>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-slate-500">
                      <Link to="/tienda/login" onClick={() => { setSubPopup(null); closeProductModal(); }}
                        className="text-indigo-600 font-semibold hover:underline">
                        Inicia sesión
                      </Link> para dejar una reseña.
                    </p>
                  )}

                  {valoraciones.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">Aún no hay reseñas para este producto.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {valoraciones.map(v => (
                        <div key={v.id} className="bg-slate-50 rounded-xl p-3 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-xs text-slate-800">{v.cliente_nombre || 'Cliente'}</span>
                            <Estrellas valor={v.puntuacion} size="text-xs" />
                          </div>
                          {v.titulo && <p className="text-xs font-semibold text-slate-700">{v.titulo}</p>}
                          {v.comentario && <p className="text-xs text-slate-600">{v.comentario}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox premium reutilizable */}
      {prod && (
        <ImageLightbox
          open={zoomOpen}
          images={imagenes.length > 0 ? imagenes.map(i => imgUrl(i.url)) : [currentImg]}
          currentIndex={imagenes.length > 0 ? imgIdx : 0}
          title={prod.nombre}
          onClose={() => setZoomOpen(false)}
          onChangeIndex={setImgIdx}
        />
      )}
    </>
  );
}
