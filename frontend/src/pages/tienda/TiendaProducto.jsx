import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MdShoppingCart, MdStar, MdStarBorder, MdStarHalf,
  MdChevronLeft, MdChevronRight, MdCheck,
  MdLocalShipping, MdSecurity, MdRateReview, MdZoomIn,
} from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useCart } from '../../context/CartContext';
import { useClienteAuth } from '../../context/ClienteAuthContext';
import { imgUrl } from '../../utils/imgUrl';
import { useStoreConfig } from '../../context/ThemeContext';
import { ProductModalSkeleton } from '../../components/ui/StoreLoaders';
import { ImageLightbox } from '../../components/ui/MotionPrimitives';

/* ── Componente de estrellas ── */
function Estrellas({ valor, max = 5, size = 'text-lg', interactive = false, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <span className={`flex gap-px ${size}`}>
      {Array.from({ length: max }, (_, i) => i + 1).map(n => {
        const filled = interactive ? (hover || valor) >= n : valor >= n;
        const half   = !interactive && valor >= n - 0.5 && valor < n;
        const Icon   = filled ? MdStar : half ? MdStarHalf : MdStarBorder;
        return (
          <Icon key={n}
            className={filled || half ? 'text-amber-400' : 'text-gray-300'}
            style={interactive ? { cursor: 'pointer' } : {}}
            onMouseEnter={interactive ? () => setHover(n) : undefined}
            onMouseLeave={interactive ? () => setHover(0) : undefined}
            onClick={interactive && onChange ? () => onChange(n) : undefined}
          />
        );
      })}
    </span>
  );
}

export default function TiendaProducto() {
  const { fmt }     = useStoreConfig();
  const { slug }    = useParams();
  const { agregar } = useCart();
  const { cliente } = useClienteAuth();

  const [prod,    setProd]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgIdx,  setImgIdx]  = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [varSel,  setVarSel]  = useState(null);
  const [agregado, setAgregado] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Valoraciones
  const [valoraciones, setValoraciones] = useState([]);
  const [statsVal,     setStatsVal]     = useState(null);
  const [miPuntuacion, setMiPuntuacion] = useState(0);
  const [miTitulo,     setMiTitulo]     = useState('');
  const [miComentario, setMiComentario] = useState('');
  const [enviandoVal,  setEnviandoVal]  = useState(false);
  const [valEnviada,   setValEnviada]   = useState(false);

  useEffect(() => {
    setLoading(true);
    setProd(null);
    setValoraciones([]);
    setStatsVal(null);
    tiendaApi.get(`/productos/${slug}`)
      .then(r => setProd(r.data.data))
      .catch(err => {
        console.error('Error cargando producto:', err.response?.status, err.response?.data);
        setProd(null);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!prod?.id) return;
    tiendaApi.get(`/productos/${prod.id}/valoraciones`)
      .then(r => { setValoraciones(r.data.data); setStatsVal(r.data.stats); })
      .catch(() => {});
  }, [prod?.id]);

  const enviarValoracion = async () => {
    if (!miPuntuacion) return;
    setEnviandoVal(true);
    try {
      await tiendaApi.post('/valoraciones', {
        producto_id: prod.id, puntuacion: miPuntuacion,
        titulo: miTitulo, comentario: miComentario,
      });
      setValEnviada(true);
      setMiPuntuacion(0); setMiTitulo(''); setMiComentario('');
    } catch (e) {
      alert(e?.response?.data?.message || 'Error al enviar valoración');
    } finally { setEnviandoVal(false); }
  };

  if (loading) return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8">
      <ProductModalSkeleton />
    </div>
  );

  if (!prod) return (
    <div className="text-center py-32 text-gray-500">
      <p className="text-xl font-medium">Producto no encontrado</p>
      <Link to="/tienda/catalogo" className="mt-4 inline-block text-indigo-600 hover:underline">Volver al catálogo</Link>
    </div>
  );

  const imagenes = [
    ...(prod.imagen_principal ? [{ url: prod.imagen_principal }] : []),
    ...(prod.imagenes || []).map(i => ({ url: i.url, alt: i.alt_text })),
  ];
  const currentImg = imagenes[imgIdx]?.url
    ? imgUrl(imagenes[imgIdx].url)
    : '/placeholder-product.svg';

  const atributos = {};
  (prod.variantes || []).forEach(v => {
    let attrs = [];
    try { attrs = typeof v.atributos_json === 'string' ? JSON.parse(v.atributos_json) : (v.atributos_json || []); } catch {}
    attrs.filter(a => a && a.atributo).forEach(a => {
      if (!atributos[a.atributo]) atributos[a.atributo] = new Map();
      atributos[a.atributo].set(a.valor, a);
    });
  });

  const precioActivo   = varSel
    ? parseFloat(varSel.precio_venta || prod.precio_oferta || prod.precio_venta)
    : parseFloat(prod.precio_oferta || prod.precio_venta);
  const precioOriginal = parseFloat(prod.precio_venta);
  const descuento      = prod.precio_oferta && parseFloat(prod.precio_oferta) < precioOriginal
    ? Math.round((1 - prod.precio_oferta / precioOriginal) * 100) : null;
  const stockActual    = varSel ? parseInt(varSel.stock || 0) : parseInt(prod.stock_total || 0);

  const handleAgregar = () => {
    agregar({
      producto_id: prod.id, variante_id: varSel?.id || null,
      nombre: prod.nombre + (varSel ? ` (${varSel.sku || ''})` : ''),
      imagen: prod.imagen_principal, precio_unitario: precioActivo,
      sku: varSel?.sku || prod.slug, impuesto_pct: 0, cantidad,
    });
    setAgregado(true);
    setTimeout(() => setAgregado(false), 2000);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8">

      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">
        <Link to="/tienda" className="hover:text-indigo-600">Inicio</Link>
        <span>/</span>
        <Link to="/tienda/catalogo" className="hover:text-indigo-600">Catálogo</Link>
        {prod.categoria_slug && (
          <>
            <span>/</span>
            <Link to={`/tienda/catalogo/${prod.categoria_slug}`} className="hover:text-indigo-600">{prod.categoria}</Link>
          </>
        )}
        <span>/</span>
        <span className="text-gray-800 font-medium truncate max-w-[200px]">{prod.nombre}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

        {/* Imágenes */}
        <div>
          <div
            onClick={() => setZoomOpen(true)}
            title="Clic para ampliar imagen"
            className="group relative cursor-zoom-in bg-gray-100 rounded-3xl overflow-hidden aspect-square mb-3"
          >
            <img
              key={currentImg}
              src={currentImg}
              alt={prod.nombre}
              className="w-full h-full object-cover animate-fade-in group-hover:scale-[1.03] transition-transform duration-500"
            />
            <span className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-white/90 border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
              <MdZoomIn className="text-lg" />
            </span>
            {imagenes.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setImgIdx(i => (i - 1 + imagenes.length) % imagenes.length); }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/80 rounded-full shadow hover:bg-white transition">
                  <MdChevronLeft className="text-xl" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setImgIdx(i => (i + 1) % imagenes.length); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/80 rounded-full shadow hover:bg-white transition">
                  <MdChevronRight className="text-xl" />
                </button>
              </>
            )}
            {descuento && (
              <span className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                -{descuento}%
              </span>
            )}
          </div>
          <ImageLightbox
            open={zoomOpen}
            images={imagenes.length > 0 ? imagenes.map(i => imgUrl(i.url)) : [currentImg]}
            currentIndex={imagenes.length > 0 ? imgIdx : 0}
            title={prod.nombre}
            onClose={() => setZoomOpen(false)}
            onChangeIndex={setImgIdx}
          />
          {imagenes.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {imagenes.map((img, i) => (
                <button key={i} onClick={() => setImgIdx(i)}
                  className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition ${i === imgIdx ? 'border-indigo-500' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={imgUrl(img.url)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {prod.marca && <p className="text-indigo-600 font-semibold text-sm mb-1">{prod.marca}</p>}
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">{prod.nombre}</h1>

          {/* Promedio de valoraciones */}
          {statsVal && parseInt(statsVal.total) > 0 && (
            <div className="flex items-center gap-2 mb-3">
              <Estrellas valor={parseFloat(statsVal.promedio)} size="text-base" />
              <span className="text-sm font-semibold text-amber-600">{Number(statsVal.promedio).toFixed(1)}</span>
              <span className="text-xs text-gray-400">({statsVal.total} reseña{statsVal.total !== 1 ? 's' : ''})</span>
            </div>
          )}

          <div className="flex items-center gap-3 mb-4">
            {stockActual > 0
              ? <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700 bg-green-50 px-3 py-1 rounded-full"><MdCheck /> En stock ({stockActual} und.)</span>
              : <span className="text-sm font-medium text-red-600 bg-red-50 px-3 py-1 rounded-full">Sin stock</span>
            }
          </div>

          {Number(precioActivo) > 0 && (
            <div className="mb-5">
              <div className="flex items-end gap-3">
                <span className="text-4xl font-extrabold text-indigo-600">{fmt(precioActivo)}</span>
                {descuento && <span className="text-xl text-gray-400 line-through mb-1">{fmt(precioOriginal)}</span>}
              </div>
            </div>
          )}

          {prod.descripcion_corta && (
            <p className="text-gray-600 text-sm mb-5 leading-relaxed">{prod.descripcion_corta}</p>
          )}

          {/* Variantes */}
          {Object.entries(atributos).map(([nombre, valMap]) => (
            <div key={nombre} className="mb-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">{nombre}:</p>
              <div className="flex flex-wrap gap-2">
                {[...valMap.entries()].map(([valor, attr]) => {
                  const variant = (prod.variantes || []).find(v => {
                    let attrs = [];
                    try { attrs = typeof v.atributos_json === 'string' ? JSON.parse(v.atributos_json) : (v.atributos_json || []); } catch {}
                    return attrs.some(a => a.valor === valor);
                  });
                  const isSelected = varSel?.id === variant?.id;
                  if (attr.hex) return (
                    <button key={valor} onClick={() => setVarSel(variant || null)} title={valor}
                      className={`w-9 h-9 rounded-full border-2 transition ${isSelected ? 'border-indigo-600 scale-110 shadow-md' : 'border-gray-200 hover:border-indigo-400'}`}
                      style={{ backgroundColor: attr.hex }} />
                  );
                  return (
                    <button key={valor} onClick={() => setVarSel(variant || null)}
                      className={`px-4 py-2 text-sm rounded-xl border-2 font-medium transition ${isSelected ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 hover:border-indigo-300'}`}>
                      {valor}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Cantidad */}
          <div className="mb-6">
            <p className="text-sm font-semibold text-gray-700 mb-2">Cantidad:</p>
            <div className="flex items-center gap-3">
              <button onClick={() => setCantidad(q => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-xl border-2 border-gray-200 flex items-center justify-center text-xl font-medium hover:border-indigo-400 transition">−</button>
              <span className="text-lg font-bold w-10 text-center">{cantidad}</span>
              <button onClick={() => setCantidad(q => Math.min(stockActual || 999, q + 1))}
                className="w-10 h-10 rounded-xl border-2 border-gray-200 flex items-center justify-center text-xl font-medium hover:border-indigo-400 transition">+</button>
            </div>
          </div>

          {/* CTA */}
          {Number(precioActivo) > 0 ? (
            <div className="flex gap-3">
              <button onClick={handleAgregar} disabled={stockActual === 0}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-base transition-all ${
                  agregado ? 'bg-green-600 text-white'
                    : stockActual === 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg hover:shadow-indigo-200'
                }`}>
                {agregado
                  ? <><MdCheck className="text-xl" /> Agregado</>
                  : <><MdShoppingCart className="text-xl" /> Agregar al carrito</>
                }
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600 font-medium text-center">
              Precio disponible bajo consulta
            </div>
          )}

          {/* Beneficios */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[{ icon: MdLocalShipping, text: 'Envío rápido' }, { icon: MdSecurity, text: 'Compra segura' }].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
                <Icon className="text-indigo-500 text-xl flex-shrink-0" />
                <span className="text-xs text-gray-600">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Descripción larga */}
      {prod.descripcion && (
        <div className="mt-8 sm:mt-12 bg-white rounded-2xl shadow-sm p-4 sm:p-6 lg:p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Descripción del producto</h2>
          <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed whitespace-pre-line">
            {prod.descripcion}
          </div>
        </div>
      )}

      {/* Valoraciones */}
      <div className="mt-8 sm:mt-12 bg-white rounded-2xl shadow-sm p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <MdRateReview className="text-indigo-500" /> Valoraciones de clientes
            </h2>
            {statsVal && parseInt(statsVal.total) > 0 && (
              <div className="flex items-center gap-3 mt-2">
                <Estrellas valor={parseFloat(statsVal.promedio || 0)} size="text-2xl" />
                <span className="text-3xl font-extrabold text-amber-500">{Number(statsVal.promedio || 0).toFixed(1)}</span>
                <span className="text-gray-400 text-sm">({statsVal.total} reseña{statsVal.total !== 1 ? 's' : ''})</span>
              </div>
            )}
          </div>
        </div>

        {valoraciones.length === 0
          ? <p className="text-gray-400 text-sm text-center py-8">Aún no hay valoraciones para este producto</p>
          : (
            <div className="space-y-4 mb-8">
              {valoraciones.map(v => (
                <div key={v.id} className="border border-gray-100 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                    <div>
                      <Estrellas valor={v.puntuacion} size="text-base" />
                      {v.titulo && <p className="font-semibold text-gray-800 mt-1">{v.titulo}</p>}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-gray-400">{new Date(v.created_at).toLocaleDateString('es-PE')}</p>
                      <p className="text-xs text-gray-500 font-medium">{v.cliente_nombre}</p>
                    </div>
                  </div>
                  {v.comentario && <p className="text-gray-600 text-sm leading-relaxed">{v.comentario}</p>}
                </div>
              ))}
            </div>
          )
        }

        {/* Formulario */}
        {cliente ? (
          valEnviada ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center text-emerald-700">
              <MdCheck className="text-2xl mx-auto mb-1" />
              <p className="font-semibold">Gracias por tu valoracion</p>
              <p className="text-sm">Sera publicada una vez revisada.</p>
            </div>
          ) : (
            <div className="border-t pt-6">
              <h3 className="font-bold text-gray-800 mb-4">Deja tu opinion</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Puntuacion *</p>
                  <Estrellas valor={miPuntuacion} size="text-3xl" interactive onChange={setMiPuntuacion} />
                </div>
                <input className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  placeholder="Titulo (opcional)" value={miTitulo} onChange={e => setMiTitulo(e.target.value)} />
                <textarea className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  rows={4} placeholder="Escribe tu experiencia con el producto..."
                  value={miComentario} onChange={e => setMiComentario(e.target.value)} />
                <button onClick={enviarValoracion} disabled={!miPuntuacion || enviandoVal}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                  {enviandoVal ? 'Enviando...' : 'Enviar valoracion'}
                </button>
              </div>
            </div>
          )
        ) : (
          <div className="border-t pt-6 text-center">
            <p className="text-gray-500 text-sm">
              <Link to="/tienda/login" className="text-indigo-600 font-medium hover:underline">Inicia sesion</Link>
              {' '}para dejar tu valoracion
            </p>
          </div>
        )}
      </div>

      {/* Relacionados */}
      {prod.relacionados?.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-gray-800 mb-5">Productos relacionados</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {prod.relacionados.map(r => (
              <Link key={r.id} to={`/tienda/producto/${r.slug}`}
                className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition">
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  <img src={imgUrl(r.imagen_principal)} loading="lazy" decoding="async"
                    alt={r.nombre} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium text-gray-800 line-clamp-2">{r.nombre}</p>
                  {Number(r.precio_venta) > 0 && (
                    <p className="text-indigo-600 font-bold text-sm mt-1">{fmt(r.precio_oferta || r.precio_venta)}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
