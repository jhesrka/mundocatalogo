import { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdStar, MdCheck, MdClose, MdDelete, MdSearch,
  MdRefresh, MdRateReview, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import { imgUrl } from '../../utils/imgUrl';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';

const ESTADO_CFG = {
  pendiente: { cls: 'bg-amber-50 text-amber-700 border-amber-200/70',   dot: 'bg-amber-500',   label: 'Pendiente',  plural: 'pendientes' },
  aprobada:  { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', dot: 'bg-emerald-500', label: 'Aprobada', plural: 'aprobadas' },
  rechazada: { cls: 'bg-rose-50 text-rose-700 border-rose-200/70',      dot: 'bg-rose-500',    label: 'Rechazada',  plural: 'rechazadas' },
};

const PAGE_SIZE = 10;

function Stars({ n }) {
  return (
    <span className="flex gap-px">
      {Array.from({ length: 5 }, (_, i) => (
        <MdStar key={i} className={`text-base ${i < n ? 'text-amber-400' : 'text-slate-200'}`} />
      ))}
    </span>
  );
}

export default function ValoracionesPage() {
  const [lista,    setLista]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filtro,   setFiltro]   = useState('pendiente');
  const [busqueda, setBusqueda] = useState('');
  const [page,     setPage]     = useState(1);
  const [saving,   setSaving]   = useState({});

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/valoraciones?estado=${filtro}&limit=200`);
      setLista(data.data || []);
    } catch { toast.error('Error al cargar valoraciones'); }
    finally { setLoading(false); }
  }, [filtro]);

  useEffect(() => { cargar(); }, [cargar]);

  const cambiarEstado = async (id, estado) => {
    setSaving(s => ({ ...s, [id]: true }));
    try {
      await api.patch(`/valoraciones/${id}/estado`, { estado });
      toast.success(`Valoración ${estado}`);
      setLista(prev => prev.filter(v => v.id !== id));
    } catch { toast.error('Error al actualizar'); }
    finally { setSaving(s => ({ ...s, [id]: false })); }
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar esta valoración?')) return;
    try {
      await api.delete(`/valoraciones/${id}`);
      toast.success('Eliminada');
      setLista(prev => prev.filter(v => v.id !== id));
    } catch { toast.error('Error al eliminar'); }
  };

  const q = busqueda.trim().toLowerCase();
  const filtradas = q
    ? lista.filter((v) =>
        v.producto_nombre?.toLowerCase().includes(q) ||
        v.cliente_nombre?.toLowerCase().includes(q) ||
        v.titulo?.toLowerCase().includes(q) ||
        v.comentario?.toLowerCase().includes(q)
      )
    : lista;

  const promedio = filtradas.length > 0
    ? (filtradas.reduce((acc, v) => acc + Number(v.puntuacion || 0), 0) / filtradas.length).toFixed(1)
    : '—';

  const totalPages = Math.max(1, Math.ceil(filtradas.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginadas = filtradas.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = filtradas.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, filtradas.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <MdStar className="text-xl" />
            </span>
            <span>Valoraciones</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Modera y aprueba las reseñas de clientes antes de publicarlas en la tienda.
          </p>
        </div>
        <button
          type="button"
          onClick={cargar}
          title="Actualizar valoraciones"
          className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5"
        >
          <MdRefresh className="text-lg" /> Actualizar
        </button>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <MdRateReview className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">En esta vista</p>
            <p className="text-xl font-extrabold text-slate-800">{filtradas.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center flex-shrink-0">
            <MdStar className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Calificación promedio</p>
            <p className="text-xl font-extrabold text-slate-800">{promedio}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <MdCheck className="text-xl" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Estado actual</p>
            <p className="text-xl font-extrabold text-slate-800">{ESTADO_CFG[filtro]?.label}</p>
          </div>
        </div>
      </div>

      {/* Buscador + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
          <input
            type="text"
            placeholder="Buscar por producto, cliente o comentario..."
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPage(1); }}
            className="input pl-10 pr-9 w-full"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => { setBusqueda(''); setPage(1); }}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <MdClose className="text-base" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl self-start sm:self-auto">
          {['pendiente', 'aprobada', 'rechazada'].map(e => (
            <button
              key={e}
              type="button"
              onClick={() => { setFiltro(e); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                filtro === e
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {ESTADO_CFG[e].label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado + Paginación */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center items-center py-20 gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400">Cargando valoraciones...</p>
        </div>
      ) : filtradas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm text-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <MdRateReview className="text-3xl" />
          </div>
          <p className="font-semibold text-slate-700">
            No hay valoraciones {ESTADO_CFG[filtro]?.plural}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {busqueda
              ? 'Intenta con otro término o limpia el buscador.'
              : 'Cuando tus clientes dejen reseñas aparecerán aquí para su moderación.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {paginadas.map(v => {
              const cfg = ESTADO_CFG[v.estado] || ESTADO_CFG.pendiente;
              return (
                <div key={v.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-5 flex flex-col sm:flex-row gap-4 items-start">
                  <img
                    src={imgUrl(v.imagen_principal)}
                    alt={v.producto_nombre}
                    className="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-slate-100 border border-slate-200/70"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{v.producto_nombre}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {v.cliente_nombre} · {new Date(v.created_at).toLocaleDateString('es-PE')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Stars n={v.puntuacion} />
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      </div>
                    </div>
                    {v.titulo && <p className="font-semibold text-slate-700 text-sm mt-2">{v.titulo}</p>}
                    {v.comentario && <p className="text-slate-500 text-sm mt-1 leading-relaxed">{v.comentario}</p>}
                  </div>

                  <div className="flex sm:flex-col gap-1.5 flex-shrink-0 w-full sm:w-auto justify-end">
                    {v.estado !== 'aprobada' && (
                      <button
                        type="button"
                        onClick={() => cambiarEstado(v.id, 'aprobada')}
                        disabled={saving[v.id]}
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100 text-xs font-semibold disabled:opacity-50 transition"
                      >
                        {saving[v.id] ? <ButtonSpinner className="w-3.5 h-3.5" /> : <MdCheck />} Aprobar
                      </button>
                    )}
                    {v.estado !== 'rechazada' && (
                      <button
                        type="button"
                        onClick={() => cambiarEstado(v.id, 'rechazada')}
                        disabled={saving[v.id]}
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200/70 hover:bg-rose-100 text-xs font-semibold disabled:opacity-50 transition"
                      >
                        {saving[v.id] ? <ButtonSpinner className="w-3.5 h-3.5" /> : <MdClose />} Rechazar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => eliminar(v.id)}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-semibold transition"
                    >
                      <MdDelete /> Eliminar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paginación (10 por página) */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Mostrando <span className="font-semibold text-slate-700">{showingFrom}–{showingTo}</span> de{' '}
              <span className="font-semibold text-slate-700">{filtradas.length}</span> valoraciones
            </p>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  <MdChevronLeft className="text-base" /> Anterior
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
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
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-40 disabled:pointer-events-none transition"
                >
                  Siguiente <MdChevronRight className="text-base" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
