import { Link, useNavigate } from 'react-router-dom';
import { MdDelete, MdShoppingCart, MdArrowForward, MdArrowBack } from 'react-icons/md';
import { useCart } from '../../context/CartContext';
import { imgUrl } from '../../utils/imgUrl';
import { useStoreConfig } from '../../context/ThemeContext';
import { useProductModal } from '../../context/ProductModalContext';

export default function TiendaCarrito() {
  const { fmt } = useStoreConfig();
  const { openProductModal } = useProductModal();
  const { items, subtotal, actualizar, quitar, vaciar } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
        <MdShoppingCart className="text-5xl text-indigo-300" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-3">Tu carrito está vacío</h2>
      <p className="text-gray-500 mb-8">Agrega productos para continuar con tu compra.</p>
      <Link to="/tienda/catalogo"
        className="inline-flex items-center gap-2 bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-indigo-700 transition">
        Ir al catálogo <MdArrowForward />
      </Link>
    </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 flex flex-wrap items-center gap-2">
          <MdShoppingCart className="text-indigo-600" /> Mi Carrito
          <span className="text-lg text-gray-400 font-normal">({items.length} {items.length === 1 ? 'producto' : 'productos'})</span>
        </h1>
        <button onClick={vaciar} className="text-sm text-red-500 hover:text-red-700 transition">
          Vaciar carrito
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map(item => {
            const key = `${item.producto_id}_${item.variante_id || 'base'}`;
            const img = imgUrl(item.imagen);
            return (
              <div key={key} className="bg-white rounded-2xl shadow-sm p-4 flex gap-4">
                <button type="button" onClick={() => openProductModal(item.sku)} className="text-left">
                  <div className="w-20 h-20 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0">
                    <img src={img} alt={item.nombre} className="w-full h-full object-cover" />
                  </div>
                </button>
                <div className="flex-1 min-w-0">
                  <button type="button" onClick={() => openProductModal(item.sku)}
                    className="text-left font-semibold text-gray-800 text-sm hover:text-indigo-600 transition line-clamp-2">
                    {item.nombre}
                  </button>
                  <p className="text-indigo-600 font-bold mt-1">
                    {fmt(item.precio_unitario)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2">
                    <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-2 py-1">
                      <button onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad - 1)}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 hover:text-indigo-600 transition font-bold text-lg">−</button>
                      <span className="text-sm font-bold w-6 text-center">{item.cantidad}</span>
                      <button onClick={() => actualizar(item.producto_id, item.variante_id, item.cantidad + 1)}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 hover:text-indigo-600 transition font-bold text-lg">+</button>
                    </div>
                    <span className="text-sm text-gray-500">
                      = <span className="font-semibold text-gray-700">{fmt(item.precio_unitario * item.cantidad)}</span>
                    </span>
                  </div>
                </div>
                <button onClick={() => quitar(item.producto_id, item.variante_id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition self-start flex-shrink-0">
                  <MdDelete className="text-xl" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Resumen */}
        <div>
          <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-24">
            <h3 className="font-bold text-gray-800 text-lg mb-5">Resumen del pedido</h3>
            <div className="space-y-3 text-sm mb-5">
              {items.map(item => (
                <div key={`${item.producto_id}_${item.variante_id}`} className="flex justify-between text-gray-600">
                  <span className="line-clamp-1 flex-1 pr-2">{item.nombre} ×{item.cantidad}</span>
                  <span className="flex-shrink-0 font-medium">{fmt(item.precio_unitario * item.cantidad)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 pt-4 mb-6">
              <div className="flex justify-between font-bold text-lg text-gray-800">
                <span>Total</span>
                <span className="text-indigo-600">{fmt(subtotal)}</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">* Impuestos incluidos según producto</p>
            </div>
            <button onClick={() => navigate('/tienda/checkout')}
              className="w-full bg-indigo-600 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition shadow-lg hover:shadow-indigo-200">
              Ir al checkout <MdArrowForward />
            </button>
            <Link to="/tienda/catalogo"
              className="mt-3 w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-indigo-600 transition py-2">
              <MdArrowBack className="text-sm" /> Seguir comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
