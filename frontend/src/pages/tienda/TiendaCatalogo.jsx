import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  MdSearch, MdFilterList, MdClose, MdShoppingCart,
  MdStar, MdGridView, MdViewList, MdExpandMore, MdExpandLess,
} from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useCart } from '../../context/CartContext';
import { imgUrl } from '../../utils/imgUrl';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import { ProductCardSkeleton } from '../../components/ui/StoreLoaders';

function PrecioTag({ precio, oferta }) {
  const { fmt } = useStoreConfig();
  if (!precio || Number(precio) <= 0) return null;
  if (oferta && parseFloat(oferta) < parseFloat(precio)) {
    return (
      <div className="flex items-end gap-1.5 flex-wrap">
        <span className="text-lg font-bold text-indigo-600">{fmt(oferta)}</span>
        <span className="text-sm text-gray-400 line-through">{fmt(precio)}</span>
      </div>
    );
  }
  return <span className="text-lg font-bold text-indigo-600">{fmt(precio)}</span>;
}

const ORDEN_OPTS = [
  { val: 'reciente',    label: 'Más recientes'        },
  { val: 'precio_asc',  label: 'Precio: menor a mayor' },
  { val: 'precio_desc', label: 'Precio: mayor a menor' },
  { val: 'nombre',      label: 'Nombre A-Z'            },
];

const FILTRO_EMPTY = {
  busqueda: '', categoria: '', marca: '',
  precio_min: '', precio_max: '',
  orden: 'reciente', destacado: '',
};

export default function TiendaCatalogo() {
  const { categoriaSlug }               = useParams();
  const [searchParams]                  = useSearchParams();
  const { agregar }                     = useCart();

  const [productos, setProductos]       = useState([]);
  const [categorias, setCategorias]     = useState([]);
  const [marcas, setMarcas]             = useState([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [loading, setLoading]           = useState(true);
  const [gridView, setGridView]         = useState(true);
  const [filtroOpen, setFiltroOpen]     = useState(false);
  const [catExpandida, setCatExpandida] = useState(true);
  const [marcaExpandida, setMarcaExpandida] = useState(true);
  const { simbolo } = useStoreConfig();
  const { openProductModal } = useProductModal();

  const [filtros, setFiltros] = useState({
    ...FILTRO_EMPTY,
    busqueda:  searchParams.get('busqueda')  || '',
    categoria: categoriaSlug || searchParams.get('categoria') || '',
  });

  // Actualizar cuando cambia la URL
  useEffect(() => {
    setFiltros(f => ({
      ...f,
      categoria: categoriaSlug || searchParams.get('categoria') || '',
      busqueda:  searchParams.get('busqueda') || f.busqueda,
    }));
    setPage(1);
  }, [categoriaSlug]);

  // Cargar metadata
  useEffect(() => {
    tiendaApi.get('/categorias').then(r => setCategorias(r.data.data || []));
    tiendaApi.get('/marcas').then(r => setMarcas(r.data.data || []));
  }, []);

  // Cargar productos
  const cargarProductos = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 8, orden: filtros.orden });
      if (filtros.categoria)  params.set('categoria',  filtros.categoria);
      if (filtros.marca)      params.set('marca',      filtros.marca);
      if (filtros.busqueda)   params.set('busqueda',   filtros.busqueda);
      if (filtros.precio_min) params.set('precio_min', filtros.precio_min);
      if (filtros.precio_max) params.set('precio_max', filtros.precio_max);
      if (filtros.destacado)  params.set('destacado',  '1');
      const { data } = await tiendaApi.get(`/productos?${params}`);
      setProductos(data.data || []);
      setTotal(data.pagination?.total || 0);
    } finally { setLoading(false); }
  }, [filtros, page]);

  useEffect(() => { cargarProductos(); }, [cargarProductos]);

  const handleFiltro = (key, val) => { setFiltros(f => ({ ...f, [key]: val })); setPage(1); };
  const limpiarFiltros = () => { setFiltros(FILTRO_EMPTY); setPage(1); };
  const totalPages = Math.ceil(total / 8);

  const addToCart = (e, p) => {
    e.preventDefault();
    agregar({
      producto_id:    p.id,
      variante_id:    null,
      nombre:         p.nombre,
      imagen:         p.imagen_principal,
      precio_unitario: parseFloat(p.precio_oferta || p.precio_venta),
      sku:            p.slug,
    });
  };

  // Flatten categorías
  const flatCats = [];
  const flattenCats = (cats, depth = 0) => cats.forEach(c => {
    flatCats.push({ ...c, depth });
    if (c.hijos?.length) flattenCats(c.hijos, depth + 1);
  });
  flattenCats(categorias);

  // Chips de filtros activos
  const chips = [];
  if (filtros.categoria) {
    const cat = flatCats.find(c => c.slug === filtros.categoria);
    if (cat) chips.push({ label: cat.nombre, clear: () => handleFiltro('categoria', '') });
  }
  if (filtros.marca) {
    const m = marcas.find(m => m.slug === filtros.marca || m.nombre === filtros.marca);
    chips.push({ label: m ? m.nombre : filtros.marca, clear: () => handleFiltro('marca', '') });
  }
  if (filtros.precio_min) chips.push({ label: `Desde ${simbolo} ${filtros.precio_min}`, clear: () => handleFiltro('precio_min', '') });
  if (filtros.precio_max) chips.push({ label: `Hasta ${simbolo} ${filtros.precio_max}`, clear: () => handleFiltro('precio_max', '') });
  if (filtros.destacado)  chips.push({ label: 'Solo destacados', clear: () => handleFiltro('destacado', '') });

  // Panel de filtros reutilizable (render function para no perder foco en inputs)
  const renderFiltroPanel = ({ hideReset = false } = {}) => (
    <div className="space-y-5">

      {/* Búsqueda rápida */}
      <div className="relative">
        <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
        <input
          value={filtros.busqueda}
          onChange={e => handleFiltro('busqueda', e.target.value)}
          placeholder="Buscar producto..."
          className="w-full pl-9 pr-8 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400 transition"
        />
        {filtros.busqueda && (
          <button
            type="button"
            onClick={() => handleFiltro('busqueda', '')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
          >
            <MdClose className="text-sm" />
          </button>
        )}
      </div>

      {/* Categorías */}
      <div className="pt-1 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setCatExpandida(v => !v)}
          className="flex items-center justify-between w-full text-xs font-bold uppercase tracking-wider text-slate-500 py-1.5 mb-1.5 hover:text-indigo-600 transition"
        >
          <span>Categorías</span>
          {catExpandida ? <MdExpandLess className="text-lg" /> : <MdExpandMore className="text-lg" />}
        </button>
        {catExpandida && (
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1 sidebar-scroll">
            <button
              type="button"
              onClick={() => handleFiltro('categoria', '')}
              className={`w-full text-left text-sm px-3 py-2 rounded-xl transition flex items-center justify-between gap-2
                ${!filtros.categoria
                  ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <span className="truncate">Todas las categorías</span>
            </button>
            {flatCats.map(cat => {
              const active = filtros.categoria === cat.slug;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handleFiltro('categoria', cat.slug)}
                  style={{ paddingLeft: `${12 + cat.depth * 12}px` }}
                  className={`w-full text-left text-sm py-1.5 pr-2.5 rounded-xl transition flex items-center justify-between gap-2
                    ${active
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {cat.depth > 0 && (
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? 'bg-indigo-500' : 'bg-slate-300'}`} />
                    )}
                    <span className="truncate">{cat.nombre}</span>
                  </span>
                  <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md flex-shrink-0 tabular-nums ${
                    active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {cat.total_productos}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Marcas */}
      {marcas.length > 0 && (
        <div className="pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setMarcaExpandida(v => !v)}
            className="flex items-center justify-between w-full text-xs font-bold uppercase tracking-wider text-slate-500 py-1.5 mb-1.5 hover:text-indigo-600 transition"
          >
            <span>Marcas</span>
            {marcaExpandida ? <MdExpandLess className="text-lg" /> : <MdExpandMore className="text-lg" />}
          </button>
          {marcaExpandida && (
            <div className="space-y-1 max-h-44 overflow-y-auto pr-1 sidebar-scroll">
              <button
                type="button"
                onClick={() => handleFiltro('marca', '')}
                className={`w-full text-left text-sm px-3 py-2 rounded-xl transition
                  ${!filtros.marca
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                Todas las marcas
              </button>
              {marcas.map(m => {
                const val = m.slug || m.nombre;
                const active = filtros.marca === val;
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => handleFiltro('marca', val)}
                    className={`w-full text-left text-sm px-3 py-1.5 rounded-xl transition flex items-center justify-between gap-2
                      ${active
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                  >
                    <span className="truncate">{m.nombre}</span>
                    <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md flex-shrink-0 tabular-nums ${
                      active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-400'
                    }`}>
                      {m.total_productos}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Rango de precio */}
      <div className="pt-3 border-t border-slate-100">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Precio ({simbolo})
        </h3>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min="0"
            placeholder="Mín"
            value={filtros.precio_min}
            onChange={e => handleFiltro('precio_min', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400 tabular-nums transition"
          />
          <span className="text-slate-300 flex-shrink-0 font-bold">–</span>
          <input
            type="number"
            min="0"
            placeholder="Máx"
            value={filtros.precio_max}
            onChange={e => handleFiltro('precio_max', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400 tabular-nums transition"
          />
        </div>
        {/* Precios rápidos 2x2 */}
        <div className="grid grid-cols-2 gap-1.5 mt-2.5">
          {[['0','50'],['50','200'],['200','500'],['500','']].map(([mn, mx]) => {
            const active = filtros.precio_min === mn && filtros.precio_max === mx;
            return (
              <button
                type="button"
                key={mn + mx}
                onClick={() => { handleFiltro('precio_min', mn); handleFiltro('precio_max', mx); }}
                className={`text-xs font-medium px-2.5 py-1.5 rounded-xl border transition text-center tabular-nums ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold'
                    : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-indigo-50/60 hover:text-indigo-600 hover:border-indigo-200'
                }`}
              >
                {mx ? `${simbolo}${mn}–${simbolo}${mx}` : `${simbolo}${mn}+`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Destacados */}
      <div className="pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => handleFiltro('destacado', filtros.destacado ? '' : '1')}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-sm transition ${
            filtros.destacado
              ? 'bg-amber-50/70 border-amber-200 text-amber-900 font-semibold'
              : 'bg-slate-50/60 border-slate-200/80 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2">
            <MdStar className={`text-base ${filtros.destacado ? 'text-amber-500' : 'text-slate-400'}`} />
            <span>Solo destacados</span>
          </span>
          <span className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
            filtros.destacado ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
          }`}>
            <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
          </span>
        </button>
      </div>

      {!hideReset && chips.length > 0 && (
        <button
          type="button"
          onClick={limpiarFiltros}
          className="w-full text-xs text-red-600 hover:text-red-700 py-2.5 border border-red-200/80 rounded-xl hover:bg-red-50 transition font-semibold"
        >
          Limpiar todos los filtros ({chips.length})
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
      <div className="flex gap-6 lg:gap-8">

        {/* Sidebar desktop y tablet */}
        <aside className="hidden md:block w-64 lg:w-72 flex-shrink-0">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto sidebar-scroll">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <MdFilterList className="text-indigo-600 text-base" />
                </span>
                Filtros
              </h2>
              {chips.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                  {chips.length}
                </span>
              )}
            </div>
            {renderFiltroPanel()}
          </div>
        </aside>

        {/* Contenido principal */}
        <div className="flex-1 min-w-0">

          {/* Top bar */}
          <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-gray-800">
                {filtros.categoria
                  ? flatCats.find(c => c.slug === filtros.categoria)?.nombre || 'Productos'
                  : filtros.marca
                    ? marcas.find(m => (m.slug || m.nombre) === filtros.marca)?.nombre || 'Productos'
                    : 'Todos los productos'}
              </h1>
              {!loading && (
                <p className="text-sm text-gray-500 mt-0.5">
                  {total} producto{total !== 1 ? 's' : ''} encontrado{total !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button onClick={() => setFiltroOpen(true)}
                className="md:hidden flex items-center gap-1 text-sm border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 font-medium flex-shrink-0">
                <MdFilterList /> Filtros {chips.length > 0 && <span className="bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">{chips.length}</span>}
              </button>
              <select value={filtros.orden} onChange={e => handleFiltro('orden', e.target.value)}
                className="min-w-0 flex-1 sm:flex-initial text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white">
                {ORDEN_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </select>
              <button onClick={() => setGridView(true)}
                className={`p-2 rounded-xl transition ${gridView ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:bg-gray-100'}`}>
                <MdGridView />
              </button>
              <button onClick={() => setGridView(false)}
                className={`p-2 rounded-xl transition ${!gridView ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:bg-gray-100'}`}>
                <MdViewList />
              </button>
            </div>
          </div>

          {/* Chips de filtros activos */}
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {chips.map((chip, i) => (
                <span key={i}
                  className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 text-xs font-medium px-3 py-1.5 rounded-full border border-indigo-200">
                  {chip.label}
                  <button onClick={chip.clear} className="hover:text-red-500 transition">
                    <MdClose className="text-xs" />
                  </button>
                </span>
              ))}
              {chips.length > 1 && (
                <button onClick={limpiarFiltros}
                  className="text-xs text-red-500 hover:text-red-700 px-3 py-1.5 border border-red-200 rounded-full hover:bg-red-50 transition">
                  Limpiar todo
                </button>
              )}
            </div>
          )}

          {/* Grid de productos */}
          {loading ? (
            <ProductCardSkeleton count={8} />
          ) : productos.length === 0 ? (
            <div className="text-center py-24 text-gray-400">
              <MdSearch className="text-6xl mx-auto mb-3 opacity-30" />
              <p className="text-lg font-medium text-gray-500">No se encontraron productos</p>
              <p className="text-sm mt-1">Intenta con otros filtros o busca otra cosa</p>
              <button onClick={limpiarFiltros} className="mt-4 text-indigo-600 hover:underline text-sm font-medium">
                Limpiar filtros
              </button>
            </div>
          ) : gridView ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {productos.map(p => {
                const img = imgUrl(p.imagen_principal);
                const agotado = Number(p.stock_total ?? 1) <= 0;
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openProductModal(p.slug)}
                    onKeyDown={(e) => e.key === 'Enter' && openProductModal(p.slug)}
                    className="group cursor-pointer bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col min-w-0">
                    <div className="relative bg-gray-100 aspect-square overflow-hidden">
                      <img src={img} alt={p.nombre} loading="lazy" decoding="async"
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${agotado ? 'opacity-65' : ''}`} />
                      {agotado ? (
                        <span className="absolute top-2 left-2 bg-slate-800/90 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                          Agotado
                        </span>
                      ) : Number(p.precio_venta) > 0 && p.precio_oferta && parseFloat(p.precio_oferta) < parseFloat(p.precio_venta) ? (
                        <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          -{Math.round((1 - p.precio_oferta / p.precio_venta) * 100)}%
                        </span>
                      ) : null}
                      {p.destacado == 1 && (
                        <span className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          ★ TOP
                        </span>
                      )}
                      {!agotado && Number(p.precio_venta) > 0 && (
                        <button onClick={e => { e.stopPropagation(); addToCart(e, p); }}
                          aria-label="Agregar al carrito"
                          className="absolute bottom-2 right-2 p-2 bg-indigo-600 text-white rounded-xl opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all hover:bg-indigo-700 shadow-lg">
                          <MdShoppingCart className="text-lg" />
                        </button>
                      )}
                    </div>
                    <div className="p-3 flex flex-col flex-1">
                      {p.categoria && <span className="text-xs text-indigo-500 mb-0.5">{p.categoria}</span>}
                      <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 flex-1">{p.nombre}</h3>
                      {p.marca && <span className="text-[11px] text-gray-400 mt-0.5">{p.marca}</span>}
                      <div className="mt-2">
                        <PrecioTag precio={p.precio_venta} oferta={p.precio_oferta} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {productos.map(p => {
                const img = imgUrl(p.imagen_principal);
                const agotado = Number(p.stock_total ?? 1) <= 0;
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openProductModal(p.slug)}
                    onKeyDown={(e) => e.key === 'Enter' && openProductModal(p.slug)}
                    className="group cursor-pointer flex gap-4 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition border border-gray-50">
                    <div className="relative w-24 h-24 flex-shrink-0 bg-gray-100 rounded-xl overflow-hidden">
                      <img src={img} alt={p.nombre} loading="lazy" decoding="async"
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform ${agotado ? 'opacity-65' : ''}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {p.categoria && <span className="text-xs text-indigo-500">{p.categoria}</span>}
                          <h3 className="font-semibold text-gray-800 text-sm mt-0.5 line-clamp-2">{p.nombre}</h3>
                          {p.marca && <span className="text-xs text-gray-400">{p.marca}</span>}
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <PrecioTag precio={p.precio_venta} oferta={p.precio_oferta} />
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-gray-400">{p.descripcion?.slice(0, 60)}{p.descripcion?.length > 60 ? '…' : ''}</span>
                        {agotado ? (
                          <span className="ml-3 px-2.5 py-1 bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg flex-shrink-0">
                            Agotado
                          </span>
                        ) : (
                          <button onClick={e => { e.stopPropagation(); addToCart(e, p); }}
                            className="ml-3 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition flex-shrink-0">
                            <MdShoppingCart />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 mt-8 sm:mt-10">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="px-3 sm:px-4 py-2 rounded-xl border text-xs sm:text-sm disabled:opacity-40 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-300 transition">
                Anterior
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(n => (
                <button key={n} onClick={() => setPage(n)}
                  className={`w-9 h-9 rounded-xl text-sm font-medium transition
                    ${n === page ? 'bg-indigo-600 text-white' : 'border hover:bg-indigo-50 hover:text-indigo-600'}`}>
                  {n}
                </button>
              ))}
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
                className="px-3 sm:px-4 py-2 rounded-xl border text-xs sm:text-sm disabled:opacity-40 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-300 transition">
                Siguiente
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Drawer móvil de filtros */}
      {filtroOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="bg-slate-900/50 backdrop-blur-[2px] flex-1 transition-opacity"
            onClick={() => setFiltroOpen(false)}
          />
          <div className="w-[88vw] max-w-[340px] bg-white h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
              <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <MdFilterList className="text-indigo-600 text-base" />
                </span>
                Filtros
                {chips.length > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                    {chips.length}
                  </span>
                )}
              </h2>
              <button
                type="button"
                onClick={() => setFiltroOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 flex items-center justify-center transition"
                aria-label="Cerrar filtros"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sidebar-scroll">
              {renderFiltroPanel({ hideReset: true })}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/90 flex items-center gap-2.5 flex-shrink-0">
              {chips.length > 0 && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="px-3.5 py-2.5 text-xs font-semibold text-red-600 border border-red-200 bg-white hover:bg-red-50 rounded-xl transition flex-shrink-0"
                >
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={() => setFiltroOpen(false)}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
              >
                Ver {total} {total === 1 ? 'producto' : 'productos'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
