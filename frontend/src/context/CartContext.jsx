import { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

const STORAGE_KEY = 'tienda_carrito';

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveCart(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// Genera clave única para un ítem (producto + variante)
function itemKey(item) {
  return `${item.producto_id}_${item.variante_id || 'base'}`;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);

  useEffect(() => { saveCart(items); }, [items]);

  const totalItems    = items.reduce((s, i) => s + i.cantidad, 0);
  const subtotal      = items.reduce((s, i) => s + i.precio_unitario * i.cantidad, 0);

  const agregar = (producto) => {
    setItems(prev => {
      const key  = itemKey(producto);
      const idx  = prev.findIndex(i => itemKey(i) === key);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], cantidad: updated[idx].cantidad + (producto.cantidad || 1) };
        return updated;
      }
      return [...prev, { ...producto, cantidad: producto.cantidad || 1 }];
    });
    toast.success('Producto agregado al carrito');
  };

  const quitar = (producto_id, variante_id = null) => {
    setItems(prev => prev.filter(i => itemKey(i) !== `${producto_id}_${variante_id || 'base'}`));
  };

  const actualizar = (producto_id, variante_id = null, cantidad) => {
    if (cantidad < 1) { quitar(producto_id, variante_id); return; }
    setItems(prev => prev.map(i =>
      itemKey(i) === `${producto_id}_${variante_id || 'base'}`
        ? { ...i, cantidad }
        : i
    ));
  };

  const vaciar = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, totalItems, subtotal, agregar, quitar, actualizar, vaciar }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
