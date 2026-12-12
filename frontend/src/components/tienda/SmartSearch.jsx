import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdSearch, MdClose, MdHistory, MdArrowForward, MdCategory } from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import { imgUrl } from '../../utils/imgUrl';

const RECENT_KEY = 'tienda_recent_searches';

function loadRecent() {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function saveRecent(term) {
  const clean = term.trim();
  if (!clean) return;
  const next = [clean, ...loadRecent().filter(t => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

function HighlightText({ text, query }) {
  if (!text || !query.trim()) return text;
  const words = query.trim().split(/\s+/).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return text;
  const regex = new RegExp(`(${words.join('|')})`, 'gi');
  const parts = String(text).split(regex);
  return parts.map((part, i) =>
    regex.test(part)
      ? <mark key={i} className="bg-indigo-100 text-indigo-800 rounded px-0.5 font-semibold">{part}</mark>
      : part
  );
}

export default function SmartSearch({ categorias = [] }) {
  const navigate = useNavigate();
  const { fmt } = useStoreConfig();
  const { openProductModal } = useProductModal();

  const [query, setQuery]         = useState('');
  const [open, setOpen]           = useState(false);
  const [loading, setLoading]     = useState(false);
  const [results, setResults]     = useState([]);
  const [recent, setRecent]       = useState(() => loadRecent());
  const [activeIdx, setActiveIdx] = useState(-1);

  const boxRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setActiveIdx(-1);
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      tiendaApi.get('/productos', { params: { busqueda: trimmed, limit: 6 } })
        .then(r => {
          setResults(r.data?.data || []);
          setActiveIdx(-1);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  // Coincidencias rápidas en categorías/subcategorías
  const matchedCats = query.trim().length >= 2
    ? categorias.filter(c => c.nombre?.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 3)
    : [];

  const submitSearch = (term) => {
    const clean = (term ?? query).trim();
    if (!clean) return;
    const updated = saveRecent(clean);
    if (updated) setRecent(updated);
    setOpen(false);
    navigate(`/tienda/catalogo?busqueda=${encodeURIComponent(clean)}`);
  };

  const handleSelectProduct = (p) => {
    const updated = saveRecent(query.trim() || p.nombre);
    if (updated) setRecent(updated);
    setOpen(false);
    openProductModal(p.slug);
  };

  const handleKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(-1, i - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && results[activeIdx]) {
      e.preventDefault();
      handleSelectProduct(results[activeIdx]);
    }
  };

  const showDropdown = open && (query.trim().length >= 2 || recent.length > 0);

  return (
    <div ref={boxRef} className="relative order-3 basis-full md:order-none md:basis-auto md:flex-1 md:max-w-xl md:ml-auto">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch();
        }}
      >
        <div className="relative">
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar productos, marcas o categorías..."
            className="w-full pl-4 pr-20 py-2 sm:py-2.5 bg-gray-100 rounded-xl text-[13px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:bg-white transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setResults([]); }}
              aria-label="Limpiar búsqueda"
              className="absolute right-11 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition"
            >
              <MdClose className="text-base" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
          >
            <MdSearch className="text-lg" />
          </button>
        </div>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-fade-in">
          {query.trim().length < 2 ? (
            <div className="p-3">
              <div className="flex items-center justify-between px-2 pb-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <MdHistory /> Búsquedas recientes
                </span>
                <button
                  type="button"
                  onClick={() => { localStorage.removeItem(RECENT_KEY); setRecent([]); }}
                  className="text-[11px] text-slate-400 hover:text-red-500"
                >
                  Borrar
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 px-1">
                {recent.map((term, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { setQuery(term); submitSearch(term); }}
                    className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 transition"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : loading ? (
            <div className="py-6 text-center text-xs text-slate-400">Buscando...</div>
          ) : results.length === 0 && matchedCats.length === 0 ? (
            <div className="py-6 px-4 text-center">
              <p className="text-sm text-slate-500">No encontramos resultados para <strong>"{query.trim()}"</strong></p>
              <button
                type="button"
                onClick={() => submitSearch()}
                className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Buscar en todo el catálogo →
              </button>
            </div>
          ) : (
            <div>
              {matchedCats.length > 0 && (
                <div className="px-3 pt-3 pb-2 border-b border-slate-100 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
                    <MdCategory /> Categorías:
                  </span>
                  {matchedCats.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setOpen(false); navigate(`/tienda/catalogo/${c.slug}`); }}
                      className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium hover:bg-indigo-100 transition"
                    >
                      {c.nombre}
                    </button>
                  ))}
                </div>
              )}

              <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
                {results.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p)}
                    className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition ${
                      idx === activeIdx ? 'bg-indigo-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                      <img src={imgUrl(p.imagen_principal)} alt={p.nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          <HighlightText text={p.nombre} query={query} />
                        </p>
                        {Number(p.stock_total ?? 1) <= 0 && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 flex-shrink-0">
                            Agotado
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {p.categoria}{p.marca ? ` · ${p.marca}` : ''}
                      </p>
                    </div>
                    {Number(p.precio_venta) > 0 && (
                      <div className="text-right flex-shrink-0">
                        <span className="text-sm font-bold text-indigo-600">
                          {fmt(p.precio_oferta || p.precio_venta)}
                        </span>
                        {p.precio_oferta && parseFloat(p.precio_oferta) < parseFloat(p.precio_venta) && (
                          <span className="block text-[11px] text-slate-400 line-through">
                            {fmt(p.precio_venta)}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => submitSearch()}
                className="w-full px-4 py-2.5 bg-slate-50 hover:bg-indigo-50 text-xs font-semibold text-indigo-600 flex items-center justify-center gap-1 border-t border-slate-100 transition"
              >
                Ver todos los resultados para "{query.trim()}" <MdArrowForward />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
