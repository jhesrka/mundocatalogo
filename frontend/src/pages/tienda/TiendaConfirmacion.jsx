import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MdCheckCircle, MdShoppingBag, MdArrowForward,
  MdLocalShipping, MdReceipt,
} from 'react-icons/md';
import tiendaApi from '../../services/tiendaApi';
import { useStoreConfig } from '../../context/ThemeContext';

const ESTADO_COLOR = {
  confirmado: 'text-blue-600 bg-blue-50',
  pendiente:  'text-yellow-600 bg-yellow-50',
  entregado:  'text-green-600 bg-green-50',
  cancelado:  'text-red-600 bg-red-50',
};

const PAGO_COLOR = {
  pendiente: 'text-yellow-600 bg-yellow-50',
  pagado:    'text-green-600 bg-green-50',
  rechazado: 'text-red-600 bg-red-50',
};

export default function TiendaConfirmacion() {
  const { fmt, impuestoNombre } = useStoreConfig();
  const { numero }          = useParams();
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tiendaApi.get(`/pedido/${numero}`)
      .then(r => setPedido(r.data.data))
      .finally(() => setLoading(false));
  }, [numero]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!pedido) return (
    <div className="text-center py-32 text-gray-500">
      <p>Pedido no encontrado.</p>
      <Link to="/tienda" className="text-indigo-600 hover:underline mt-3 inline-block">Ir al inicio</Link>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Cabecera compacta: éxito + número de pedido */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center flex-shrink-0">
            <MdCheckCircle className="text-3xl text-green-600" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">¡Pedido confirmado!</h1>
            <p className="text-xs sm:text-sm text-gray-500">Gracias por tu compra. Te contactaremos pronto.</p>
          </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 text-left sm:text-right flex-shrink-0">
          <p className="text-[11px] text-indigo-600 font-semibold uppercase tracking-wide flex items-center sm:justify-end gap-1">
            <MdReceipt /> Número de pedido
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-indigo-700 tracking-wide">{pedido.numero}</p>
        </div>
      </div>

      {/* Contenido en 2 columnas para aprovechar el ancho y evitar scroll innecesario */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Detalle de productos */}
        <div className="lg:col-span-7 bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 text-base">
              <MdShoppingBag className="text-indigo-600" /> Detalle del pedido
            </h2>
            <div className="flex gap-1.5">
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${ESTADO_COLOR[pedido.estado] || 'bg-gray-100 text-gray-600'}`}>
                {pedido.estado}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${PAGO_COLOR[pedido.estado_pago] || 'bg-gray-100 text-gray-600'}`}>
                Pago: {pedido.estado_pago}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 mb-4">
            {(pedido.items || []).map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-3 text-sm py-1">
                <span className="text-gray-700 flex-1 min-w-0 truncate">
                  {item.nombre_producto}{' '}
                  <span className="text-gray-400 font-medium">×{Number(item.cantidad)}</span>
                </span>
                <span className="font-semibold text-gray-800 flex-shrink-0">{fmt(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{fmt(pedido.subtotal)}</span>
            </div>
            {parseFloat(pedido.impuesto_monto) > 0 && (
              <div className="flex justify-between text-gray-500">
                <span>{impuestoNombre}</span>
                <span>{fmt(pedido.impuesto_monto)}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-base pt-2 border-t border-gray-100">
              <span>Total</span>
              <span className="text-indigo-600">{fmt(pedido.total)}</span>
            </div>
          </div>
        </div>

        {/* Columna derecha: Información de pago y acciones */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-0.5">Método de pago</p>
                <p className="font-semibold text-gray-800 capitalize">{pedido.metodo_pago?.replace('_', ' ')}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-0.5">Canal</p>
                <p className="font-semibold text-gray-800 capitalize">{pedido.tipo_venta}</p>
              </div>
            </div>

            {pedido.metodo_pago !== 'efectivo' ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 leading-relaxed">
                <strong>Nota:</strong> Tu pedido será procesado una vez confirmemos el pago. Nos contactaremos por correo o WhatsApp.
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 leading-relaxed">
                <MdLocalShipping className="inline mr-1 text-sm" />
                Pagarás cuando recibas tu pedido. Un representante se pondrá en contacto contigo.
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link to="/tienda"
              className="flex-1 text-center py-2.5 px-4 rounded-xl border-2 border-indigo-200 text-indigo-600 text-sm font-semibold hover:bg-indigo-50 transition">
              Seguir comprando
            </Link>
            <Link to="/tienda/mi-cuenta"
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition">
              Mis pedidos <MdArrowForward />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
