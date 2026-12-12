import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MdPerson, MdShoppingBag, MdLogout, MdArrowForward,
  MdCheck, MdPendingActions, MdLocalShipping, MdCancel,
  MdEdit, MdSave, MdClose, MdChevronRight, MdExpandMore,
  MdCreditCard, MdLocationOn, MdInventory,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import { useClienteAuth } from '../../context/ClienteAuthContext';
import tiendaApi from '../../services/tiendaApi';
import { imgUrl } from '../../utils/imgUrl';
import { useStoreConfig } from '../../context/ThemeContext';

const ESTADO_CONFIG = {
  confirmado:  { label: 'Confirmado',  color: 'text-blue-600   bg-blue-50',   icon: MdCheck          },
  en_proceso:  { label: 'En proceso',  color: 'text-orange-600 bg-orange-50', icon: MdPendingActions },
  enviado:     { label: 'Enviado',     color: 'text-purple-600 bg-purple-50', icon: MdLocalShipping  },
  entregado:   { label: 'Entregado',   color: 'text-green-600  bg-green-50',  icon: MdCheck          },
  cancelado:   { label: 'Cancelado',   color: 'text-red-600    bg-red-50',    icon: MdCancel         },
  pendiente:   { label: 'Pendiente',   color: 'text-yellow-600 bg-yellow-50', icon: MdPendingActions },
};

export default function TiendaMiCuenta() {
  const { fmt } = useStoreConfig();
  const { cliente, logout, setCliente } = useClienteAuth();
  const navigate                         = useNavigate();
  const [tab, setTab]                    = useState('pedidos');

  // Pedidos
  const [pedidos, setPedidos]  = useState([]);
  const [loadingPed, setLoadingPed] = useState(false);
  const [pedidoAbierto, setPedidoAbierto] = useState(null);

  // Perfil
  const [editando, setEditando] = useState(false);
  const [perfil, setPerfil]     = useState({
    nombres: '', apellidos: '', telefono: '', direccion: '', ciudad: ''
  });
  const [savingPerfil, setSavingPerfil] = useState(false);

  useEffect(() => {
    if (!cliente) { navigate('/tienda/login'); return; }
    setPerfil({
      nombres:   cliente.nombres   || '',
      apellidos: cliente.apellidos || '',
      telefono:  cliente.telefono  || '',
      direccion: cliente.direccion || '',
      ciudad:    cliente.ciudad    || '',
    });
  }, [cliente, navigate]);

  useEffect(() => {
    if (!cliente) return;
    setLoadingPed(true);
    tiendaApi.get('/mis-pedidos')
      .then(r => setPedidos(r.data.data || []))
      .catch(() => toast.error('Error al cargar pedidos'))
      .finally(() => setLoadingPed(false));
  }, [cliente]);

  const handleLogout = () => { logout(); navigate('/tienda'); };

  const guardarPerfil = async (e) => {
    e.preventDefault();
    if (!perfil.nombres.trim()) { toast.error('El nombre es requerido'); return; }
    setSavingPerfil(true);
    try {
      const { data } = await tiendaApi.put('/perfil', perfil);
      // Actualizar contexto si hay setter
      if (typeof setCliente === 'function') setCliente(prev => ({ ...prev, ...data.data }));
      toast.success('Perfil actualizado');
      setEditando(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSavingPerfil(false); }
  };

  if (!cliente) return null;

  // ── Render ─────────────────────────────────────────────
  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-10">
      <div className="grid grid-cols-1 md:grid-cols-12 lg:grid-cols-4 gap-6">

        {/* ── Sidebar ── */}
        <aside className="md:col-span-4 lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            {/* Avatar */}
            <div className="px-5 pt-6 pb-4 text-center"
                 style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
              <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-white/40">
                <span className="text-2xl font-extrabold text-white">
                  {cliente.nombres?.[0]?.toUpperCase()}
                </span>
              </div>
              <p className="font-bold text-white text-sm leading-tight">{cliente.nombres} {cliente.apellidos}</p>
              <p className="text-white/70 text-xs mt-0.5 truncate">{cliente.email}</p>
            </div>

            {/* Nav */}
            <nav className="p-3 space-y-0.5">
              {[
                { id: 'pedidos', icon: MdShoppingBag, label: 'Mis pedidos',  badge: pedidos.length || null },
                { id: 'perfil',  icon: MdPerson,       label: 'Mi perfil' },
              ].map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition
                    ${tab === t.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                  <t.icon className="text-lg flex-shrink-0" />
                  <span className="flex-1 text-left">{t.label}</span>
                  {t.badge && (
                    <span className="bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{t.badge}</span>
                  )}
                </button>
              ))}
              <div className="border-t border-gray-100 my-2" />
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition">
                <MdLogout className="text-lg" /> Cerrar sesión
              </button>
            </nav>
          </div>
        </aside>

        {/* ── Contenido ── */}
        <main className="md:col-span-8 lg:col-span-3">

          {/* ─ Mis Pedidos ─ */}
          {tab === 'pedidos' && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-5 flex items-center gap-2">
                <MdShoppingBag className="text-indigo-600" /> Mis Pedidos
              </h2>

              {loadingPed ? (
                <div className="flex justify-center py-16">
                  <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : pedidos.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                  <MdInventory className="text-5xl mx-auto mb-3 opacity-30" />
                  <p className="font-medium text-gray-500">Aún no tienes pedidos</p>
                  <Link to="/tienda/catalogo"
                    className="mt-4 inline-flex items-center gap-1 text-indigo-600 hover:underline text-sm font-medium">
                    Explorar productos <MdArrowForward />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {pedidos.map(p => {
                    const cfg  = ESTADO_CONFIG[p.estado] || { label: p.estado, color: 'bg-gray-100 text-gray-600', icon: MdCheck };
                    const Icon = cfg.icon;
                    const open = pedidoAbierto === p.id;
                    return (
                      <div key={p.id} className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                        {/* Cabecera (siempre visible) */}
                        <button
                          onClick={() => setPedidoAbierto(open ? null : p.id)}
                          className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition text-left">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="font-bold text-gray-800 font-mono text-sm">{p.numero}</span>
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${cfg.color}`}>
                                <Icon className="text-xs" /> {cfg.label}
                              </span>
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                                ${p.estado_pago === 'pagado' ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'}`}>
                                {p.estado_pago === 'pagado' ? '✓ Pagado' : 'Pago pendiente'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-400">
                              {new Date(p.created_at).toLocaleDateString('es-PE', { year:'numeric', month:'long', day:'numeric' })}
                              {' · '}{p.items?.length || 0} producto{p.items?.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="font-bold text-indigo-600 text-base">{fmt(p.total)}</span>
                            {open ? <MdExpandMore className="text-gray-400" /> : <MdChevronRight className="text-gray-400" />}
                          </div>
                        </button>

                        {/* Detalle expandible */}
                        {open && (
                          <div className="border-t border-gray-100 px-5 py-4 space-y-4 bg-gray-50/50">
                            {/* Items */}
                            <div className="space-y-2">
                              {(p.items || []).map((item, i) => (
                                <div key={i} className="flex items-center gap-3 text-sm">
                                  <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                                    <img
                                      src={imgUrl(item.imagen_principal)}
                                      alt="" className="w-full h-full object-cover" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-gray-700 truncate">{item.nombre_producto}</p>
                                    <p className="text-xs text-gray-400">{item.sku} · ×{item.cantidad}</p>
                                  </div>
                                  <span className="font-semibold text-gray-700 flex-shrink-0">{fmt(item.subtotal || item.precio_unitario * item.cantidad)}</span>
                                </div>
                              ))}
                            </div>

                            {/* Dirección */}
                            {p.direccion_envio && (
                              <div className="bg-white rounded-xl p-3 text-xs text-gray-500 flex gap-2">
                                <MdLocationOn className="text-indigo-400 text-base flex-shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-semibold text-gray-600">Envío a: </span>
                                  {typeof p.direccion_envio === 'object'
                                    ? `${p.direccion_envio.direccion || ''}${p.direccion_envio.ciudad ? ', ' + p.direccion_envio.ciudad : ''}`
                                    : p.direccion_envio
                                  }
                                </div>
                              </div>
                            )}

                            {/* Método de pago y total */}
                            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                              <span className="text-xs text-gray-500 flex items-center gap-1">
                                <MdCreditCard className="text-gray-400" />
                                {p.metodo_pago?.replace('_', ' ') || 'Efectivo'}
                              </span>
                              <Link to={`/tienda/confirmacion/${p.numero}`}
                                className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-medium">
                                Ver comprobante <MdArrowForward className="text-xs" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─ Mi Perfil ─ */}
          {tab === 'perfil' && (
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="px-4 sm:px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <MdPerson className="text-indigo-600" /> Mi Perfil
                </h2>
                {!editando && (
                  <button onClick={() => setEditando(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-medium hover:bg-indigo-100 transition">
                    <MdEdit /> Editar
                  </button>
                )}
              </div>

              <div className="px-4 sm:px-6 py-5 sm:py-6">
                {editando ? (
                  <form onSubmit={guardarPerfil} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombres *</label>
                        <input value={perfil.nombres} onChange={e => setPerfil(p => ({ ...p, nombres: e.target.value }))}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                          placeholder="Tu nombre" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Apellidos</label>
                        <input value={perfil.apellidos} onChange={e => setPerfil(p => ({ ...p, apellidos: e.target.value }))}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                          placeholder="Tus apellidos" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <input value={cliente.email} disabled
                        className="w-full px-4 py-2.5 border border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-400 cursor-not-allowed" />
                      <p className="text-xs text-gray-400 mt-1">El email no se puede modificar</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                      <input value={perfil.telefono} onChange={e => setPerfil(p => ({ ...p, telefono: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        placeholder="+51 999 999 999" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Dirección habitual</label>
                      <input value={perfil.direccion} onChange={e => setPerfil(p => ({ ...p, direccion: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        placeholder="Av. Principal 123" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ciudad</label>
                      <input value={perfil.ciudad} onChange={e => setPerfil(p => ({ ...p, ciudad: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        placeholder="Lima" />
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-2">
                      <button type="button" onClick={() => setEditando(false)}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
                        <MdClose /> Cancelar
                      </button>
                      <button type="submit" disabled={savingPerfil}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition disabled:opacity-60">
                        {savingPerfil
                          ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          : <><MdSave /> Guardar cambios</>
                        }
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { label: 'Nombres',   val: cliente.nombres   },
                        { label: 'Apellidos', val: cliente.apellidos },
                      ].map(f => (
                        <div key={f.label}>
                          <p className="text-xs font-medium text-gray-400 mb-1">{f.label}</p>
                          <p className="text-sm font-semibold text-gray-800 bg-gray-50 px-4 py-3 rounded-xl break-all">{f.val || '—'}</p>
                        </div>
                      ))}
                    </div>
                    {[
                      { label: 'Email',              val: cliente.email,     note: 'No modificable' },
                      { label: 'Teléfono',           val: cliente.telefono  },
                      { label: 'Dirección habitual', val: cliente.direccion },
                      { label: 'Ciudad',             val: cliente.ciudad    },
                    ].map(f => (
                      <div key={f.label}>
                        <p className="text-xs font-medium text-gray-400 mb-1 flex items-center gap-2">
                          {f.label}
                          {f.note && <span className="text-gray-300">({f.note})</span>}
                        </p>
                        <p className="text-sm font-semibold text-gray-800 bg-gray-50 px-4 py-3 rounded-xl break-all">{f.val || '—'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
