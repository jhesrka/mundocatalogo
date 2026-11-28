import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdAdd, MdSearch, MdEdit, MdDelete, MdInventory,
  MdClose, MdCheckCircle, MdWarningAmber,
  MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';
import { imgUrl } from '../../utils/imgUrl';

export default function ProductosPage() {
  const { fmt } = useStoreConfig();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ busqueda: '', categoria: '', page: 1, limit: 10 });

  const cargar = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...filters });
      const { data } = await api.get(`/productos?${params}`);
      setProductos(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch { toast.error('Error al cargar productos'); }
    finally { setLoading(false); }
  };

  const cargarCategorias = async () => {
    try {
      const { data } = await api.get('/categorias');
      setCategorias(data.data || []);
    } catch { /* ignore */ }
  };

  useEffect(() => { cargarCategorias(); }, []);
  useEffect(() => { cargar(); }, [filters]);

  const eliminar = async (id, nombre) => {
    if (!window.confirm(`¿Desactivar el producto "${nombre}"?`)) return;
    try {
      await api.delete(`/productos/${id}`);
      toast.success('Producto desactivado');
      cargar();
    } catch { toast.error('Error al eliminar'); }
  };

  const limitNum = Number(filters.limit) || 10;
  const currentPage = Number(pagination.page) || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const totalItems = Number(pagination.total) || 0;
  const showingFrom = totalItems === 0 ? 0 : (currentPage - 1) * limitNum + 1;
  const showingTo = Math.min(currentPage * limitNum, totalItems);

  const disponiblesCount = productos.filter((p) => Number(p.stock_total ?? 0) > 0).length;
  const bajoStockCount = productos.filter((p) => Number(p.stock_total ?? 0) <= 5).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdInventory className="text-xl" />
            </span>
            <span>Productos</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Administra el catálogo de productos, precios, stock y categorías.
          </p>
        </div>
        <Link to="/admin/productos/nuevo" className="btn-primary flex items-center gap-2 px-5 py-2.5 shadow-sm">
          <MdAdd className="text-xl" /> Nuevo Producto
        </Link>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdInventory className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total en catálogo</p>
            <p className="text-xl font-extrabold text-slate-800">{totalItems}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Disponibles (vista)</p>
            <p className="text-xl font-extrabold text-slate-800">{disponiblesCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <MdWarningAmber className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Stock bajo / agotado</p>
            <p className="text-xl font-extrabold text-slate-800">{bajoStockCount}</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            className="input pl-10 pr-9 w-full"
            placeholder="Buscar por nombre o código..."
            value={filters.busqueda}
            onChange={e => setFilters(p => ({ ...p, busqueda: e.target.value, page: 1 }))}
          />
          {filters.busqueda && (
            <button
              type="button"
              onClick={() => setFilters(p => ({ ...p, busqueda: '', page: 1 }))}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
            >
              <MdClose className="text-base" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="select sm:w-52 text-sm"
            value={filters.categoria}
            onChange={e => setFilters(p => ({ ...p, categoria: e.target.value, page: 1 }))}
          >
            <option value="">Todas las categorías</option>
            {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>

          <select
            className="select sm:w-40 text-sm"
            value={filters.limit}
            onChange={e => setFilters(p => ({ ...p, limit: Number(e.target.value), page: 1 }))}
          >
            <option value={10}>10 por página</option>
            <option value={20}>20 por página</option>
            <option value={50}>50 por página</option>
            <option value={100}>100 por página</option>
          </select>
        </div>
      </div>

      {/* Tabla + Paginación */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Cargando productos...</p>
          </div>
        ) : productos.length === 0 ? (
          <div className="text-center py-16 px-4 text-slate-400">
            <MdInventory className="text-5xl mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No se encontraron productos</p>
            {(filters.busqueda || filters.categoria) && (
              <button
                type="button"
                onClick={() => setFilters(p => ({ ...p, busqueda: '', categoria: '', page: 1 }))}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Restablecer filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/90 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Producto</th>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Código</th>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Categoría</th>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Precio</th>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Stock</th>
                    <th className="text-left px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Estado</th>
                    <th className="text-right px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productos.map(p => {
                    const stock = Number(p.stock_total ?? 0);
                    return (
                      <tr key={p.id} className="group hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 bg-slate-100 border border-slate-200/70 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {p.imagen_principal ? (
                                <img
                                  src={imgUrl(p.imagen_principal)}
                                  alt={p.nombre}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <MdInventory className="text-slate-400 text-lg" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 line-clamp-1">{p.nombre}</p>
                              <p className="text-xs text-slate-400 truncate">{p.marca_nombre || 'Sin marca'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 hidden md:table-cell">
                          <code className="text-xs font-mono bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-lg text-slate-600">
                            {p.codigo}
                          </code>
                        </td>
                        <td className="px-6 py-3.5 hidden sm:table-cell">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                            {p.categoria_nombre || 'General'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-slate-800 whitespace-nowrap">
                          {fmt(p.precio_venta)}
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          {stock <= 0 ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              {stock} {p.unidad}
                            </span>
                          ) : stock <= 5 ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {stock} {p.unidad}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {stock} {p.unidad}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 hidden lg:table-cell">
                          {p.activo ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Activo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              Inactivo
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-1.5 justify-end">
                            <Link
                              to={`/admin/productos/${p.id}/editar`}
                              title="Editar producto"
                              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-xl transition"
                            >
                              <MdEdit className="text-base" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => eliminar(p.id, p.nombre)}
                              title="Desactivar producto"
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-xl transition"
                            >
                              <MdDelete className="text-base" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer de Paginación */}
            <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
                <span className="font-semibold text-slate-700">{totalItems}</span> productos
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    <MdChevronLeft className="text-base" /> Anterior
                  </button>

                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFilters(p => ({ ...p, page: n }))}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                        n === currentPage
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setFilters(p => ({ ...p, page: Math.min(totalPages, p.page + 1) }))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    Siguiente <MdChevronRight className="text-base" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
