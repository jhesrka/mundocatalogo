import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MdArrowBack, MdCreditCard, MdPhoneAndroid,
  MdAccountBalance, MdLocalShipping, MdCheck, MdQrCode,
  MdLocalOffer, MdClose, MdCheckCircle, MdDelete,
  MdShoppingCart, MdArrowForward,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import { useCart }         from '../../context/CartContext';
import { useClienteAuth }  from '../../context/ClienteAuthContext';
import { useStoreConfig }  from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';
import tiendaApi           from '../../services/tiendaApi';
import { imgUrl } from '../../utils/imgUrl';

const METODOS = [
  { id: 'efectivo',      label: 'Efectivo / Contra entrega', icon: MdLocalShipping,  desc: 'Pagas cuando recibes tu pedido.' },
  { id: 'yape',          label: 'Yape / Plin',               icon: MdPhoneAndroid,   desc: 'Escanea el QR o transfiere al número.' },
  { id: 'transferencia', label: 'Transferencia bancaria',     icon: MdAccountBalance, desc: 'Transferencia a nuestra cuenta.' },
  { id: 'tarjeta',       label: 'Tarjeta crédito/débito',    icon: MdCreditCard,     desc: 'Pago seguro con Visa, Mastercard.' },
];

export default function TiendaCheckout() {
  const { fmt } = useStoreConfig();
  const { openProductModal } = useProductModal();
  const { items, subtotal, actualizar, quitar, vaciar } = useCart();
  const { cliente }                  = useClienteAuth();
  const navigate                     = useNavigate();

  const [metodo, setMetodo]          = useState('efectivo');
  const [loading, setLoading]        = useState(false);
  const [form, setForm]              = useState({
    nombres:    cliente?.nombres    || '',
    apellidos:  cliente?.apellidos  || '',
    email:      cliente?.email      || '',
    telefono:   '',
    direccion:  '',
    ciudad:     '',
    referencia: '',
    notas:      '',
  });
  const [datosPago, setDatosPago]    = useState({
    numero_cuenta: '', numero_yape: '', titular: '',
    numero_tarjeta: '', vencimiento: '', cvv: '',
  });

  // Cupón
  const [cuponInput,  setCuponInput]  = useState('');
  const [cuponData,   setCuponData]   = useState(null);   // cupón validado
  const [cuponError,  setCuponError]  = useState('');
  const [cuponLoading, setCuponLoading] = useState(false);

  const upd    = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const updPago = (k, v) => setDatosPago(f => ({ ...f, [k]: v }));

  if (items.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
        <MdShoppingCart className="text-5xl text-indigo-300" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-3">Tu carrito está vacío</h2>
      <p className="text-gray-500 mb-8">Agrega productos para continuar con tu compra.</p>
      <Link to="/tienda/catalogo"
        className="btn-store inline-flex items-center gap-2 px-8 py-3.5 font-bold shadow-md">
        Ir al catálogo <MdArrowForward />
      </Link>
    </div>
  );

  // ── Calcular totales ──────────────────────────────────
  let descuento_monto = 0;
  if (cuponData) {
    if (cuponData.tipo === 'porcentaje') {
      descuento_monto = subtotal * parseFloat(cuponData.valor) / 100;
      if (cuponData.maximo_descuento)
        descuento_monto = Math.min(descuento_monto, parseFloat(cuponData.maximo_descuento));
    } else {
      descuento_monto = Math.min(parseFloat(cuponData.valor), subtotal);
    }
  }
  const totalFinal = Math.max(0, subtotal - descuento_monto);

  // ── Validar cupón ─────────────────────────────────────
  const validarCupon = async () => {
    if (!cuponInput.trim()) return;
    const minimo = cuponData?.minimo_compra ?? null;
    setCuponError('');
    setCuponLoading(true);
    try {
      const { data } = await tiendaApi.get(`/cupones/validar/${cuponInput.trim()}`);
      const cupon = data.data;
      // Verificar monto mínimo en cliente
      if (cupon.minimo_compra && subtotal < parseFloat(cupon.minimo_compra)) {
        setCuponError(`Monto mínimo de compra: ${fmt(cupon.minimo_compra)}`);
        setCuponData(null);
        return;
      }
      setCuponData(cupon);
      toast.success('¡Cupón aplicado!');
    } catch (err) {
      setCuponError(err.response?.data?.message || 'Cupón inválido');
      setCuponData(null);
    } finally { setCuponLoading(false); }
  };

  const quitarCupon = () => { setCuponData(null); setCuponInput(''); setCuponError(''); };

  // ── Enviar pedido ─────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombres || !form.email || !form.direccion) {
      toast.error('Completa los campos obligatorios');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        cliente_id:        cliente?.id || null,
        nombre_invitado:   !cliente ? `${form.nombres} ${form.apellidos}`.trim() : null,
        email_invitado:    !cliente ? form.email    : null,
        telefono_invitado: !cliente ? form.telefono : null,
        metodo_pago:  metodo,
        cupon_codigo: cuponData ? cuponData.codigo : null,
        direccion_envio: {
          nombres: form.nombres, apellidos: form.apellidos,
          email: form.email, telefono: form.telefono,
          direccion: form.direccion, ciudad: form.ciudad,
          referencia: form.referencia,
        },
        notas:      form.notas || null,
        datos_pago: metodo !== 'efectivo' ? datosPago : null,
        items: items.map(i => ({
          producto_id: i.producto_id, variante_id: i.variante_id || null,
          nombre: i.nombre, sku: i.sku,
          cantidad: i.cantidad, precio_unitario: i.precio_unitario,
          impuesto_pct: i.impuesto_pct || 0,
        })),
      };
      const { data } = await tiendaApi.post('/pedidos', payload);
      vaciar();
      navigate(`/tienda/confirmacion/${data.data.numero}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al procesar el pedido');
    } finally { setLoading(false); }
  };

  // ── Render ────────────────────────────────────────────
  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-10">
      <div className="flex items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-3">
          <Link to="/tienda/catalogo"
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-indigo-600 transition"
            title="Seguir comprando">
            <MdArrowBack className="text-xl" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Tu Carrito y Pago</h1>
            <p className="text-xs text-gray-500">Revisa tus productos y completa tus datos en un solo paso</p>
          </div>
        </div>
        <Link to="/tienda/catalogo" className="text-sm font-medium text-indigo-600 hover:underline hidden sm:inline-flex items-center gap-1">
          Seguir comprando <MdArrowForward />
        </Link>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Formulario ── */}
          <div className="lg:col-span-2 space-y-6 min-w-0">

            {/* Datos de contacto */}
            <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6">
              <h2 className="font-bold text-gray-800 text-lg mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold">1</span>
                Datos de contacto
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { k:'nombres',   label:'Nombres *',  placeholder:'Tu nombre' },
                  { k:'apellidos', label:'Apellidos',   placeholder:'Tus apellidos' },
                  { k:'email',     label:'Email *',     placeholder:'correo@ejemplo.com', type:'email' },
                  { k:'telefono',  label:'Teléfono',    placeholder:'+51 999 999 999' },
                ].map(({ k, label, placeholder, type }) => (
                  <div key={k}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                    <input type={type || 'text'} value={form[k]} onChange={e => upd(k, e.target.value)}
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                                 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  </div>
                ))}
              </div>
            </div>

            {/* Dirección de envío */}
            <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6">
              <h2 className="font-bold text-gray-800 text-lg mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold">2</span>
                Dirección de envío
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dirección *</label>
                  <input value={form.direccion} onChange={e => upd('direccion', e.target.value)}
                    placeholder="Av. Principal 123, Dept. 5B"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                               focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ciudad</label>
                    <input value={form.ciudad} onChange={e => upd('ciudad', e.target.value)} placeholder="Lima"
                      className="w-full min-w-0 px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                                 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Referencia</label>
                    <input value={form.referencia} onChange={e => upd('referencia', e.target.value)} placeholder="Cerca al parque..."
                      className="w-full min-w-0 px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                                 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notas adicionales</label>
                  <textarea value={form.notas} onChange={e => upd('notas', e.target.value)} rows={2}
                    placeholder="Instrucciones especiales para la entrega..."
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                               focus:outline-none focus:ring-2 focus:ring-indigo-300 transition resize-none" />
                </div>
              </div>
            </div>

            {/* Método de pago */}
            <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6">
              <h2 className="font-bold text-gray-800 text-lg mb-5 flex items-center gap-2">
                <span className="w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold">3</span>
                Método de pago
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                {METODOS.map(m => {
                  const Icon = m.icon;
                  return (
                    <label key={m.id}
                      className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition
                        ${metodo === m.id ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'}`}>
                      <input type="radio" name="metodo" value={m.id}
                        checked={metodo === m.id} onChange={() => setMetodo(m.id)}
                        className="mt-0.5 accent-indigo-600" />
                      <div>
                        <div className="flex items-center gap-2">
                          <Icon className={`text-xl ${metodo === m.id ? 'text-indigo-600' : 'text-gray-500'}`} />
                          <span className={`text-sm font-semibold ${metodo === m.id ? 'text-indigo-700' : 'text-gray-700'}`}>{m.label}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{m.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {metodo === 'yape' && (
                <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5">
                  <div className="flex flex-col sm:flex-row gap-5 items-center">
                    <div className="w-32 h-32 bg-white rounded-xl border-2 border-purple-300 flex flex-col items-center justify-center text-purple-700">
                      <MdQrCode className="text-5xl" /><span className="text-xs mt-1 font-medium">QR Yape/Plin</span>
                    </div>
                    <div className="text-sm text-purple-800 space-y-2">
                      <p className="font-bold text-base">Número: <span className="text-purple-600">+51 999 000 111</span></p>
                      <p>Titular: <strong>TiendaOnline SAC</strong></p>
                      <p>Monto: <strong className="text-indigo-600">{fmt(totalFinal)}</strong></p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="text-sm font-medium text-purple-800 mb-1 block">N° Yape con el que pagaste:</label>
                    <input value={datosPago.numero_yape} onChange={e => updPago('numero_yape', e.target.value)}
                      placeholder="+51 9xx xxx xxx"
                      className="w-full px-4 py-2.5 border border-purple-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-300" />
                  </div>
                </div>
              )}

              {metodo === 'transferencia' && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
                  <p className="text-sm font-bold text-blue-800 mb-3">Datos bancarios:</p>
                  <div className="space-y-1.5 text-sm text-blue-900">
                    <p>Banco: <strong>BCP</strong></p>
                    <p>Cuenta corriente: <strong>123-456789-0-00</strong></p>
                    <p>CCI: <strong>002-123-00123456789000-11</strong></p>
                    <p>Titular: <strong>TiendaOnline SAC</strong></p>
                    <p className="text-indigo-700 font-bold">Monto: {fmt(totalFinal)}</p>
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-blue-700 mb-1 block">Nro. de operación</label>
                      <input value={datosPago.numero_cuenta} onChange={e => updPago('numero_cuenta', e.target.value)}
                        placeholder="Ej. 12345678"
                        className="w-full px-3 py-2 border border-blue-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-blue-700 mb-1 block">Nombre del titular</label>
                      <input value={datosPago.titular} onChange={e => updPago('titular', e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full px-3 py-2 border border-blue-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
                    </div>
                  </div>
                </div>
              )}

              {metodo === 'tarjeta' && (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Número de tarjeta</label>
                    <input value={datosPago.numero_tarjeta}
                      onChange={e => updPago('numero_tarjeta', e.target.value.replace(/\D/g,'').slice(0,16))}
                      placeholder="0000 0000 0000 0000" maxLength={16}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">Vencimiento</label>
                      <input value={datosPago.vencimiento} onChange={e => updPago('vencimiento', e.target.value)}
                        placeholder="MM/AA"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">CVV</label>
                      <input value={datosPago.cvv}
                        onChange={e => updPago('cvv', e.target.value.replace(/\D/g,'').slice(0,4))}
                        placeholder="123" maxLength={4} type="password"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <MdCheck className="text-green-500" /> Pago simulado — no se cobra ninguna tarjeta real.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── Resumen ── */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6 sticky top-24 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-800 text-lg">
                  Tu pedido <span className="text-sm font-normal text-gray-400">({items.length})</span>
                </h3>
                <button type="button" onClick={vaciar}
                  className="text-xs text-red-500 hover:underline font-medium">
                  Vaciar
                </button>
              </div>

              {/* Items editables */}
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {items.map(item => (
                  <div key={`${item.producto_id}_${item.variante_id || 'base'}`} className="flex gap-3 text-sm items-start pb-3 border-b border-gray-50 last:border-b-0 last:pb-0">
                    <button type="button" onClick={() => openProductModal(item.sku)} className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0">
                      <img src={imgUrl(item.imagen)}
                        alt={item.nombre} className="w-full h-full object-cover" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button type="button" onClick={() => openProductModal(item.sku)}
                        className="text-left font-medium text-gray-800 hover:text-indigo-600 transition line-clamp-1">
                        {item.nombre}
                      </button>
                      <p className="text-xs text-gray-400">{fmt(item.precio_unitario)} c/u</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="inline-flex items-center gap-1.5 bg-gray-100 rounded-lg px-1.5 py-0.5">
                          <button type="button" onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad - 1)}
                            className="w-5 h-5 flex items-center justify-center text-gray-600 hover:text-indigo-600 font-bold">−</button>
                          <span className="text-xs font-bold w-5 text-center">{item.cantidad}</span>
                          <button type="button" onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad + 1)}
                            className="w-5 h-5 flex items-center justify-center text-gray-600 hover:text-indigo-600 font-bold">+</button>
                        </div>
                        <button type="button" onClick={() => quitar(item.producto_id, item.variante_id)}
                          title="Quitar producto"
                          className="p-1 text-gray-400 hover:text-red-500 transition">
                          <MdDelete className="text-sm" />
                        </button>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-gray-800 flex-shrink-0">
                      {fmt(item.precio_unitario * item.cantidad)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cupón */}
              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                  <MdLocalOffer /> Cupón de descuento
                </p>
                {cuponData ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2">
                      <MdCheckCircle className="text-green-500 text-lg" />
                      <div>
                        <p className="text-sm font-bold text-green-700">{cuponData.codigo}</p>
                        <p className="text-xs text-green-600">
                          {cuponData.tipo === 'porcentaje'
                            ? `${cuponData.valor}% de descuento`
                            : `${fmt(cuponData.valor)} de descuento`}
                        </p>
                      </div>
                    </div>
                    <button type="button" onClick={quitarCupon}
                      className="text-green-500 hover:text-red-500 transition">
                      <MdClose />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={cuponInput}
                      onChange={e => { setCuponInput(e.target.value.toUpperCase()); setCuponError(''); }}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), validarCupon())}
                      placeholder="Ej. DESCUENTO20"
                      className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-xl text-sm
                                 focus:outline-none focus:ring-2 focus:ring-indigo-300 uppercase" />
                    <button type="button" onClick={validarCupon} disabled={cuponLoading || !cuponInput.trim()}
                      className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium
                                 hover:bg-indigo-700 disabled:opacity-50 transition whitespace-nowrap">
                      {cuponLoading ? '...' : 'Aplicar'}
                    </button>
                  </div>
                )}
                {cuponError && <p className="text-xs text-red-500 mt-1">{cuponError}</p>}
              </div>

              {/* Totales */}
              <div className="border-t border-gray-100 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{fmt(subtotal)}</span>
                </div>
                {descuento_monto > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Descuento ({cuponData.codigo})</span>
                    <span>- {fmt(descuento_monto)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Envío</span>
                  <span className="text-green-600 font-medium">Gratis</span>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-base">
                <span>Total</span>
                <span className="text-indigo-600 text-xl">{fmt(totalFinal)}</span>
              </div>

              <button type="submit" disabled={loading}
                className="btn-store w-full py-3.5 font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-60 disabled:cursor-not-allowed">
                {loading
                  ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <><MdCheck className="text-xl" /> Confirmar pedido</>
                }
              </button>

              {!cliente && (
                <p className="text-xs text-center text-gray-400">
                  ¿Tienes cuenta?{' '}
                  <Link to="/tienda/login" className="text-indigo-500 hover:underline">Inicia sesión</Link>
                  {' '}para guardar tu historial.
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
