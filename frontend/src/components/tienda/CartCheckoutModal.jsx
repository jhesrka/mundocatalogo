import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MdClose, MdShoppingCart, MdArrowForward, MdArrowBack,
  MdDelete, MdCheck, MdLocalOffer, MdLocalShipping,
  MdPhoneAndroid, MdAccountBalance, MdCreditCard,
  MdPerson, MdLocationOn, MdCheckCircle, MdLock,
} from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { useCartModal } from '../../context/CartModalContext';
import { useClienteAuth } from '../../context/ClienteAuthContext';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import tiendaApi from '../../services/tiendaApi';
import { imgUrl } from '../../utils/imgUrl';
import DeliveryMapPicker from './DeliveryMapPicker';

const METODOS = [
  { id: 'efectivo',      label: 'Efectivo / Contra entrega', icon: MdLocalShipping },
  { id: 'transferencia', label: 'Transferencia bancaria',    icon: MdAccountBalance },
  { id: 'yape',          label: 'Deuna / Transferencia móvil', icon: MdPhoneAndroid },
  { id: 'tarjeta',       label: 'Tarjeta crédito/débito',    icon: MdCreditCard },
];

export default function CartCheckoutModal() {
  const { cartOpen, initialStep, closeCartModal } = useCartModal();
  const { items, subtotal, actualizar, quitar, vaciar } = useCart();
  const { cliente, token, registro, setCliente } = useClienteAuth();
  const { fmt, storeConfig, whatsappActivo, whatsappNumero, refreshTheme } = useStoreConfig();
  const { openProductModal } = useProductModal();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Datos cliente / invitado
  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
  });

  // Opción de crear cuenta para invitado ('si' | 'no')
  const [crearCuenta, setCrearCuenta] = useState('no');
  const [password, setPassword] = useState('');
  // Para invitados: sub-etapa dentro del paso 2 ('datos' -> 'mapa') para que tras crear cuenta pase limpio al mapa
  const [guestMapReady, setGuestMapReady] = useState(false);

  // Mapa de entrega
  const [ubicacion, setUbicacion] = useState({
    lat: -0.1807,
    lng: -78.4678,
    direccion: '',
    ciudad: '',
    referencia: '',
  });

  // Pago & cupón
  const [metodo, setMetodo] = useState('efectivo');
  const [notas, setNotas] = useState('');
  const [cuponInput, setCuponInput] = useState('');
  const [cuponData, setCuponData] = useState(null);
  const [cuponError, setCuponError] = useState('');
  const [cuponLoading, setCuponLoading] = useState(false);

  // Sincronizar al abrir el modal o cambiar cliente
  useEffect(() => {
    if (!cartOpen) return;
    setStep(initialStep || 1);
    setGuestMapReady(Boolean(cliente));
    refreshTheme();
  }, [cartOpen, initialStep, refreshTheme]);

  useEffect(() => {
    if (cliente) {
      setForm({
        nombres: cliente.nombres || '',
        apellidos: cliente.apellidos || '',
        email: cliente.email || '',
        telefono: cliente.telefono || '',
      });
      setGuestMapReady(true);
    }
  }, [cliente]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeCartModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, closeCartModal]);

  if (!cartOpen) return null;

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Totales
  let descuentoMonto = 0;
  if (cuponData) {
    if (cuponData.tipo === 'porcentaje') {
      descuentoMonto = (subtotal * parseFloat(cuponData.valor)) / 100;
      if (cuponData.maximo_descuento) {
        descuentoMonto = Math.min(descuentoMonto, parseFloat(cuponData.maximo_descuento));
      }
    } else {
      descuentoMonto = Math.min(parseFloat(cuponData.valor), subtotal);
    }
  }
  const totalFinal = Math.max(0, subtotal - descuentoMonto);

  const validarCupon = async () => {
    if (!cuponInput.trim()) return;
    setCuponError('');
    setCuponLoading(true);
    try {
      const { data } = await tiendaApi.get(`/cupones/validar/${cuponInput.trim()}`);
      const cupon = data.data;
      if (cupon.minimo_compra && subtotal < parseFloat(cupon.minimo_compra)) {
        setCuponError(`Monto mínimo: ${fmt(cupon.minimo_compra)}`);
        setCuponData(null);
        return;
      }
      setCuponData(cupon);
      toast.success('¡Cupón aplicado!');
    } catch (err) {
      setCuponError(err.response?.data?.message || 'Cupón inválido');
      setCuponData(null);
    } finally {
      setCuponLoading(false);
    }
  };

  const missingFieldsLogged = cliente
    ? {
        nombres: !cliente.nombres,
        email: !cliente.email,
        telefono: !cliente.telefono,
      }
    : null;
  const hasMissingLogged = cliente && (missingFieldsLogged.nombres || missingFieldsLogged.email || missingFieldsLogged.telefono);

  // Invitado confirma sus 4 datos + decisión de crear cuenta -> pasa al mapa
  const handleGuestConfirmData = async () => {
    if (!form.nombres.trim() || !form.email.trim() || !form.telefono.trim()) {
      toast.error('Completa nombre, email y número de teléfono');
      return;
    }
    if (crearCuenta === 'si') {
      if (!password || password.length < 6) {
        toast.error('La contraseña debe tener al menos 6 caracteres');
        return;
      }
      setLoading(true);
      try {
        await registro({
          nombres: form.nombres.trim(),
          apellidos: form.apellidos.trim(),
          email: form.email.trim(),
          telefono: form.telefono.trim(),
          password,
        });
        toast.success('¡Cuenta creada y sesión iniciada!');
        setGuestMapReady(true);
      } catch (err) {
        toast.error(err.response?.data?.message || 'No se pudo crear el usuario');
      } finally {
        setLoading(false);
      }
    } else {
      setGuestMapReady(true);
    }
  };

  // Pasar de Paso 2 (Datos + Mapa) a Paso 3 (Finalizar)
  const handleGoToStep3 = async () => {
    if (!form.nombres.trim() || !form.email.trim() || !form.telefono.trim()) {
      toast.error('Completa los datos requeridos');
      return;
    }
    if (!ubicacion?.lat || !ubicacion?.lng) {
      toast.error('Selecciona tu ubicación en el mapa');
      return;
    }

    // Si está logueado y completó algún dato faltante, actualizar su perfil en backend
    if (cliente && token && hasMissingLogged) {
      try {
        const { data } = await tiendaApi.put(
          '/mi-perfil',
          { nombres: form.nombres, apellidos: form.apellidos, telefono: form.telefono },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (data?.data) setCliente(data.data);
      } catch { /* no bloquear compra si falla sync perfil */ }
    }

    setStep(3);
  };

  // Finalizar compra (guarda en sistema, muestra recibo en pestaña actual y abre WhatsApp en pestaña nueva)
  const handleFinalizar = async () => {
    // Abrir la pestaña síncronamente dentro del clic para que el navegador no la bloquee tras el await
    const waTab = whatsappActivo && whatsappNumero ? window.open('about:blank', '_blank') : null;
    if (waTab) {
      try { waTab.opener = null; } catch { /* ignore */ }
    }
    setLoading(true);
    try {
      const direccionTexto =
        ubicacion.direccion || `${ubicacion.lat.toFixed(5)}, ${ubicacion.lng.toFixed(5)}`;
      const payload = {
        cliente_id: cliente?.id || null,
        nombre_invitado: !cliente ? `${form.nombres} ${form.apellidos}`.trim() : null,
        email_invitado: !cliente ? form.email.trim() : null,
        telefono_invitado: !cliente ? form.telefono.trim() : null,
        metodo_pago: metodo,
        cupon_codigo: cuponData ? cuponData.codigo : null,
        direccion_envio: {
          nombres: form.nombres,
          apellidos: form.apellidos,
          email: form.email,
          telefono: form.telefono,
          direccion: direccionTexto,
          ciudad: ubicacion.ciudad || '',
          referencia: ubicacion.referencia || '',
          lat: ubicacion.lat,
          lng: ubicacion.lng,
        },
        notas: notas || null,
        items: items.map((i) => ({
          producto_id: i.producto_id,
          variante_id: i.variante_id || null,
          nombre: i.nombre,
          sku: i.sku,
          cantidad: i.cantidad,
          precio_unitario: i.precio_unitario,
          impuesto_pct: i.impuesto_pct || 0,
        })),
      };

      const { data } = await tiendaApi.post('/pedidos', payload);
      const numero = data.data.numero;

      // Consultar config fresca por si el admin activó WhatsApp en otra pestaña sin recargar
      let waActive = whatsappActivo;
      let waPhone = whatsappNumero;
      try {
        const cfgRes = await tiendaApi.get('/config');
        const cfg = cfgRes.data?.data || {};
        waActive = String(cfg.tienda_whatsapp_activo ?? (whatsappActivo ? '1' : '0')) === '1';
        waPhone = (cfg.tienda_whatsapp_numero || cfg.tienda_telefono || whatsappNumero || '').replace(/\D/g, '');
      } catch { /* usar valores en memoria */ }

      // Construir mensaje WhatsApp ANTES de vaciar carrito
      let waUrl = null;
      if (waActive && waPhone) {
        const metodoLabel = METODOS.find((m) => m.id === metodo)?.label || metodo;
        const mapsUrl = `https://maps.google.com/?q=${ubicacion.lat},${ubicacion.lng}`;
        const lineasItems = items
          .map((i) => `• ${i.cantidad}x ${i.nombre} — ${fmt(i.precio_unitario * i.cantidad)}`)
          .join('\n');
        const msg = [
          `🛒 *Nuevo Pedido ${numero}* — ${storeConfig?.tienda_nombre || 'TiendaOnline'}`,
          ``,
          `👤 *Cliente:* ${`${form.nombres} ${form.apellidos}`.trim()}`,
          `📱 *Teléfono:* ${form.telefono}`,
          `📍 *Ubicación:* ${direccionTexto}`,
          ubicacion.referencia ? `🏠 *Referencia:* ${ubicacion.referencia}` : null,
          `🗺️ *Mapa:* ${mapsUrl}`,
          ``,
          `📦 *Productos:*`,
          lineasItems,
          ``,
          descuentoMonto > 0 ? `🎟️ *Descuento (${cuponData?.codigo}):* -${fmt(descuentoMonto)}` : null,
          `💳 *Pago:* ${metodoLabel}`,
          `💰 *TOTAL: ${fmt(totalFinal)}*`,
          notas ? `📝 *Nota:* ${notas}` : null,
        ]
          .filter((x) => x !== null)
          .join('\n');
        waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
      }

      vaciar();
      closeCartModal();
      navigate(`/tienda/confirmacion/${numero}`);

      if (waUrl) {
        if (waTab && !waTab.closed) {
          waTab.location.href = waUrl;
        } else {
          window.open(waUrl, '_blank');
        }
      } else if (waTab && !waTab.closed) {
        waTab.close();
      }
    } catch (err) {
      if (waTab && !waTab.closed) waTab.close();
      toast.error(err.response?.data?.message || 'Error al procesar el pedido');
    } finally {
      setLoading(false);
    }
  };

  const PASOS = [
    { num: 1, label: 'Carrito', shortLabel: 'Carrito' },
    { num: 2, label: cliente ? 'Ubicación' : 'Datos y Mapa', shortLabel: cliente ? 'Ubicación' : 'Datos' },
    { num: 3, label: 'Finalizar', shortLabel: 'Finalizar' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-fade"
      onClick={closeCartModal}
    >
      <div
        className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header + Indicador de 3 pasos ── */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-100 bg-slate-50/70 flex-shrink-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    if (step === 2 && !cliente && guestMapReady) {
                      setGuestMapReady(false);
                    } else {
                      setStep((s) => Math.max(1, s - 1));
                    }
                  }}
                  className="p-1.5 rounded-xl hover:bg-slate-200/70 text-slate-600 transition"
                  title="Volver al paso anterior"
                >
                  <MdArrowBack className="text-xl" />
                </button>
              )}
              <h2 className="font-bold text-base sm:text-lg text-slate-800 flex items-center gap-2">
                <MdShoppingCart className="text-indigo-600" />
                {step === 1 ? 'Tu Carrito' : step === 2 ? (cliente ? '¿Dónde entregamos?' : 'Tus Datos y Ubicación') : 'Confirmar Pedido'}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeCartModal}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
            >
              <MdClose className="text-xl" />
            </button>
          </div>

          {items.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {PASOS.map((p) => {
                const done = step > p.num;
                const active = step === p.num;
                const clickable = p.num < step;
                return (
                  <button
                    key={p.num}
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && setStep(p.num)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : done
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer'
                        : 'bg-white text-slate-400 border border-slate-200 cursor-default'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                      active ? 'bg-white/20 text-white' : done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                    }`}>
                      {done ? <MdCheck /> : p.num}
                    </span>
                    <span className="sm:hidden truncate">{p.shortLabel}</span>
                    <span className="hidden sm:inline truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Contenido scrollable ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <MdShoppingCart className="text-4xl text-indigo-300" />
              </div>
              <p className="font-bold text-slate-800 text-lg mb-1">Tu carrito está vacío</p>
              <p className="text-sm text-slate-500 mb-6">Agrega productos para comenzar tu compra.</p>
              <button
                type="button"
                onClick={() => { closeCartModal(); navigate('/tienda/catalogo'); }}
                className="btn-store inline-flex items-center gap-2 px-6 py-3 font-bold"
              >
                Ver catálogo <MdArrowForward />
              </button>
            </div>
          ) : step === 1 ? (
            /* ══ PASO 1: CARRITO ══ */
            <div className="space-y-4">
              <div className="divide-y divide-slate-100">
                {items.map((item) => {
                  const key = `${item.producto_id}_${item.variante_id || 'base'}`;
                  return (
                    <div key={key} className="py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => { closeCartModal(); openProductModal(item.sku); }}
                        className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0"
                      >
                        <img src={imgUrl(item.imagen)} alt={item.nombre} className="w-full h-full object-cover" />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2">
                              {item.nombre}
                            </p>
                            {item.variante_label && (
                              <p className="text-xs text-slate-400 mt-0.5">{item.variante_label}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => quitar(item.producto_id, item.variante_id)}
                            className="p-1 text-slate-400 hover:text-red-500 transition flex-shrink-0 -mt-0.5"
                            title="Quitar"
                          >
                            <MdDelete className="text-base" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                          <span className="text-xs font-semibold text-indigo-600 whitespace-nowrap">
                            {fmt(item.precio_unitario)} <span className="text-slate-400 font-normal">c/u</span>
                          </span>

                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <div className="flex items-center gap-1 bg-slate-100 rounded-xl px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad - 1)}
                                className="w-6 h-6 font-bold text-slate-700 hover:text-indigo-600"
                              >−</button>
                              <span className="text-xs font-bold w-5 text-center">{item.cantidad}</span>
                              <button
                                type="button"
                                onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad + 1)}
                                className="w-6 h-6 font-bold text-slate-700 hover:text-indigo-600"
                              >+</button>
                            </div>
                            <p className="text-sm font-bold text-slate-900 whitespace-nowrap min-w-[68px] text-right">
                              {fmt(item.precio_unitario * item.cantidad)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cupón */}
              <div className="pt-2 border-t border-slate-100">
                {cuponData ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                      <MdCheckCircle /> Cupón {cuponData.codigo} (-{fmt(descuentoMonto)})
                    </span>
                    <button
                      type="button"
                      onClick={() => { setCuponData(null); setCuponInput(''); }}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <MdClose />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={cuponInput}
                      onChange={(e) => setCuponInput(e.target.value.toUpperCase())}
                      placeholder="¿Tienes un cupón de descuento?"
                      className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl text-xs uppercase focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <button
                      type="button"
                      onClick={validarCupon}
                      disabled={cuponLoading || !cuponInput.trim()}
                      className="px-3.5 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold hover:bg-slate-700 disabled:opacity-40"
                    >
                      {cuponLoading ? '...' : 'Aplicar'}
                    </button>
                  </div>
                )}
                {cuponError && <p className="text-xs text-red-500 mt-1">{cuponError}</p>}
              </div>
            </div>
          ) : step === 2 ? (
            /* ══ PASO 2: DATOS (SOLO FALTANTES / INVITADO) + MAPA ══ */
            <div className="space-y-4">
              {cliente ? (
                <>
                  <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold flex-shrink-0">
                        {cliente.nombres?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">
                          {cliente.nombres} {cliente.apellidos || ''}
                        </p>
                        <p className="text-slate-500 truncate">
                          {cliente.email}{cliente.telefono ? ` · ${cliente.telefono}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex-shrink-0">
                      Conectado
                    </span>
                  </div>

                  {/* Solo pedir los datos que falten */}
                  {hasMissingLogged && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2.5">
                      <p className="text-xs font-semibold text-amber-800">
                        Completa este dato faltante para coordinar tu entrega:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {missingFieldsLogged.nombres && (
                          <input
                            value={form.nombres}
                            onChange={(e) => upd('nombres', e.target.value)}
                            placeholder="Tu nombre *"
                            className="w-full px-3 py-2 border border-amber-200 bg-white rounded-xl text-sm"
                          />
                        )}
                        {missingFieldsLogged.email && (
                          <input
                            type="email"
                            value={form.email}
                            onChange={(e) => upd('email', e.target.value)}
                            placeholder="Tu email *"
                            className="w-full px-3 py-2 border border-amber-200 bg-white rounded-xl text-sm"
                          />
                        )}
                        {missingFieldsLogged.telefono && (
                          <input
                            value={form.telefono}
                            onChange={(e) => upd('telefono', e.target.value)}
                            placeholder="Número / WhatsApp *"
                            className="w-full px-3 py-2 border border-amber-200 bg-white rounded-xl text-sm"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  <DeliveryMapPicker value={ubicacion} onChange={setUbicacion} />
                </>
              ) : !guestMapReady ? (
                /* Invitado - Paso 2a: 4 datos básicos + opción de crear usuario */
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs">
                    <span className="text-slate-600">¿Ya tienes una cuenta?</span>
                    <Link
                      to="/tienda/login"
                      onClick={closeCartModal}
                      className="font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      <MdPerson /> Iniciar sesión
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre *</label>
                      <input
                        value={form.nombres}
                        onChange={(e) => upd('nombres', e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Apellido</label>
                      <input
                        value={form.apellidos}
                        onChange={(e) => upd('apellidos', e.target.value)}
                        placeholder="Tu apellido"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => upd('email', e.target.value)}
                        placeholder="correo@ejemplo.com"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Número / WhatsApp *</label>
                      <input
                        value={form.telefono}
                        onChange={(e) => upd('telefono', e.target.value)}
                        placeholder="+593 99 999 9999"
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                    </div>
                  </div>

                  {/* Pregunta: ¿Crear usuario o comprar sin usuario? */}
                  <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3.5 space-y-3">
                    <p className="text-xs font-semibold text-slate-800">
                      ¿Quieres crear tu usuario con estos datos para futuras compras?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCrearCuenta('si')}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                          crearCuenta === 'si'
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        Sí, crear usuario
                      </button>
                      <button
                        type="button"
                        onClick={() => setCrearCuenta('no')}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                          crearCuenta === 'no'
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        No, solo comprar
                      </button>
                    </div>

                    {crearCuenta === 'si' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                          <MdLock className="text-indigo-500" /> Crea tu contraseña *
                        </label>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Invitado (sin cuenta) - Paso 2b: Mapa de entrega */
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
                    <span className="text-slate-700 truncate">
                      <strong>{form.nombres} {form.apellidos}</strong> · {form.telefono}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGuestMapReady(false)}
                      className="text-indigo-600 font-semibold hover:underline flex-shrink-0 ml-2"
                    >
                      Editar datos
                    </button>
                  </div>
                  <DeliveryMapPicker value={ubicacion} onChange={setUbicacion} />
                </div>
              )}
            </div>
          ) : (
            /* ══ PASO 3: PAGO Y FINALIZAR ══ */
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 flex items-center gap-1">
                    <MdPerson className="text-indigo-500" /> {form.nombres} {form.apellidos} · {form.telefono}
                  </span>
                  <button type="button" onClick={() => setStep(2)} className="text-indigo-600 font-semibold hover:underline">
                    Cambiar
                  </button>
                </div>
                <p className="text-slate-600 flex items-start gap-1">
                  <MdLocationOn className="text-rose-500 flex-shrink-0 mt-0.5" />
                  <span className="line-clamp-2">
                    {ubicacion.direccion || `${ubicacion.lat.toFixed(5)}, ${ubicacion.lng.toFixed(5)}`}
                    {ubicacion.referencia ? ` (${ubicacion.referencia})` : ''}
                  </span>
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Método de pago</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {METODOS.map((m) => {
                    const Icon = m.icon;
                    const active = metodo === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMetodo(m.id)}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-semibold transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <Icon className="text-lg flex-shrink-0" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nota adicional (opcional)</label>
                <input
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Ej. Entregar después de las 3pm..."
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>

              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 text-sm border border-slate-200">
                <div className="flex justify-between text-slate-600 text-xs">
                  <span>Subtotal ({items.reduce((s, i) => s + i.cantidad, 0)} prod.)</span>
                  <span>{fmt(subtotal)}</span>
                </div>
                {descuentoMonto > 0 && (
                  <div className="flex justify-between text-emerald-600 text-xs font-medium">
                    <span>Descuento</span>
                    <span>-{fmt(descuentoMonto)}</span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-base text-slate-900 pt-1.5 border-t border-slate-200">
                  <span>Total a pagar</span>
                  <span className="text-indigo-600">{fmt(totalFinal)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer fijo con botón de acción principal ── */}
        {items.length > 0 && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 bg-white flex items-center justify-between gap-3 flex-shrink-0">
            <div>
              <p className="text-[11px] text-slate-400">Total</p>
              <p className="text-lg font-extrabold text-indigo-600 leading-tight">{fmt(totalFinal)}</p>
            </div>

            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-store px-4 sm:px-6 py-2.5 sm:py-3 font-bold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-md text-center"
              >
                Comprar ahora <MdArrowForward />
              </button>
            ) : step === 2 ? (
              !cliente && !guestMapReady ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGuestConfirmData}
                  className="btn-store px-3.5 sm:px-6 py-2.5 sm:py-3 font-bold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-md disabled:opacity-50 text-center"
                >
                  {loading ? 'Creando usuario...' : 'Elegir ubicación en mapa'} <MdArrowForward />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoToStep3}
                  className="btn-store px-4 sm:px-6 py-2.5 sm:py-3 font-bold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-md text-center"
                >
                  Siguiente: Finalizar <MdArrowForward />
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleFinalizar}
                className="btn-store px-3.5 sm:px-6 py-2.5 sm:py-3 font-bold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 shadow-md disabled:opacity-50 text-center"
              >
                {whatsappActivo && whatsappNumero ? <FaWhatsapp className="text-lg" /> : <MdCheck className="text-lg" />}
                {loading ? 'Procesando...' : whatsappActivo && whatsappNumero ? 'Finalizar y enviar a WhatsApp' : 'Finalizar compra'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
