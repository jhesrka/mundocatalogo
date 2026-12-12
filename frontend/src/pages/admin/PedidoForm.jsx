import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { MdAdd, MdDelete, MdArrowBack, MdSearch } from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';

export default function PedidoForm() {
  const { fmt, simbolo, impuestoNombre } = useStoreConfig();
  const navigate = useNavigate();
  const [clientes, setClientes]   = useState([]);
  const [productos, setProductos] = useState([]);
  const [busquedaProd, setBusquedaProd] = useState('');
  const [items, setItems]         = useState([]);
  const [form, setForm]           = useState({
    cliente_id: '', tipo_venta: 'tienda', metodo_pago: 'efectivo',
    descuento_pct: 0, costo_envio: 0, notas: ''
  });
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    api.get('/clientes?limit=200').then(({ data }) => setClientes(data.data));
  }, []);

  const buscarProductos = async (q) => {
    if (q.length < 2) { setProductos([]); return; }
    const { data } = await api.get(`/productos?busqueda=${q}&limit=10`);
    setProductos(data.data);
  };

  const agregarItem = (prod) => {
    const existe = items.find(i => i.producto_id === prod.id);
    if (existe) {
      setItems(prev => prev.map(i => i.producto_id === prod.id
        ? { ...i, cantidad: i.cantidad + 1 }
        : i
      ));
    } else {
      setItems(prev => [...prev, {
        producto_id: prod.id, nombre_producto: prod.nombre, sku: prod.codigo,
        cantidad: 1, precio_unitario: parseFloat(prod.precio_venta),
        descuento_pct: 0, impuesto_pct: parseFloat(prod.impuesto_pct || 0),
      }]);
    }
    setBusquedaProd('');
    setProductos([]);
  };

  const quitarItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));

  const updateItem = (idx, key, val) =>
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [key]: parseFloat(val) || 0 } : item));

  const calcTotales = () => {
    const subtotal = items.reduce((sum, i) => {
      const pf = i.precio_unitario * (1 - (i.descuento_pct || 0) / 100);
      return sum + pf * i.cantidad;
    }, 0);
    const descMonto = subtotal * (form.descuento_pct / 100);
    const impuesto = items.reduce((sum, i) => {
      const pf = i.precio_unitario * (1 - (i.descuento_pct || 0) / 100) * i.cantidad;
      return sum + pf * ((i.impuesto_pct || 0) / 100);
    }, 0);
    const total = subtotal - descMonto + impuesto + parseFloat(form.costo_envio || 0);
    return { subtotal, descMonto, impuesto, total };
  };

  const { subtotal, descMonto, impuesto, total } = calcTotales();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!items.length) { toast.error('Agrega al menos un producto'); return; }
    setLoading(true);
    try {
      const payload = {
        ...form,
        items: items.map(i => ({
          ...i,
          precio_final: i.precio_unitario * (1 - (i.descuento_pct || 0) / 100),
        }))
      };
      await api.post('/pedidos', payload);
      toast.success('Venta registrada con éxito');
      navigate('/admin/pedidos');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear pedido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm"><MdArrowBack /> Volver</button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nueva Venta</h1>
          <p className="text-slate-500 text-sm">Registra una nueva venta o pedido</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Info del pedido */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-lg border-b pb-2">Información del Pedido</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Cliente</label>
                <select className="select" value={form.cliente_id}
                  onChange={e => setForm(p => ({ ...p, cliente_id: e.target.value }))}>
                  <option value="">Sin cliente (venta rápida)</option>
                  {clientes.map(c => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Tipo de venta</label>
                <select className="select" value={form.tipo_venta}
                  onChange={e => setForm(p => ({ ...p, tipo_venta: e.target.value }))}>
                  <option value="tienda">Tienda física</option>
                  <option value="online">Online</option>
                  <option value="delivery">Delivery</option>
                  <option value="telefono">Teléfono</option>
                </select>
              </div>
              <div>
                <label className="label">Método de pago</label>
                <select className="select" value={form.metodo_pago}
                  onChange={e => setForm(p => ({ ...p, metodo_pago: e.target.value }))}>
                  {['efectivo','tarjeta','transferencia','yape','plin','credito'].map(m => (
                    <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Costo de envío ({simbolo})</label>
                <input type="number" step="0.01" className="input" value={form.costo_envio}
                  onChange={e => setForm(p => ({ ...p, costo_envio: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Notas</label>
              <textarea className="input h-16 resize-none" value={form.notas}
                onChange={e => setForm(p => ({ ...p, notas: e.target.value }))} />
            </div>
          </div>

          {/* Buscador de productos */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-lg border-b pb-2">Productos</h2>
            <div className="relative">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Buscar producto por nombre o código..."
                value={busquedaProd}
                onChange={e => { setBusquedaProd(e.target.value); buscarProductos(e.target.value); }} />
              {productos.length > 0 && (
                <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-10 max-h-60 overflow-y-auto">
                  {productos.map(p => (
                    <button key={p.id} type="button" onClick={() => agregarItem(p)}
                      className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                      <p className="font-medium text-sm">{p.nombre}</p>
                      <p className="text-xs text-slate-500">{p.codigo} — {fmt(p.precio_venta)} | Stock: {p.stock_total}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Items */}
            {items.length === 0
              ? <div className="text-center py-8 text-slate-400 text-sm">Busca y agrega productos al pedido</div>
              : (
                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 rounded-xl p-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.nombre_producto}</p>
                        <p className="text-xs text-slate-400">{item.sku}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                        <input type="number" min="1" step="0.001" value={item.cantidad}
                          onChange={e => updateItem(idx, 'cantidad', e.target.value)}
                          className="input w-20 text-center text-sm" />
                        <span className="text-slate-400 text-xs">×</span>
                        <input type="number" step="0.01" value={item.precio_unitario}
                          onChange={e => updateItem(idx, 'precio_unitario', e.target.value)}
                          className="input w-24 text-sm" />
                        <span className="font-semibold text-sm min-w-[70px] text-right">
                          {fmt(item.cantidad * item.precio_unitario * (1 - (item.descuento_pct || 0) / 100))}
                        </span>
                        <button type="button" onClick={() => quitarItem(idx)}
                          className="p-1.5 text-red-400 hover:text-red-600">
                          <MdDelete />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        </div>

        {/* Resumen */}
        <div className="space-y-5">
          <div className="card space-y-4 sticky top-4">
            <h2 className="font-semibold text-lg border-b pb-2">Resumen</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Descuento (%)</span>
                <input type="number" min="0" max="100" step="0.5"
                  className="input w-20 text-right text-sm py-1"
                  value={form.descuento_pct}
                  onChange={e => setForm(p => ({ ...p, descuento_pct: e.target.value }))} />
              </div>
              {descMonto > 0 && <div className="flex justify-between text-red-500"><span>- Descuento</span><span>{fmt(descMonto)}</span></div>}
              <div className="flex justify-between text-slate-600"><span>{impuestoNombre}</span><span>{fmt(impuesto)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Envío</span><span>{fmt(form.costo_envio)}</span></div>
              <div className="flex justify-between font-bold text-xl pt-3 border-t">
                <span>TOTAL</span><span className="text-indigo-700">{fmt(total)}</span>
              </div>
            </div>
            <button type="submit" disabled={loading || !items.length} className="btn-primary w-full justify-center py-3 text-base">
              {loading ? 'Procesando...' : '✓ Confirmar Venta'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
